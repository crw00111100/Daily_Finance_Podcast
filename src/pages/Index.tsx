import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import AudioPlayer from "@/components/AudioPlayer";
import StoryCard from "@/components/StoryCard";
import Footer from "@/components/Footer";
import { toast } from "sonner";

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

interface DailyData {
  date: string;
  podcast_url: string;
  total_stories: number;
  stories: Story[];
}

const Index = () => {
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<DailyData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewingDate, setViewingDate] = useState<string>("");

  useEffect(() => {
    const loadData = async () => {
      try {
        // Get date from URL parameter or use today's date in local time zone
        const dateParam = searchParams.get("date");
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; // Format: 2025-10-24 in local time
        const targetDate = dateParam || today;
        setViewingDate(targetDate);
        
        // Check localStorage first (only for current date)
        const cachedData = localStorage.getItem("daily_data");
        const cacheDate = localStorage.getItem("daily_data_date");

        if (cachedData && cacheDate === targetDate && targetDate === today) {
          setData(JSON.parse(cachedData));
          setIsLoading(false);
          return;
        }

        // Load date-specific file
        const jsonPath = `/data/daily_data_${targetDate}.json`;
        if (import.meta.env.DEV) {
          console.log(`Attempting to load: ${jsonPath}`);
        }
        
        const response = await fetch(jsonPath);
        
        if (!response.ok) {
          // If file doesn't exist, fall back to demo data
          if (import.meta.env.DEV) {
            console.warn(`File not found: ${jsonPath}, loading demo data`);
          }
          const demoResponse = await fetch("/data/daily_data_demo.json");
          
          if (demoResponse.ok) {
            const demoData: DailyData = await demoResponse.json();
            setData(demoData);
            if (targetDate === today) {
              toast.info("Today's content is being prepared");
            } else {
              toast.info("Content not available for this date");
            }
          } else {
            throw new Error("Failed to load data");
          }
          
          setIsLoading(false);
          return;
        }

        const jsonData: DailyData = await response.json();

        // Cache the data (only for today)
        if (targetDate === today) {
          localStorage.setItem("daily_data", JSON.stringify(jsonData));
          localStorage.setItem("daily_data_date", today);
        }

        setData(jsonData);
        setIsLoading(false);
        
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error("Error loading data:", err);
        }
        setError("Unable to load today's financial news. Please try again later.");
        setIsLoading(false);
        toast.error("Failed to load news data");
      }
    };

    loadData();
  }, [searchParams]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading today's financial news...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center bg-card p-8 rounded-xl shadow-lg border border-border max-w-md">
          <h2 className="text-2xl font-bold text-card-foreground mb-4">Oops!</h2>
          <p className="text-muted-foreground mb-4">
            {error || "Unable to load today's news. Please refresh the page."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8">
      {/* Header */}
      <header className="bg-card/80 backdrop-blur-sm border-b border-border sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <a href="/" className="block hover:opacity-80 transition-opacity">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
                <TrendingUp className="w-7 h-7 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-card-foreground">Daily Finance Podcast</h1>
                <p className="text-muted-foreground">Discover Global Events & Market Connections</p>
              </div>
            </div>
          </a>
          <p className="text-lg font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            📅 {formatDate(viewingDate)}
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Audio Player Section */}
        <section className="mb-12 animate-fade-in">
          <h2 className="text-2xl font-bold text-card-foreground mb-4 flex items-center gap-2">🎙️ Today's Podcast</h2>
          <AudioPlayer
            targetDate={viewingDate}
            podcastUrl={data.podcast_url}
            onError={() => toast.info("Podcast is being generated. Check back soon!")}
          />
        </section>

        {/* Stories Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-card-foreground flex items-center gap-2">📰 Top Stories</h2>
            <span className="text-sm font-medium text-muted-foreground bg-secondary px-4 py-2 rounded-full">
              {data.total_stories} stories today
            </span>
          </div>

          <div className="space-y-6">
            {data.stories.map((story, index) => (
              <div key={story.id} className="animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                <StoryCard story={story} />
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Index;
