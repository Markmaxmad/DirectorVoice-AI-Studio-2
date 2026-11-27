import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Sliders,
  Volume2,
  Sparkles,
  Layers,
  Wand2,
  FileCode2,
  RefreshCw,
  Play,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  Film,
  Radio,
  BookOpen,
  Headphones,
  Users,
  User,
  Info,
  Download,
} from 'lucide-react';
import { AVAILABLE_VOICES, DIRECTOR_PRESETS, VOCAL_BURSTS } from './constants';
import { AudioTake, DirectorPreset, SavedVoiceConfig } from './types';
import { AudioVisualizer } from './components/AudioVisualizer';
import { TakesHistory } from './components/TakesHistory';
import { PythonCodeModal } from './components/PythonCodeModal';
import { SavedVoicesPanel } from './components/SavedVoicesPanel';

const SAVED_VOICES_STORAGE_KEY = 'directorvoice_saved_configs_v1';

export default function App() {
  // Preset selection
  const [selectedPresetId, setSelectedPresetId] = useState<string>('asta-determination');

  // Director parameters (initialized with user's exact python code defaults)
  const [audioProfile, setAudioProfile] = useState<string>(
    'A determined and courageous traveler seeking answers.'
  );
  const [directorNoteStyle, setDirectorNoteStyle] = useState<string>(
    'Professional, authoritative, clear articulation with standard broadcast cadence.'
  );
  const [directorNotePace, setDirectorNotePace] = useState<string>(
    'Natural conversational pace.'
  );
  const [directorNoteAccent, setDirectorNoteAccent] = useState<string>(
    'American (Gen).'
  );
  const [scene, setScene] = useState<string>(
    'A dark, crumbling dungeon with dripping water echoing in the distance.'
  );
  const [sampleContext, setSampleContext] = useState<string>(
    'Fantasy RPG style. Pacing is measured, snapping into urgency at the end. Tone is tense and cautious.'
  );
  const [transcript, setTranscript] = useState<string>(
    `Hay una mentira muy cómoda que nos contamos: “para llegar lejos hay que nacer con talento”. Y entonces aparece un chico que no tiene ni una gota de magia en un mundo donde hasta los niños de cinco años lanzan hechizos, y decide que va a ser el hombre más poderoso del reino. Todos se ríen. Pero lo que Asta nos enseña no es una fantasía de superación. Es un estudio de cómo se construye una identidad cuando el mundo te dice, desde el primer día, que no vas a lograrlo.`
  );

  // Speaker Configuration
  const [isMultiSpeaker, setIsMultiSpeaker] = useState<boolean>(true);
  const [speaker1Name, setSpeaker1Name] = useState<string>('Speaker 1');
  const [speaker1Voice, setSpeaker1Voice] = useState<string>('Fenrir');
  const [speaker2Name, setSpeaker2Name] = useState<string>('Speaker 2');
  const [speaker2Voice, setSpeaker2Voice] = useState<string>('Puck');

  // Advanced settings
  const [model, setModel] = useState<string>('gemini-3.8-flash-tts');
  const [temperature, setTemperature] = useState<number>(1.0);

  // Takes & Audio State
  const [takes, setTakes] = useState<AudioTake[]>([]);
  const [activeTake, setActiveTake] = useState<AudioTake | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isAiDirecting, setIsAiDirecting] = useState<boolean>(false);
  const [showCodeModal, setShowCodeModal] = useState<boolean>(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);

  // Saved Custom Voice Configurations (persisted in localStorage)
  const [savedConfigs, setSavedConfigs] = useState<SavedVoiceConfig[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_VOICES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  });
  const [activeSavedConfigId, setActiveSavedConfigId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_VOICES_STORAGE_KEY, JSON.stringify(savedConfigs));
    } catch {
      // Ignore storage write errors
    }
  }, [savedConfigs]);

  const transcriptRef = useRef<HTMLTextAreaElement | null>(null);

  // Load preset handler
  const handleApplyPreset = (preset: DirectorPreset) => {
    setSelectedPresetId(preset.id);
    setActiveSavedConfigId(null);
    setAudioProfile(preset.audioProfile);
    setDirectorNoteStyle(preset.directorNoteStyle);
    setDirectorNotePace(preset.directorNotePace);
    setDirectorNoteAccent(preset.directorNoteAccent);
    setScene(preset.scene);
    setSampleContext(preset.sampleContext);
    setTranscript(preset.transcript);
    setIsMultiSpeaker(preset.isMultiSpeaker);
    setSpeaker1Name(preset.speaker1Name);
    setSpeaker1Voice(preset.speaker1Voice);
    if (preset.speaker2Name) setSpeaker2Name(preset.speaker2Name);
    if (preset.speaker2Voice) setSpeaker2Voice(preset.speaker2Voice);
  };

  // Save current voice configuration handler
  const handleSaveCurrentVoiceConfig = (name: string, includeTranscript: boolean) => {
    const newConfig: SavedVoiceConfig = {
      id: `custom_${Date.now()}`,
      name,
      createdAt: Date.now(),
      audioProfile,
      directorNoteStyle,
      directorNotePace,
      directorNoteAccent,
      scene,
      sampleContext,
      isMultiSpeaker,
      speaker1Name,
      speaker1Voice,
      speaker2Name,
      speaker2Voice,
      model,
      temperature,
      ...(includeTranscript ? { transcript } : {}),
    };
    setSavedConfigs((prev) => [newConfig, ...prev]);
    setActiveSavedConfigId(newConfig.id);
    setSelectedPresetId(newConfig.id);
  };

  // Load saved custom voice configuration
  const handleLoadSavedConfig = (cfg: SavedVoiceConfig) => {
    setActiveSavedConfigId(cfg.id);
    setSelectedPresetId(cfg.id);
    setAudioProfile(cfg.audioProfile);
    setDirectorNoteStyle(cfg.directorNoteStyle);
    setDirectorNotePace(cfg.directorNotePace);
    setDirectorNoteAccent(cfg.directorNoteAccent);
    setScene(cfg.scene);
    setSampleContext(cfg.sampleContext);
    setIsMultiSpeaker(cfg.isMultiSpeaker);
    setSpeaker1Name(cfg.speaker1Name);
    setSpeaker1Voice(cfg.speaker1Voice);
    setSpeaker2Name(cfg.speaker2Name);
    setSpeaker2Voice(cfg.speaker2Voice);
    setModel(cfg.model);
    setTemperature(cfg.temperature);
    if (typeof cfg.transcript === 'string' && cfg.transcript.trim()) {
      setTranscript(cfg.transcript);
    }
  };

  // Delete saved config
  const handleDeleteSavedConfig = (id: string) => {
    setSavedConfigs((prev) => prev.filter((c) => c.id !== id));
    if (activeSavedConfigId === id) {
      setActiveSavedConfigId(null);
    }
  };

  // Import configs from JSON
  const handleImportSavedConfigs = (imported: SavedVoiceConfig[]) => {
    const normalized = imported.map((item, idx) => ({
      ...item,
      id: `custom_${Date.now()}_${idx}`,
      createdAt: item.createdAt || Date.now(),
    }));
    setSavedConfigs((prev) => [...normalized, ...prev]);
  };

  // Insert vocal burst or tag into transcript at cursor
  const insertTagAtCursor = (tag: string) => {
    const textarea = transcriptRef.current;
    if (!textarea) {
      setTranscript((prev) => prev + ' ' + tag);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = textarea.value;
    const newText = currentText.substring(0, start) + (start > 0 && currentText[start - 1] !== ' ' ? ' ' : '') + tag + ' ' + currentText.substring(end);
    setTranscript(newText);

    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + tag.length + 2;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 10);
  };

  // Generate / Direct Take
  const handleGenerateTake = async () => {
    if (!transcript.trim()) {
      setGenerationError('Please enter a script or transcript before generating.');
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);

    try {
      const response = await fetch('/api/generate-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioProfile,
          directorNoteStyle,
          directorNotePace,
          directorNoteAccent,
          scene,
          sampleContext,
          transcript,
          isMultiSpeaker,
          speaker1Name,
          speaker1Voice,
          speaker2Name,
          speaker2Voice,
          model,
          temperature,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'No se detectó el servidor backend. Inicia el proyecto en VS Code con "npm run dev" y ábrelo en http://localhost:3000.'
        );
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate audio take.');
      }

      const takeCount = takes.length + 1;
      const newTake: AudioTake = {
        id: `take_${Date.now()}`,
        takeNumber: takeCount,
        createdAt: Date.now(),
        audioUrl: data.audioDataUrl,
        durationSec: data.estimatedDurationSec || 0,
        sizeBytes: data.sizeBytes || 0,
        transcriptSnippet: transcript.slice(0, 100) + (transcript.length > 100 ? '...' : ''),
        isMultiSpeaker,
        speakers: isMultiSpeaker ? `${speaker1Name} & ${speaker2Name}` : speaker1Name,
        voices: isMultiSpeaker ? `${speaker1Voice} + ${speaker2Voice}` : speaker1Voice,
        directorSummary: `${directorNoteStyle} (${directorNotePace})`,
        scene: scene.slice(0, 50) + (scene.length > 50 ? '...' : ''),
      };

      setTakes((prev) => [newTake, ...prev]);
      setActiveTake(newTake);
    } catch (err: unknown) {
      console.error('Take error:', err);
      setGenerationError((err as Error)?.message || 'An unexpected error occurred during audio generation.');
    } finally {
      setIsGenerating(false);
    }
  };

  // AI Auto-Director assistant
  const handleAutoDirect = async () => {
    if (!transcript.trim()) {
      setGenerationError('Enter your script first to let the AI director craft the scene notes.');
      return;
    }

    setIsAiDirecting(true);
    setGenerationError(null);

    try {
      const response = await fetch('/api/suggest-director-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          moodPreset: 'Cinematic, rich character portrayal with evocative acoustics',
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'No se detectó el servidor backend. Inicia el proyecto en VS Code con "npm run dev" y ábrelo en http://localhost:3000.'
        );
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to auto-direct script.');
      }

      const notes = data.notes;
      if (notes.audioProfile) setAudioProfile(notes.audioProfile);
      if (notes.directorNoteStyle) setDirectorNoteStyle(notes.directorNoteStyle);
      if (notes.directorNotePace) setDirectorNotePace(notes.directorNotePace);
      if (notes.directorNoteAccent) setDirectorNoteAccent(notes.directorNoteAccent);
      if (notes.scene) setScene(notes.scene);
      if (notes.sampleContext) setSampleContext(notes.sampleContext);
    } catch (err: unknown) {
      setGenerationError((err as Error)?.message || 'Failed to auto-direct script.');
    } finally {
      setIsAiDirecting(false);
    }
  };

  // Download complete project as ZIP for VS Code
  const handleDownloadZip = async () => {
    setIsDownloadingZip(true);
    setGenerationError(null);
    try {
      const response = await fetch('/api/download-project');
      if (!response.ok) {
        throw new Error('No se pudo descargar el archivo ZIP del proyecto.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'directorvoice-ai-studio.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setGenerationError((err as Error)?.message || 'Error al descargar el ZIP.');
    } finally {
      setIsDownloadingZip(false);
    }
  };

  // Calculate script words count and estimated read time
  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
  const estimatedReadSec = Math.round((wordCount / 140) * 60);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      {/* Studio Top Navigation Bar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Headphones className="w-5 h-5 text-slate-950 font-bold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-100 tracking-tight">
                  DirectorVoice AI Studio
                </h1>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                  Gemini TTS Director
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Multi-Speaker Audio Profiles, Environmental Acoustics & Director Direction
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Download ZIP for VS Code button */}
            <button
              type="button"
              disabled={isDownloadingZip}
              onClick={handleDownloadZip}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-semibold border border-amber-500/30 transition-colors shadow-sm disabled:opacity-50"
              title="Descargar proyecto completo en formato .zip para abrir en VS Code"
            >
              <Download className={`w-3.5 h-3.5 ${isDownloadingZip ? 'animate-bounce' : ''}`} />
              <span className="hidden md:inline">
                {isDownloadingZip ? 'Generando ZIP...' : 'Descargar ZIP (VS Code)'}
              </span>
              <span className="md:hidden">ZIP</span>
            </button>

            {/* View Python Code button */}
            <button
              type="button"
              onClick={() => setShowCodeModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors shadow-sm"
              title="View & copy self-contained Python code"
            >
              <FileCode2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Export Python Code</span>
              <span className="md:hidden">Python</span>
            </button>

            {/* Quick Preset Selector */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1">
              <Film className="w-3.5 h-3.5 text-amber-400 hidden sm:inline" />
              <select
                value={selectedPresetId}
                onChange={(e) => {
                  const val = e.target.value;
                  const saved = savedConfigs.find((c) => c.id === val);
                  if (saved) {
                    handleLoadSavedConfig(saved);
                    return;
                  }
                  const p = DIRECTOR_PRESETS.find((pr) => pr.id === val);
                  if (p) handleApplyPreset(p);
                }}
                className="bg-transparent text-xs text-slate-200 font-medium focus:outline-none cursor-pointer"
              >
                {savedConfigs.length > 0 && (
                  <optgroup label="Mis Voces Guardadas" className="bg-slate-900 text-amber-400">
                    {savedConfigs.map((cfg) => (
                      <option key={cfg.id} value={cfg.id} className="bg-slate-900 text-slate-200">
                        ★ {cfg.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Presets de Estudio" className="bg-slate-900 text-slate-400">
                  {DIRECTOR_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id} className="bg-slate-900 text-slate-200">
                      Preset: {preset.title}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Studio Body */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Script Editor & Voice Cast */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Active Audio Player Visualizer Station */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                Live Control Room & Master Audio
              </h2>
              {activeTake && (
                <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  Take #{activeTake.takeNumber} Ready
                </span>
              )}
            </div>
            <AudioVisualizer
              audioUrl={activeTake?.audioUrl || null}
              durationSec={activeTake?.durationSec || 0}
              takeLabel={activeTake ? `take_${activeTake.takeNumber}` : 'director_take'}
              autoPlay={true}
            />
          </div>

          {/* Voice Cast & Speaker Mode */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-slate-200">
                  Voice Cast & Speaker Setup
                </h3>
              </div>

              {/* Multi-speaker toggle */}
              <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setIsMultiSpeaker(false)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                    !isMultiSpeaker
                      ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <User className="w-3 h-3" />
                  Single Solo
                </button>
                <button
                  type="button"
                  onClick={() => setIsMultiSpeaker(true)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                    isMultiSpeaker
                      ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Users className="w-3 h-3" />
                  Dual Multi-Speaker
                </button>
              </div>
            </div>

            {/* Speaker Configuration cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Speaker 1 Card */}
              <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-amber-400">
                    SPEAKER 1 (Lead)
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {AVAILABLE_VOICES.find((v) => v.id === speaker1Voice)?.gender}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Speaker Tag</label>
                    <input
                      type="text"
                      value={speaker1Name}
                      onChange={(e) => setSpeaker1Name(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Gemini Voice</label>
                    <select
                      value={speaker1Voice}
                      onChange={(e) => setSpeaker1Voice(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:border-amber-500 focus:outline-none cursor-pointer"
                    >
                      {AVAILABLE_VOICES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.tone.split(',')[0]})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-tight">
                  {AVAILABLE_VOICES.find((v) => v.id === speaker1Voice)?.description}
                </p>
              </div>

              {/* Speaker 2 Card */}
              {isMultiSpeaker ? (
                <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-sky-400">
                      SPEAKER 2 (Counterpart)
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {AVAILABLE_VOICES.find((v) => v.id === speaker2Voice)?.gender}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Speaker Tag</label>
                      <input
                        type="text"
                        value={speaker2Name}
                        onChange={(e) => setSpeaker2Name(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Gemini Voice</label>
                      <select
                        value={speaker2Voice}
                        onChange={(e) => setSpeaker2Voice(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:border-sky-500 focus:outline-none cursor-pointer"
                      >
                        {AVAILABLE_VOICES.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({v.tone.split(',')[0]})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">
                    {AVAILABLE_VOICES.find((v) => v.id === speaker2Voice)?.description}
                  </p>
                </div>
              ) : (
                <div className="bg-slate-950/40 p-3 rounded-lg border border-dashed border-slate-800 flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-slate-500">
                    Solo narration mode is active.
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsMultiSpeaker(true)}
                    className="text-xs text-amber-400 hover:underline mt-1"
                  >
                    Enable Dual Speakers
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Saved Custom Voice Configurations */}
          <SavedVoicesPanel
            savedConfigs={savedConfigs}
            activeConfigId={activeSavedConfigId}
            onSaveCurrent={handleSaveCurrentVoiceConfig}
            onLoadConfig={handleLoadSavedConfig}
            onDeleteConfig={handleDeleteSavedConfig}
            onImportConfigs={handleImportSavedConfigs}
          />

          {/* Transcript / Screenplay Editor */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm flex flex-col flex-1">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-slate-200">
                  Script & Transcript
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span>{wordCount} words</span>
                <span>•</span>
                <span>~{estimatedReadSec}s read</span>
              </div>
            </div>

            {/* Vocal Bursts insertion toolbar */}
            <div className="mb-2 p-2 bg-slate-950/60 rounded-lg border border-slate-800/80 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase text-slate-500 mr-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Insert Cue:
              </span>
              {isMultiSpeaker && (
                <>
                  <button
                    type="button"
                    onClick={() => insertTagAtCursor(`${speaker1Name}: `)}
                    className="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 hover:bg-amber-500/20 transition-colors"
                  >
                    {speaker1Name}:
                  </button>
                  <button
                    type="button"
                    onClick={() => insertTagAtCursor(`${speaker2Name}: `)}
                    className="text-xs font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20 hover:bg-sky-500/20 transition-colors"
                  >
                    {speaker2Name}:
                  </button>
                </>
              )}
              {VOCAL_BURSTS.map((burst) => (
                <button
                  key={burst.tag}
                  type="button"
                  onClick={() => insertTagAtCursor(burst.tag)}
                  title={burst.description}
                  className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-amber-300 hover:bg-slate-700 transition-colors border border-slate-700/60"
                >
                  {burst.tag}
                </button>
              ))}
            </div>

            {/* Script Textarea */}
            <div className="relative flex-1">
              <textarea
                ref={transcriptRef}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                rows={8}
                placeholder="Enter script text or dialogue..."
                className="w-full h-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-200 leading-relaxed font-sans focus:outline-none focus:border-amber-500 resize-y"
              />
            </div>

            {/* Bottom Generate Action Button */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isAiDirecting || !transcript.trim()}
                  onClick={handleAutoDirect}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Let Gemini analyze the script and craft the director notes"
                >
                  <Wand2 className={`w-3.5 h-3.5 text-amber-400 ${isAiDirecting ? 'animate-spin' : ''}`} />
                  <span>{isAiDirecting ? 'Analyzing Script...' : 'AI Auto-Direct Scene'}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={isGenerating || !transcript.trim()}
                onClick={handleGenerateTake}
                className={`w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg transition-all ${
                  isGenerating
                    ? 'bg-amber-600/50 text-amber-200 cursor-wait'
                    : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-amber-500/20 hover:scale-[1.02]'
                }`}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Directing Audio Take...</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>Record / Direct Take</span>
                  </>
                )}
              </button>
            </div>

            {/* Error Message banner */}
            {generationError && (
              <div className="mt-3 p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-semibold block">Generation Alert</span>
                  <span>{generationError}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (5 cols): Audio Profile, Director's Notes & Session Reel */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Director's Note Control Station */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-slate-200">
                  Director's Note & Persona
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                Acoustics & Cadence
              </span>
            </div>

            {/* Audio Profile */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                <span># Audio Profile</span>
                <span className="text-[10px] text-slate-500 font-mono">Character Identity</span>
              </label>
              <textarea
                value={audioProfile}
                onChange={(e) => setAudioProfile(e.target.value)}
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none font-sans"
                placeholder="e.g. A determined and courageous traveler seeking answers."
              />
            </div>

            {/* Style, Pace & Accent Triplets */}
            <div className="space-y-3 bg-slate-950/50 p-3 rounded-lg border border-slate-800/80">
              <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider block font-mono">
                # Director's Note Specs
              </span>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Delivery Style & Tone:
                </label>
                <input
                  type="text"
                  value={directorNoteStyle}
                  onChange={(e) => setDirectorNoteStyle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-500 focus:outline-none font-sans"
                  placeholder="e.g. Professional, authoritative, clear articulation with standard broadcast cadence."
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Pace & Rhythm:
                  </label>
                  <input
                    type="text"
                    value={directorNotePace}
                    onChange={(e) => setDirectorNotePace(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-500 focus:outline-none font-sans"
                    placeholder="e.g. Natural conversational pace."
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Accent / Dialect:
                  </label>
                  <input
                    type="text"
                    value={directorNoteAccent}
                    onChange={(e) => setDirectorNoteAccent(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-500 focus:outline-none font-sans"
                    placeholder="e.g. American (Gen) or British RP"
                  />
                </div>
              </div>
            </div>

            {/* Scene Acoustics & Environment */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                <span>## Scene & Acoustic Space</span>
                <span className="text-[10px] text-slate-500 font-mono">Environment Reflection</span>
              </label>
              <textarea
                value={scene}
                onChange={(e) => setScene(e.target.value)}
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none font-sans"
                placeholder="e.g. A dark, crumbling dungeon with dripping water echoing in the distance."
              />
            </div>

            {/* Sample Context */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                <span>## Sample Context & Arc</span>
                <span className="text-[10px] text-slate-500 font-mono">Emotional Progression</span>
              </label>
              <textarea
                value={sampleContext}
                onChange={(e) => setSampleContext(e.target.value)}
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none font-sans"
                placeholder="e.g. Fantasy RPG style. Pacing is measured, snapping into urgency at the end."
              />
            </div>

            {/* Advanced: Model & Temperature Settings */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium">Model:</span>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-amber-400 font-mono cursor-pointer"
                >
                  <option value="gemini-3.8-flash-tts">gemini-3.8-flash-tts (Flagship)</option>
                  <option value="gemini-3.8-flash-lite-tts">gemini-3.8-flash-lite-tts (Fast)</option>
                  <option value="gemini-3.1-flash-tts-preview">gemini-3.1-flash-tts-preview</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-400">Temp:</span>
                <input
                  type="range"
                  min="0.2"
                  max="1.5"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-16 h-1 bg-slate-700 rounded accent-amber-500"
                  title={`Temperature: ${temperature}`}
                />
                <span className="font-mono text-slate-300">{temperature}</span>
              </div>
            </div>
          </div>

          {/* Session Takes Reel */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm">
            <TakesHistory
              takes={takes}
              activeTakeId={activeTake?.id || null}
              onSelectTake={(take) => setActiveTake(take)}
              onDeleteTake={(takeId) => {
                setTakes((prev) => prev.filter((t) => t.id !== takeId));
                if (activeTake?.id === takeId) {
                  const remaining = takes.filter((t) => t.id !== takeId);
                  setActiveTake(remaining[0] || null);
                }
              }}
              onClearAll={() => {
                setTakes([]);
                setActiveTake(null);
              }}
            />
          </div>
        </div>
      </main>

      {/* Python Export Modal */}
      <PythonCodeModal
        isOpen={showCodeModal}
        onClose={() => setShowCodeModal(false)}
        config={{
          audioProfile,
          directorNoteStyle,
          directorNotePace,
          directorNoteAccent,
          scene,
          sampleContext,
          transcript,
          isMultiSpeaker,
          speaker1Name,
          speaker1Voice,
          speaker2Name,
          speaker2Voice,
          model,
        }}
      />
    </div>
  );
}
