import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Engagement {
  id: string;
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
}

export function useEngagement() {
  const [engagement, setEngagement] = useState<Engagement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  const fetchEngagement = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_engagement')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        // Create engagement record if it doesn't exist
        const { data: newData, error: insertError } = await supabase
          .from('user_engagement')
          .insert({ user_id: user.id })
          .select()
          .single();

        if (insertError) throw insertError;
        setEngagement(newData as Engagement);
      } else {
        setEngagement(data as Engagement);
      }
    } catch (error) {
      console.error('Error fetching engagement:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchEngagement();
  }, [fetchEngagement]);

  const recordActivity = useCallback(async () => {
    if (!user || !engagement) return;

    const today = new Date().toISOString().split('T')[0];
    const lastActivity = engagement.last_activity_date;

    // Already recorded today
    if (lastActivity === today) return;

    let newStreak = 1;
    if (lastActivity) {
      const lastDate = new Date(lastActivity);
      const todayDate = new Date(today);
      const diffTime = todayDate.getTime() - lastDate.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // Consecutive day - increment streak
        newStreak = engagement.current_streak + 1;
      } else if (diffDays === 0) {
        // Same day
        newStreak = engagement.current_streak;
      }
      // If more than 1 day, streak resets to 1
    }

    const newLongest = Math.max(engagement.longest_streak, newStreak);

    try {
      const { error } = await supabase
        .from('user_engagement')
        .update({
          current_streak: newStreak,
          longest_streak: newLongest,
          last_activity_date: today,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      setEngagement({
        ...engagement,
        current_streak: newStreak,
        longest_streak: newLongest,
        last_activity_date: today,
      });
    } catch (error) {
      console.error('Error recording activity:', error);
    }
  }, [user, engagement]);

  return {
    engagement,
    isLoading,
    recordActivity,
    currentStreak: engagement?.current_streak ?? 0,
    longestStreak: engagement?.longest_streak ?? 0,
  };
}
