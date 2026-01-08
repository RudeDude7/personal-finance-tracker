import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, ArrowLeft, Building2, Wallet, Calendar, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankAccountData {
  name: string;
  balance: string;
}

interface OnboardingFlowProps {
  onComplete: () => void;
}

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1: Number of accounts
  const [numAccounts, setNumAccounts] = useState(1);

  // Step 2: Account details
  const [accounts, setAccounts] = useState<BankAccountData[]>([{ name: '', balance: '' }]);

  // Step 3: Salary info
  const [monthlySalary, setMonthlySalary] = useState('');
  const [salaryAccountIndex, setSalaryAccountIndex] = useState<number>(0);
  const [salaryCreditDay, setSalaryCreditDay] = useState('1');

  const steps = [
    { number: 1, title: 'Accounts', icon: Building2 },
    { number: 2, title: 'Details', icon: Wallet },
    { number: 3, title: 'Salary', icon: Calendar },
  ];

  const handleNumAccountsChange = (value: string) => {
    const num = parseInt(value, 10);
    setNumAccounts(num);
    const newAccounts = Array.from({ length: num }, (_, i) => 
      accounts[i] || { name: '', balance: '' }
    );
    setAccounts(newAccounts);
    if (salaryAccountIndex >= num) {
      setSalaryAccountIndex(0);
    }
  };

  const updateAccount = (index: number, field: keyof BankAccountData, value: string) => {
    const updated = [...accounts];
    updated[index] = { ...updated[index], [field]: value };
    setAccounts(updated);
  };

  const canProceedStep1 = numAccounts >= 1;
  const canProceedStep2 = accounts.every(acc => acc.name.trim() && acc.balance.trim());
  const canProceedStep3 = monthlySalary.trim() && salaryCreditDay;

  const handleSubmit = async () => {
    if (!user) return;
    setIsSubmitting(true);

    try {
      // Insert bank accounts
      const bankAccountsData = accounts.map((acc, index) => ({
        user_id: user.id,
        name: acc.name.trim(),
        balance: parseFloat(acc.balance) || 0,
        is_salary_account: index === salaryAccountIndex,
      }));

      const { error: bankError } = await supabase
        .from('bank_accounts')
        .insert(bankAccountsData);

      if (bankError) throw bankError;

      // Update profile with salary info and mark onboarding complete
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          monthly_salary: parseFloat(monthlySalary) || 0,
          salary_credit_day: parseInt(salaryCreditDay, 10),
          onboarding_completed: true,
        })
        .eq('user_id', user.id);

      if (profileError) throw profileError;

      toast({ title: 'Onboarding complete!', description: 'Your financial profile is set up.' });
      onComplete();
    } catch (error) {
      console.error('Error completing onboarding:', error);
      toast({ title: 'Failed to complete setup', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          {steps.map((s, index) => (
            <div key={s.number} className="flex items-center">
              <div className={cn(
                "flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all",
                step >= s.number 
                  ? "bg-primary border-primary text-primary-foreground" 
                  : "border-muted-foreground/30 text-muted-foreground"
              )}>
                {step > s.number ? <Check className="w-5 h-5" /> : <s.icon className="w-5 h-5" />}
              </div>
              {index < steps.length - 1 && (
                <div className={cn(
                  "w-12 h-0.5 mx-2",
                  step > s.number ? "bg-primary" : "bg-muted-foreground/30"
                )} />
              )}
            </div>
          ))}
        </div>

        <Card className="border-border/50 shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">
              {step === 1 && "Let's set up your accounts"}
              {step === 2 && "Add your bank accounts"}
              {step === 3 && "Set up your salary"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "How many bank accounts do you want to track?"}
              {step === 2 && "Enter the details for each account"}
              {step === 3 && "Tell us about your monthly income"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 1: Number of accounts */}
            {step === 1 && (
              <div className="space-y-4">
                <Label htmlFor="numAccounts">Number of bank accounts</Label>
                <Select value={numAccounts.toString()} onValueChange={handleNumAccountsChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map(n => (
                      <SelectItem key={n} value={n.toString()}>{n} account{n > 1 ? 's' : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Step 2: Account details */}
            {step === 2 && (
              <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                {accounts.map((account, index) => (
                  <div key={index} className="p-4 rounded-lg bg-muted/50 space-y-3">
                    <p className="text-sm font-medium text-muted-foreground">Account {index + 1}</p>
                    <div className="space-y-2">
                      <Label htmlFor={`name-${index}`}>Account name</Label>
                      <Input
                        id={`name-${index}`}
                        placeholder="e.g., Chase Checking"
                        value={account.name}
                        onChange={(e) => updateAccount(index, 'name', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`balance-${index}`}>Current balance</Label>
                      <Input
                        id={`balance-${index}`}
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={account.balance}
                        onChange={(e) => updateAccount(index, 'balance', e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Step 3: Salary info */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="salary">Monthly salary</Label>
                  <Input
                    id="salary"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={monthlySalary}
                    onChange={(e) => setMonthlySalary(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salaryAccount">Salary account</Label>
                  <Select 
                    value={salaryAccountIndex.toString()} 
                    onValueChange={(v) => setSalaryAccountIndex(parseInt(v, 10))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((acc, index) => (
                        <SelectItem key={index} value={index.toString()}>
                          {acc.name || `Account ${index + 1}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="creditDay">Salary credit day</Label>
                  <Select value={salaryCreditDay} onValueChange={setSalaryCreditDay}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 28 }, (_, i) => i + 1).map(day => (
                        <SelectItem key={day} value={day.toString()}>
                          {day}{day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th'} of the month
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-4">
              <Button
                variant="outline"
                onClick={() => setStep(step - 1)}
                disabled={step === 1}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>

              {step < 3 ? (
                <Button
                  onClick={() => setStep(step + 1)}
                  disabled={step === 1 ? !canProceedStep1 : !canProceedStep2}
                >
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={!canProceedStep3 || isSubmitting}
                >
                  {isSubmitting ? 'Setting up...' : 'Complete Setup'}
                  <Check className="w-4 h-4 ml-2" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
