import { CreditCard, Target, Clock, TrendingUp, Calendar, AlertTriangle, Flame, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StreakDetailsDialog } from './StreakDetailsDialog';

interface CreditCardData {
  id: string;
  name: string;
  outstanding_balance: number;
  due_day: number;
}

interface GoalData {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
}

interface SmartRemindersProps {
  creditCards: CreditCardData[];
  goals: GoalData[];
  inHandBalance: number;
  monthlyIncome: number;
  currentStreak: number;
  longestStreak: number;
  isMonthEnd: boolean;
  isCurrentMonthLocked: boolean;
}

interface Reminder {
  id: string;
  type: 'credit-card' | 'goal' | 'month-end' | 'low-balance';
  priority: 'high' | 'medium' | 'low';
  icon: React.ReactNode;
  message: string;
  subMessage?: string;
  resolved?: boolean;
}

export function SmartReminders({ 
  creditCards, 
  goals, 
  inHandBalance,
  monthlyIncome,
  currentStreak,
  longestStreak,
  isMonthEnd,
  isCurrentMonthLocked,
}: SmartRemindersProps) {
  const reminders: Reminder[] = [];

  // Credit card reminders (3 days and 1 day before)
  const today = new Date();
  const currentDay = today.getDate();

  creditCards.forEach((card) => {
    if (card.outstanding_balance <= 0) return;

    const dueDay = card.due_day;
    let daysUntilDue: number;

    if (dueDay >= currentDay) {
      daysUntilDue = dueDay - currentDay;
    } else {
      const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
      daysUntilDue = (daysInMonth - currentDay) + dueDay;
    }

    const formattedAmount = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(card.outstanding_balance);

    const dueDate = new Date(today);
    dueDate.setDate(today.getDate() + daysUntilDue);
    const formattedDueDate = dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    if (daysUntilDue === 1) {
      reminders.push({
        id: `cc-${card.id}-1`,
        type: 'credit-card',
        priority: 'high',
        icon: <CreditCard className="w-4 h-4" />,
        message: `${card.name} bill is due tomorrow!`,
        subMessage: `${formattedAmount} due on ${formattedDueDate}`,
      });
    } else if (daysUntilDue <= 3) {
      reminders.push({
        id: `cc-${card.id}-3`,
        type: 'credit-card',
        priority: 'medium',
        icon: <Clock className="w-4 h-4" />,
        message: `${card.name} payment coming up`,
        subMessage: `${formattedAmount} due in ${daysUntilDue} days (${formattedDueDate})`,
      });
    }
  });

  // Month-end review reminder
  if (isMonthEnd && !isCurrentMonthLocked) {
    reminders.push({
      id: 'month-end-review',
      type: 'month-end',
      priority: 'medium',
      icon: <Calendar className="w-4 h-4" />,
      message: "Month is ending soon",
      subMessage: "Review your finances and close the month in the Score tab",
    });
  }

  // Low in-hand balance alert (below 20% of monthly income or negative)
  const lowBalanceThreshold = monthlyIncome > 0 ? monthlyIncome * 0.2 : 500;
  if (inHandBalance < lowBalanceThreshold) {
    const formattedBalance = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(inHandBalance);

    reminders.push({
      id: 'low-balance',
      type: 'low-balance',
      priority: inHandBalance < 0 ? 'high' : 'medium',
      icon: <AlertTriangle className="w-4 h-4" />,
      message: inHandBalance < 0 ? "Your in-hand balance is negative" : "Your in-hand balance is running low",
      subMessage: `Available: ${formattedBalance}. Consider reducing expenses.`,
    });
  }

  // Goal progress reminders
  goals.forEach((goal) => {
    if (!goal.deadline || goal.current_amount >= goal.target_amount) return;

    const deadline = new Date(goal.deadline);
    const now = new Date();
    const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysRemaining <= 0) return;

    const progress = goal.current_amount / goal.target_amount;
    
    // Simple check: if less than 50% done with less than 30 days remaining
    if (progress < 0.5 && daysRemaining <= 30) {
      const remaining = goal.target_amount - goal.current_amount;
      const formattedRemaining = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(remaining);

      reminders.push({
        id: `goal-${goal.id}`,
        type: 'goal',
        priority: 'low',
        icon: <Target className="w-4 h-4" />,
        message: `You're a bit behind on "${goal.name}"`,
        subMessage: `${formattedRemaining} to go — consider adding when you can`,
      });
    }
  });

  // Sort by priority
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  reminders.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return (
    <div className="space-y-3 mb-6">
      {/* Streak Display - Clickable */}
      {currentStreak > 0 && (
        <StreakDetailsDialog currentStreak={currentStreak} longestStreak={longestStreak}>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20 cursor-pointer hover:bg-primary/10 transition-colors">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Flame className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                {currentStreak} day streak! 🔥
              </p>
              <p className="text-xs text-muted-foreground">
                {currentStreak === 1 
                  ? "Great start! Keep it up tomorrow." 
                  : currentStreak < 7 
                    ? "You're building a great habit!" 
                    : currentStreak < 30 
                      ? "Amazing consistency! Keep going!" 
                      : "Incredible dedication! You're a pro!"}
              </p>
            </div>
          </div>
        </StreakDetailsDialog>
      )}

      {/* Reminders */}
      {reminders.slice(0, 3).map((reminder) => (
        <div
          key={reminder.id}
          className={cn(
            'flex items-start gap-3 p-3 rounded-lg border transition-colors',
            reminder.priority === 'high' && 'bg-warning/10 border-warning/30',
            reminder.priority === 'medium' && 'bg-primary/5 border-primary/20',
            reminder.priority === 'low' && 'bg-muted/50 border-border'
          )}
        >
          <div
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
              reminder.priority === 'high' && 'bg-warning/20 text-warning',
              reminder.priority === 'medium' && 'bg-primary/10 text-primary',
              reminder.priority === 'low' && 'bg-muted text-muted-foreground'
            )}
          >
            {reminder.icon}
          </div>
          <div className="flex-1 min-w-0">
            <p
              className={cn(
                'text-sm font-medium',
                reminder.priority === 'high' && 'text-warning',
                reminder.priority === 'medium' && 'text-foreground',
                reminder.priority === 'low' && 'text-muted-foreground'
              )}
            >
              {reminder.message}
            </p>
            {reminder.subMessage && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {reminder.subMessage}
              </p>
            )}
          </div>
          {reminder.priority === 'low' && (
            <TrendingUp className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
          )}
        </div>
      ))}

      {/* All clear message when no reminders */}
      {reminders.length === 0 && currentStreak === 0 && (
        <StreakDetailsDialog currentStreak={currentStreak} longestStreak={longestStreak}>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-savings/10 border border-savings/30 cursor-pointer hover:bg-savings/15 transition-colors">
            <div className="w-8 h-8 rounded-lg bg-savings/20 flex items-center justify-center">
              <Check className="w-4 h-4 text-savings" />
            </div>
            <p className="text-sm text-savings font-medium">
              All caught up! Your finances are looking good.
            </p>
          </div>
        </StreakDetailsDialog>
      )}
    </div>
  );
}
