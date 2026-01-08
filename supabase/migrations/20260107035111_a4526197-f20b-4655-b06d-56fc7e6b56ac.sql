-- Create a table for user engagement tracking (streaks, last activity)
CREATE TABLE public.user_engagement (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_activity_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.user_engagement ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own engagement" 
ON public.user_engagement 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own engagement" 
ON public.user_engagement 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own engagement" 
ON public.user_engagement 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_user_engagement_updated_at
BEFORE UPDATE ON public.user_engagement
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();