import { useState, useRef, useEffect } from "react";
import { Play, Pause, Volume2, VolumeX, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

interface AudioPlayerProps {
  targetDate: string;
  podcastUrl: string;
  onError?: () => void;
}

const AudioPlayer = ({ targetDate, podcastUrl, onError }: AudioPlayerProps) => {
  const [actualPodcastUrl, setActualPodcastUrl] = useState<string>("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const isSeeking = useRef(false); // ← 改用 useRef 而不是 useState

  useEffect(() => {
    const checkAndSetAudioUrl = async () => {
      // Prioritize DB podcast URL (full Supabase Storage URL), then local files
      const possibleUrls = [
        podcastUrl,
        `/podcasts/podcast_${targetDate}.mp3`,
        `/podcasts/podcast_${targetDate}.m4a`,
      ].filter(Boolean);
      
      for (const url of possibleUrls) {
        try {
          const response = await fetch(url, { method: 'HEAD' });
          if (response.ok) {
            const contentType = response.headers.get("content-type") || "";
            // Skip HTML fallback responses (SPA catch-all)
            if (contentType.includes("text/html")) continue;
            if (import.meta.env.DEV) {
              console.log(`✅ Found audio file: ${url}`);
            }
            setActualPodcastUrl(url);
            setHasError(false);
            setIsLoading(true);
            return;
          }
        } catch (error) {
          if (import.meta.env.DEV) {
            console.log(`⏭️ ${url} does not exist, trying next one`);
          }
        }
      }
      
      if (import.meta.env.DEV) {
        console.warn('⚠️ No audio file found');
      }
      setHasError(true);
      setIsLoading(false);
      onError?.();
    };
    
    checkAndSetAudioUrl();
  }, [targetDate, podcastUrl, onError]);

  useEffect(() => {
    const audio = audioRef.current;
    
    if (!audio || !actualPodcastUrl) {
      if (import.meta.env.DEV) {
        console.log('⏳ Waiting for audio URL...');
      }
      return;
    }

    if (import.meta.env.DEV) {
      console.log('🎵 Setting up audio listeners for:', actualPodcastUrl);
    }

    const handleLoadedMetadata = () => {
      if (import.meta.env.DEV) {
        console.log('📊 Metadata loaded! Duration:', audio.duration);
      }
      setDuration(audio.duration);
      setIsLoading(false);
    };

    const handleTimeUpdate = () => {
      // 使用 ref 检查，避免 re-render
      if (!isSeeking.current) {
        setCurrentTime(audio.currentTime);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    const handleError = (e: Event) => {
      if (import.meta.env.DEV) {
        console.error('❌ Audio error:', e);
      }
      setHasError(true);
      setIsLoading(false);
      onError?.();
    };

    const handleCanPlay = () => {
      if (import.meta.env.DEV) {
        console.log('✅ Audio ready to play');
      }
    };

    // ← 新增：监听 seeking 和 seeked 事件
    const handleSeeking = () => {
      if (import.meta.env.DEV) {
        console.log('🔄 Audio seeking...');
      }
    };

    const handleSeeked = () => {
      if (import.meta.env.DEV) {
        console.log('✅ Audio seeked to:', audio.currentTime);
      }
      isSeeking.current = false;
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("seeking", handleSeeking);
    audio.addEventListener("seeked", handleSeeked);

    audio.load();

    return () => {
      if (import.meta.env.DEV) {
        console.log('🧹 Cleaning up audio listeners');
      }
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("seeking", handleSeeking);
      audio.removeEventListener("seeked", handleSeeked);
    };
  }, [actualPodcastUrl, onError]);

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(err => {
        if (import.meta.env.DEV) {
          console.error('Play failed:', err);
        }
      });
    }
    setIsPlaying(!isPlaying);
  };

  // ← 简化：只用一个函数处理所有跳转
  const handleSeek = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;

    const newTime = value[0];
    
    // 验证时间范围
    if (newTime < 0 || newTime > duration) {
      if (import.meta.env.DEV) {
        console.warn('Invalid seek time:', newTime);
      }
      return;
    }

    if (import.meta.env.DEV) {
      console.log(`⏩ Seeking from ${audio.currentTime.toFixed(2)}s to ${newTime.toFixed(2)}s`);
    }
    
    isSeeking.current = true;
    
    try {
      audio.currentTime = newTime;
      setCurrentTime(newTime);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Seek failed:', error);
      }
      isSeeking.current = false;
    }
  };

  const handleVolumeChange = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio) return;

    const newVolume = value[0];
    audio.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isMuted) {
      audio.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      audio.volume = 0;
      setIsMuted(true);
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time) || time === 0) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const handleDownload = () => {
    if (!actualPodcastUrl) return;
    
    const link = document.createElement('a');
    link.href = actualPodcastUrl;
    link.download = `podcast_${targetDate}.mp3`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (hasError) {
    return (
      <div className="text-center py-8">
        <p className="text-lg mb-2 gradient-text">🎙️ Podcast Generating...</p>
        <p className="text-sm text-muted-foreground font-light">
          Today's podcast is being prepared. Check back soon!
        </p>
      </div>
    );
  }

  return (
    <div>
      <audio 
        ref={audioRef} 
        src={actualPodcastUrl} 
        preload="metadata"
      />
      
      <div className="space-y-6">
        <div className="flex items-center gap-6">
          <Button
            variant="default"
            size="lg"
            onClick={togglePlayPause}
            disabled={isLoading || !actualPodcastUrl}
            className="rounded-full w-16 h-16 flex items-center justify-center shadow-glow hover:scale-105 transition-transform relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))'
            }}
          >
            {isPlaying ? (
              <Pause className="w-7 h-7 text-white" fill="currentColor" />
            ) : (
              <Play className="w-7 h-7 ml-1 text-white" fill="currentColor" />
            )}
          </Button>

          <div className="flex-1">
            <div className="flex items-center gap-4 mb-2">
              <span className="text-sm font-medium text-foreground min-w-[50px] tabular-nums">
                {formatTime(currentTime)}
              </span>
              <div className="flex-1 relative">
                <Slider
                  value={[currentTime]}
                  max={duration || 100}
                  step={0.1}
                  onValueCommit={handleSeek}
                  className="flex-1"
                  disabled={isLoading || !duration}
                />
              </div>
              <span className="text-sm font-medium text-foreground min-w-[50px] tabular-nums">
                {formatTime(duration)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleMute}
              className="rounded-full hover:bg-card-glass transition-all"
            >
              {isMuted ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </Button>
            <Slider
              value={[isMuted ? 0 : volume]}
              max={1}
              step={0.1}
              onValueChange={handleVolumeChange}
              className="w-28"
            />
          </div>
        </div>

        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={handleDownload}
            disabled={isLoading || !actualPodcastUrl}
            className="glass rounded-full gap-2 px-6 py-6 hover:shadow-glow transition-all font-medium"
          >
            <Download className="w-4 h-4" />
            {!actualPodcastUrl ? "Podcast not available" : "Download Podcast"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;