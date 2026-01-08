import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface Category {
  id: string;
  name: string;
  type: string;
  color: string | null;
  icon: string | null;
}

const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', type: 'expense', color: '#ef4444', icon: 'utensils' },
  { name: 'Transportation', type: 'expense', color: '#f97316', icon: 'car' },
  { name: 'Shopping', type: 'expense', color: '#eab308', icon: 'shopping-bag' },
  { name: 'Entertainment', type: 'expense', color: '#8b5cf6', icon: 'film' },
  { name: 'Bills & Utilities', type: 'expense', color: '#06b6d4', icon: 'receipt' },
  { name: 'Healthcare', type: 'expense', color: '#ec4899', icon: 'heart' },
  { name: 'Other', type: 'expense', color: '#6b7280', icon: 'circle' },
  { name: 'Salary', type: 'income', color: '#10b981', icon: 'briefcase' },
  { name: 'Freelance', type: 'income', color: '#14b8a6', icon: 'laptop' },
  { name: 'Investment', type: 'income', color: '#3b82f6', icon: 'trending-up' },
];

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchCategories = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', user.id)
        .order('name');

      if (error) throw error;

      // If no categories exist, create defaults
      if (!data || data.length === 0) {
        await createDefaultCategories();
        return;
      }

      setCategories(data as Category[]);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createDefaultCategories = async () => {
    if (!user) return;

    try {
      const categoriesToInsert = DEFAULT_CATEGORIES.map(cat => ({
        ...cat,
        user_id: user.id,
      }));

      const { data, error } = await supabase
        .from('categories')
        .insert(categoriesToInsert)
        .select();

      if (error) throw error;
      setCategories(data as Category[]);
    } catch (error) {
      console.error('Error creating default categories:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [user]);

  const expenseCategories = categories.filter(c => c.type === 'expense');
  const incomeCategories = categories.filter(c => c.type === 'income');

  return {
    categories,
    expenseCategories,
    incomeCategories,
    isLoading,
    refetch: fetchCategories,
  };
}
