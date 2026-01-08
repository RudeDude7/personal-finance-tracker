import { useMemo } from 'react';
import { format, startOfMonth, endOfMonth, subMonths, parseISO } from 'date-fns';
import { TrendingUp, Award, Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  description: string | null;
  date: string;
  category_id: string | null;
}

interface FinancialScoreCardProps {
  transactions: Transaction[];
}

interface MonthScore {
  month: string;
  monthLabel: string;
  income: number;
  expenses: number;
  savings: number;
  savingsPercentage: number;
  score: number;
}

function calculateScore(savingsPercentage: number): number {
  if (savingsPercentage >= 30) {
    // 30%+ → 90-100 (linear scale from 90 at 30% to 100 at 50%+)
    const bonus = Math.min((savingsPercentage - 30) / 20 * 10, 10);
    return Math.round(90 + bonus);
  } else if (savingsPercentage >= 20) {
    // 20-29% → 75-89
    return Math.round(75 + (savingsPercentage - 20) / 10 * 14);
  } else if (savingsPercentage >= 10) {
    // 10-19% → 60-74
    return Math.round(60 + (savingsPercentage - 10) / 10 * 14);
  } else if (savingsPercentage >= 0) {
    // 0-9% → 40-59
    return Math.round(40 + savingsPercentage / 10 * 19);
  } else {
    // Negative → 0-39 (linear scale from 39 at 0% to 0 at -50%+)
    const penalty = Math.min(Math.abs(savingsPercentage) / 50 * 39, 39);
    return Math.round(39 - penalty);
  }
}

function getScoreColor(score: number): string {
  if (score >= 90) return 'text-income';
  if (score >= 75) return 'text-savings';
  if (score >= 60) return 'text-primary';
  if (score >= 40) return 'text-warning';
  return 'text-expense';
}

function getScoreLabel(score: number): string {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Great';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Fair';
  return 'Needs Improvement';
}

function getProgressColor(score: number): string {
  if (score >= 90) return 'bg-income';
  if (score >= 75) return 'bg-savings';
  if (score >= 60) return 'bg-primary';
  if (score >= 40) return 'bg-warning';
  return 'bg-expense';
}

export function FinancialScoreCard({ transactions }: FinancialScoreCardProps) {
  const monthlyScores = useMemo(() => {
    const now = new Date();
    const scores: MonthScore[] = [];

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

      const income = monthTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const expenses = monthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const savings = income - expenses;
      const savingsPercentage = income > 0 ? (savings / income) * 100 : (savings >= 0 ? 0 : -100);
      const score = calculateScore(savingsPercentage);

      scores.push({
        month: monthKey,
        monthLabel,
        income,
        expenses,
        savings,
        savingsPercentage,
        score,
      });
    }

    return scores;
  }, [transactions]);

  const currentMonthScore = monthlyScores[0];
  const averageScore = monthlyScores.length > 0
    ? Math.round(monthlyScores.reduce((sum, m) => sum + m.score, 0) / monthlyScores.length)
    : 0;

  return (
    <div className="space-y-6">
      {/* Current Month & Average Score */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Award className="w-4 h-4" />
              This Month's Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-3">
              <p className={cn("text-4xl font-bold", getScoreColor(currentMonthScore.score))}>
                {currentMonthScore.score}
              </p>
              <span className="text-muted-foreground text-lg mb-1">/100</span>
            </div>
            <div className="mt-3">
              <Progress 
                value={currentMonthScore.score} 
                className="h-2"
                style={{ 
                  '--progress-background': `hsl(var(--${currentMonthScore.score >= 90 ? 'income' : currentMonthScore.score >= 75 ? 'savings' : currentMonthScore.score >= 60 ? 'primary' : currentMonthScore.score >= 40 ? 'warning' : 'expense'}))` 
                } as React.CSSProperties}
              />
            </div>
            <p className={cn("text-sm font-medium mt-2", getScoreColor(currentMonthScore.score))}>
              {getScoreLabel(currentMonthScore.score)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {currentMonthScore.savingsPercentage >= 0 ? '+' : ''}{currentMonthScore.savingsPercentage.toFixed(1)}% savings rate
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-savings/10 to-savings/5 border-savings/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Target className="w-4 h-4" />
              Average Score (6 months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-3">
              <p className={cn("text-4xl font-bold", getScoreColor(averageScore))}>
                {averageScore}
              </p>
              <span className="text-muted-foreground text-lg mb-1">/100</span>
            </div>
            <div className="mt-3">
              <Progress 
                value={averageScore} 
                className="h-2"
              />
            </div>
            <p className={cn("text-sm font-medium mt-2", getScoreColor(averageScore))}>
              {getScoreLabel(averageScore)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Based on {monthlyScores.length} months
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Month-wise Score History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Score History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {monthlyScores.map((month, index) => (
              <div 
                key={month.month}
                className={cn(
                  "p-4 rounded-lg border transition-colors",
                  index === 0 ? "bg-secondary/50 border-border" : "bg-secondary/20 border-transparent"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-foreground">{month.monthLabel}</h4>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-xl font-bold",
                      getScoreColor(month.score)
                    )}>
                      {month.score}
                    </span>
                    <span className="text-sm text-muted-foreground">/100</span>
                  </div>
                </div>
                
                <div className="mb-2">
                  <Progress 
                    value={month.score} 
                    className="h-2"
                  />
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className={cn(
                    "font-medium px-2 py-0.5 rounded-full text-xs",
                    month.score >= 75 ? "bg-income/10 text-income" : 
                    month.score >= 60 ? "bg-primary/10 text-primary" :
                    month.score >= 40 ? "bg-warning/10 text-warning" :
                    "bg-expense/10 text-expense"
                  )}>
                    {getScoreLabel(month.score)}
                  </span>
                  <span className="text-muted-foreground">
                    Savings rate: {month.savingsPercentage >= 0 ? '+' : ''}{month.savingsPercentage.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
