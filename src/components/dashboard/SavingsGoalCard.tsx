import { Target, MoreHorizontal, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TransferFundsDialog } from './TransferFundsDialog';
import { AddFundsToGoalDialog } from './AddFundsToGoalDialog';
import { WithdrawFromGoalDialog } from './WithdrawFromGoalDialog';

interface SavingsGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
}

interface BankAccount {
  id: string;
  name: string;
  balance: number;
}

interface SavingsGoalCardProps {
  goal: SavingsGoal;
  allGoals: SavingsGoal[];
  bankAccounts: BankAccount[];
  getAvailableBalance: (accountId: string) => number;
  onAddFundsFromAccount: (goalId: string, amount: number, bankAccountId: string) => Promise<void>;
  onWithdrawToAccount: (goalId: string, amount: number, bankAccountId: string) => Promise<void>;
  onDelete: (id: string) => void;
  onTransfer: (fromId: string, toId: string, amount: number) => Promise<void>;
}

export function SavingsGoalCard({ 
  goal, 
  allGoals, 
  bankAccounts,
  getAvailableBalance,
  onAddFundsFromAccount,
  onWithdrawToAccount, 
  onDelete, 
  onTransfer 
}: SavingsGoalCardProps) {
  const progress = Math.min((goal.current_amount / goal.target_amount) * 100, 100);
  const remaining = goal.target_amount - goal.current_amount;
  const isComplete = progress >= 100;
  const hasExcess = goal.current_amount > goal.target_amount;

  return (
    <div className={cn(
      'stat-card animate-slide-up',
      isComplete && 'border-income/50'
    )}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center',
            isComplete ? 'bg-income/10 text-income' : 'bg-savings/10 text-savings'
          )}>
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{goal.name}</h3>
            {goal.deadline && (
              <p className="text-xs text-muted-foreground">
                Due: {new Date(goal.deadline).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem 
              onClick={() => onDelete(goal.id)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Goal
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium text-foreground">{progress.toFixed(0)}%</span>
        </div>
        
        <div className="progress-bar">
          <div 
            className={cn(
              'progress-bar-fill',
              isComplete ? 'bg-income' : 'bg-savings'
            )}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-foreground font-medium">
            ${goal.current_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-muted-foreground">
            of ${goal.target_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </span>
        </div>

        {!isComplete && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              ${remaining.toLocaleString('en-US', { minimumFractionDigits: 2 })} to go
            </p>
            <div className="flex gap-2">
              <AddFundsToGoalDialog
                goalId={goal.id}
                goalName={goal.name}
                bankAccounts={bankAccounts}
                getAvailableBalance={getAvailableBalance}
                onAddFunds={onAddFundsFromAccount}
              />
              {goal.current_amount > 0 && (
                <WithdrawFromGoalDialog
                  goalId={goal.id}
                  goalName={goal.name}
                  currentAmount={goal.current_amount}
                  bankAccounts={bankAccounts}
                  onWithdraw={onWithdrawToAccount}
                />
              )}
            </div>
          </div>
        )}
        {isComplete && (
          <div className="space-y-2">
            <p className="text-xs text-income font-medium">
              Goal achieved! 🎉
            </p>
            <div className="flex gap-2">
              {hasExcess && allGoals.length > 1 && (
                <TransferFundsDialog
                  sourceGoal={goal}
                  allGoals={allGoals}
                  onTransfer={onTransfer}
                />
              )}
              {goal.current_amount > 0 && (
                <WithdrawFromGoalDialog
                  goalId={goal.id}
                  goalName={goal.name}
                  currentAmount={goal.current_amount}
                  bankAccounts={bankAccounts}
                  onWithdraw={onWithdrawToAccount}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
