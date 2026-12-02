import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const MODEL_NAME = 'gemini-4-hydrogen';

function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.startsWith('169.254.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key is missing or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: msg || 'Failed to generate content with Gemini.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/automations/generate', async (req: Request, res: Response) => {
    const { topic, niche, hookStyle, targetDurationSec, ctaTemplate, creatorHandle, language } = req.body ?? {};

    if (!topic || typeof topic !== 'string' || topic.trim().length < 2) {
      res.status(400).json({ error: 'Please provide a video topic or brief (at least 2 characters).' });
      return;
    }

    const duration = Math.min(Math.max(Number(targetDurationSec) || 35, 10), 180);
    const safeNiche = typeof niche === 'string' && niche.trim() ? niche.trim().slice(0, 80) : 'Creator Education';
    const safeHookStyle = typeof hookStyle === 'string' && hookStyle.trim() ? hookStyle.trim().slice(0, 80) : 'Visual Proof First';
    const safeCta = typeof ctaTemplate === 'string' && ctaTemplate.trim() ? ctaTemplate.trim().slice(0, 240) : 'Comment GUIDE for the checklist.';
    const safeHandle = typeof creatorHandle === 'string' && creatorHandle.trim() ? creatorHandle.trim().slice(0, 64) : '@creator';
    const outputLang = language === 'id' ? 'Indonesian (Bahasa Indonesia)' : 'English';

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          `Create a production-ready TikTok short-form video script package for creator ${safeHandle}.`,
          `Output Language: Write all fields (title, hook, hookVariants, scriptBody, visualCues, caption, hashtags, audioDirection) in natural, conversational ${outputLang}.`,
          `Topic / Brief: ${topic.trim().slice(0, 500)}`,
          `Content Niche: ${safeNiche}`,
          `Opening Hook Style: ${safeHookStyle}`,
          `Target Duration: ${duration} seconds`,
          `Call-to-Action Template: ${safeCta}`,
          `Keep hooks punchy, natural, and conversational without clichés. Format scriptBody with timecode beats like [0:00-0:03], [0:03-0:15], etc.`,
        ].join('\n'),
        config: {
          systemInstruction:
            'You are a senior short-form TikTok creative director. Produce crisp, authentic, high-retention vertical video packages with zero filler or corporate buzzwords.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Concise working title under 90 characters.',
              },
              hook: {
                type: Type.STRING,
                description: 'Primary 0-3 second spoken and visual opening hook under 200 characters.',
              },
              hookVariants: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exactly 3 distinct opening hook variations.',
              },
              scriptBody: {
                type: Type.STRING,
                description: 'Full spoken teleprompter script organized by timecode beats.',
              },
              visualCues: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4 to 6 concrete camera framing, B-roll, or on-screen text cues.',
              },
              caption: {
                type: Type.STRING,
                description: 'Ready-to-publish TikTok post caption under 220 characters.',
              },
              hashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '5 to 7 relevant TikTok hashtags starting with #.',
              },
              audioDirection: {
                type: Type.STRING,
                description: 'Brief pacing and background audio mood recommendation.',
              },
              durationSec: {
                type: Type.INTEGER,
                description: 'Estimated spoken runtime in seconds.',
              },
            },
            required: [
              'title',
              'hook',
              'hookVariants',
              'scriptBody',
              'visualCues',
              'caption',
              'hashtags',
              'audioDirection',
              'durationSec',
            ],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);

      const normalized = {
        title: String(parsed.title ?? topic).slice(0, 140),
        hook: String(parsed.hook ?? '').slice(0, 280),
        hookVariants: Array.isArray(parsed.hookVariants)
          ? parsed.hookVariants.slice(0, 5).map((h: unknown) => String(h).slice(0, 280))
          : [],
        scriptBody: String(parsed.scriptBody ?? '').slice(0, 4000),
        visualCues: Array.isArray(parsed.visualCues)
          ? parsed.visualCues.slice(0, 12).map((c: unknown) => String(c).slice(0, 280))
          : [],
        caption: String(parsed.caption ?? '').slice(0, 1000),
        hashtags: Array.isArray(parsed.hashtags)
          ? parsed.hashtags.slice(0, 15).map((t: unknown) => {
              const s = String(t).trim().replace(/\s+/g, '');
              return (s.startsWith('#') ? s : `#${s}`).slice(0, 60);
            })
          : [],
        audioDirection: String(parsed.audioDirection ?? 'Clean room tone with subtle rhythmic pulse').slice(0, 200),
        durationSec: Math.min(Math.max(Math.round(Number(parsed.durationSec) || duration), 5), 600),
      };

      res.json(normalized);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/gemini/analyze-hook', async (req: Request, res: Response) => {
    const { hook, niche, targetDurationSec, language } = req.body ?? {};
    if (!hook || typeof hook !== 'string' || hook.trim().length < 3) {
      res.status(400).json({ error: 'Please provide a hook to analyze.' });
      return;
    }
    const outputLang = language === 'id' ? 'Indonesian (Bahasa Indonesia)' : 'English';

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          `Evaluate this TikTok opening hook (first 3 seconds): "${hook.trim().slice(0, 280)}"`,
          `Niche: ${typeof niche === 'string' ? niche.slice(0, 80) : 'General'}`,
          `Video Duration: ${Number(targetDurationSec) || 30}s`,
          `Output Language: Respond in natural ${outputLang} for retentionCritique, angle, hook, and whyItWorks.`,
          `Give a direct 2-sentence critique of why viewers might scroll or stay, then provide 3 sharper alternative hooks.`,
        ].join('\n'),
        config: {
          systemInstruction:
            'You are a TikTok retention editor. Diagnose weak openings concisely and craft specific, curiosity-driven 3-second hooks.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              retentionCritique: {
                type: Type.STRING,
                description: 'Concise 2-sentence editorial critique of the hook.',
              },
              rewrites: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    angle: { type: Type.STRING, description: 'Short label like Contrarian, Visual Gap, or Specific Outcome.' },
                    hook: { type: Type.STRING, description: 'Rewritten opening line under 180 characters.' },
                    whyItWorks: { type: Type.STRING, description: 'One-sentence explanation.' },
                  },
                  required: ['angle', 'hook', 'whyItWorks'],
                },
              },
            },
            required: ['retentionCritique', 'rewrites'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        retentionCritique: String(parsed.retentionCritique ?? ''),
        rewrites: Array.isArray(parsed.rewrites) ? parsed.rewrites.slice(0, 3) : [],
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/gemini/reply', async (req: Request, res: Response) => {
    const { viewerComment, keyword, brandTone, dmOffer, language } = req.body ?? {};
    if (!viewerComment || typeof viewerComment !== 'string' || viewerComment.trim().length < 1) {
      res.status(400).json({ error: 'Please provide a viewer comment to draft a reply.' });
      return;
    }
    const outputLang = language === 'id' ? 'Indonesian (Bahasa Indonesia)' : 'English';

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          `Viewer comment on TikTok: "${viewerComment.trim().slice(0, 400)}"`,
          keyword ? `Matched automation keyword: ${String(keyword).slice(0, 64)}` : '',
          brandTone ? `Creator tone: ${String(brandTone).slice(0, 100)}` : 'Creator tone: Warm, helpful, concise',
          dmOffer ? `Resource / DM offer context: ${String(dmOffer).slice(0, 400)}` : '',
          `Output Language: Write both publicReply and dmFollowUp in natural ${outputLang}.`,
        ]
          .filter(Boolean)
          .join('\n'),
        config: {
          systemInstruction:
            'Draft a natural human TikTok public comment reply (under 200 characters) and a concise direct-message follow-up (under 500 characters). Avoid robotic phrasing.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              publicReply: { type: Type.STRING },
              dmFollowUp: { type: Type.STRING },
            },
            required: ['publicReply', 'dmFollowUp'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        publicReply: String(parsed.publicReply ?? '').slice(0, 300),
        dmFollowUp: String(parsed.dmFollowUp ?? '').slice(0, 1000),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/webhooks/dispatch', async (req: Request, res: Response) => {
    const { webhookUrl, payload } = req.body ?? {};
    if (!webhookUrl || typeof webhookUrl !== 'string' || !isSafeExternalHttpsUrl(webhookUrl.trim())) {
      res.status(400).json({
        error: 'Webhook URL must be a valid public HTTPS endpoint (e.g. https://hook.us1.make.com/...).',
      });
      return;
    }

    try {
      const upstream = await fetch(webhookUrl.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'CadenceStudio-Webhook/1.0',
        },
        body: JSON.stringify(payload ?? {}),
        signal: AbortSignal.timeout(8000),
      });

      const text = await upstream.text().catch(() => '');
      res.json({
        ok: upstream.ok,
        statusCode: upstream.status,
        responsePreview: text.slice(0, 240),
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Webhook request failed.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadence Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
