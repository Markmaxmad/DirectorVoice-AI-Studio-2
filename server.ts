import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs/promises';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import JSZip from 'jszip';
import { GoogleGenAI } from '@google/genai';

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Helper to convert raw PCM L16 to WAV (RIFF header)
function convertToWav(audioBuffer: Buffer, mimeType = 'audio/L16;rate=24000'): Buffer {
  // If it already starts with RIFF, it is already a WAV file
  if (audioBuffer.length >= 12 && audioBuffer.subarray(0, 4).toString() === 'RIFF') {
    return audioBuffer;
  }

  let rate = 24000;
  let bitsPerSample = 16;
  const numChannels = 1;

  if (mimeType.includes('rate=')) {
    const match = mimeType.match(/rate=(\d+)/i);
    if (match) rate = parseInt(match[1], 10);
  }
  if (mimeType.includes('audio/L') || mimeType.includes('audio/l')) {
    const match = mimeType.match(/audio\/[Ll](\d+)/i);
    if (match) bitsPerSample = parseInt(match[1], 10);
  }

  const bytesPerSample = Math.floor(bitsPerSample / 8);
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = rate * blockAlign;
  const dataSize = audioBuffer.length;
  const chunkSize = 36 + dataSize;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(chunkSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 for PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, audioBuffer]);
}

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const hasApiKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  res.json({ ok: true, hasApiKey });
});

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  '.aistudio',
]);

async function addDirectoryToZip(zipFolder: JSZip, dirPath: string): Promise<void> {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const name = entry.name;
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(name)) continue;
      const subZip = zipFolder.folder(name);
      if (subZip) {
        await addDirectoryToZip(subZip, path.join(dirPath, name));
      }
    } else if (entry.isFile()) {
      // Never include real .env files or logs or lockfiles
      if (name.startsWith('.env') && name !== '.env.example') continue;
      if (name.endsWith('.log') || name === '.DS_Store' || name === 'bun.lock') continue;
      const fileBuffer = await fs.readFile(path.join(dirPath, name));
      zipFolder.file(name, fileBuffer);
    }
  }
}

// Download project as ZIP ready for VS Code
app.get('/api/download-project', async (_req: Request, res: Response): Promise<void> => {
  try {
    const zip = new JSZip();
    const rootFolder = zip.folder('directorvoice-ai-studio');
    if (!rootFolder) {
      throw new Error('Could not initialize ZIP archive.');
    }

    await addDirectoryToZip(rootFolder, __dirname);

    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="directorvoice-ai-studio.zip"');
    res.setHeader('Content-Length', zipBuffer.length);
    res.send(zipBuffer);
  } catch (error: unknown) {
    console.error('Error building project ZIP:', error);
    res.status(500).json({ error: 'No se pudo generar el archivo ZIP del proyecto.' });
  }
});

// API endpoint to generate TTS speech
app.post('/api/generate-speech', async (req: Request, res: Response): Promise<void> => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'GEMINI_API_KEY no está configurada. Crea un archivo .env en la raíz del proyecto (copiando .env.example) con tu clave real o configúrala en Secrets.',
      });
      return;
    }

    const {
      audioProfile = 'A determined and courageous traveler seeking answers.',
      directorNoteStyle = 'Professional, authoritative, clear articulation with standard broadcast cadence.',
      directorNotePace = 'Natural conversational pace.',
      directorNoteAccent = 'American (Gen).',
      scene = 'A dark, crumbling dungeon with dripping water echoing in the distance.',
      sampleContext = 'Fantasy RPG style. Pacing is measured, snapping into urgency at the end. Tone is tense and cautious.',
      transcript = 'Hay una mentira muy cómoda que nos contamos...',
      isMultiSpeaker = true,
      speaker1Name = 'Speaker 1',
      speaker1Voice = 'Fenrir',
      speaker2Name = 'Speaker 2',
      speaker2Voice = 'Puck',
      model = 'gemini-3.8-flash-tts',
      temperature = 1,
    } = req.body;

    if (!transcript || transcript.trim() === '') {
      res.status(400).json({ error: 'Transcript is required.' });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey.trim(),
      apiVersion: 'v1beta',
      httpOptions: {
        apiVersion: 'v1beta',
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const promptText = `Read the following transcript based on the audio profile and director's note.

# Audio Profile
${audioProfile.trim()}

# Director's note
Style: ${directorNoteStyle.trim()} Pace: ${directorNotePace.trim()} Accent: ${directorNoteAccent.trim()}

## Scene:
${scene.trim()}

## Sample Context:
${sampleContext.trim()}

## Transcript:
${transcript.trim()}`;

    // Configure speech settings
    let speechConfig: Record<string, unknown>;

    if (isMultiSpeaker) {
      speechConfig = {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            {
              speaker: speaker1Name || 'Speaker 1',
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: speaker1Voice || 'Fenrir',
                },
              },
            },
            {
              speaker: speaker2Name || 'Speaker 2',
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: speaker2Voice || 'Puck',
                },
              },
            },
          ],
        },
      };
    } else {
      speechConfig = {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: speaker1Voice || 'Fenrir',
          },
        },
      };
    }

    const generateContentConfig: Record<string, unknown> = {
      responseModalities: ['AUDIO'],
      speechConfig,
    };

    if (typeof temperature === 'number') {
      generateContentConfig.temperature = temperature;
    }

    // Try primary chosen model, and fall back if a model is unavailable on the user's API key
    const modelsToTry = [
      model,
      'gemini-3.8-flash-tts',
      'gemini-3.8-flash-lite-tts',
      'gemini-3.1-flash-tts-preview',
      'gemini-2.5-flash-preview-tts',
    ].filter((m, idx, arr) => m && arr.indexOf(m) === idx);

    let audioBuffer: Buffer | null = null;
    let mimeType = 'audio/wav';
    let usedModel = model;
    let lastError: Error | unknown = null;
    const modelErrors: string[] = [];

    for (const testModel of modelsToTry) {
      try {
        usedModel = testModel;
        const responseStream = await ai.models.generateContentStream({
          model: testModel,
          contents: [
            {
              role: 'user',
              parts: [{ text: promptText }],
            },
          ],
          config: generateContentConfig,
        });

        const pcmChunks: Buffer[] = [];
        let streamMime = '';

        for await (const chunk of responseStream) {
          const parts =
            chunk.candidates?.[0]?.content?.parts ??
            (chunk as unknown as { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> }).parts;
          if (!parts || parts.length === 0) continue;

          for (const part of parts) {
            if (part.inlineData && part.inlineData.data) {
              const buf = Buffer.from(part.inlineData.data, 'base64');
              pcmChunks.push(buf);
              if (part.inlineData.mimeType) {
                streamMime = part.inlineData.mimeType;
              }
            }
          }
        }

        if (pcmChunks.length > 0) {
          audioBuffer = Buffer.concat(pcmChunks);
          mimeType = streamMime || 'audio/L16;rate=24000';
          break; // Successfully got audio
        }
      } catch (err: unknown) {
        lastError = err;
        const msg = (err as Error)?.message || String(err);
        modelErrors.push(`${testModel}: ${msg}`);
        console.warn(`Model ${testModel} failed:`, msg);
      }
    }

    if (!audioBuffer || audioBuffer.length === 0) {
      throw new Error(
        modelErrors.length > 0
          ? modelErrors[0]
          : (lastError as Error)?.message || 'No audio data received from Gemini TTS.'
      );
    }

    // Convert raw PCM to WAV if needed
    const wavBuffer = convertToWav(audioBuffer, mimeType);
    const base64Audio = wavBuffer.toString('base64');
    const audioDataUrl = `data:audio/wav;base64,${base64Audio}`;

    // Calculate approximate duration based on 24kHz 16-bit mono (48,000 bytes/sec)
    const rawPcmSize = Math.max(0, wavBuffer.length - 44);
    const estimatedDurationSec = Number((rawPcmSize / 48000).toFixed(2));

    res.json({
      success: true,
      audioDataUrl,
      sizeBytes: wavBuffer.length,
      estimatedDurationSec,
      modelUsed: usedModel,
      mimeType: 'audio/wav',
    });
  } catch (error: unknown) {
    console.error('Error generating speech:', error);
    const message = (error as Error)?.message || 'An error occurred during audio generation.';
    res.status(500).json({ error: message });
  }
});

