import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, Minus, Calendar, Newspaper, Headphones } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import AudioPlayer from "@/components/AudioPlayer";
import StoryCard from "@/components/StoryCard";
import Footer from "@/components/Footer";
import Chatbot from "@/components/Chatbot";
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

// Generate last 7 dates (today + 6 past days)
const getLast7Dates = () => {
  const dates = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const label = i === 0 ? "Today" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
    dates.push({ dateStr, label, weekday });
  }
  return dates;
};

// Mini impact icon for the weekly view
const ImpactIcon = ({ direction }: { direction: "positive" | "negative" | "neutral" }) => {
  if (direction === "positive") return <TrendingUp className="w-3.5 h-3.5 text-green-500" />;
  if (direction === "negative") return <TrendingDown className="w-3.5 h-3.5 text-red-500" />;
  return <Minus className="w-3.5 h-3.5 text-gray-400" />;
};

// Weekly day card component
const WeekDayCard = ({ dateStr, label, weekday, isSelected, onClick }: {
  dateStr: string;
  label: string;
  weekday: string;
  isSelected: boolean;
  onClick: () => void;
}) => {
  const [data, setData] = useState<DailyData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/data/daily_data_${dateStr}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [dateStr]);

  return (
    <div
      onClick={onClick}
      className={`flex-shrink-0 w-64 rounded-2xl cursor-pointer transition-all duration-300 overflow-hidden border ${isSelected
        ? "shadow-glow border-transparent"
        : "glass border-border/30 hover:shadow-elevation hover:border-border/60"
        }`}
      style={isSelected ? { background: "linear-gradient(135deg, hsl(235 60% 70% / 0.15), hsl(245 55% 75% / 0.15))", borderColor: "hsl(235 60% 70% / 0.5)" } : {}}
    >
      {/* Card Header */}
      <div
        className="px-4 py-3 flex items-center justify-between"
        style={isSelected ? { background: "linear-gradient(135deg, hsl(235 60% 70% / 0.3), hsl(245 55% 75% / 0.3))" } : { background: "rgba(255,255,255,0.04)" }}
      >
        <div>
          <p className="text-xs text-muted-foreground font-medium">{weekday}</p>
          <p className={`text-base font-bold ${isSelected ? "gradient-text" : "text-card-foreground"}`}>{label}</p>
        </div>
        {data && (
          <a
            href={`/?date=${dateStr}`}
            onClick={(e) => e.stopPropagation()}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:scale-110 transition-transform"
            style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
            title="Open full day view"
          >
            <Headphones className="w-4 h-4 text-white" />
          </a>
        )}
      </div>

      {/* Stories List */}
      <div className="px-4 py-3 space-y-2 min-h-[180px]">
        {loading && (
          <div className="flex items-center justify-center h-full py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-transparent"
              style={{ borderTopColor: "hsl(235 60% 70%)" }} />
          </div>
        )}
        {!loading && !data && (
          <p className="text-xs text-muted-foreground text-center py-8">No data available</p>
        )}
        {!loading && data && data.stories.slice(0, 7).map((story) => (
          <div key={story.id} className="flex items-start gap-2">
            <div
              className="flex-shrink-0 w-5 h-5 rounded-md text-white text-[10px] font-bold flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
            >
              {story.rank}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-card-foreground leading-snug line-clamp-2">{story.title}</p>
            </div>
            <ImpactIcon direction={story.impact_direction} />
          </div>
        ))}
      </div>

      {data && (
        <div className="px-4 pb-3">
          <p className="text-[10px] text-muted-foreground">{data.total_stories} stories · Click to expand below</p>
        </div>
      )}
    </div>
  );
};

