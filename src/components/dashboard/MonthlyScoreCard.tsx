import { Trophy, TrendingUp, TrendingDown, Calendar, Lock, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { MonthlySummary } from '@/hooks/useMonthlySummaries';
import { Button } from '@/components/ui/button';

interface MonthlyScoreCardProps {
  currentScore: number;
  averageScore: number;
  scoreHistory: MonthlySummary[];
  isCurrentMonthLocked: boolean;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export function MonthlyScoreCard({
  currentScore,
  averageScore,
  scoreHistory,
  isCurrentMonthLocked,
}: MonthlyScoreCardProps) {
  const [showHistory, setShowHistory] = useState(false);

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-income';
    if (score >= 75) return 'text-primary';
    if (score >= 60) return 'text-savings';
    if (score >= 40) return 'text-warning';
    return 'text-expense';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 75) return 'Great';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Work';
  };

  const getScoreBg = (score: number) => {
    if (score >= 90) return 'bg-income/10';
    if (score >= 75) return 'bg-primary/10';
    if (score >= 60) return 'bg-savings/10';
    if (score >= 40) return 'bg-warning/10';
    return 'bg-expense/10';
  };

  const trend = scoreHistory.length >= 2 
    ? scoreHistory[0].score - scoreHistory[1].score 
    : 0;

  return (
    <div className="bg-card rounded-xl border border-border p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Monthly Score</h3>
        </div>
        {!isCurrentMonthLocked && (
          <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
            In Progress
          </span>
        )}
      </div>

      {/* Current Score */}
      <div className="flex items-center gap-6">
        <div className={cn(
          'w-24 h-24 rounded-full flex items-center justify-center',
          getScoreBg(currentScore)
        )}>
          <div className="text-center">
            <span className={cn('text-3xl font-bold', getScoreColor(currentScore))}>
              {currentScore}
            </span>
            <p className="text-xs text-muted-foreground">/100</p>
          </div>
        </div>
        <div className="flex-1">
          <p className={cn('text-lg font-medium', getScoreColor(currentScore))}>
            {getScoreLabel(currentScore)}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            This month's performance
          </p>
          {trend !== 0 && (
            <div className={cn(
              'flex items-center gap-1 text-sm mt-2',
              trend > 0 ? 'text-income' : 'text-expense'
            )}>
              {trend > 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              <span>{Math.abs(trend)} points {trend > 0 ? 'up' : 'down'} from last month</span>
            </div>
          )}
        </div>
      </div>

      {/* Average Score */}
      {averageScore > 0 && (
        <div className="flex items-center justify-between py-3 border-t border-border">
          <span className="text-sm text-muted-foreground">Overall Average</span>
          <span className={cn('font-semibold', getScoreColor(averageScore))}>
            {averageScore}/100
          </span>
        </div>
      )}

      {/* Score History Toggle */}
      {scoreHistory.length > 0 && (
        <div className="border-t border-border pt-3">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between"
            onClick={() => setShowHistory(!showHistory)}
          >
            <span className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="w-4 h-4" />
              Past Months
            </span>
            {showHistory ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </Button>

          {showHistory && (
            <div className="mt-3 space-y-2">
              {scoreHistory.map((summary) => (
                <div
                  key={summary.id}
                  className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-2">
                    {summary.is_locked && (
                      <Lock className="w-3 h-3 text-muted-foreground" />
                    )}
                    <span className="text-sm">
                      {MONTH_NAMES[summary.month - 1]} {summary.year}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">
                      Saved: ${summary.savings_amount.toLocaleString()}
                    </span>
                    <span className={cn(
                      'font-semibold text-sm',
                      getScoreColor(summary.score)
                    )}>
                      {summary.score}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Score Guide */}
      <div className="text-xs text-muted-foreground border-t border-border pt-3">
        <p className="font-medium mb-1">How your score is calculated:</p>
        <ul className="space-y-0.5">
          <li>• Based on savings % of salary (30%+ = 90-100)</li>
          <li>• Penalties for high credit usage (&gt;70%)</li>
        </ul>
      </div>
    </div>
  );
}
