import { useState } from 'react';
import { Minus } from 'lucide-react';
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

interface BankAccount {
  id: string;
  name: string;
  balance: number;
}

interface WithdrawFromGoalDialogProps {
  goalId: string;
  goalName: string;
  currentAmount: number;
  bankAccounts: BankAccount[];
  onWithdraw: (goalId: string, amount: number, bankAccountId: string) => Promise<void>;
  trigger?: React.ReactNode;
}

export function WithdrawFromGoalDialog({
  goalId,
  goalName,
  currentAmount,
  bankAccounts,
  onWithdraw,
  trigger,
}: WithdrawFromGoalDialogProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const amountNum = parseFloat(amount);

    // Validation
    if (!selectedAccountId) {
      setError('Please select a bank account');
      return;
    }

    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Please enter a valid amount greater than 0');
      return;
    }

    if (amountNum > currentAmount) {
      setError(`Insufficient funds. Available in goal: $${currentAmount.toFixed(2)}`);
      return;
    }

    setIsLoading(true);
    try {
      await onWithdraw(goalId, amountNum, selectedAccountId);
      
      toast({
        title: "Funds withdrawn",
        description: `$${amountNum.toFixed(2)} transferred from "${goalName}" to your account`,
      });
      
      // Reset form
      setAmount('');
      setSelectedAccountId('');
      setOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to withdraw funds. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAmount = (quickAmount: number) => {
    if (quickAmount <= currentAmount) {
      setAmount(quickAmount.toString());
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1">
            <Minus className="w-3 h-3" />
            Withdraw
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Withdraw from "{goalName}"</DialogTitle>
          <DialogDescription>
            Transfer money from this goal back to a bank account.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="bank-account">To Bank Account</Label>
            <Select
              value={selectedAccountId}
              onValueChange={setSelectedAccountId}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select account" />
              </SelectTrigger>
              <SelectContent>
                {bankAccounts.length === 0 ? (
                  <SelectItem value="none" disabled>
                    No bank accounts available
                  </SelectItem>
                ) : (
                  bankAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount ($)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              max={currentAmount}
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
            <p className="text-xs text-muted-foreground">
              Available: ${currentAmount.toFixed(2)}
            </p>
            <div className="flex gap-2 flex-wrap">
              {[10, 50, 100, 250].map((quickAmount) => (
                <Button
                  key={quickAmount}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={quickAmount > currentAmount || isLoading}
                  onClick={() => handleQuickAmount(quickAmount)}
                  className="text-xs"
                >
                  ${quickAmount}
                </Button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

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
              variant="destructive"
              className="flex-1"
              disabled={isLoading || !selectedAccountId || bankAccounts.length === 0 || currentAmount <= 0}
            >
              {isLoading ? 'Transferring...' : 'Withdraw'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
