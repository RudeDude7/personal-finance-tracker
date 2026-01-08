import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface Debt {
  id: string;
  user_id: string;
  name: string;
  total_amount: number;
  paid_amount: number;
  monthly_target: number | null;
  created_at: string;
  updated_at: string;
}

export function useDebts() {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchDebts = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDebts(data as Debt[]);
    } catch (error) {
      console.error('Error fetching debts:', error);
      toast({
        title: "Error",
        description: "Failed to load debts.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDebts();
  }, [user]);

  const addDebt = async (debt: {
    name: string;
    total_amount: number;
    monthly_target: number | null;
  }) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('debts')
        .insert({
          user_id: user.id,
          name: debt.name,
          total_amount: debt.total_amount,
          paid_amount: 0,
          monthly_target: debt.monthly_target,
        })
        .select()
        .single();

      if (error) throw error;
      setDebts(prev => [data as Debt, ...prev]);
      toast({ title: 'Debt added' });
    } catch (error) {
      console.error('Error adding debt:', error);
      toast({ title: 'Failed to add debt', variant: 'destructive' });
      throw error;
    }
  };

  const makePayment = async (id: string, amount: number) => {
    const debt = debts.find(d => d.id === id);
    if (!debt) return;

    const newPaidAmount = Math.min(debt.paid_amount + amount, debt.total_amount);

    try {
      const { error } = await supabase
        .from('debts')
        .update({ paid_amount: newPaidAmount })
        .eq('id', id);

      if (error) throw error;

      setDebts(prev =>
        prev.map(d => d.id === id ? { ...d, paid_amount: newPaidAmount } : d)
      );

      toast({
        title: 'Payment recorded',
        description: `$${amount.toFixed(2)} paid toward "${debt.name}".`,
      });
    } catch (error) {
      console.error('Error making payment:', error);
      toast({ title: 'Failed to record payment', variant: 'destructive' });
    }
  };

  const updateDebt = async (id: string, updates: Partial<Debt>) => {
    try {
      const { error } = await supabase
        .from('debts')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setDebts(prev =>
        prev.map(d => d.id === id ? { ...d, ...updates } : d)
      );

      toast({ title: 'Debt updated' });
    } catch (error) {
      console.error('Error updating debt:', error);
      toast({ title: 'Failed to update debt', variant: 'destructive' });
    }
  };

  const deleteDebt = async (id: string) => {
    try {
      const { error } = await supabase
        .from('debts')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setDebts(prev => prev.filter(d => d.id !== id));
      toast({ title: 'Debt deleted' });
    } catch (error) {
      console.error('Error deleting debt:', error);
      toast({ title: 'Failed to delete debt', variant: 'destructive' });
    }
  };

  const totalDebt = debts.reduce((sum, d) => sum + Number(d.total_amount), 0);
  const totalPaid = debts.reduce((sum, d) => sum + Number(d.paid_amount), 0);
  const totalRemaining = totalDebt - totalPaid;

  return {
    debts,
    isLoading,
    addDebt,
    makePayment,
    updateDebt,
    deleteDebt,
    totalDebt,
    totalPaid,
    totalRemaining,
    refetch: fetchDebts,
  };
}
