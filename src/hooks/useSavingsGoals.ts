import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface SavingsGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  created_at: string;
}

export function useSavingsGoals() {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchGoals = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      setGoals(data as SavingsGoal[]);
    } catch (error) {
      console.error('Error fetching goals:', error);
      toast({
        title: "Error",
        description: "Failed to load savings goals.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, [user]);

  const addGoal = async (goal: {
    name: string;
    target_amount: number;
    deadline: string | null;
  }) => {
    if (!user) return;

    const { data, error } = await supabase
      .from('savings_goals')
      .insert({
        user_id: user.id,
        name: goal.name,
        target_amount: goal.target_amount,
        current_amount: 0,
        deadline: goal.deadline,
      })
      .select()
      .single();

    if (error) throw error;

    setGoals(prev => [data as SavingsGoal, ...prev]);
  };

  const updateGoalAmount = async (id: string, newAmount: number) => {
    const { error } = await supabase
      .from('savings_goals')
      .update({ current_amount: newAmount })
      .eq('id', id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update goal.",
        variant: "destructive",
      });
      return;
    }

    setGoals(prev => 
      prev.map(g => g.id === id ? { ...g, current_amount: newAmount } : g)
    );
  };

  // Add funds from a bank account - creates a transaction record
  const addFundsFromAccount = async (
    goalId: string, 
    amount: number, 
    bankAccountId: string
  ) => {
    if (!user) return;

    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;

    // Create a transaction record for the transfer
    const { error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        amount: amount,
        type: 'expense',
        description: `Transfer to Savings: ${goal.name}`,
        date: format(new Date(), 'yyyy-MM-dd'),
        bank_account_id: bankAccountId,
        category_id: null,
      });

    if (txError) throw txError;

    // Update the savings goal amount
    await updateGoalAmount(goalId, goal.current_amount + amount);
  };

  // Legacy addFunds without bank account (for backward compatibility with quick actions)
  const addFunds = async (id: string, amount: number) => {
    const goal = goals.find(g => g.id === id);
    if (!goal) return;

    await updateGoalAmount(id, goal.current_amount + amount);
    toast({
      title: "Funds added",
      description: `$${amount.toFixed(2)} added to "${goal.name}".`,
    });
  };

  // Withdraw funds to a bank account - creates a transaction record
  const withdrawFundsToAccount = async (
    goalId: string,
    amount: number,
    bankAccountId: string
  ) => {
    if (!user) return;

    const goal = goals.find(g => g.id === goalId);
    if (!goal || goal.current_amount < amount) return;

    // Create a transaction record for the withdrawal (income to bank account)
    const { error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        amount: amount,
        type: 'income',
        description: `Withdraw from Goal: ${goal.name}`,
        date: format(new Date(), 'yyyy-MM-dd'),
        bank_account_id: bankAccountId,
        category_id: null,
      });

    if (txError) throw txError;

    // Update the savings goal amount
    await updateGoalAmount(goalId, goal.current_amount - amount);
  };

  // Legacy withdrawFunds without bank account (for backward compatibility)
  const withdrawFunds = async (id: string, amount: number) => {
    const goal = goals.find(g => g.id === id);
    if (!goal || goal.current_amount < amount) return;

    await updateGoalAmount(id, goal.current_amount - amount);
    toast({
      title: "Funds withdrawn",
      description: `$${amount.toFixed(2)} withdrawn from "${goal.name}".`,
    });
  };

  const deleteGoal = async (id: string) => {
    const { error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete goal.",
        variant: "destructive",
      });
      return;
    }

    setGoals(prev => prev.filter(g => g.id !== id));
    toast({
      title: "Deleted",
      description: "Savings goal removed.",
    });
  };

  const transferFunds = async (fromId: string, toId: string, amount: number) => {
    const fromGoal = goals.find(g => g.id === fromId);
    const toGoal = goals.find(g => g.id === toId);
    
    if (!fromGoal || !toGoal || fromGoal.current_amount < amount) {
      throw new Error('Invalid transfer');
    }

    // Update source goal
    const { error: fromError } = await supabase
      .from('savings_goals')
      .update({ current_amount: fromGoal.current_amount - amount })
      .eq('id', fromId);

    if (fromError) throw fromError;

    // Update target goal
    const { error: toError } = await supabase
      .from('savings_goals')
      .update({ current_amount: toGoal.current_amount + amount })
      .eq('id', toId);

    if (toError) throw toError;

    setGoals(prev =>
      prev.map(g => {
        if (g.id === fromId) return { ...g, current_amount: g.current_amount - amount };
        if (g.id === toId) return { ...g, current_amount: g.current_amount + amount };
        return g;
      })
    );
  };

  // Calculate total saved
  const totalSaved = goals.reduce((acc, g) => acc + Number(g.current_amount), 0);
  const totalTarget = goals.reduce((acc, g) => acc + Number(g.target_amount), 0);

  return {
    goals,
    isLoading,
    addGoal,
    addFunds,
    addFundsFromAccount,
    withdrawFunds,
    withdrawFundsToAccount,
    deleteGoal,
    transferFunds,
    totalSaved,
    totalTarget,
    refetch: fetchGoals,
  };
}
