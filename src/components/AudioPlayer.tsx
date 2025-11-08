import { useState, useRef, useEffect } from "react";
import { Play, Pause, Volume2, VolumeX } from "lucide-react";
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

  // ===== Check if audio file exists =====
  useEffect(() => {
    const checkAndSetAudioUrl = async () => {
      const possibleUrls = [
        `/podcasts/podcast_${targetDate}.mp3`,
        `/podcasts/podcast_${targetDate}.m4a`,
        podcastUrl,
      ];
      
      for (const url of possibleUrls) {
        try {
          const response = await fetch(url, { method: 'HEAD' });
          if (response.ok) {
            console.log(`✅ Found audio file: ${url}`);
            setActualPodcastUrl(url);
            setHasError(false);
            setIsLoading(true); // ← 重要：重置loading状态
            return;
          }
        } catch (error) {
          console.log(`⏭️ ${url} does not exist, trying next one`);
        }
      }
      
      console.warn('⚠️ No audio file found');
      setHasError(true);
      setIsLoading(false);
      onError?.();
    };
    
    checkAndSetAudioUrl();
  }, [targetDate, podcastUrl, onError]);

  // ===== Setup audio event listeners =====
  // 修复：添加 actualPodcastUrl 依赖
  useEffect(() => {
    const audio = audioRef.current;
    
    // 如果URL还没设置，不添加监听器
    if (!audio || !actualPodcastUrl) {
      console.log('⏳ Waiting for audio URL...');
      return;
    }

    console.log('🎵 Setting up audio listeners for:', actualPodcastUrl);

    const handleLoadedMetadata = () => {
      console.log('📊 Metadata loaded! Duration:', audio.duration);
      setDuration(audio.duration);
      setIsLoading(false);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    const handleError = (e: Event) => {
      console.error('❌ Audio error:', e);
      setHasError(true);
      setIsLoading(false);
      onError?.();
    };

    const handleCanPlay = () => {
      console.log('✅ Audio ready to play');
    };

    // 添加所有事件监听
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    audio.addEventListener("canplay", handleCanPlay);

    // 强制重新加载audio
    audio.load();

    return () => {
      console.log('🧹 Cleaning up audio listeners');
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("canplay", handleCanPlay);
    };
  }, [actualPodcastUrl, onError]); // ← 关键修复：添加 actualPodcastUrl

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(err => {
        console.error('Play failed:', err);
      });
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = value[0];
    setCurrentTime(value[0]);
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

  if (hasError) {
    return (
      <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
        <div className="text-center">
          <p className="text-muted-foreground mb-2">🎙️ Podcast Generating...</p>
          <p className="text-sm text-muted-foreground">
            Today's podcast is being prepared. Check back soon!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <audio 
        ref={audioRef} 
        src={actualPodcastUrl} 
        preload="metadata"
      />
      
      <div className="flex items-center gap-4">
        <Button
          variant="default"
          size="lg"
          onClick={togglePlayPause}
          disabled={isLoading || !actualPodcastUrl}
          className="rounded-full w-14 h-14 flex items-center justify-center bg-primary hover:bg-primary/90"
        >
          {isPlaying ? (
            <Pause className="w-6 h-6" fill="currentColor" />
          ) : (
            <Play className="w-6 h-6 ml-1" fill="currentColor" />
          )}
        </Button>

        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-muted-foreground min-w-[45px]">
              {formatTime(currentTime)}
            </span>
            <Slider
              value={[currentTime]}
              max={duration || 100}
              step={1}
              onValueChange={handleSeek}
              className="flex-1"
              disabled={isLoading || !duration}
            />
            <span className="text-sm font-medium text-muted-foreground min-w-[45px]">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleMute}
            className="rounded-full"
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
            className="w-24"
          />
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;