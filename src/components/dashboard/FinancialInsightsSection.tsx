import { ExternalLink, BookOpen, Headphones, Lightbulb } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface InsightResource {
  title: string;
  description: string;
  url: string;
  type: 'article' | 'podcast' | 'video';
  source: string;
}

const EDUCATIONAL_RESOURCES: InsightResource[] = [
  {
    title: "The 50/30/20 Budgeting Rule",
    description: "A simple way to manage your money by dividing income into needs, wants, and savings.",
    url: "https://www.investopedia.com/ask/answers/022916/what-502030-budget-rule.asp",
    type: "article",
    source: "Investopedia"
  },
  {
    title: "Building an Emergency Fund",
    description: "Why you need 3-6 months of expenses saved and how to get started.",
    url: "https://www.nerdwallet.com/article/banking/emergency-fund-why-it-matters",
    type: "article",
    source: "NerdWallet"
  },
  {
    title: "Understanding Credit Scores",
    description: "Learn what affects your credit score and how to improve it over time.",
    url: "https://www.creditkarma.com/credit-cards/i/what-is-a-good-credit-score",
    type: "article",
    source: "Credit Karma"
  },
  {
    title: "The Debt Avalanche Method",
    description: "A strategy to pay off debt faster by targeting high-interest balances first.",
    url: "https://www.bankrate.com/personal-finance/debt/how-to-pay-off-debt/",
    type: "article",
    source: "Bankrate"
  },
  {
    title: "Planet Money Podcast",
    description: "Fun and accessible explanations of economics and personal finance.",
    url: "https://www.npr.org/podcasts/510289/planet-money",
    type: "podcast",
    source: "NPR"
  },
  {
    title: "How to Start Investing",
    description: "Beginner's guide to investing with small amounts of money.",
    url: "https://www.fool.com/investing/how-to-invest/",
    type: "article",
    source: "Motley Fool"
  },
];

export function FinancialInsightsSection() {
  const getIcon = (type: InsightResource['type']) => {
    switch (type) {
      case 'podcast':
        return <Headphones className="w-4 h-4" />;
      case 'video':
        return <Lightbulb className="w-4 h-4" />;
      default:
        return <BookOpen className="w-4 h-4" />;
    }
  };

  const getTypeLabel = (type: InsightResource['type']) => {
    switch (type) {
      case 'podcast':
        return 'Podcast';
      case 'video':
        return 'Video';
      default:
        return 'Article';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-accent" />
          <CardTitle className="text-lg">Learn & Grow</CardTitle>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Educational resources to help you make informed decisions. Not financial advice.
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {EDUCATIONAL_RESOURCES.map((resource, index) => (
            <a
              key={index}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block p-3 rounded-lg border border-border bg-secondary/30 hover:bg-secondary/60 hover:border-accent/30 transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {getIcon(resource.type)}
                  <span>{getTypeLabel(resource.type)}</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <h4 className="font-medium text-sm text-foreground mb-1 group-hover:text-accent transition-colors">
                {resource.title}
              </h4>
              <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                {resource.description}
              </p>
              <span className="text-xs text-muted-foreground/70">
                {resource.source}
              </span>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}