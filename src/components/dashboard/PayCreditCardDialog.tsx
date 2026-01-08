import { useState } from 'react';
import { Wallet } from 'lucide-react';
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
import { CreditCard } from '@/hooks/useCreditCards';
import { BankAccount } from '@/hooks/useBankAccounts';

interface PayCreditCardDialogProps {
  card: CreditCard;
  bankAccounts: BankAccount[];
  getAvailableBalance: (accountId: string) => number;
  onPay: (cardId: string, amount: number, bankAccountId: string, cardName: string) => Promise<void>;
}

export function PayCreditCardDialog({
  card,
  bankAccounts,
  getAvailableBalance,
  onPay,
}: PayCreditCardDialogProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(card.outstanding_balance.toString());
  const [bankAccountId, setBankAccountId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const selectedAccount = bankAccounts.find(a => a.id === bankAccountId);
  const availableBalance = selectedAccount ? getAvailableBalance(selectedAccount.id) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!bankAccountId) {
      toast({
        title: "Error",
        description: "Please select a bank account.",
        variant: "destructive",
      });
      return;
    }

    const payAmount = parseFloat(amount);
    if (isNaN(payAmount) || payAmount <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid amount.",
        variant: "destructive",
      });
      return;
    }

    if (payAmount > card.outstanding_balance) {
      toast({
        title: "Error",
        description: "Amount exceeds outstanding balance.",
        variant: "destructive",
      });
      return;
    }

    if (payAmount > availableBalance) {
      toast({
        title: "Insufficient funds",
        description: `Available balance: ${formatCurrency(availableBalance)}`,
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      await onPay(card.id, payAmount, bankAccountId, card.name);
      setOpen(false);
      setAmount('');
      setBankAccountId('');
    } catch (error) {
      // Error handled in parent
    } finally {
      setIsLoading(false);
    }
  };

  const handlePayFull = () => {
    setAmount(card.outstanding_balance.toString());
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full gap-2" variant="outline">
          <Wallet className="w-4 h-4" />
          Pay Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Pay Credit Card Bill</DialogTitle>
          <DialogDescription>
            Pay off your {card.name} balance of {formatCurrency(card.outstanding_balance)}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="pay-bank-account">Pay From</Label>
            <Select value={bankAccountId} onValueChange={setBankAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="Select bank account" />
              </SelectTrigger>
              <SelectContent>
                {bankAccounts.map(acc => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name} ({formatCurrency(getAvailableBalance(acc.id))})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedAccount && (
              <p className="text-xs text-muted-foreground">
                Available: {formatCurrency(availableBalance)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="pay-amount">Amount ($)</Label>
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={handlePayFull}
              >
                Pay Full Balance
              </Button>
            </div>
            <Input
              id="pay-amount"
              type="number"
              step="0.01"
              min="0"
              max={card.outstanding_balance}
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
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
              className="flex-1"
              disabled={isLoading}
            >
              {isLoading ? 'Processing...' : 'Pay Now'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
