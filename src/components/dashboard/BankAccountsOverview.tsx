import { Wallet, Building2 } from 'lucide-react';
import { BankAccount } from '@/hooks/useBankAccounts';
import { cn } from '@/lib/utils';

interface BankAccountsOverviewProps {
  bankAccounts: BankAccount[];
  transactions: { amount: number; type: string; bank_account_id: string | null }[];
  getComputedBalance: (accountId: string, transactions: { amount: number; type: string; bank_account_id: string | null }[]) => number;
  isLoading: boolean;
}

export function BankAccountsOverview({ 
  bankAccounts, 
  transactions, 
  getComputedBalance,
  isLoading 
}: BankAccountsOverviewProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const totalBalance = bankAccounts.reduce(
    (sum, acc) => sum + getComputedBalance(acc.id, transactions), 
    0
  );

  if (isLoading) {
    return (
      <div className="stat-card animate-fade-in">
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary/10">
            <Wallet className="w-6 h-6 text-primary" />
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-4 bg-muted/50 rounded animate-pulse w-24" />
          <div className="h-6 bg-muted/50 rounded animate-pulse w-32" />
        </div>
      </div>
    );
  }

  if (bankAccounts.length === 0) {
    return (
      <div className="stat-card animate-fade-in">
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary/10 text-primary">
            <Wallet className="w-6 h-6" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-1">Current Balance</p>
        <p className="text-2xl font-bold text-foreground">{formatCurrency(0)}</p>
        <p className="text-xs text-muted-foreground mt-1">No bank accounts added</p>
      </div>
    );
  }

  return (
    <div className="stat-card animate-fade-in">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary/10 text-primary">
          <Wallet className="w-6 h-6" />
        </div>
      </div>
      
      {/* Total Balance */}
      <p className="text-sm text-muted-foreground mb-1">Total Balance</p>
      <p className={cn(
        "text-2xl font-bold",
        totalBalance >= 0 ? "text-foreground" : "text-expense"
      )}>
        {formatCurrency(totalBalance)}
      </p>
      
      {/* Individual Accounts */}
      {bankAccounts.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border space-y-2">
          {bankAccounts.map((account) => {
            const computedBalance = getComputedBalance(account.id, transactions);
            return (
              <div key={account.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground truncate max-w-[120px]">
                    {account.name}
                  </span>
                  {account.is_salary_account && (
                    <span className="text-[10px] px-1.5 py-0.5 bg-income/10 text-income rounded">
                      Salary
                    </span>
                  )}
                </div>
                <span className={cn(
                  "font-medium",
                  computedBalance >= 0 ? "text-foreground" : "text-expense"
                )}>
                  {formatCurrency(computedBalance)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
