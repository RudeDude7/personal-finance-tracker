import { useState } from 'react';
import { Plus } from 'lucide-react';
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
import { z } from 'zod';

interface BankAccount {
  id: string;
  name: string;
  balance: number;
}

interface AddFundsToGoalDialogProps {
  goalId: string;
  goalName: string;
  bankAccounts: BankAccount[];
  getAvailableBalance: (accountId: string) => number;
  onAddFunds: (goalId: string, amount: number, bankAccountId: string) => Promise<void>;
  trigger?: React.ReactNode;
}

export function AddFundsToGoalDialog({
  goalId,
  goalName,
  bankAccounts,
  getAvailableBalance,
  onAddFunds,
  trigger,
}: AddFundsToGoalDialogProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { toast } = useToast();

  const selectedAccount = bankAccounts.find(a => a.id === selectedAccountId);
  const availableBalance = selectedAccountId ? getAvailableBalance(selectedAccountId) : 0;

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

    if (amountNum > availableBalance) {
      setError(`Insufficient funds. Available: $${availableBalance.toFixed(2)}`);
      return;
    }

    setIsLoading(true);
    try {
      await onAddFunds(goalId, amountNum, selectedAccountId);
      
      toast({
        title: "Funds added",
        description: `$${amountNum.toFixed(2)} transferred to "${goalName}"`,
      });
      
      // Reset form
      setAmount('');
      setSelectedAccountId('');
      setOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add funds. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAmount = (quickAmount: number) => {
    if (quickAmount <= availableBalance) {
      setAmount(quickAmount.toString());
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1">
            <Plus className="w-3 h-3" />
            Add Funds
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Funds to "{goalName}"</DialogTitle>
          <DialogDescription>
            Transfer money from a bank account to this savings goal.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="bank-account">From Bank Account</Label>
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
                  bankAccounts.map((account) => {
                    const balance = getAvailableBalance(account.id);
                    return (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name} (${balance.toFixed(2)})
                      </SelectItem>
                    );
                  })
                )}
              </SelectContent>
            </Select>
            {selectedAccount && (
              <p className="text-xs text-muted-foreground">
                Available: ${availableBalance.toFixed(2)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount ($)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              max={availableBalance}
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
            {selectedAccountId && (
              <div className="flex gap-2 flex-wrap">
                {[10, 50, 100, 250].map((quickAmount) => (
                  <Button
                    key={quickAmount}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={quickAmount > availableBalance || isLoading}
                    onClick={() => handleQuickAmount(quickAmount)}
                    className="text-xs"
                  >
                    ${quickAmount}
                  </Button>
                ))}
              </div>
            )}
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
              className="flex-1 bg-savings hover:bg-savings/90"
              disabled={isLoading || !selectedAccountId || bankAccounts.length === 0}
            >
              {isLoading ? 'Transferring...' : 'Add Funds'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
