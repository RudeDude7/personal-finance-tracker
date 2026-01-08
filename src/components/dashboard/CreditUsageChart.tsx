import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';

interface CreditCard {
  id: string;
  name: string;
  credit_limit: number;
  outstanding_balance: number;
}

interface CreditUsageChartProps {
  creditCards: CreditCard[];
}

export function CreditUsageChart({ creditCards }: CreditUsageChartProps) {
  const chartData = useMemo(() => {
    return creditCards.map(card => ({
      name: card.name.length > 12 ? card.name.substring(0, 12) + '...' : card.name,
      fullName: card.name,
      used: card.outstanding_balance,
      available: Math.max(0, card.credit_limit - card.outstanding_balance),
      limit: card.credit_limit,
      utilization: card.credit_limit > 0 
        ? Math.round((card.outstanding_balance / card.credit_limit) * 100) 
        : 0,
    }));
  }, [creditCards]);

  const totalLimit = creditCards.reduce((sum, c) => sum + c.credit_limit, 0);
  const totalUsed = creditCards.reduce((sum, c) => sum + c.outstanding_balance, 0);
  const overallUtilization = totalLimit > 0 ? Math.round((totalUsed / totalLimit) * 100) : 0;
  const isHighUtilization = overallUtilization > 70;

  const formatCurrency = (value: number) => {
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}k`;
    }
    return `$${value}`;
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg">
          <p className="font-medium text-foreground mb-1">{data.fullName}</p>
          <p className="text-sm text-expense">Used: ${data.used.toLocaleString()}</p>
          <p className="text-sm text-income">Available: ${data.available.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">Limit: ${data.limit.toLocaleString()}</p>
          <p className={`text-sm font-medium mt-1 ${data.utilization > 70 ? 'text-expense' : 'text-foreground'}`}>
            {data.utilization}% utilized
          </p>
        </div>
      );
    }
    return null;
  };

  if (creditCards.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-medium">Credit Usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
            No credit cards added
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">Credit Usage</CardTitle>
          <div className="flex items-center gap-1.5">
            {isHighUtilization && (
              <AlertTriangle className="w-3.5 h-3.5 text-expense" />
            )}
            <span className={`text-xs font-medium ${isHighUtilization ? 'text-expense' : 'text-muted-foreground'}`}>
              {overallUtilization}% used
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={chartData} 
              layout="vertical" 
              margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" horizontal={false} />
              <XAxis 
                type="number"
                tickFormatter={formatCurrency}
                tick={{ fontSize: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                type="category"
                dataKey="name"
                tick={{ fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                width={70}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="used" 
                stackId="a" 
                fill="hsl(var(--expense))" 
                radius={[0, 0, 0, 0]}
                maxBarSize={20}
              />
              <Bar 
                dataKey="available" 
                stackId="a" 
                fill="hsl(var(--muted))" 
                radius={[0, 4, 4, 0]}
                maxBarSize={20}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex justify-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm bg-expense" />
            <span className="text-muted-foreground">Used</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm bg-muted" />
            <span className="text-muted-foreground">Available</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}