// Full detail panel shown below the cards when a day is selected
const WeekDetailPanel = ({ dateStr, formatDate }: { dateStr: string; formatDate: (d: string) => string }) => {
  const [data, setData] = useState<DailyData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/data/daily_data_${dateStr}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [dateStr]);

  return (
    <div className="mt-8 glass-strong rounded-3xl p-8 shadow-elevation-lg animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold gradient-text">
          📰 {formatDate(dateStr)}
        </h3>
        <a
          href={`/?date=${dateStr}`}
          className="px-5 py-2 rounded-full text-sm font-medium text-white shadow-glow hover:scale-105 transition-all"
          style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
        >
          🎙️ Full Day View →
        </a>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-transparent"
            style={{ borderTopColor: "hsl(235 60% 70%)" }} />
        </div>
      )}

      {!loading && !data && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No content available for this date.</p>
        </div>
      )}

      {!loading && data && (
        <div className="space-y-4">
          {data.stories.map((story) => (
            <div key={story.id} className="flex items-start gap-4 glass rounded-2xl p-4 hover:shadow-elevation transition-all">
              {/* Rank */}
              <div
                className="flex-shrink-0 w-9 h-9 rounded-xl text-white text-sm font-bold flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
              >
                #{story.rank}
              </div>
              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-card-foreground font-semibold text-sm leading-snug mb-1">{story.title}</p>
                <p className="text-muted-foreground text-xs leading-relaxed line-clamp-2">💡 {story.layman_explanation}</p>
              </div>
              {/* Score + Impact */}
              <div className="flex-shrink-0 flex flex-col items-end gap-1">
                <span className="gradient-text font-bold text-base">{story.scores.total.toFixed(1)}</span>
                <ImpactIcon direction={story.impact_direction} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const Index = () => {
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<DailyData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewingDate, setViewingDate] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"today" | "week">("today");
  const [selectedWeekDate, setSelectedWeekDate] = useState<string>("");

  const weekDates = getLast7Dates();

  useEffect(() => {
    const loadData = async () => {
      try {
        const dateParam = searchParams.get("date");
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        const targetDate = dateParam || today;
        setViewingDate(targetDate);
        setSelectedWeekDate(targetDate);

        const cachedData = localStorage.getItem("daily_data");
        const cacheDate = localStorage.getItem("daily_data_date");

        if (cachedData && cacheDate === targetDate && targetDate === today) {
          setData(JSON.parse(cachedData));
          setIsLoading(false);
          return;
        }

        const jsonPath = `/data/daily_data_${targetDate}.json`;
        const response = await fetch(jsonPath);
        const contentType = response.headers.get("content-type") || "";

        if (!response.ok || !contentType.includes("application/json")) {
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

        if (targetDate === today) {
          localStorage.setItem("daily_data", JSON.stringify(jsonData));
          localStorage.setItem("daily_data_date", today);
        }

        setData(jsonData);
        setIsLoading(false);
      } catch (err) {
        setError("Unable to load today's financial news. Please try again later.");
        setIsLoading(false);
        toast.error("Failed to load news data");
      }
    };

    loadData();
  }, [searchParams]);

  const formatDate = (dateString: string) => {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day);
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
            style={{ borderTopColor: "hsl(var(--gradient-primary-start))" }} />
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
            style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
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
      <header className="glass-strong sticky top-0 z-50 shadow-elevation">
        <div className="container mx-auto px-6 py-5">
          <div className="flex items-center justify-between gap-6">
            {/* Brand */}
            <a href="/" className="flex items-center gap-4 hover:opacity-90 transition-opacity">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-glow relative overflow-hidden flex-shrink-0"
                style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}>
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-semibold gradient-text-vibrant">Daily Finance Podcast</h1>
                <p className="text-sm text-muted-foreground font-light">Discover Global Events & Market Connections</p>
              </div>
            </a>

            {/* Today / Week Tab Switcher */}
            <div className="flex items-center gap-1 glass rounded-full p-1 shadow-elevation">
              <button
                onClick={() => setActiveTab("today")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${activeTab === "today"
                  ? "text-white shadow-glow"
                  : "text-muted-foreground hover:text-card-foreground"
                  }`}
                style={activeTab === "today" ? { background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" } : {}}
              >
                <Newspaper className="w-4 h-4" />
                Today
              </button>
              <button
                onClick={() => setActiveTab("week")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${activeTab === "week"
                  ? "text-white shadow-glow"
                  : "text-muted-foreground hover:text-card-foreground"
                  }`}
                style={activeTab === "week" ? { background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" } : {}}
              >
                <Calendar className="w-4 h-4" />
                Week
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── TODAY VIEW ── */}
      {activeTab === "today" && (
        <main className="container mx-auto px-6 py-12 max-w-6xl">
          {/* Date shown inside content area */}
          <p className="text-lg font-medium gradient-text mb-10">
            📅 {formatDate(viewingDate)}
          </p>

          {/* Audio Player Section */}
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
      )}

      {/* ── WEEK VIEW ── */}
      {activeTab === "week" && (
        <main className="container mx-auto px-6 py-12 max-w-6xl">
          <div className="mb-10">
            <h2 className="text-3xl font-semibold gradient-text mb-2 flex items-center gap-3">
              📊 Week in Review
            </h2>
            <p className="text-muted-foreground text-sm">
              {weekDates[6].label} – {weekDates[0].label} · Click a day card to preview, or{" "}
              <a href={`/?date=${selectedWeekDate}`} className="text-primary underline underline-offset-2">
                open full view →
              </a>
            </p>
          </div>

          {/* Horizontal scrollable week cards */}
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide">
            {weekDates.map(({ dateStr, label, weekday }) => (
              <div key={dateStr} className="snap-start">
                <WeekDayCard
                  dateStr={dateStr}
                  label={label}
                  weekday={weekday}
                  isSelected={selectedWeekDate === dateStr}
                  onClick={() => setSelectedWeekDate(dateStr)}
                />
              </div>
            ))}
          </div>

          {/* Detail panel for selected day */}
          <WeekDetailPanel dateStr={selectedWeekDate} formatDate={formatDate} />
        </main>
      )}

      {/* Footer */}
      <Footer />

      {/* AI Chatbot */}
      <Chatbot />
    </div>
  );
};

export default Index;
