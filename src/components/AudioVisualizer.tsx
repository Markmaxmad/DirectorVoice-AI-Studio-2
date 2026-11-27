import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  Repeat,
  Sparkles,
} from 'lucide-react';

interface AudioVisualizerProps {
  audioUrl: string | null;
  durationSec: number;
  takeLabel?: string;
  onDownload?: () => void;
  autoPlay?: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  audioUrl,
  durationSec,
  takeLabel = 'take',
  autoPlay = false,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [actualDuration, setActualDuration] = useState(durationSec || 0);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [audioBufferPeaks, setAudioBufferPeaks] = useState<number[]>([]);

  // Format time utility mm:ss.s
  const formatTime = (seconds: number) => {
    if (!isFinite(seconds) || seconds < 0) return '00:00.0';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const tenths = Math.floor((seconds % 1) * 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${tenths}`;
  };

  // Decode audio peaks when audioUrl changes for static waveform display
  useEffect(() => {
    if (!audioUrl) {
      setAudioBufferPeaks([]);
      setCurrentTime(0);
      setIsPlaying(false);
      return;
    }

    let isMounted = true;

    async function loadPeaks() {
      try {
        const response = await fetch(audioUrl!);
        const arrayBuffer = await response.arrayBuffer();
        const tempCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        const decodedBuffer = await tempCtx.decodeAudioData(arrayBuffer);

        if (!isMounted) return;
        setActualDuration(decodedBuffer.duration);

        // Compute 80 peak samples
        const channelData = decodedBuffer.getChannelData(0);
        const samples = 80;
        const blockSize = Math.floor(channelData.length / samples);
        const peaks: number[] = [];

        for (let i = 0; i < samples; i++) {
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(channelData[i * blockSize + j] || 0);
          }
          const avg = sum / (blockSize || 1);
          peaks.push(Math.min(1, avg * 3.5)); // Boost amplitude slightly for visual appeal
        }

        setAudioBufferPeaks(peaks);
        tempCtx.close();
      } catch (err) {
        console.warn('Could not extract waveform peaks:', err);
      }
    }

    loadPeaks();

    return () => {
      isMounted = false;
    };
  }, [audioUrl]);

  // Connect AudioContext for live frequency spectrum
  const ensureAudioContext = useCallback(() => {
    if (!audioRef.current) return;
    if (!audioContextRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.8;

      try {
        const source = ctx.createMediaElementSource(audioRef.current);
        source.connect(analyser);
        analyser.connect(ctx.destination);
        sourceRef.current = source;
        analyserRef.current = analyser;
        audioContextRef.current = ctx;
      } catch (e) {
        console.warn('AudioContext source setup notice:', e);
      }
    }

    if (audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, []);

  // Play / Pause toggle
  const togglePlay = useCallback(() => {
    if (!audioRef.current || !audioUrl) return;
    ensureAudioContext();

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch((e) => {
        console.error('Playback error:', e);
      });
    }
  }, [audioUrl, isPlaying, ensureAudioContext]);

  // Autoplay handler when new take arrives
  useEffect(() => {
    if (autoPlay && audioUrl && audioRef.current) {
      ensureAudioContext();
      audioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(() => {
        // Autoplay may be restricted by browser until click
      });
    }
  }, [audioUrl, autoPlay, ensureAudioContext]);

  // Canvas visualizer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isRunning = true;

    const render = () => {
      if (!isRunning) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const progress = actualDuration > 0 ? currentTime / actualDuration : 0;
      const progressX = width * progress;

      if (isPlaying && analyserRef.current) {
        // Live frequency bars
        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);

        const barCount = 48;
        const barWidth = (width / barCount) * 0.75;
        const gap = (width / barCount) * 0.25;

        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i / barCount) * bufferLength);
          const value = dataArray[dataIndex] / 255;
          const barHeight = Math.max(4, value * (height - 8));
          const x = i * (barWidth + gap);
          const y = (height - barHeight) / 2;

          const isPlayed = x <= progressX;

          // Gradient
          const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
          if (isPlayed) {
            gradient.addColorStop(0, '#f59e0b'); // amber-500
            gradient.addColorStop(0.5, '#eab308'); // yellow-500
            gradient.addColorStop(1, '#06b6d4'); // cyan-500
          } else {
            gradient.addColorStop(0, '#334155'); // slate-700
            gradient.addColorStop(1, '#1e293b'); // slate-800
          }

          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 2);
          ctx.fill();
        }
      } else if (audioBufferPeaks.length > 0) {
        // Static decoded waveform peaks
        const barCount = audioBufferPeaks.length;
        const barWidth = (width / barCount) * 0.7;
        const gap = (width / barCount) * 0.3;

        for (let i = 0; i < barCount; i++) {
          const peak = audioBufferPeaks[i];
          const barHeight = Math.max(4, peak * (height - 12));
          const x = i * (barWidth + gap);
          const y = (height - barHeight) / 2;
          const isPlayed = x <= progressX;

          ctx.fillStyle = isPlayed ? '#f59e0b' : '#334155';
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 2);
          ctx.fill();
        }
      } else {
        // Idle placeholder line
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw playback needle / cursor
      if (progress > 0) {
        ctx.strokeStyle = '#38bdf8'; // sky-400
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(progressX, 2);
        ctx.lineTo(progressX, height - 2);
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(progressX, 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      isRunning = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, currentTime, actualDuration, audioBufferPeaks]);

  // Handle Scrubbing
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !actualDuration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = ratio * actualDuration;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Speed toggle
  const changeSpeed = (rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  // Volume change
  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
    }
    if (val > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    audioRef.current.muted = nextMuted;
  };

  const downloadWav = () => {
    if (!audioUrl) return;
    const cleanLabel = takeLabel.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    const filename = `${cleanLabel}_${Date.now()}.wav`;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-md">
      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        src={audioUrl || undefined}
        loop={isLooping}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onEnded={() => {
          if (!isLooping) setIsPlaying(false);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setActualDuration(audioRef.current.duration);
          }
        }}
      />

      {/* Top Header info */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            MASTER OUT
          </div>
          <span className="text-xs text-slate-400 font-mono">
            24kHz • 16-bit Mono PCM (WAV)
          </span>
        </div>

        <div className="flex items-center gap-1 font-mono text-xs">
          <span className="text-amber-400 font-semibold">{formatTime(currentTime)}</span>
          <span className="text-slate-600">/</span>
          <span className="text-slate-400">{formatTime(actualDuration)}</span>
        </div>
      </div>

      {/* Waveform Canvas with click to seek */}
      <div
        onClick={handleSeek}
        className="relative w-full h-24 bg-slate-950/80 rounded-lg overflow-hidden border border-slate-800/80 cursor-pointer group"
      >
        <canvas
          ref={canvasRef}
          width={640}
          height={96}
          className="w-full h-full block"
        />

        {/* Hover scrub indicator */}
        <div className="absolute inset-0 bg-amber-500/0 group-hover:bg-amber-500/[0.03] transition-colors pointer-events-none" />

        {!audioUrl && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 font-mono pointer-events-none">
            [No Take Loaded - Click 'Record / Direct Take' Below]
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-2 border-t border-slate-800/60">
        {/* Left: Playback controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!audioUrl}
            onClick={togglePlay}
            className={`flex items-center justify-center w-10 h-10 rounded-full font-medium transition-all shadow-lg ${
              !audioUrl
                ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                : isPlaying
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-amber-500/20'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-emerald-500/20 hover:scale-105'
            }`}
            title={isPlaying ? 'Pause' : 'Play (Space)'}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current translate-x-0.5" />
            )}
          </button>

          <button
            type="button"
            disabled={!audioUrl}
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.currentTime = 0;
                setCurrentTime(0);
              }
            }}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Rewind to start"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={!audioUrl}
            onClick={() => setIsLooping(!isLooping)}
            className={`p-2 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
              isLooping
                ? 'text-amber-400 bg-amber-500/20 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
            }`}
            title={isLooping ? 'Looping enabled' : 'Toggle loop'}
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>

        {/* Center: Playback Speed selector */}
        <div className="flex items-center gap-1 bg-slate-950/60 p-1 rounded-lg border border-slate-800 text-xs font-mono">
          {[0.75, 1, 1.25, 1.5].map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => changeSpeed(rate)}
              className={`px-2 py-0.5 rounded transition-colors ${
                playbackRate === rate
                  ? 'bg-slate-800 text-amber-400 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>

        {/* Right: Volume & Download */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              className="text-slate-400 hover:text-slate-200 transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-red-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolume}
              className="w-16 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
              title="Volume"
            />
          </div>

          <button
            type="button"
            disabled={!audioUrl}
            onClick={downloadWav}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:border-slate-600"
            title="Download Master WAV Audio"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Export WAV</span>
          </button>
        </div>
      </div>
    </div>
  );
};
