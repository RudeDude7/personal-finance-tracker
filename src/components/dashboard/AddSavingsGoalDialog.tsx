import { useState } from 'react';
import { Target } from 'lucide-react';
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

const goalSchema = z.object({
  name: z.string().trim().min(1, { message: "Name is required" }).max(50, { message: "Name too long" }),
  targetAmount: z.number().positive({ message: "Amount must be greater than 0" }),
  deadline: z.string().optional(),
});

interface AddSavingsGoalDialogProps {
  onAdd: (goal: {
    name: string;
    target_amount: number;
    deadline: string | null;
  }) => Promise<void>;
}

export function AddSavingsGoalDialog({ onAdd }: AddSavingsGoalDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; targetAmount?: string }>({});
  
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(targetAmount);
    
    try {
      goalSchema.parse({
        name,
        targetAmount: amountNum,
        deadline: deadline || undefined,
      });
      setErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: { name?: string; targetAmount?: string } = {};
        error.errors.forEach((err) => {
          if (err.path[0] === 'targetAmount') {
            fieldErrors.targetAmount = err.message;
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
        target_amount: amountNum,
        deadline: deadline || null,
      });
      
      toast({
        title: "Goal created",
        description: `"${name}" savings goal has been set up.`,
      });
      
      // Reset form
      setName('');
      setTargetAmount('');
      setDeadline('');
      setOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create goal. Please try again.",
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
          <Target className="w-4 h-4" />
          New Goal
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Savings Goal</DialogTitle>
          <DialogDescription>
            Set a target to save towards. Small steps lead to big wins.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="goal-name">Goal Name</Label>
            <Input
              id="goal-name"
              type="text"
              placeholder="e.g., Emergency Fund, Vacation"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="target-amount">Target Amount ($)</Label>
            <Input
              id="target-amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="1000.00"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="input-focus"
              disabled={isLoading}
            />
            {errors.targetAmount && <p className="text-sm text-destructive">{errors.targetAmount}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="deadline">Target Date (optional)</Label>
            <Input
              id="deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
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
              className="flex-1 bg-savings hover:bg-savings/90"
              disabled={isLoading}
            >
              {isLoading ? 'Creating...' : 'Create Goal'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
