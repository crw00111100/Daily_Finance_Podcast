import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";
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
  const [data, setData] = useState<DailyData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUsingDemoData, setIsUsingDemoData] = useState(false);
  const [audioFileExists, setAudioFileExists] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const today = new Date().toISOString().split("T")[0];
        
        // Try to fetch today's data file
        const todayDataUrl = `/data/daily_data_${today}.json`;
        const response = await fetch(todayDataUrl);
        
        let jsonData: DailyData;
        let usingDemo = false;
        
        if (response.ok) {
          jsonData = await response.json();
        } else {
          // Fall back to demo data
          const demoResponse = await fetch("/data/daily_data.json");
          if (!demoResponse.ok) {
            throw new Error("Failed to load demo data");
          }
          jsonData = await demoResponse.json();
          usingDemo = true;
        }
        
        // Check if today's audio file exists
        const todayAudioUrl = `/podcasts/daily_podcast_${today}.m4a`;
        const audioResponse = await fetch(todayAudioUrl, { method: 'HEAD' });
        const audioExists = audioResponse.ok;
        
        // If .m4a doesn't exist, try .mp3
        if (!audioExists) {
          const mp3AudioUrl = `/podcasts/daily_podcast_${today}.mp3`;
          const mp3Response = await fetch(mp3AudioUrl, { method: 'HEAD' });
          if (mp3Response.ok) {
            jsonData.podcast_url = mp3AudioUrl;
            setAudioFileExists(true);
          } else {
            setAudioFileExists(false);
          }
        } else {
          jsonData.podcast_url = todayAudioUrl;
          setAudioFileExists(true);
        }
        
        setData(jsonData);
        setIsUsingDemoData(usingDemo);
        setIsLoading(false);
      } catch (err) {
        console.error("Error loading data:", err);
        setIsLoading(false);
        toast.error("Failed to load news data");
      }
    };

    loadData();
  }, []);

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

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center bg-card p-8 rounded-xl shadow-lg border border-border max-w-md">
          <h2 className="text-2xl font-bold text-card-foreground mb-4">Oops!</h2>
          <p className="text-muted-foreground mb-4">
            Unable to load today's news. Please refresh the page.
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
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
              <TrendingUp className="w-7 h-7 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-card-foreground">
                Daily Finance Podcast
              </h1>
              <p className="text-muted-foreground">
                Discover Global Events & Market Connections
              </p>
            </div>
          </div>
          <p className="text-lg font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            📅 {formatDate(data.date)}
          </p>
          
          {isUsingDemoData && (
            <div className="mt-4 bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 px-4 py-2 rounded-lg text-sm">
              📅 Updating today's content, currently showing demo data
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Audio Player Section */}
        <section className="mb-12 animate-fade-in">
          <h2 className="text-2xl font-bold text-card-foreground mb-4 flex items-center gap-2">
            🎙️ Today's Podcast
          </h2>
          {audioFileExists ? (
            <AudioPlayer 
              podcastUrl={data.podcast_url}
              onError={() => toast.info("Podcast is being generated. Check back soon!")}
            />
          ) : (
            <div className="bg-card border border-border rounded-xl p-8 text-center">
              <p className="text-lg text-muted-foreground">
                🎙️ Podcast Generating... Today's podcast is being prepared. Check back soon!
              </p>
            </div>
          )}
        </section>

        {/* Stories Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-card-foreground flex items-center gap-2">
              📰 Top Stories
            </h2>
            <span className="text-sm font-medium text-muted-foreground bg-secondary px-4 py-2 rounded-full">
              {data.total_stories} stories today
            </span>
          </div>

          <div className="space-y-6">
            {data.stories.map((story, index) => (
              <div
                key={story.id}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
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
