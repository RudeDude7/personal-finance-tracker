import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useBankAccounts } from '@/hooks/useBankAccounts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Save, Plus, Trash2, Building2, Wallet } from 'lucide-react';

export default function Settings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { bankAccounts, addBankAccount, updateBankAccount, deleteBankAccount, refetch } = useBankAccounts();

  const [monthlySalary, setMonthlySalary] = useState('');
  const [salaryCreditDay, setSalaryCreditDay] = useState('1');
  const [salaryAccountId, setSalaryAccountId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // New account form
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountBalance, setNewAccountBalance] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('monthly_salary, salary_credit_day')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;
        if (data) {
          setMonthlySalary(data.monthly_salary?.toString() || '');
          setSalaryCreditDay(data.salary_credit_day?.toString() || '1');
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  useEffect(() => {
    const salaryAccount = bankAccounts.find(acc => acc.is_salary_account);
    if (salaryAccount) {
      setSalaryAccountId(salaryAccount.id);
    } else if (bankAccounts.length > 0) {
      setSalaryAccountId(bankAccounts[0].id);
    }
  }, [bankAccounts]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);

    try {
      // Update profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          monthly_salary: parseFloat(monthlySalary) || 0,
          salary_credit_day: parseInt(salaryCreditDay, 10),
        })
        .eq('user_id', user.id);

      if (profileError) throw profileError;

      // Update salary account
      if (salaryAccountId) {
        // First, unset all salary accounts
        await supabase
          .from('bank_accounts')
          .update({ is_salary_account: false })
          .eq('user_id', user.id);

        // Then set the selected one
        await supabase
          .from('bank_accounts')
          .update({ is_salary_account: true })
          .eq('id', salaryAccountId);

        await refetch();
      }

      toast({ title: 'Settings saved' });
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({ title: 'Failed to save settings', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddAccount = async () => {
    if (!newAccountName.trim()) return;
    await addBankAccount(newAccountName.trim(), parseFloat(newAccountBalance) || 0);
    setNewAccountName('');
    setNewAccountBalance('');
  };

  const handleUpdateBalance = async (id: string, newBalance: string) => {
    await updateBankAccount(id, { balance: parseFloat(newBalance) || 0 });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-2xl py-8 px-4">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <h1 className="text-3xl font-bold mb-8">Settings</h1>

        <div className="space-y-6">
          {/* Salary Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="w-5 h-5" />
                Salary Settings
              </CardTitle>
              <CardDescription>Configure your monthly income details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
                <Select value={salaryAccountId} onValueChange={setSalaryAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select account" />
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
              <Button onClick={handleSaveProfile} disabled={isSaving} className="w-full">
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>

          {/* Bank Accounts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Bank Accounts
              </CardTitle>
              <CardDescription>Manage your connected bank accounts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {bankAccounts.map(acc => (
                <div key={acc.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="flex-1">
                    <p className="font-medium">{acc.name}</p>
                    {acc.is_salary_account && (
                      <span className="text-xs text-primary">Salary Account</span>
                    )}
                  </div>
                  <Input
                    type="number"
                    step="0.01"
                    className="w-32"
                    value={acc.balance}
                    onChange={(e) => handleUpdateBalance(acc.id, e.target.value)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteBankAccount(acc.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}

              <div className="pt-4 border-t border-border">
                <p className="text-sm text-muted-foreground mb-3">Add new account</p>
                <div className="flex gap-3">
                  <Input
                    placeholder="Account name"
                    value={newAccountName}
                    onChange={(e) => setNewAccountName(e.target.value)}
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Balance"
                    value={newAccountBalance}
                    onChange={(e) => setNewAccountBalance(e.target.value)}
                    className="w-32"
                  />
                  <Button onClick={handleAddAccount} disabled={!newAccountName.trim()}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
