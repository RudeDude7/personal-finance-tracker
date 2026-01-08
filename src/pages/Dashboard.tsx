import { useEffect } from 'react';
import { PiggyBank, BarChart3, Award, CreditCard, Lightbulb } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { FinancialOverviewCards } from '@/components/dashboard/FinancialOverviewCards';
import { TransactionList } from '@/components/dashboard/TransactionList';
import { AddTransactionDialog } from '@/components/dashboard/AddTransactionDialog';
import { SavingsGoalCard } from '@/components/dashboard/SavingsGoalCard';
import { AddSavingsGoalDialog } from '@/components/dashboard/AddSavingsGoalDialog';
import { DebtCard } from '@/components/dashboard/DebtCard';
import { AddDebtDialog } from '@/components/dashboard/AddDebtDialog';
import { CreditCardCard } from '@/components/dashboard/CreditCardCard';
import { AddCreditCardDialog } from '@/components/dashboard/AddCreditCardDialog';
import { MonthlySummary } from '@/components/dashboard/MonthlySummary';
import { ExpenseCategoryChart } from '@/components/dashboard/ExpenseCategoryChart';
import { SmartReminders } from '@/components/dashboard/SmartReminders';
import { MonthlyScoreCard } from '@/components/dashboard/MonthlyScoreCard';
import { MonthClosureCard } from '@/components/dashboard/MonthClosureCard';
import { IncomeVsExpensesChart } from '@/components/dashboard/IncomeVsExpensesChart';
import { SavingsTrendChart } from '@/components/dashboard/SavingsTrendChart';
import { CreditUsageChart } from '@/components/dashboard/CreditUsageChart';
import { FinancialInsightsSection } from '@/components/dashboard/FinancialInsightsSection';
import { useTransactions } from '@/hooks/useTransactions';
import { useSavingsGoals } from '@/hooks/useSavingsGoals';
import { useDebts } from '@/hooks/useDebts';
import { useCreditCards } from '@/hooks/useCreditCards';
import { useProfile } from '@/hooks/useProfile';
import { useCategories } from '@/hooks/useCategories';
import { useBankAccounts } from '@/hooks/useBankAccounts';
import { useMonthlySummaries } from '@/hooks/useMonthlySummaries';
import { useEngagement } from '@/hooks/useEngagement';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function Dashboard() {
  const { profile } = useProfile();
  const { categories } = useCategories();
  const { 
    bankAccounts, 
    isLoading: bankAccountsLoading, 
    getComputedBalance,
    getTotalComputedBalance,
  } = useBankAccounts();
  const {
    transactions,
    isLoading: transactionsLoading,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    monthlyTotals,
    refetch: refetchTransactions,
  } = useTransactions();

  const {
    goals,
    isLoading: goalsLoading,
    addGoal,
    addFundsFromAccount,
    withdrawFundsToAccount,
    deleteGoal,
    transferFunds,
    totalSaved,
  } = useSavingsGoals();

  const {
    debts,
    isLoading: debtsLoading,
    addDebt,
    makePayment,
    deleteDebt,
    totalRemaining,
  } = useDebts();

  const {
    creditCards,
    isLoading: creditCardsLoading,
    addCreditCard,
    updateOutstandingBalance,
    payBill,
    deleteCreditCard,
    totalOutstanding,
    totalCreditLimit,
  } = useCreditCards();

  const {
    isMonthLocked,
    closeMonth,
    updateCurrentMonthSummary,
    getCurrentMonthSummary,
    getAverageScore,
    getScoreHistory,
    isLoading: summariesLoading,
  } = useMonthlySummaries();

  const { currentStreak, longestStreak, recordActivity } = useEngagement();

  // Get current month info
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentMonthName = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'][now.getMonth()];
  
  // Check if month is ending (last 3 days)
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const isMonthEnd = now.getDate() > daysInMonth - 3;

  const currentMonthSummary = getCurrentMonthSummary();
  const isCurrentMonthLocked = isMonthLocked(currentYear, currentMonth);

  // Calculate in-hand balance for reminders
  const totalBankBalance = getTotalComputedBalance(transactions);
  const inHandBalance = totalBankBalance - totalOutstanding - totalRemaining;

  // Record user activity on dashboard view
  useEffect(() => {
    recordActivity();
  }, [recordActivity]);

  // Calculate current month score for display
  const currentScore = currentMonthSummary?.score ?? 
    (() => {
      const monthlySalary = profile?.monthly_salary || 0;
      const savingsAmount = monthlyTotals.income - monthlyTotals.expenses;
      const creditUtilization = totalCreditLimit > 0 
        ? (totalOutstanding / totalCreditLimit) * 100 
        : 0;
      
      if (monthlySalary <= 0) return 50;
      const savingsPercentage = (savingsAmount / monthlySalary) * 100;
      let baseScore: number;
      if (savingsPercentage >= 30) baseScore = 90 + Math.min(10, (savingsPercentage - 30) / 2);
      else if (savingsPercentage >= 20) baseScore = 75 + ((savingsPercentage - 20) / 10) * 14;
      else if (savingsPercentage >= 10) baseScore = 60 + ((savingsPercentage - 10) / 10) * 14;
      else if (savingsPercentage >= 0) baseScore = 40 + (savingsPercentage / 10) * 19;
      else baseScore = Math.max(10, 40 + savingsPercentage);
      
      let penalties = 0;
      if (creditUtilization > 70) penalties += Math.min(10, (creditUtilization - 70) / 3);
      
      return Math.round(Math.max(0, Math.min(100, baseScore - penalties)));
    })();

  // Update current month summary periodically
  useEffect(() => {
    if (profile && !isCurrentMonthLocked) {
      const creditUtilization = totalCreditLimit > 0 
        ? (totalOutstanding / totalCreditLimit) * 100 
        : 0;
      
      updateCurrentMonthSummary(currentYear, currentMonth, {
        income: monthlyTotals.income,
        expenses: monthlyTotals.expenses,
        debtChange: 0, // Could track this if needed
        creditUtilization,
        monthlySalary: profile.monthly_salary || 0,
      });
    }
  }, [monthlyTotals.income, monthlyTotals.expenses, totalOutstanding, profile?.monthly_salary]);

  // Handle closing a month
  const handleCloseMonth = async () => {
    const creditUtilization = totalCreditLimit > 0 
      ? (totalOutstanding / totalCreditLimit) * 100 
      : 0;
    
    await closeMonth(currentYear, currentMonth, {
      income: monthlyTotals.income,
      expenses: monthlyTotals.expenses,
      debtChange: 0,
      creditUtilization,
      monthlySalary: profile?.monthly_salary || 0,
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Wrapper to add funds and refresh transactions
  const handleAddFundsFromAccount = async (goalId: string, amount: number, bankAccountId: string) => {
    await addFundsFromAccount(goalId, amount, bankAccountId);
    refetchTransactions();
  };

  // Wrapper to withdraw funds and refresh transactions
  const handleWithdrawToAccount = async (goalId: string, amount: number, bankAccountId: string) => {
    await withdrawFundsToAccount(goalId, amount, bankAccountId);
    refetchTransactions();
  };

  // Wrapper for credit card payments
  const handleCreditCardPayment = async (cardId: string, amount: number, bankAccountId: string, cardName: string) => {
    // Pay the credit card bill
    await payBill(cardId, amount);
    
    // Create a transaction record for the payment
    await addTransaction({
      amount,
      type: 'expense',
      description: `Credit Card Payment – ${cardName}`,
      date: new Date().toISOString().split('T')[0],
      bank_account_id: bankAccountId,
      credit_card_id: null,
    });
    
    refetchTransactions();
  };

  // Handler for credit card charges (when adding expense with credit card)
  const handleCreditCardCharge = async (cardId: string, amount: number) => {
    await updateOutstandingBalance(cardId, amount);
  };

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader userName={profile?.full_name || undefined} />
      
      <main className="container px-4 md:px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
            Hello 👋
          </h1>
          <p className="text-muted-foreground">
            Here's your financial overview for this month.
          </p>
        </div>

        {/* Smart Reminders */}
        <SmartReminders 
          creditCards={creditCards} 
          goals={goals}
          inHandBalance={inHandBalance}
          monthlyIncome={profile?.monthly_salary || monthlyTotals.income}
          currentStreak={currentStreak}
          longestStreak={longestStreak}
          isMonthEnd={isMonthEnd}
          isCurrentMonthLocked={isCurrentMonthLocked}
        />

        {/* Financial Overview */}
        <div className="mb-8">
          <FinancialOverviewCards
            totalBankBalance={totalBankBalance}
            totalCreditOutstanding={totalOutstanding}
            totalDebtRemaining={totalRemaining}
            totalCreditLimit={totalCreditLimit}
            monthlyIncome={monthlyTotals.income}
            monthlyExpenses={monthlyTotals.expenses}
            isLoading={bankAccountsLoading || transactionsLoading || creditCardsLoading || debtsLoading}
          />
        </div>

        {/* Tabs for different views */}
        <Tabs defaultValue="transactions" className="space-y-6">
          <TabsList className="grid w-full grid-cols-7 lg:w-auto lg:inline-flex">
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="score" className="flex items-center gap-1">
              <Award className="w-3.5 h-3.5" />
              Score
            </TabsTrigger>
            <TabsTrigger value="goals">Goals</TabsTrigger>
            <TabsTrigger value="credit-cards" className="flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5" />
              Cards
            </TabsTrigger>
            <TabsTrigger value="debts">Debts</TabsTrigger>
            <TabsTrigger value="insights" className="flex items-center gap-1">
              <Lightbulb className="w-3.5 h-3.5" />
              Learn
            </TabsTrigger>
          </TabsList>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Transactions Section */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground">Recent Transactions</h2>
                  <AddTransactionDialog onAdd={addTransaction} onCreditCardCharge={handleCreditCardCharge} />
                </div>
                <div className="bg-card rounded-xl border border-border p-4 md:p-6">
                  <TransactionList 
                    transactions={transactions.slice(0, 15)}
                    categories={categories}
                    onDelete={deleteTransaction}
                    onUpdate={updateTransaction}
                    isLoading={transactionsLoading}
                    isMonthLocked={isMonthLocked}
                  />
                </div>
              </div>

              {/* Chart Section */}
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Expense Breakdown
                </h2>
                <ExpenseCategoryChart 
                  transactions={transactions} 
                  categories={categories} 
                />
              </div>
            </div>
          </TabsContent>

          {/* Monthly Summary Tab */}
          <TabsContent value="summary" className="space-y-6">
            {/* Charts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <IncomeVsExpensesChart transactions={transactions} />
              <SavingsTrendChart transactions={transactions} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CreditUsageChart creditCards={creditCards} />
              <ExpenseCategoryChart transactions={transactions} categories={categories} />
            </div>
            <MonthlySummary 
              transactions={transactions} 
              categories={categories} 
            />
          </TabsContent>

          {/* Financial Score Tab */}
          <TabsContent value="score" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <MonthlyScoreCard
                currentScore={currentScore}
                averageScore={getAverageScore()}
                scoreHistory={getScoreHistory()}
                isCurrentMonthLocked={isCurrentMonthLocked}
              />
              <MonthClosureCard
                currentMonth={currentMonthName}
                canClose={!isCurrentMonthLocked}
                onClose={handleCloseMonth}
              />
            </div>
          </TabsContent>

          {/* Savings Goals Tab */}
          <TabsContent value="goals" className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-foreground">Financial Goals</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Total saved: <span className="font-medium text-savings">{formatCurrency(totalSaved)}</span>
                </p>
              </div>
              <AddSavingsGoalDialog onAdd={addGoal} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {goalsLoading ? (
                <>
                  <div className="h-40 bg-muted/50 rounded-xl animate-pulse" />
                  <div className="h-40 bg-muted/50 rounded-xl animate-pulse" />
                </>
              ) : goals.length === 0 ? (
                <div className="col-span-full bg-card rounded-xl border border-border p-6 text-center">
                  <PiggyBank className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No goals yet</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Create your first goal to start tracking
                  </p>
                </div>
              ) : (
                goals.map((goal, index) => (
                  <div key={goal.id} style={{ animationDelay: `${index * 100}ms` }}>
                    <SavingsGoalCard
                      goal={goal}
                      allGoals={goals}
                      bankAccounts={bankAccounts}
                      getAvailableBalance={(accountId) => getComputedBalance(accountId, transactions)}
                      onAddFundsFromAccount={handleAddFundsFromAccount}
                      onWithdrawToAccount={handleWithdrawToAccount}
                      onDelete={deleteGoal}
                      onTransfer={transferFunds}
                    />
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* Credit Cards Tab */}
          <TabsContent value="credit-cards" className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-foreground">Credit Cards</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Total Outstanding: <span className="font-medium text-expense">{formatCurrency(totalOutstanding)}</span>
                </p>
              </div>
              <AddCreditCardDialog onAdd={addCreditCard} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {creditCardsLoading ? (
                <>
                  <div className="h-48 bg-muted/50 rounded-xl animate-pulse" />
                  <div className="h-48 bg-muted/50 rounded-xl animate-pulse" />
                </>
              ) : creditCards.length === 0 ? (
                <div className="col-span-full bg-card rounded-xl border border-border p-6 text-center">
                  <CreditCard className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No credit cards</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Add a credit card to track your spending and payments
                  </p>
                </div>
              ) : (
                creditCards.map((card, index) => (
                  <div key={card.id} style={{ animationDelay: `${index * 100}ms` }}>
                    <CreditCardCard
                      card={card}
                      bankAccounts={bankAccounts}
                      getAvailableBalance={(accountId) => getComputedBalance(accountId, transactions)}
                      onPayBill={handleCreditCardPayment}
                      onDelete={deleteCreditCard}
                    />
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* Debts Tab */}
          <TabsContent value="debts" className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-foreground">Debt Tracker</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Remaining: <span className="font-medium text-expense">{formatCurrency(totalRemaining)}</span>
                </p>
              </div>
              <AddDebtDialog onAdd={addDebt} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {debtsLoading ? (
                <>
                  <div className="h-40 bg-muted/50 rounded-xl animate-pulse" />
                  <div className="h-40 bg-muted/50 rounded-xl animate-pulse" />
                </>
              ) : debts.length === 0 ? (
                <div className="col-span-full bg-card rounded-xl border border-border p-6 text-center">
                  <CreditCard className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No debts tracked</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Add a debt to start tracking your payoff progress
                  </p>
                </div>
              ) : (
                debts.map((debt, index) => (
                  <div key={debt.id} style={{ animationDelay: `${index * 100}ms` }}>
                    <DebtCard
                      debt={debt}
                      onMakePayment={makePayment}
                      onDelete={deleteDebt}
                    />
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* Insights Tab */}
          <TabsContent value="insights" className="space-y-6">
            <FinancialInsightsSection />
          </TabsContent>
        </Tabs>

        {/* Motivational Footer */}
        <div className="mt-12 text-center">
          <p className="text-sm text-muted-foreground">
            Every small step counts. You're doing great! 💪
          </p>
        </div>
      </main>
    </div>
  );
}