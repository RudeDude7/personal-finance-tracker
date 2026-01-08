import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useCategories } from '@/hooks/useCategories';
import { useBankAccounts } from '@/hooks/useBankAccounts';
import { useCreditCards } from '@/hooks/useCreditCards';
import { z } from 'zod';
import { format } from 'date-fns';

const transactionSchema = z.object({
  amount: z.number().positive({ message: "Amount must be greater than 0" }),
  type: z.enum(['income', 'expense']),
  description: z.string().max(200, { message: "Description too long" }).optional(),
  date: z.string(),
  category_id: z.string().nullable(),
  bank_account_id: z.string().nullable(),
  credit_card_id: z.string().nullable(),
});

interface AddTransactionDialogProps {
  onAdd: (transaction: {
    amount: number;
    type: 'income' | 'expense';
    description: string;
    date: string;
    category_id?: string | null;
    bank_account_id?: string | null;
    credit_card_id?: string | null;
  }) => Promise<void>;
  onCreditCardCharge?: (cardId: string, amount: number) => Promise<void>;
}

export function AddTransactionDialog({ onAdd, onCreditCardCharge }: AddTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [description, setDescription] = useState('');
  // Use local date format (YYYY-MM-DD) to avoid timezone issues
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [categoryId, setCategoryId] = useState<string>('');
  const [bankAccountId, setBankAccountId] = useState<string>('');
  const [creditCardId, setCreditCardId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'credit'>('bank');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ amount?: string; description?: string }>({});
  
  const { toast } = useToast();
  const { expenseCategories, incomeCategories } = useCategories();
  const { bankAccounts } = useBankAccounts();
  const { creditCards } = useCreditCards();

  const currentCategories = type === 'income' ? incomeCategories : expenseCategories;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(amount);
    const useCreditCard = type === 'expense' && paymentMethod === 'credit' && creditCardId;
    
    try {
      transactionSchema.parse({
        amount: amountNum,
        type,
        description,
        date,
        category_id: categoryId || null,
        bank_account_id: useCreditCard ? null : (bankAccountId || null),
        credit_card_id: useCreditCard ? creditCardId : null,
      });
      setErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: { amount?: string; description?: string } = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0] as keyof typeof fieldErrors] = err.message;
          }
        });
        setErrors(fieldErrors);
        return;
      }
    }

    setIsLoading(true);
    try {
      await onAdd({
        amount: amountNum,
        type,
        description,
        date,
        category_id: categoryId || null,
        bank_account_id: useCreditCard ? null : (bankAccountId || null),
        credit_card_id: useCreditCard ? creditCardId : null,
      });
      
      // If using credit card, update its outstanding balance
      if (useCreditCard && onCreditCardCharge) {
        await onCreditCardCharge(creditCardId, amountNum);
      }
      
      toast({
        title: "Transaction added",
        description: `${type === 'income' ? 'Income' : 'Expense'} of $${amountNum.toFixed(2)} recorded.`,
      });
      
      // Reset form
      setAmount('');
      setType('expense');
      setDescription('');
      setDate(format(new Date(), 'yyyy-MM-dd'));
      setCategoryId('');
      setBankAccountId('');
      setCreditCardId('');
      setPaymentMethod('bank');
      setOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add transaction. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="btn-accent-gradient gap-2">
          <Plus className="w-4 h-4" />
          Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Transaction</DialogTitle>
          <DialogDescription>
            Record a new income or expense. Track every dollar.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="type">Type</Label>
            <Select value={type} onValueChange={(value: 'income' | 'expense') => {
              setType(value);
              setCategoryId('');
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {currentCategories.map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Payment Method - only for expenses */}
          {type === 'expense' && creditCards.length > 0 && (
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <Select value={paymentMethod} onValueChange={(value: 'bank' | 'credit') => {
                setPaymentMethod(value);
                if (value === 'bank') {
                  setCreditCardId('');
                } else {
                  setBankAccountId('');
                }
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank">Bank Account</SelectItem>
                  <SelectItem value="credit">Credit Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Bank Account - show for income OR expense with bank payment */}
          {(type === 'income' || paymentMethod === 'bank') && (
            <div className="space-y-2">
              <Label htmlFor="bank-account">Bank Account {type === 'income' ? '(optional)' : ''}</Label>
              <Select value={bankAccountId} onValueChange={setBankAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select bank account" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Credit Card - show for expense with credit payment */}
          {type === 'expense' && paymentMethod === 'credit' && (
            <div className="space-y-2">
              <Label htmlFor="credit-card">Credit Card</Label>
              <Select value={creditCardId} onValueChange={setCreditCardId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select credit card" />
                </SelectTrigger>
                <SelectContent>
                  {creditCards.map(card => (
                    <SelectItem key={card.id} value={card.id}>
                      {card.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="amount">Amount ($)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
            {errors.amount && <p className="text-sm text-destructive">{errors.amount}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Note (optional)</Label>
            <Textarea
              id="description"
              placeholder="What was this for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-focus resize-none"
              rows={2}
              disabled={isLoading}
            />
            {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              className="flex-1"
              onClick={() => setOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              className={type === 'income' ? 'flex-1 bg-income hover:bg-income/90' : 'flex-1 bg-expense hover:bg-expense/90'}
              disabled={isLoading}
            >
              {isLoading ? 'Adding...' : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
