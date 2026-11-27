import React from 'react';
import { AudioTake } from '../types';
import { Play, Download, Trash2, Clock, Mic, CheckCircle2 } from 'lucide-react';

interface TakesHistoryProps {
  takes: AudioTake[];
  activeTakeId: string | null;
  onSelectTake: (take: AudioTake) => void;
  onDeleteTake: (takeId: string) => void;
  onClearAll: () => void;
}

export const TakesHistory: React.FC<TakesHistoryProps> = ({
  takes,
  activeTakeId,
  onSelectTake,
  onDeleteTake,
  onClearAll,
}) => {
  if (takes.length === 0) {
    return (
      <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl bg-slate-900/30">
        <Mic className="w-8 h-8 mx-auto text-slate-600 mb-2 stroke-1" />
        <h4 className="text-sm font-medium text-slate-400">No Recorded Takes Yet</h4>
        <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
          Hit "Record / Direct Take" to generate your first voiceover take. Your session history and audio clips will appear here.
        </p>
      </div>
    );
  }

  const formatSec = (s: number) => {
    return `${s.toFixed(1)}s`;
  };

  const formatSize = (bytes: number) => {
    return `${(bytes / 1024).toFixed(0)} KB`;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Session Reel ({takes.length} {takes.length === 1 ? 'Take' : 'Takes'})
          </span>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs text-slate-500 hover:text-red-400 transition-colors"
        >
          Clear Reel
        </button>
      </div>

      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
        {takes.map((take) => {
          const isActive = take.id === activeTakeId;
          return (
            <div
              key={take.id}
              onClick={() => onSelectTake(take)}
              className={`p-3 rounded-xl border transition-all cursor-pointer group ${
                isActive
                  ? 'bg-amber-500/10 border-amber-500/40 shadow-lg shadow-amber-500/5'
                  : 'bg-slate-900/70 border-slate-800/80 hover:bg-slate-800/60 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                        : 'bg-slate-800 text-slate-300 group-hover:bg-slate-700'
                    }`}
                  >
                    #{take.takeNumber}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-200">
                        Take {take.takeNumber}
                      </span>
                      {isActive && (
                        <span className="flex items-center gap-1 text-[10px] text-amber-400 font-mono bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          <CheckCircle2 className="w-3 h-3" />
                          Loaded in Master
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5 font-mono">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {formatSec(take.durationSec)}
                      </span>
                      <span>•</span>
                      <span>{formatSize(take.sizeBytes)}</span>
                      <span>•</span>
                      <span className="text-amber-400/90 truncate max-w-[120px]">
                        {take.voices}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const a = document.createElement('a');
                      a.href = take.audioUrl;
                      a.download = `take_${take.takeNumber}.wav`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
                    title="Download Take WAV"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTake(take.id);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
                    title="Delete Take"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Transcript Preview */}
              <div className="mt-2 text-xs text-slate-400/90 line-clamp-2 bg-slate-950/40 p-2 rounded-lg border border-slate-900/60 font-serif italic">
                "{take.transcriptSnippet}"
              </div>

              {/* Scene badge */}
              {take.scene && (
                <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500 font-sans truncate">
                  <span className="text-slate-600 font-medium">Scene:</span>
                  <span className="truncate">{take.scene}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
