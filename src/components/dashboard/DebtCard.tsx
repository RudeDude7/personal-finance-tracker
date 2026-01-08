import { CreditCard, MoreHorizontal, Trash2, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Debt } from '@/hooks/useDebts';

interface DebtCardProps {
  debt: Debt;
  onMakePayment: (id: string, amount: number) => void;
  onDelete: (id: string) => void;
}

export function DebtCard({ debt, onMakePayment, onDelete }: DebtCardProps) {
  const remaining = debt.total_amount - debt.paid_amount;
  const progress = (debt.paid_amount / debt.total_amount) * 100;
  const isPaidOff = remaining <= 0;

  const handleQuickPayment = (amount: number) => {
    const paymentAmount = Math.min(amount, remaining);
    if (paymentAmount > 0) {
      onMakePayment(debt.id, paymentAmount);
    }
  };

  return (
    <div className={cn(
      'stat-card animate-slide-up',
      isPaidOff && 'border-income/50'
    )}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center',
            isPaidOff ? 'bg-income/10 text-income' : 'bg-expense/10 text-expense'
          )}>
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{debt.name}</h3>
            {debt.monthly_target && (
              <p className="text-xs text-muted-foreground">
                Target: ${debt.monthly_target.toLocaleString('en-US', { minimumFractionDigits: 2 })}/mo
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
              onClick={() => handleQuickPayment(50)}
              disabled={isPaidOff}
            >
              <DollarSign className="mr-2 h-4 w-4 text-income" />
              Pay $50
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => handleQuickPayment(100)}
              disabled={isPaidOff}
            >
              <DollarSign className="mr-2 h-4 w-4 text-income" />
              Pay $100
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => handleQuickPayment(500)}
              disabled={isPaidOff}
            >
              <DollarSign className="mr-2 h-4 w-4 text-income" />
              Pay $500
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => onDelete(debt.id)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Debt
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Paid off</span>
          <span className="font-medium text-foreground">{progress.toFixed(0)}%</span>
        </div>
        
        <div className="progress-bar">
          <div 
            className={cn(
              'progress-bar-fill',
              isPaidOff ? 'bg-income' : 'bg-primary'
            )}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-foreground font-medium">
            ${debt.paid_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} paid
          </span>
          <span className="text-muted-foreground">
            of ${debt.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </span>
        </div>

        {!isPaidOff && (
          <p className="text-xs text-expense">
            ${remaining.toLocaleString('en-US', { minimumFractionDigits: 2 })} remaining
          </p>
        )}
        {isPaidOff && (
          <p className="text-xs text-income font-medium">
            Debt paid off! 🎉
          </p>
        )}
      </div>
    </div>
  );
}
