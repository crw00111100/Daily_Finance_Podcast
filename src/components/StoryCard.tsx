import { useState } from "react";
import { ChevronDown, ExternalLink, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Story {
  id: number;
  rank: number;
  title: string;
  reasoning_chain: string;
  layman_explanation: string;
  affected_companies: string[];
  impact_direction: "positive" | "negative" | "neutral";
  source_url: string;
  scores: {
    total: number;
  };
}

interface StoryCardProps {
  story: Story;
}

const StoryCard = ({ story }: StoryCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getImpactIcon = () => {
    switch (story.impact_direction) {
      case "positive":
        return <TrendingUp className="w-5 h-5 impact-positive" />;
      case "negative":
        return <TrendingDown className="w-5 h-5 impact-negative" />;
      case "neutral":
        return <Minus className="w-5 h-5 impact-neutral" />;
    }
  };

  const getImpactColor = () => {
    switch (story.impact_direction) {
      case "positive":
        return "text-green-600 bg-green-50 border-green-200";
      case "negative":
        return "text-red-600 bg-red-50 border-red-200";
      case "neutral":
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  return (
    <div className="glass-strong rounded-3xl shadow-elevation hover-lift overflow-hidden">
      {/* Title Bar */}
      <div
        className="p-8 cursor-pointer hover:bg-card-glass/50 transition-all"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start gap-6">
          {/* Rank Badge with gradient */}
          <div 
            className="flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-glow"
            style={{
              background: `linear-gradient(135deg, hsl(var(--gradient-primary-start)), hsl(var(--gradient-secondary-start)))`
            }}
          >
            #{story.rank}
          </div>

          {/* Title and Score */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-6 mb-3">
              <h3 className="text-2xl font-semibold text-card-foreground leading-snug">
                {story.title}
              </h3>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-3xl font-semibold gradient-text">
                  {story.scores.total.toFixed(1)}
                </span>
                <span className="text-base text-muted-foreground font-light">/10</span>
              </div>
            </div>

            {/* Layman Explanation (Always Visible) */}
            <p className="text-muted-foreground leading-relaxed text-base font-light">
              💡 {story.layman_explanation}
            </p>
          </div>

          {/* Expand Icon */}
          <ChevronDown
            className={`w-6 h-6 text-muted-foreground flex-shrink-0 transition-transform duration-300 ${
              isExpanded ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-8 pb-8 space-y-6 animate-accordion-down">
          {/* Reasoning Chain */}
          <div className="glass rounded-2xl p-6 shadow-elevation">
            <h4 className="font-semibold text-card-foreground mb-3 flex items-center gap-2 text-lg">
              🔗 Reasoning Chain
            </h4>
            <p className="text-sm text-muted-foreground font-mono leading-relaxed">
              {story.reasoning_chain}
            </p>
          </div>

          {/* Affected Companies */}
          <div>
            <h4 className="font-semibold text-card-foreground mb-3 flex items-center gap-2 text-lg">
              🏢 Affected Companies
            </h4>
            <div className="flex flex-wrap gap-3">
              {story.affected_companies.map((company, index) => (
                <Badge
                  key={index}
                  variant="secondary"
                  className="glass px-4 py-2 text-sm font-medium rounded-full shadow-elevation"
                >
                  {company}
                </Badge>
              ))}
            </div>
          </div>

          {/* Market Impact */}
          <div>
            <h4 className="font-semibold text-card-foreground mb-3 flex items-center gap-2 text-lg">
              📊 Market Impact
            </h4>
            <div className={`inline-flex items-center gap-3 px-6 py-3 rounded-full glass shadow-elevation ${getImpactColor()}`}>
              {getImpactIcon()}
              <span className="font-semibold capitalize">{story.impact_direction}</span>
            </div>
          </div>

          {/* Original Source */}
          <div className="pt-2">
            <Button
              variant="outline"
              className="w-full justify-start gap-3 glass rounded-2xl py-6 hover:shadow-glow transition-all font-medium"
              asChild
            >
              <a href={story.source_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-5 h-5" />
                Read Original Article
              </a>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StoryCard;
