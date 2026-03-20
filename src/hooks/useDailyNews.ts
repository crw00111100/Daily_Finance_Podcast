import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Story {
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

export interface DailyData {
  date: string;
  podcast_url: string;
  total_stories: number;
  stories: Story[];
}

export function useDailyNews(date: string, { useDemoFallback = false } = {}) {
  const [data, setData] = useState<DailyData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!date) return;

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        // Try database first
        const { data: row, error: dbError } = await supabase
          .from("daily_news")
          .select("*")
          .eq("date", date)
          .maybeSingle();

        if (cancelled) return;

        if (row && !dbError) {
          const stories = (Array.isArray(row.stories) ? row.stories : []) as unknown as Story[];
          setData({
            date: row.date,
            podcast_url: row.podcast_url || "",
            total_stories: row.total_stories,
            stories,
          });
          setIsLoading(false);
          return;
        }

        // Fallback: try static file
        const fileRes = await fetch(`/data/daily_data_${date}.json`);
        const ct = fileRes.headers.get("content-type") || "";
        if (fileRes.ok && ct.includes("application/json")) {
          const jsonData: DailyData = await fileRes.json();
          if (!cancelled) {
            setData(jsonData);
            setIsLoading(false);
          }
          return;
        }

        // Only use demo fallback if explicitly requested (main page today view)
        if (useDemoFallback) {
          try {
            const demoRes = await fetch("/data/daily_data_demo.json");
            if (demoRes.ok) {
              const demo: DailyData = await demoRes.json();
              if (!cancelled) { setData(demo); setIsLoading(false); }
              return;
            }
          } catch {}
        }

        // No data available
        if (!cancelled) {
          setData(null);
          setIsLoading(false);
        }
      } catch {
        if (!cancelled) {
          setData(null);
          setError("Unable to load data");
          setIsLoading(false);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [date, useDemoFallback]);

  return { data, isLoading, error };
}
