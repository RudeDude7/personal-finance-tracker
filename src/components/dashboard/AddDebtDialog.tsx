import { useState } from 'react';
import { CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';

const debtSchema = z.object({
  name: z.string().trim().min(1, { message: "Name is required" }).max(50, { message: "Name too long" }),
  totalAmount: z.number().positive({ message: "Amount must be greater than 0" }),
  monthlyTarget: z.number().positive().optional(),
});

interface AddDebtDialogProps {
  onAdd: (debt: {
    name: string;
    total_amount: number;
    monthly_target: number | null;
  }) => Promise<void>;
}

export function AddDebtDialog({ onAdd }: AddDebtDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [monthlyTarget, setMonthlyTarget] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; totalAmount?: string }>({});
  
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(totalAmount);
    const monthlyNum = monthlyTarget ? parseFloat(monthlyTarget) : undefined;
    
    try {
      debtSchema.parse({
        name,
        totalAmount: amountNum,
        monthlyTarget: monthlyNum,
      });
      setErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: { name?: string; totalAmount?: string } = {};
        error.errors.forEach((err) => {
          if (err.path[0] === 'totalAmount') {
            fieldErrors.totalAmount = err.message;
          } else if (err.path[0]) {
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
        name,
        total_amount: amountNum,
        monthly_target: monthlyNum || null,
      });
      
      toast({
        title: "Debt added",
        description: `"${name}" has been added to your debts.`,
      });
      
      setName('');
      setTotalAmount('');
      setMonthlyTarget('');
      setOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add debt. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <CreditCard className="w-4 h-4" />
          Add Debt
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Debt</DialogTitle>
          <DialogDescription>
            Track a debt to monitor your payoff progress.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="debt-name">Debt Name</Label>
            <Input
              id="debt-name"
              type="text"
              placeholder="e.g., Credit Card, Student Loan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="total-amount">Total Amount ($)</Label>
            <Input
              id="total-amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="5000.00"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
            {errors.totalAmount && <p className="text-sm text-destructive">{errors.totalAmount}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="monthly-target">Monthly Payment Target (optional)</Label>
            <Input
              id="monthly-target"
              type="number"
              step="0.01"
              min="0"
              placeholder="200.00"
              value={monthlyTarget}
              onChange={(e) => setMonthlyTarget(e.target.value)}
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
              className="flex-1 bg-primary hover:bg-primary/90"
              disabled={isLoading}
            >
              {isLoading ? 'Adding...' : 'Add Debt'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
