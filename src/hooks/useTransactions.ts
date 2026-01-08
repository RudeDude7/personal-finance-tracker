import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  description: string | null;
  date: string;
  category_id: string | null;
  bank_account_id: string | null;
  credit_card_id: string | null;
  created_at: string;
}

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchTransactions = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(500);

      if (error) throw error;
      
      setTransactions(data as Transaction[]);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast({
        title: "Error",
        description: "Failed to load transactions.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [user]);

  const addTransaction = async (transaction: {
    amount: number;
    type: 'income' | 'expense';
    description: string;
    date: string;
    category_id?: string | null;
    bank_account_id?: string | null;
    credit_card_id?: string | null;
  }) => {
    if (!user) return;

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        amount: transaction.amount,
        type: transaction.type,
        description: transaction.description || null,
        date: transaction.date,
        category_id: transaction.category_id || null,
        bank_account_id: transaction.bank_account_id || null,
        credit_card_id: transaction.credit_card_id || null,
      })
      .select()
      .single();

    if (error) throw error;

    setTransactions(prev => [data as Transaction, ...prev]);
  };

  const updateTransaction = async (id: string, data: {
    amount: number;
    type: 'income' | 'expense';
    description: string | null;
    date: string;
    category_id: string | null;
    bank_account_id: string | null;
    credit_card_id: string | null;
  }) => {
    const { error } = await supabase
      .from('transactions')
      .update({
        amount: data.amount,
        type: data.type,
        description: data.description,
        date: data.date,
        category_id: data.category_id,
        bank_account_id: data.bank_account_id,
        credit_card_id: data.credit_card_id,
      })
      .eq('id', id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update transaction.",
        variant: "destructive",
      });
      throw error;
    }

    setTransactions(prev => prev.map(t => 
      t.id === id ? { ...t, ...data } : t
    ));
  };

  const deleteTransaction = async (id: string) => {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete transaction.",
        variant: "destructive",
      });
      return;
    }

    setTransactions(prev => prev.filter(t => t.id !== id));
    toast({
      title: "Deleted",
      description: "Transaction removed.",
    });
  };

  // Calculate totals
  const totals = transactions.reduce(
    (acc, t) => {
      if (t.type === 'income') {
        acc.income += Number(t.amount);
      } else {
        acc.expenses += Number(t.amount);
      }
      return acc;
    },
    { income: 0, expenses: 0 }
  );

  const balance = totals.income - totals.expenses;

  // Get this month's totals
  const now = new Date();
  const thisMonth = transactions.filter(t => {
    // Parse date as local time to avoid timezone issues
    const tDate = new Date(t.date + 'T00:00:00');
    return tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
  });

  const monthlyTotals = thisMonth.reduce(
    (acc, t) => {
      // Income only counts if it's from bank accounts (real incoming funds)
      if (t.type === 'income' && t.bank_account_id) {
        acc.income += Number(t.amount);
      } else if (t.type === 'expense') {
        // All expenses count (bank + credit card)
        acc.expenses += Number(t.amount);
      }
      return acc;
    },
    { income: 0, expenses: 0 }
  );

  // Separate bank vs credit card expenses for detailed reporting
  const monthlyBankExpenses = thisMonth
    .filter(t => t.type === 'expense' && t.bank_account_id)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const monthlyCreditExpenses = thisMonth
    .filter(t => t.type === 'expense' && t.credit_card_id)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return {
    transactions,
    isLoading,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    totals,
    balance,
    monthlyTotals,
    monthlyBankExpenses,
    monthlyCreditExpenses,
    refetch: fetchTransactions,
  };
}
