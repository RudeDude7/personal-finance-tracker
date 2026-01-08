import { format } from 'date-fns';
import { ArrowUpRight, ArrowDownRight, MoreHorizontal, Trash2, Pencil, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EditTransactionDialog } from './EditTransactionDialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  description: string | null;
  date: string;
  category_id: string | null;
  bank_account_id: string | null;
}

interface Category {
  id: string;
  name: string;
  color: string | null;
}

interface TransactionListProps {
  transactions: Transaction[];
  categories?: Category[];
  onDelete: (id: string) => void;
  onUpdate?: (id: string, data: {
    amount: number;
    type: 'income' | 'expense';
    description: string | null;
    date: string;
    category_id: string | null;
    bank_account_id: string | null;
  }) => Promise<void>;
  isLoading?: boolean;
  isMonthLocked?: (year: number, month: number) => boolean;
}

export function TransactionList({ transactions, categories = [], onDelete, onUpdate, isLoading, isMonthLocked }: TransactionListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-16 bg-muted/50 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No transactions yet</p>
        <p className="text-sm text-muted-foreground mt-1">Add your first income or expense to get started</p>
      </div>
    );
  }

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return null;
    const category = categories.find(c => c.id === categoryId);
    return category?.name;
  };

  const isTransactionLocked = (dateStr: string): boolean => {
    if (!isMonthLocked) return false;
    const date = new Date(dateStr + 'T00:00:00');
    return isMonthLocked(date.getFullYear(), date.getMonth() + 1);
  };

  return (
    <TooltipProvider>
      <div className="space-y-2">
        {transactions.map((transaction, index) => {
          const locked = isTransactionLocked(transaction.date);
          
          return (
            <div 
              key={transaction.id}
              className={cn(
                "flex items-center justify-between p-4 rounded-lg transition-colors animate-slide-up",
                locked 
                  ? "bg-muted/30 opacity-80" 
                  : "bg-secondary/30 hover:bg-secondary/50"
              )}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center',
                  transaction.type === 'income' 
                    ? 'bg-income/10 text-income' 
                    : 'bg-expense/10 text-expense'
                )}>
                  {transaction.type === 'income' 
                    ? <ArrowUpRight className="w-5 h-5" />
                    : <ArrowDownRight className="w-5 h-5" />
                  }
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-foreground">
                      {transaction.description || (transaction.type === 'income' ? 'Income' : 'Expense')}
                    </p>
                    {locked && (
                      <Tooltip>
                        <TooltipTrigger>
                          <Lock className="w-3 h-3 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>This transaction is from a closed month</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{format(new Date(transaction.date + 'T00:00:00'), 'MMM d, yyyy')}</span>
                    {getCategoryName(transaction.category_id) && (
                      <>
                        <span>•</span>
                        <span>{getCategoryName(transaction.category_id)}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={cn(
                  'font-semibold',
                  transaction.type === 'income' ? 'text-income' : 'text-expense'
                )}>
                  {transaction.type === 'income' ? '+' : '-'}${Math.abs(transaction.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
                {!locked && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {onUpdate && (
                        <EditTransactionDialog 
                          transaction={transaction}
                          onUpdate={onUpdate}
                          trigger={
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                          }
                        />
                      )}
                      <DropdownMenuItem 
                        onClick={() => onDelete(transaction.id)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
