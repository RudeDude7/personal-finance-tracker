import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { startOfMonth, endOfMonth, parseISO } from 'date-fns';

interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  category_id: string | null;
}

interface Category {
  id: string;
  name: string;
  type: string;
  color: string | null;
}

interface ExpenseCategoryChartProps {
  transactions: Transaction[];
  categories: Category[];
}

export function ExpenseCategoryChart({ transactions, categories }: ExpenseCategoryChartProps) {
  const chartData = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    // Filter for this month's expenses
    const monthExpenses = transactions.filter(t => {
      // Parse date as local time to avoid timezone issues
      const tDate = new Date(t.date + 'T00:00:00');
      return t.type === 'expense' && tDate >= monthStart && tDate <= monthEnd;
    });

    // Group by category
    const categoryMap = new Map<string, number>();
    let uncategorized = 0;

    monthExpenses.forEach(t => {
      if (t.category_id) {
        const current = categoryMap.get(t.category_id) || 0;
        categoryMap.set(t.category_id, current + Number(t.amount));
      } else {
        uncategorized += Number(t.amount);
      }
    });

    const data = Array.from(categoryMap.entries())
      .map(([categoryId, value]) => {
        const category = categories.find(c => c.id === categoryId);
        return {
          name: category?.name || 'Unknown',
          value,
          color: category?.color || '#6b7280',
        };
      })
      .sort((a, b) => b.value - a.value);

    if (uncategorized > 0) {
      data.push({
        name: 'Uncategorized',
        value: uncategorized,
        color: '#9ca3af',
      });
    }

    return data;
  }, [transactions, categories]);

  const totalExpenses = chartData.reduce((sum, item) => sum + item.value, 0);

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Monthly Expenses by Category</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            No expenses this month
          </div>
        </CardContent>
      </Card>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = ((data.value / totalExpenses) * 100).toFixed(1);
      return (
        <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg">
          <p className="font-medium text-foreground">{data.name}</p>
          <p className="text-sm text-muted-foreground">
            {formatCurrency(data.value)} ({percentage}%)
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Monthly Expenses by Category</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                formatter={(value) => <span className="text-sm text-foreground">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground text-center">
            Total: <span className="font-semibold text-foreground">{formatCurrency(totalExpenses)}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
