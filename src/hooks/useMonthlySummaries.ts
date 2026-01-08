import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface MonthlySummary {
  id: string;
  user_id: string;
  year: number;
  month: number;
  total_income: number;
  total_expenses: number;
  savings_amount: number;
  debt_change: number;
  credit_utilization: number;
  score: number;
  is_locked: boolean;
  monthly_salary: number;
  created_at: string;
  updated_at: string;
}

interface MonthlyData {
  income: number;
  expenses: number;
  debtChange: number;
  creditUtilization: number;
  monthlySalary: number;
}

export function useMonthlySummaries() {
  const { user } = useAuth();
  const [summaries, setSummaries] = useState<MonthlySummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSummaries = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('monthly_summaries')
        .select('*')
        .eq('user_id', user.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false });

      if (error) throw error;
      setSummaries(data || []);
    } catch (error) {
      console.error('Error fetching monthly summaries:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSummaries();
  }, [fetchSummaries]);

  // Calculate score based on savings percentage
  const calculateScore = (
    savingsAmount: number,
    monthlySalary: number,
    creditUtilization: number,
    hasMissedPayments: boolean = false
  ): number => {
    if (monthlySalary <= 0) return 50; // Default score if no salary set

    const savingsPercentage = (savingsAmount / monthlySalary) * 100;
    let baseScore: number;

    // Base score from savings percentage
    if (savingsPercentage >= 30) {
      baseScore = 90 + Math.min(10, (savingsPercentage - 30) / 2);
    } else if (savingsPercentage >= 20) {
      baseScore = 75 + ((savingsPercentage - 20) / 10) * 14;
    } else if (savingsPercentage >= 10) {
      baseScore = 60 + ((savingsPercentage - 10) / 10) * 14;
    } else if (savingsPercentage >= 0) {
      baseScore = 40 + (savingsPercentage / 10) * 19;
    } else {
      // Negative savings
      baseScore = Math.max(10, 40 + savingsPercentage);
    }

    // Apply penalties
    let penalties = 0;

    // High credit utilization penalty (>70%)
    if (creditUtilization > 70) {
      penalties += Math.min(10, (creditUtilization - 70) / 3);
    }

    // Missed payment penalty
    if (hasMissedPayments) {
      penalties += 5;
    }

    return Math.round(Math.max(0, Math.min(100, baseScore - penalties)));
  };

  // Close a month and calculate its summary
  const closeMonth = async (
    year: number,
    month: number,
    data: MonthlyData
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      const savingsAmount = data.income - data.expenses;
      const score = calculateScore(
        savingsAmount,
        data.monthlySalary,
        data.creditUtilization
      );

      const { error } = await supabase
        .from('monthly_summaries')
        .upsert({
          user_id: user.id,
          year,
          month,
          total_income: data.income,
          total_expenses: data.expenses,
          savings_amount: savingsAmount,
          debt_change: data.debtChange,
          credit_utilization: data.creditUtilization,
          score,
          is_locked: true,
          monthly_salary: data.monthlySalary,
        }, {
          onConflict: 'user_id,year,month',
        });

      if (error) throw error;

      toast.success(`${getMonthName(month)} ${year} has been closed`);
      fetchSummaries();
      return true;
    } catch (error) {
      console.error('Error closing month:', error);
      toast.error('Failed to close month');
      return false;
    }
  };

  // Update current month summary (for preview, not locked)
  const updateCurrentMonthSummary = async (
    year: number,
    month: number,
    data: MonthlyData
  ): Promise<void> => {
    if (!user) return;

    // Check if month is already locked
    const existing = summaries.find(s => s.year === year && s.month === month);
    if (existing?.is_locked) return;

    try {
      const savingsAmount = data.income - data.expenses;
      const score = calculateScore(
        savingsAmount,
        data.monthlySalary,
        data.creditUtilization
      );

      await supabase
        .from('monthly_summaries')
        .upsert({
          user_id: user.id,
          year,
          month,
          total_income: data.income,
          total_expenses: data.expenses,
          savings_amount: savingsAmount,
          debt_change: data.debtChange,
          credit_utilization: data.creditUtilization,
          score,
          is_locked: false,
          monthly_salary: data.monthlySalary,
        }, {
          onConflict: 'user_id,year,month',
        });

      fetchSummaries();
    } catch (error) {
      console.error('Error updating current month summary:', error);
    }
  };

  // Check if a specific month is locked
  const isMonthLocked = (year: number, month: number): boolean => {
    const summary = summaries.find(s => s.year === year && s.month === month);
    return summary?.is_locked ?? false;
  };

  // Get summary for a specific month
  const getSummary = (year: number, month: number): MonthlySummary | undefined => {
    return summaries.find(s => s.year === year && s.month === month);
  };

  // Get current month summary
  const getCurrentMonthSummary = (): MonthlySummary | undefined => {
    const now = new Date();
    return getSummary(now.getFullYear(), now.getMonth() + 1);
  };

  // Calculate average score across all closed months
  const getAverageScore = (): number => {
    const lockedSummaries = summaries.filter(s => s.is_locked);
    if (lockedSummaries.length === 0) return 0;
    const total = lockedSummaries.reduce((sum, s) => sum + s.score, 0);
    return Math.round(total / lockedSummaries.length);
  };

  // Get score history (last N months)
  const getScoreHistory = (limit: number = 6): MonthlySummary[] => {
    return summaries.slice(0, limit);
  };

  return {
    summaries,
    isLoading,
    closeMonth,
    updateCurrentMonthSummary,
    isMonthLocked,
    getSummary,
    getCurrentMonthSummary,
    getAverageScore,
    getScoreHistory,
    calculateScore,
    refetch: fetchSummaries,
  };
}

function getMonthName(month: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[month - 1] || '';
}
