import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface CreditCard {
  id: string;
  user_id: string;
  name: string;
  credit_limit: number;
  outstanding_balance: number;
  due_day: number;
  created_at: string;
  updated_at: string;
}

export function useCreditCards() {
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchCreditCards = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('credit_cards')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setCreditCards(data as CreditCard[]);
    } catch (error) {
      console.error('Error fetching credit cards:', error);
      toast({
        title: "Error",
        description: "Failed to load credit cards.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCreditCards();
  }, [user]);

  const addCreditCard = async (card: {
    name: string;
    credit_limit: number;
    due_day: number;
  }) => {
    if (!user) return;

    const { data, error } = await supabase
      .from('credit_cards')
      .insert({
        user_id: user.id,
        name: card.name,
        credit_limit: card.credit_limit,
        due_day: card.due_day,
        outstanding_balance: 0,
      })
      .select()
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Failed to add credit card.",
        variant: "destructive",
      });
      throw error;
    }

    setCreditCards(prev => [...prev, data as CreditCard]);
    toast({
      title: "Success",
      description: `${card.name} added.`,
    });
  };

  const updateOutstandingBalance = async (cardId: string, amount: number) => {
    const card = creditCards.find(c => c.id === cardId);
    if (!card) return;

    const newBalance = card.outstanding_balance + amount;

    const { error } = await supabase
      .from('credit_cards')
      .update({ outstanding_balance: newBalance })
      .eq('id', cardId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update balance.",
        variant: "destructive",
      });
      throw error;
    }

    setCreditCards(prev => prev.map(c =>
      c.id === cardId ? { ...c, outstanding_balance: newBalance } : c
    ));
  };

  const payBill = async (cardId: string, amount: number) => {
    const card = creditCards.find(c => c.id === cardId);
    if (!card) return;

    const newBalance = Math.max(0, card.outstanding_balance - amount);

    const { error } = await supabase
      .from('credit_cards')
      .update({ outstanding_balance: newBalance })
      .eq('id', cardId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to process payment.",
        variant: "destructive",
      });
      throw error;
    }

    setCreditCards(prev => prev.map(c =>
      c.id === cardId ? { ...c, outstanding_balance: newBalance } : c
    ));

    return newBalance;
  };

  const deleteCreditCard = async (id: string) => {
    const { error } = await supabase
      .from('credit_cards')
      .delete()
      .eq('id', id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete credit card.",
        variant: "destructive",
      });
      return;
    }

    setCreditCards(prev => prev.filter(c => c.id !== id));
    toast({
      title: "Deleted",
      description: "Credit card removed.",
    });
  };

  // Calculate total credit usage
  const totalOutstanding = creditCards.reduce((sum, c) => sum + Number(c.outstanding_balance), 0);
  const totalCreditLimit = creditCards.reduce((sum, c) => sum + Number(c.credit_limit), 0);
  const totalAvailableCredit = totalCreditLimit - totalOutstanding;

  // Check cards with due dates approaching (within 5 days)
  const getCardsWithDueSoon = () => {
    const today = new Date();
    const currentDay = today.getDate();
    
    return creditCards.filter(card => {
      if (card.outstanding_balance <= 0) return false;
      
      const dueDay = card.due_day;
      let daysUntilDue: number;
      
      if (dueDay >= currentDay) {
        daysUntilDue = dueDay - currentDay;
      } else {
        // Due date is in next month
        const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        daysUntilDue = (daysInMonth - currentDay) + dueDay;
      }
      
      return daysUntilDue <= 5 && daysUntilDue >= 0;
    });
  };

  return {
    creditCards,
    isLoading,
    addCreditCard,
    updateOutstandingBalance,
    payBill,
    deleteCreditCard,
    totalOutstanding,
    totalCreditLimit,
    totalAvailableCredit,
    getCardsWithDueSoon,
    refetch: fetchCreditCards,
  };
}
