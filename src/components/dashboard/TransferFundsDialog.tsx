import { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface SavingsGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
}

interface TransferFundsDialogProps {
  sourceGoal: SavingsGoal;
  allGoals: SavingsGoal[];
  onTransfer: (fromId: string, toId: string, amount: number) => Promise<void>;
}

export function TransferFundsDialog({ sourceGoal, allGoals, onTransfer }: TransferFundsDialogProps) {
  const [open, setOpen] = useState(false);
  const [targetGoalId, setTargetGoalId] = useState('');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { toast } = useToast();

  const excessAmount = Math.max(0, sourceGoal.current_amount - sourceGoal.target_amount);
  const otherGoals = allGoals.filter(g => g.id !== sourceGoal.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(amount);
    
    if (!targetGoalId) {
      toast({ title: 'Please select a target goal', variant: 'destructive' });
      return;
    }
    
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({ title: 'Please enter a valid amount', variant: 'destructive' });
      return;
    }
    
    if (amountNum > sourceGoal.current_amount) {
      toast({ title: 'Insufficient funds', variant: 'destructive' });
      return;
    }

    setIsLoading(true);
    try {
      await onTransfer(sourceGoal.id, targetGoalId, amountNum);
      
      const targetGoal = allGoals.find(g => g.id === targetGoalId);
      toast({
        title: 'Transfer complete',
        description: `$${amountNum.toFixed(2)} moved to "${targetGoal?.name}".`,
      });
      
      setAmount('');
      setTargetGoalId('');
      setOpen(false);
    } catch (error) {
      toast({
        title: 'Transfer failed',
        description: 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (otherGoals.length === 0) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-xs">
          <ArrowRightLeft className="w-3 h-3" />
          Transfer
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Transfer Funds</DialogTitle>
          <DialogDescription>
            Move funds from "{sourceGoal.name}" to another goal.
            {excessAmount > 0 && (
              <span className="block mt-1 text-income">
                Excess: ${excessAmount.toFixed(2)}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>From</Label>
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="font-medium">{sourceGoal.name}</p>
              <p className="text-sm text-muted-foreground">
                Balance: ${sourceGoal.current_amount.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="target-goal">To</Label>
            <Select value={targetGoalId} onValueChange={setTargetGoalId}>
              <SelectTrigger>
                <SelectValue placeholder="Select target goal" />
              </SelectTrigger>
              <SelectContent>
                {otherGoals.map((goal) => (
                  <SelectItem key={goal.id} value={goal.id}>
                    {goal.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="transfer-amount">Amount ($)</Label>
            <Input
              id="transfer-amount"
              type="number"
              step="0.01"
              min="0"
              max={sourceGoal.current_amount}
              placeholder={excessAmount > 0 ? excessAmount.toFixed(2) : '100.00'}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
            {excessAmount > 0 && (
              <Button 
                type="button" 
                variant="link" 
                size="sm" 
                className="p-0 h-auto text-xs"
                onClick={() => setAmount(excessAmount.toFixed(2))}
              >
                Use excess amount
              </Button>
            )}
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
              className="flex-1"
              disabled={isLoading}
            >
              {isLoading ? 'Transferring...' : 'Transfer'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
