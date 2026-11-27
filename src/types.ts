export interface VoiceConfig {
  id: string;
  name: string;
  gender: 'masculine' | 'feminine' | 'neutral';
  tone: string;
  description: string;
  recommendedFor: string[];
}

export interface DirectorPreset {
  id: string;
  title: string;
  tagline: string;
  genre: string;
  audioProfile: string;
  directorNoteStyle: string;
  directorNotePace: string;
  directorNoteAccent: string;
  scene: string;
  sampleContext: string;
  transcript: string;
  isMultiSpeaker: boolean;
  speaker1Name: string;
  speaker1Voice: string;
  speaker2Name?: string;
  speaker2Voice?: string;
}

export interface AudioTake {
  id: string;
  takeNumber: number;
  createdAt: number;
  audioUrl: string;
  durationSec: number;
  sizeBytes: number;
  transcriptSnippet: string;
  isMultiSpeaker: boolean;
  speakers: string;
  voices: string;
  directorSummary: string;
  scene: string;
}

export interface SavedVoiceConfig {
  id: string;
  name: string;
  createdAt: number;
  audioProfile: string;
  directorNoteStyle: string;
  directorNotePace: string;
  directorNoteAccent: string;
  scene: string;
  sampleContext: string;
  isMultiSpeaker: boolean;
  speaker1Name: string;
  speaker1Voice: string;
  speaker2Name: string;
  speaker2Voice: string;
  model: string;
  temperature: number;
  transcript?: string;
}
