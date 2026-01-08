import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface BankAccount {
  id: string;
  user_id: string;
  name: string;
  balance: number;
  is_salary_account: boolean;
  created_at: string;
  updated_at: string;
}

export function useBankAccounts() {
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchBankAccounts = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('bank_accounts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setBankAccounts(data as BankAccount[]);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBankAccounts();
  }, [user]);

  const addBankAccount = async (name: string, balance: number, isSalaryAccount: boolean = false) => {
    if (!user) return;

    try {
      // If this is being set as salary account, unset others first
      if (isSalaryAccount) {
        await supabase
          .from('bank_accounts')
          .update({ is_salary_account: false })
          .eq('user_id', user.id);
      }

      const { error } = await supabase
        .from('bank_accounts')
        .insert({
          user_id: user.id,
          name,
          balance,
          is_salary_account: isSalaryAccount,
        });

      if (error) throw error;
      await fetchBankAccounts();
      toast({ title: 'Bank account added' });
    } catch (error) {
      console.error('Error adding bank account:', error);
      toast({ title: 'Failed to add bank account', variant: 'destructive' });
    }
  };

  const updateBankAccount = async (id: string, updates: Partial<BankAccount>) => {
    if (!user) return;

    try {
      // If setting as salary account, unset others first
      if (updates.is_salary_account) {
        await supabase
          .from('bank_accounts')
          .update({ is_salary_account: false })
          .eq('user_id', user.id);
      }

      const { error } = await supabase
        .from('bank_accounts')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
      await fetchBankAccounts();
      toast({ title: 'Bank account updated' });
    } catch (error) {
      console.error('Error updating bank account:', error);
      toast({ title: 'Failed to update bank account', variant: 'destructive' });
    }
  };

  const deleteBankAccount = async (id: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('bank_accounts')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
      await fetchBankAccounts();
      toast({ title: 'Bank account deleted' });
    } catch (error) {
      console.error('Error deleting bank account:', error);
      toast({ title: 'Failed to delete bank account', variant: 'destructive' });
    }
  };

  const addMultipleBankAccounts = async (accounts: { name: string; balance: number; isSalaryAccount: boolean }[]) => {
    if (!user) return;

    try {
      const accountsToInsert = accounts.map((acc, index) => ({
        user_id: user.id,
        name: acc.name,
        balance: acc.balance,
        is_salary_account: acc.isSalaryAccount,
      }));

      const { error } = await supabase
        .from('bank_accounts')
        .insert(accountsToInsert);

      if (error) throw error;
      await fetchBankAccounts();
    } catch (error) {
      console.error('Error adding bank accounts:', error);
      throw error;
    }
  };

  const totalBalance = bankAccounts.reduce((sum, acc) => sum + Number(acc.balance), 0);

  // Calculate computed balance for each account based on transactions
  const getComputedBalance = (accountId: string, transactions: { amount: number; type: string; bank_account_id: string | null }[]) => {
    const account = bankAccounts.find(a => a.id === accountId);
    if (!account) return 0;
    
    const initialBalance = Number(account.balance);
    const accountTransactions = transactions.filter(t => t.bank_account_id === accountId);
    
    const transactionTotal = accountTransactions.reduce((sum, t) => {
      const amount = Number(t.amount);
      return t.type === 'income' ? sum + amount : sum - amount;
    }, 0);
    
    return initialBalance + transactionTotal;
  };

  // Calculate total computed balance across all accounts
  const getTotalComputedBalance = (transactions: { amount: number; type: string; bank_account_id: string | null }[]) => {
    return bankAccounts.reduce((sum, acc) => sum + getComputedBalance(acc.id, transactions), 0);
  };

  return {
    bankAccounts,
    isLoading,
    addBankAccount,
    updateBankAccount,
    deleteBankAccount,
    addMultipleBankAccounts,
    totalBalance,
    getComputedBalance,
    getTotalComputedBalance,
    refetch: fetchBankAccounts,
  };
}
