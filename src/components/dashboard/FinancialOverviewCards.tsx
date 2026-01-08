import { Wallet, HandCoins, CreditCard, TrendingUp, TrendingDown, PiggyBank } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FinancialOverviewCardsProps {
  totalBankBalance: number;
  totalCreditOutstanding: number;
  totalDebtRemaining: number;
  totalCreditLimit: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  isLoading?: boolean;
}

export function FinancialOverviewCards({
  totalBankBalance,
  totalCreditOutstanding,
  totalDebtRemaining,
  totalCreditLimit,
  monthlyIncome,
  monthlyExpenses,
  isLoading = false,
}: FinancialOverviewCardsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // In-Hand Balance = Bank Balance - Credit Card Dues - Active Debts
  const inHandBalance = totalBankBalance - totalCreditOutstanding - totalDebtRemaining;
  
  // Available credit
  const availableCredit = totalCreditLimit - totalCreditOutstanding;
  
  // Monthly savings
  const monthlySavings = monthlyIncome - monthlyExpenses;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="stat-card animate-fade-in">
            <div className="h-12 w-12 rounded-xl bg-muted/50 animate-pulse mb-4" />
            <div className="h-4 w-20 bg-muted/50 rounded animate-pulse mb-2" />
            <div className="h-6 w-24 bg-muted/50 rounded animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {/* Total Bank Balance */}
      <div className="stat-card animate-fade-in">
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary/10 text-primary">
            <Wallet className="w-6 h-6" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-1">Bank Balance</p>
        <p className={cn(
          "text-2xl font-bold",
          totalBankBalance >= 0 ? "text-foreground" : "text-expense"
        )}>
          {formatCurrency(totalBankBalance)}
        </p>
        <p className="text-xs text-muted-foreground mt-1">Total in accounts</p>
      </div>

      {/* In-Hand Balance */}
      <div className="stat-card animate-fade-in">
        <div className="flex items-start justify-between mb-4">
          <div className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center",
            inHandBalance >= 0 ? "bg-savings/10 text-savings" : "bg-expense/10 text-expense"
          )}>
            <HandCoins className="w-6 h-6" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-1">In-Hand Balance</p>
        <p className={cn(
          "text-2xl font-bold",
          inHandBalance >= 0 ? "text-savings" : "text-expense"
        )}>
          {formatCurrency(inHandBalance)}
        </p>
        <p className="text-xs text-muted-foreground mt-1">Net available money</p>
      </div>

      {/* Credit Used */}
      <div className="stat-card animate-fade-in">
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-expense/10 text-expense">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-1">Credit Used</p>
        <p className="text-2xl font-bold text-expense">
          {formatCurrency(totalCreditOutstanding)}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {formatCurrency(availableCredit)} available
        </p>
      </div>

      {/* Monthly Income */}
      <div className="stat-card animate-fade-in">
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-income/10 text-income">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-1">Monthly Income</p>
        <p className="text-2xl font-bold text-income">
          {formatCurrency(monthlyIncome)}
        </p>
        <p className="text-xs text-muted-foreground mt-1">This month</p>
      </div>

      {/* Monthly Expenses */}
      <div className="stat-card animate-fade-in">
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-expense/10 text-expense">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-1">Monthly Expenses</p>
        <p className="text-2xl font-bold text-expense">
          {formatCurrency(monthlyExpenses)}
        </p>
        <p className="text-xs text-muted-foreground mt-1">This month</p>
      </div>

      {/* Monthly Savings */}
      <div className="stat-card animate-fade-in">
        <div className="flex items-start justify-between mb-4">
          <div className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center",
            monthlySavings >= 0 ? "bg-savings/10 text-savings" : "bg-expense/10 text-expense"
          )}>
            <PiggyBank className="w-6 h-6" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-1">Monthly Savings</p>
        <p className={cn(
          "text-2xl font-bold",
          monthlySavings >= 0 ? "text-savings" : "text-expense"
        )}>
          {monthlySavings >= 0 ? '+' : ''}{formatCurrency(monthlySavings)}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {monthlySavings >= 0 ? "You're saving!" : "Overspending"}
        </p>
      </div>
    </div>
  );
}