// Assistant route to suggest / polish director notes based on transcript
app.post('/api/suggest-director-notes', async (req: Request, res: Response): Promise<void> => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'GEMINI_API_KEY no está configurada. Crea un archivo .env en la raíz del proyecto con tu clave real.',
      });
      return;
    }

    const { transcript, moodPreset } = req.body;
    const ai = new GoogleGenAI({
      apiKey: apiKey.trim(),
      apiVersion: 'v1beta',
      httpOptions: {
        apiVersion: 'v1beta',
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const prompt = `You are a world-class voiceover director for films, video games, audiobooks, and anime.
Analyze this transcript and mood: "${moodPreset || 'Cinematic dramatic'}":
"""
${transcript || ''}
"""

Return a JSON object with creative, highly evocative director instructions:
{
  "audioProfile": "string (1-2 sentences describing character identity and emotional drive)",
  "directorNoteStyle": "string (delivery style and cadence, e.g. authoritative, intimate whisper, heroic grit)",
  "directorNotePace": "string (tempo and rhythm pacing)",
  "directorNoteAccent": "string (recommended accent, e.g. American Gen, British RP, Latin American, Castilian)",
  "scene": "string (acoustic environment and visual setting)",
  "sampleContext": "string (genre and emotional arc)"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '{}';
    const parsed = JSON.parse(text);
    res.json({ success: true, notes: parsed });
  } catch (err: unknown) {
    console.error('Error suggesting notes:', err);
    res.status(500).json({ error: (err as Error)?.message || 'Failed to suggest notes' });
  }
});

// Vite middleware in dev or static files in production
async function startServer() {
  const isProd =
    process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
  const distDir = path.resolve(__dirname, 'dist');
  let hasDist = false;

  if (isProd) {
    try {
      await fs.access(path.join(distDir, 'index.html'));
      hasDist = true;
    } catch {
      console.warn('dist/index.html no encontrado; iniciando Vite como respaldo.');
    }
  }

  if (!isProd || !hasDist) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const localUrl = `http://localhost:${PORT}`;
    console.log(`Server listening on 0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
    console.log(`DirectorVoice AI Studio disponible en: ${localUrl}`);

    // When running locally in VS Code dev mode, automatically open the default browser
    const isCloudOrProd = Boolean(
      isProd ||
        process.env.CI ||
        process.env.RENDER ||
        process.env.RAILWAY_ENVIRONMENT ||
        process.env.FLY_APP_NAME ||
        process.env.KOYEB_APP_NAME ||
        process.env.K_SERVICE ||
        process.env.CLOUD_RUN_TIMEOUT_SECONDS ||
        process.env.DISABLE_HMR === 'true'
    );

    if (!isCloudOrProd && process.env.AUTO_OPEN !== 'false') {
      const cmd =
        process.platform === 'win32'
          ? `cmd /c start "" "${localUrl}"`
          : process.platform === 'darwin'
          ? `open "${localUrl}"`
          : `xdg-open "${localUrl}"`;

      exec(cmd, () => {
        // Ignore errors in headless terminals
      });
    }
  });
}

startServer();
