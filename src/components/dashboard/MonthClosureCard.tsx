import { Lock, Calendar, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface MonthClosureCardProps {
  currentMonth: string;
  canClose: boolean;
  onClose: () => Promise<void>;
  isLoading?: boolean;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function MonthClosureCard({
  currentMonth,
  canClose,
  onClose,
  isLoading,
}: MonthClosureCardProps) {
  const now = new Date();
  const currentMonthName = MONTH_NAMES[now.getMonth()];
  const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = lastDayOfMonth - now.getDate();

  // Only show if we're in the last 3 days of the month
  if (daysRemaining > 3 && canClose) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
          {canClose ? (
            <Calendar className="w-5 h-5 text-primary" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-income" />
          )}
        </div>
        <div className="flex-1">
          {canClose ? (
            <>
              <p className="font-medium text-foreground">
                {daysRemaining <= 0 ? `Close ${currentMonthName}` : `${daysRemaining} days left in ${currentMonthName}`}
              </p>
              <p className="text-xs text-muted-foreground">
                {daysRemaining <= 0 
                  ? "Month has ended. Close it to lock your financial data."
                  : "You can close the month early if all transactions are recorded."
                }
              </p>
            </>
          ) : (
            <>
              <p className="font-medium text-foreground">
                {currentMonth} is closed
              </p>
              <p className="text-xs text-muted-foreground">
                Past transactions are locked for accuracy
              </p>
            </>
          )}
        </div>
        {canClose && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="outline" disabled={isLoading}>
                <Lock className="w-3.5 h-3.5 mr-1.5" />
                Close Month
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Close {currentMonthName}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will lock all transactions for {currentMonthName}. You won't be able to edit 
                  past transactions after closing. Your monthly score will be finalized.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={onClose}>
                  Yes, Close Month
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
