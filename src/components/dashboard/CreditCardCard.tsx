import { CreditCard as CreditCardIcon, Trash2, AlertTriangle, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { PayCreditCardDialog } from './PayCreditCardDialog';
import { CreditCard } from '@/hooks/useCreditCards';
import { BankAccount } from '@/hooks/useBankAccounts';

interface CreditCardCardProps {
  card: CreditCard;
  bankAccounts: BankAccount[];
  getAvailableBalance: (accountId: string) => number;
  onPayBill: (cardId: string, amount: number, bankAccountId: string, cardName: string) => Promise<void>;
  onDelete: (id: string) => void;
}

export function CreditCardCard({
  card,
  bankAccounts,
  getAvailableBalance,
  onPayBill,
  onDelete,
}: CreditCardCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const usagePercent = card.credit_limit > 0 
    ? Math.min(100, (card.outstanding_balance / card.credit_limit) * 100)
    : 0;
  
  const availableCredit = card.credit_limit - card.outstanding_balance;
  
  // Check if due date is approaching (within 5 days)
  const today = new Date();
  const currentDay = today.getDate();
  const dueDay = card.due_day;
  let daysUntilDue: number;
  
  if (dueDay >= currentDay) {
    daysUntilDue = dueDay - currentDay;
  } else {
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    daysUntilDue = (daysInMonth - currentDay) + dueDay;
  }
  
  const isDueSoon = daysUntilDue <= 5 && card.outstanding_balance > 0;
  const isHighUsage = usagePercent >= 80;

  return (
    <div className={`bg-card rounded-xl border p-5 space-y-4 transition-all hover:shadow-md ${
      isDueSoon ? 'border-warning/50 bg-warning/5' : 'border-border'
    }`}>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            isDueSoon ? 'bg-warning/20' : 'bg-primary/10'
          }`}>
            <CreditCardIcon className={`w-5 h-5 ${isDueSoon ? 'text-warning' : 'text-primary'}`} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{card.name}</h3>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="w-3 h-3" />
              Due: {card.due_day}{getDaySuffix(card.due_day)} of month
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(card.id)}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Due Soon Warning */}
      {isDueSoon && (
        <div className="flex items-center gap-2 text-sm text-warning bg-warning/10 px-3 py-2 rounded-lg">
          <AlertTriangle className="w-4 h-4" />
          <span>Payment due in {daysUntilDue} day{daysUntilDue !== 1 ? 's' : ''}</span>
        </div>
      )}

      {/* Balance Info */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Outstanding</span>
          <span className={`font-semibold ${card.outstanding_balance > 0 ? 'text-expense' : 'text-foreground'}`}>
            {formatCurrency(card.outstanding_balance)}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Credit Limit</span>
          <span className="text-foreground">{formatCurrency(card.credit_limit)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Available</span>
          <span className="text-income">{formatCurrency(availableCredit)}</span>
        </div>
      </div>

      {/* Usage Progress */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Credit Usage</span>
          <span className={isHighUsage ? 'text-warning' : ''}>{usagePercent.toFixed(0)}%</span>
        </div>
        <Progress 
          value={usagePercent} 
          className={`h-2 ${isHighUsage ? '[&>div]:bg-warning' : '[&>div]:bg-primary'}`}
        />
      </div>

      {/* Pay Button */}
      {card.outstanding_balance > 0 && (
        <PayCreditCardDialog
          card={card}
          bankAccounts={bankAccounts}
          getAvailableBalance={getAvailableBalance}
          onPay={onPayBill}
        />
      )}
    </div>
  );
}

function getDaySuffix(day: number): string {
  if (day >= 11 && day <= 13) return 'th';
  switch (day % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
}
