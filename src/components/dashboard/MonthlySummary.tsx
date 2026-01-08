import { useMemo } from 'react';
import { format, startOfMonth, endOfMonth, subMonths, parseISO } from 'date-fns';
import { TrendingUp, TrendingDown, Wallet, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  description: string | null;
  date: string;
  category_id: string | null;
  bank_account_id: string | null;
  credit_card_id: string | null;
}

interface Category {
  id: string;
  name: string;
  type: string;
  color: string | null;
}

interface MonthlySummaryProps {
  transactions: Transaction[];
  categories: Category[];
}

interface MonthData {
  month: string;
  monthLabel: string;
  income: number;
  expenses: number;
  bankExpenses: number;
  creditExpenses: number;
  savings: number;
  categoryBreakdown: { categoryId: string; categoryName: string; color: string; amount: number }[];
}

export function MonthlySummary({ transactions, categories }: MonthlySummaryProps) {
  const monthlyData = useMemo(() => {
    const now = new Date();
    const months: MonthData[] = [];

    // Generate last 6 months
    for (let i = 0; i < 6; i++) {
      const monthDate = subMonths(now, i);
      const monthStart = startOfMonth(monthDate);
      const monthEnd = endOfMonth(monthDate);
      const monthKey = format(monthDate, 'yyyy-MM');
      const monthLabel = format(monthDate, 'MMMM yyyy');

      const monthTransactions = transactions.filter(t => {
        // Parse date as local time to avoid timezone issues
        const tDate = new Date(t.date + 'T00:00:00');
        return tDate >= monthStart && tDate <= monthEnd;
      });

      // Income only from bank accounts (real incoming funds)
      const income = monthTransactions
        .filter(t => t.type === 'income' && t.bank_account_id)
        .reduce((sum, t) => sum + Number(t.amount), 0);

      // All expenses (bank + credit card)
      const expenses = monthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0);

      // Breakdown by payment method
      const bankExpenses = monthTransactions
        .filter(t => t.type === 'expense' && t.bank_account_id)
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const creditExpenses = monthTransactions
        .filter(t => t.type === 'expense' && t.credit_card_id)
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const savings = income - expenses;

      // Category breakdown for expenses
      const categoryMap = new Map<string, number>();
      monthTransactions
        .filter(t => t.type === 'expense' && t.category_id)
        .forEach(t => {
          const current = categoryMap.get(t.category_id!) || 0;
          categoryMap.set(t.category_id!, current + Number(t.amount));
        });

      const categoryBreakdown = Array.from(categoryMap.entries())
        .map(([categoryId, amount]) => {
          const category = categories.find(c => c.id === categoryId);
          return {
            categoryId,
            categoryName: category?.name || 'Uncategorized',
            color: category?.color || '#6b7280',
            amount,
          };
        })
        .sort((a, b) => b.amount - a.amount);

      months.push({
        month: monthKey,
        monthLabel,
        income,
        expenses,
        bankExpenses,
        creditExpenses,
        savings,
        categoryBreakdown,
      });
    }

    return months;
  }, [transactions, categories]);

  const currentMonth = monthlyData[0];
  const totalSavings = monthlyData.reduce((sum, m) => sum + m.savings, 0);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.abs(amount));
  };

  return (
    <div className="space-y-6">
      {/* Current Month Savings Highlight */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-gradient-to-br from-savings/10 to-savings/5 border-savings/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              This Month's Savings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={cn(
              "text-3xl font-bold",
              currentMonth.savings >= 0 ? "text-savings" : "text-expense"
            )}>
              {currentMonth.savings >= 0 ? '+' : '-'}{formatCurrency(currentMonth.savings)}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {format(new Date(), 'MMMM yyyy')}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Total Savings (6 months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={cn(
              "text-3xl font-bold",
              totalSavings >= 0 ? "text-income" : "text-expense"
            )}>
              {totalSavings >= 0 ? '+' : '-'}{formatCurrency(totalSavings)}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Cumulative savings
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Monthly Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {monthlyData.map((month, index) => (
              <div 
                key={month.month}
                className={cn(
                  "p-4 rounded-lg border transition-colors",
                  index === 0 ? "bg-secondary/50 border-border" : "bg-secondary/20 border-transparent"
                )}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-foreground">{month.monthLabel}</h4>
                  <span className={cn(
                    "text-sm font-medium px-2 py-1 rounded-full",
                    month.savings >= 0 
                      ? "bg-income/10 text-income" 
                      : "bg-expense/10 text-expense"
                  )}>
                    {month.savings >= 0 ? '+' : '-'}{formatCurrency(month.savings)}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-income" />
                    <span className="text-muted-foreground">Income:</span>
                    <span className="font-medium text-income">{formatCurrency(month.income)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-expense" />
                    <span className="text-muted-foreground">Expenses:</span>
                    <span className="font-medium text-expense">{formatCurrency(month.expenses)}</span>
                  </div>
                </div>

                {/* Expense by payment method */}
                {(month.bankExpenses > 0 || month.creditExpenses > 0) && (
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {month.bankExpenses > 0 && (
                      <span>Bank: {formatCurrency(month.bankExpenses)}</span>
                    )}
                    {month.creditExpenses > 0 && (
                      <span>Credit: {formatCurrency(month.creditExpenses)}</span>
                    )}
                  </div>
                )}

                {/* Category breakdown */}
                {month.categoryBreakdown.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-border/50">
                    <p className="text-xs text-muted-foreground mb-2">Expense breakdown:</p>
                    <div className="flex flex-wrap gap-2">
                      {month.categoryBreakdown.slice(0, 4).map(cat => (
                        <span 
                          key={cat.categoryId}
                          className="text-xs px-2 py-1 rounded-full bg-muted"
                          style={{ borderLeft: `3px solid ${cat.color}` }}
                        >
                          {cat.categoryName}: {formatCurrency(cat.amount)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
