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
          <div className="animate-spin rounded-full h-20 w-20 border-4 border-transparent border-t-gradient-primary-start mx-auto mb-6 shadow-glow" 
               style={{ borderTopColor: 'hsl(var(--gradient-primary-start))' }}></div>
          <p className="text-lg gradient-text font-medium">Loading today's financial news...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center glass-strong p-12 rounded-3xl shadow-elevation-lg max-w-md">
          <h2 className="text-3xl font-semibold gradient-text mb-4">Oops!</h2>
          <p className="text-muted-foreground mb-6 leading-relaxed">
            {error || "Unable to load today's news. Please refresh the page."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-8 py-4 rounded-full shadow-glow hover:scale-105 transition-all font-medium text-white"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--gradient-primary-start)), hsl(var(--gradient-secondary-start)))'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8">
      {/* Header with gradient overlay */}
      <header className="glass-strong sticky top-0 z-50 shadow-elevation">
        <div className="container mx-auto px-6 py-8">
          <a href="/" className="block hover:opacity-90 transition-opacity">
            <div className="flex items-center gap-4 mb-3">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-glow relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-gradient-primary-start to-gradient-secondary-start opacity-90"></div>
                <TrendingUp className="w-8 h-8 text-white relative z-10" />
              </div>
              <div>
                <h1 className="text-4xl font-semibold gradient-text-vibrant">Daily Finance Podcast</h1>
                <p className="text-muted-foreground font-light">Discover Global Events & Market Connections</p>
              </div>
            </div>
          </a>
          <p className="text-xl font-medium gradient-text">
            📅 {formatDate(viewingDate)}
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-12 max-w-6xl">
        {/* Audio Player Section - Hero Card */}
        <section className="mb-16 animate-fade-in float">
          <h2 className="text-3xl font-semibold gradient-text mb-6 flex items-center gap-3">
            🎙️ Today's Podcast
          </h2>
          <div className="glass-strong rounded-3xl p-8 shadow-elevation-lg hover-lift">
            <AudioPlayer
              targetDate={viewingDate}
              podcastUrl={data.podcast_url}
              onError={() => toast.info("Podcast is being generated. Check back soon!")}
            />
          </div>
        </section>

        {/* Stories Section */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-semibold gradient-text flex items-center gap-3">
              📰 Top Stories
            </h2>
            <span className="glass px-6 py-3 rounded-full text-sm font-medium shadow-elevation">
              {data.total_stories} stories today
            </span>
          </div>

          <div className="space-y-8">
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
