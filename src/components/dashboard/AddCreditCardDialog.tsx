import { useState } from 'react';
import { Plus, CreditCard } from 'lucide-react';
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

interface AddCreditCardDialogProps {
  onAdd: (card: {
    name: string;
    credit_limit: number;
    due_day: number;
  }) => Promise<void>;
}

export function AddCreditCardDialog({ onAdd }: AddCreditCardDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [dueDay, setDueDay] = useState('1');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Please enter a card name.",
        variant: "destructive",
      });
      return;
    }

    const limit = parseFloat(creditLimit);
    if (isNaN(limit) || limit <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid credit limit.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      await onAdd({
        name: name.trim(),
        credit_limit: limit,
        due_day: parseInt(dueDay),
      });
      
      setName('');
      setCreditLimit('');
      setDueDay('1');
      setOpen(false);
    } catch (error) {
      // Error handled in hook
    } finally {
      setIsLoading(false);
    }
  };

  // Generate days 1-28 for due date (avoid month-end complexity)
  const dueDays = Array.from({ length: 28 }, (_, i) => i + 1);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          Add Card
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Add Credit Card
          </DialogTitle>
          <DialogDescription>
            Add a credit card to track your spending and payments.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="card-name">Card Name</Label>
            <Input
              id="card-name"
              placeholder="e.g., Chase Sapphire"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="credit-limit">Credit Limit ($)</Label>
            <Input
              id="credit-limit"
              type="number"
              step="0.01"
              min="0"
              placeholder="5000.00"
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="due-day">Payment Due Day</Label>
            <Select value={dueDay} onValueChange={setDueDay}>
              <SelectTrigger>
                <SelectValue placeholder="Select due day" />
              </SelectTrigger>
              <SelectContent>
                {dueDays.map(day => (
                  <SelectItem key={day} value={day.toString()}>
                    {day}{getDaySuffix(day)} of each month
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
              {isLoading ? 'Adding...' : 'Add Card'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function getDaySuffix(day: number): string {
  if (day >= 11 && day <= 13) return 'th';
  switch (day % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
}
