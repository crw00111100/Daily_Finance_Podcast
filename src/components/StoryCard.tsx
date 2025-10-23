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
    <div className="bg-card rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-border overflow-hidden card-hover">
      {/* Title Bar */}
      <div
        className="p-6 cursor-pointer hover:bg-accent/5 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start gap-4">
          {/* Rank Badge */}
          <div className="rank-badge flex-shrink-0">
            #{story.rank}
          </div>

          {/* Title and Score */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4 mb-2">
              <h3 className="text-xl font-bold text-card-foreground leading-tight">
                {story.title}
              </h3>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  {story.scores.total.toFixed(1)}
                </span>
                <span className="text-sm text-muted-foreground">/10</span>
              </div>
            </div>

            {/* Layman Explanation (Always Visible) */}
            <p className="text-muted-foreground leading-relaxed">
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
        <div className="px-6 pb-6 space-y-4 animate-accordion-down">
          {/* Reasoning Chain */}
          <div className="bg-secondary/50 rounded-lg p-4 border border-border">
            <h4 className="font-semibold text-card-foreground mb-2 flex items-center gap-2">
              🔗 Reasoning Chain
            </h4>
            <p className="text-sm text-muted-foreground font-mono leading-relaxed">
              {story.reasoning_chain}
            </p>
          </div>

          {/* Affected Companies */}
          <div>
            <h4 className="font-semibold text-card-foreground mb-2 flex items-center gap-2">
              🏢 Affected Companies
            </h4>
            <div className="flex flex-wrap gap-2">
              {story.affected_companies.map((company, index) => (
                <Badge
                  key={index}
                  variant="secondary"
                  className="text-sm px-3 py-1 bg-primary/10 text-primary border border-primary/20"
                >
                  {company}
                </Badge>
              ))}
            </div>
          </div>

          {/* Impact Direction */}
          <div>
            <h4 className="font-semibold text-card-foreground mb-2 flex items-center gap-2">
              📊 Market Impact
            </h4>
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border ${getImpactColor()}`}>
              {getImpactIcon()}
              <span className="font-semibold capitalize">{story.impact_direction}</span>
            </div>
          </div>

          {/* Source Link */}
          <div>
            <Button
              variant="outline"
              className="w-full justify-between"
              asChild
            >
              <a href={story.source_url} target="_blank" rel="noopener noreferrer">
                <span>🔍 Read Original Source</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StoryCard;
