import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  bank_account_id: string | null;
}

interface SavingsTrendChartProps {
  transactions: Transaction[];
}

export function SavingsTrendChart({ transactions }: SavingsTrendChartProps) {
  const chartData = useMemo(() => {
    const now = new Date();
    const months = [];

    for (let i = 5; i >= 0; i--) {
      const monthDate = subMonths(now, i);
      const monthStart = startOfMonth(monthDate);
      const monthEnd = endOfMonth(monthDate);
      const monthLabel = format(monthDate, 'MMM');

      const monthTransactions = transactions.filter(t => {
        const tDate = new Date(t.date + 'T00:00:00');
        return tDate >= monthStart && tDate <= monthEnd;
      });

      const income = monthTransactions
        .filter(t => t.type === 'income' && t.bank_account_id)
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const expenses = monthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0);

      months.push({
        month: monthLabel,
        savings: income - expenses,
      });
    }

    return months;
  }, [transactions]);

  const currentMonthSavings = chartData[chartData.length - 1]?.savings || 0;
  const previousMonthSavings = chartData[chartData.length - 2]?.savings || 0;
  const trend = currentMonthSavings - previousMonthSavings;
  const isPositiveTrend = trend >= 0;

  const formatCurrency = (value: number) => {
    if (Math.abs(value) >= 1000) {
      return `$${(value / 1000).toFixed(1)}k`;
    }
    return `$${value}`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const value = payload[0].value;
      return (
        <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg">
          <p className="font-medium text-foreground">{label}</p>
          <p className={`text-sm ${value >= 0 ? 'text-income' : 'text-expense'}`}>
            Savings: {value >= 0 ? '+' : ''}${value.toLocaleString()}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">Savings Trend</CardTitle>
          <div className="flex items-center gap-1 text-xs">
            {isPositiveTrend ? (
              <TrendingUp className="w-3.5 h-3.5 text-income" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 text-expense" />
            )}
            <span className={isPositiveTrend ? 'text-income' : 'text-expense'}>
              {isPositiveTrend ? '+' : ''}{formatCurrency(trend)}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="month" 
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                tickFormatter={formatCurrency}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={45}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                type="monotone" 
                dataKey="savings" 
                stroke="hsl(var(--savings))" 
                strokeWidth={2.5}
                dot={{ fill: 'hsl(var(--savings))', strokeWidth: 0, r: 3 }}
                activeDot={{ r: 5, stroke: 'hsl(var(--savings))', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}