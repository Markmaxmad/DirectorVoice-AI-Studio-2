import React, { useState, useRef } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Plus,
  Trash2,
  Download,
  Upload,
  Check,
  Users,
  User,
  X,
} from 'lucide-react';
import { SavedVoiceConfig } from '../types';

interface SavedVoicesPanelProps {
  savedConfigs: SavedVoiceConfig[];
  activeConfigId: string | null;
  onSaveCurrent: (name: string, includeTranscript: boolean) => void;
  onLoadConfig: (config: SavedVoiceConfig) => void;
  onDeleteConfig: (id: string) => void;
  onImportConfigs: (configs: SavedVoiceConfig[]) => void;
}

export const SavedVoicesPanel: React.FC<SavedVoicesPanelProps> = ({
  savedConfigs,
  activeConfigId,
  onSaveCurrent,
  onLoadConfig,
  onDeleteConfig,
  onImportConfigs,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [configName, setConfigName] = useState('');
  const [includeTranscript, setIncludeTranscript] = useState(false);
  const [justSavedMsg, setJustSavedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = configName.trim();
    if (!trimmed) return;
    onSaveCurrent(trimmed, includeTranscript);
    setJustSavedMsg(`"${trimmed}" guardada`);
    setConfigName('');
    setIncludeTranscript(false);
    setIsAdding(false);
    setTimeout(() => setJustSavedMsg(null), 2500);
  };

  const handleExportJson = () => {
    if (savedConfigs.length === 0) return;
    const blob = new Blob([JSON.stringify(savedConfigs, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mis-voces-directorvoice.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const valid = list.filter(
        (item): item is SavedVoiceConfig =>
          item && typeof item.name === 'string' && typeof item.speaker1Voice === 'string'
      );
      if (valid.length > 0) {
        onImportConfigs(valid);
        setJustSavedMsg(`${valid.length} importada(s)`);
        setTimeout(() => setJustSavedMsg(null), 2500);
      }
    } catch {
      // Ignore malformed JSON files
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Bookmark className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-slate-200">
            Mis Configuraciones de Voz ({savedConfigs.length})
          </h3>
          {justSavedMsg && (
            <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              <Check className="w-3 h-3" />
              {justSavedMsg}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            title="Importar configuraciones desde archivo .json"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          {savedConfigs.length > 0 && (
            <button
              type="button"
              onClick={handleExportJson}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
              title="Exportar mis voces guardadas a archivo .json"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors shadow-sm"
          >
            {isAdding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isAdding ? 'Cancelar' : 'Guardar Voz Actual'}</span>
          </button>
        </div>
      </div>

      {/* Inline Save Form */}
      {isAdding && (
        <form
          onSubmit={handleConfirmSave}
          className="bg-slate-950/80 border border-amber-500/30 rounded-lg p-3 space-y-2.5"
        >
          <div>
            <label className="text-[11px] text-slate-300 font-medium block mb-1">
              Nombre para esta configuración de voz:
            </label>
            <input
              type="text"
              autoFocus
              value={configName}
              onChange={(e) => setConfigName(e.target.value)}
              placeholder="Ej: Narrador Épico, Podcast Español, Voz Trailer..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeTranscript}
                onChange={(e) => setIncludeTranscript(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 accent-amber-500"
              />
              <span>Incluir también el guion/texto actual</span>
            </label>

            <button
              type="submit"
              disabled={!configName.trim()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
          </div>
        </form>
      )}

      {/* List of saved configs */}
      {savedConfigs.length === 0 ? (
        <div className="text-xs text-slate-500 py-2 text-center">
          Todavía no tienes voces guardadas. Ajusta tus voces, estilo, acento o escena y haz clic en{' '}
          <span className="text-amber-400 font-medium">"Guardar Voz Actual"</span>.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
          {savedConfigs.map((cfg) => {
            const isActive = cfg.id === activeConfigId;
            return (
              <div
                key={cfg.id}
                onClick={() => onLoadConfig(cfg)}
                className={`p-2.5 rounded-lg border transition-all cursor-pointer group flex flex-col justify-between gap-1.5 ${
                  isActive
                    ? 'bg-amber-500/10 border-amber-500/40'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {cfg.isMultiSpeaker ? (
                        <Users className="w-3 h-3 text-sky-400 flex-shrink-0" />
                      ) : (
                        <User className="w-3 h-3 text-amber-400 flex-shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {cfg.name}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-amber-400/90 mt-0.5 truncate">
                      {cfg.isMultiSpeaker
                        ? `${cfg.speaker1Voice} + ${cfg.speaker2Voice}`
                        : cfg.speaker1Voice}
                      <span className="text-slate-500 ml-1.5">• {cfg.directorNoteAccent}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteConfig(cfg.id);
                    }}
                    className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors opacity-70 group-hover:opacity-100"
                    title="Eliminar configuración"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-[11px] text-slate-400 line-clamp-1">
                  {cfg.directorNoteStyle}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
