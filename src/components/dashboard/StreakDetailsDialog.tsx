import { useState } from 'react';
import { Flame, Calendar, Award, TrendingUp } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { cn } from '@/lib/utils';

interface StreakDetailsDialogProps {
  currentStreak: number;
  longestStreak: number;
  children: React.ReactNode;
}

export function StreakDetailsDialog({ 
  currentStreak, 
  longestStreak, 
  children 
}: StreakDetailsDialogProps) {
  const [open, setOpen] = useState(false);

  // Generate last 7 days activity data (simulated based on streak)
  const getLast7DaysData = () => {
    const days = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
      
      // If i is less than currentStreak, user was active
      const isActive = i < currentStreak;
      
      days.push({
        day: dayName,
        active: isActive ? 1 : 0,
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      });
    }
    
    return days;
  };

  const activityData = getLast7DaysData();
  const activeDays = activityData.filter(d => d.active).length;

  const getStreakMessage = () => {
    if (currentStreak === 0) return "Start your streak today!";
    if (currentStreak === 1) return "Great start! Keep it going!";
    if (currentStreak < 7) return "You're building momentum!";
    if (currentStreak < 14) return "One week strong! Amazing!";
    if (currentStreak < 30) return "Incredible consistency!";
    return "You're a financial pro! 🏆";
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-primary" />
            Your Activity Streak
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Streak Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 rounded-xl bg-primary/10 border border-primary/20">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Flame className="w-5 h-5 text-primary" />
                <span className="text-3xl font-bold text-primary">{currentStreak}</span>
              </div>
              <p className="text-xs text-muted-foreground">Current Streak</p>
            </div>
            <div className="text-center p-4 rounded-xl bg-savings/10 border border-savings/20">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Award className="w-5 h-5 text-savings" />
                <span className="text-3xl font-bold text-savings">{longestStreak}</span>
              </div>
              <p className="text-xs text-muted-foreground">Longest Streak</p>
            </div>
          </div>

          {/* Motivational Message */}
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <p className="text-sm font-medium text-foreground">{getStreakMessage()}</p>
          </div>

          {/* Weekly Activity Chart */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <h4 className="text-sm font-medium text-foreground">Last 7 Days</h4>
            </div>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData} barCategoryGap="20%">
                  <XAxis 
                    dataKey="day" 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis hide domain={[0, 1]} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-popover border border-border rounded-lg p-2 shadow-lg">
                            <p className="text-xs font-medium">{data.date}</p>
                            <p className={cn(
                              "text-xs",
                              data.active ? "text-savings" : "text-muted-foreground"
                            )}>
                              {data.active ? "Active ✓" : "No activity"}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="active" radius={[4, 4, 0, 0]}>
                    {activityData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`}
                        fill={entry.active ? 'hsl(var(--primary))' : 'hsl(var(--muted))'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Active {activeDays} of 7 days
            </p>
          </div>

          {/* Tips */}
          <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/30 border border-border">
            <TrendingUp className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">
                Log a transaction or check your dashboard daily to keep your streak going. 
                Building consistent habits leads to better financial health!
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
