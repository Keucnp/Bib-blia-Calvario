import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  BIBLE_BOOKS,
  BIBLE_TRANSLATIONS,
  BibleTranslationId,
  DAILY_VERSE_ROTATION,
  THEMATIC_SEARCH_TOPICS,
  getBookByNr,
} from './src/data/bibleCatalog.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

// Shared Gemini AI clients (server-side only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface VerseItem {
  verse: number;
  text: string;
}

interface ChapterPayload {
  translation: string;
  translationName: string;
  license: string;
  bookNr: number;
  bookName: string;
  chapter: number;
  verses: VerseItem[];
}

interface GetBibleFullBook {
  nr: number;
  name: string;
  chapters: Array<{
    chapter: number;
    verses: Array<{ verse: number; text: string }>;
  }>;
}

interface GetBibleFullResponse {
  translation?: string;
  books: GetBibleFullBook[];
}

// In-memory caches
const chapterCache = new Map<string, ChapterPayload>();
const fullBibleCache = new Map<string, GetBibleFullBook[]>();
const fullBiblePromises = new Map<string, Promise<GetBibleFullBook[]>>();
const audioCache = new Map<string, string>(); // key -> base64 wav

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<sup[^>]*>(\d+-\d+)<\/sup>/gi, '($1) ')
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeStr(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

async function fetchChapterFromSource(
  translation: string,
  bookNr: number,
  chapter: number
): Promise<ChapterPayload> {
  const validTr = BIBLE_TRANSLATIONS.find((t) => t.id === translation) ?? BIBLE_TRANSLATIONS[0];
  const bookMeta = getBookByNr(bookNr);
  const safeChapter = Math.max(1, Math.min(chapter, bookMeta.chapters));
  const cacheKey = `${validTr.id}:${bookMeta.nr}:${safeChapter}`;

  const cached = chapterCache.get(cacheKey);
  if (cached) return cached;

  // If full bible is already cached for getbible translations, read directly
  const fullBooks = fullBibleCache.get(validTr.id);
  if (fullBooks) {
    const b = fullBooks.find((item) => item.nr === bookMeta.nr);
    const ch = b?.chapters.find((c) => c.chapter === safeChapter);
    if (ch && ch.verses.length > 0) {
      const payload: ChapterPayload = {
        translation: validTr.id,
        translationName: validTr.name,
        license: validTr.license,
        bookNr: bookMeta.nr,
        bookName: bookMeta.name,
        chapter: safeChapter,
        verses: ch.verses.map((v) => ({ verse: v.verse, text: stripHtmlTags(v.text) })),
      };
      chapterCache.set(cacheKey, payload);
      return payload;
    }
  }

  const isGetBibleTr = validTr.id === 'livre' || validTr.id === 'almeida' || validTr.id === 'livretr';

  if (!isGetBibleTr) {
    const bollsCode = validTr.id === 'A21' ? 'ALM21' : validTr.id;
    const url = `https://bolls.life/get-chapter/${bollsCode}/${bookMeta.nr}/${safeChapter}/`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!resp.ok) {
      throw new Error(`Falha ao buscar capítulo na fonte bíblica (${resp.status}).`);
    }
    const data = (await resp.json()) as Array<{ verse: number; text: string }>;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Conteúdo bíblico indisponível para este capítulo.');
    }
    const payload: ChapterPayload = {
      translation: validTr.id,
      translationName: validTr.name,
      license: validTr.license,
      bookNr: bookMeta.nr,
      bookName: bookMeta.name,
      chapter: safeChapter,
      verses: data.map((v) => ({
        verse: Number(v.verse),
        text: stripHtmlTags(String(v.text ?? '')),
      })),
    };
    chapterCache.set(cacheKey, payload);
    return payload;
  }

  // getbible.net (livre, almeida, livretr)
  const url = `https://api.getbible.net/v2/${validTr.id}/${bookMeta.nr}/${safeChapter}.json`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!resp.ok) {
    throw new Error(`Falha ao carregar texto bíblico (${resp.status}).`);
  }
  const data = (await resp.json()) as {
    verses?: Array<{ verse: number; text: string }>;
  };
  if (!data.verses || data.verses.length === 0) {
    throw new Error('Capítulo não encontrado na tradução selecionada.');
  }

  const payload: ChapterPayload = {
    translation: validTr.id,
    translationName: validTr.name,
    license: validTr.license,
    bookNr: bookMeta.nr,
    bookName: bookMeta.name,
    chapter: safeChapter,
    verses: data.verses.map((v) => ({
      verse: Number(v.verse),
      text: stripHtmlTags(String(v.text ?? '')),
    })),
  };
  chapterCache.set(cacheKey, payload);
  return payload;
}

async function getFullBible(translation: BibleTranslationId): Promise<GetBibleFullBook[]> {
  const existing = fullBibleCache.get(translation);
  if (existing) return existing;

  const inflight = fullBiblePromises.get(translation);
  if (inflight) return inflight;

  const promise = (async () => {
    const isGetBibleTr = translation === 'livre' || translation === 'almeida' || translation === 'livretr';
    if (!isGetBibleTr) {
      const bollsCode = translation === 'A21' ? 'ALM21' : translation;
      const resp = await fetch(`https://bolls.life/static/translations/${bollsCode}.json`, {
        signal: AbortSignal.timeout(25000),
      });
      if (!resp.ok) {
        throw new Error(`Não foi possível carregar o índice completo da tradução ${translation}.`);
      }
      const flat = (await resp.json()) as Array<{ book: number; chapter: number; verse: number; text: string }>;
      if (!Array.isArray(flat) || flat.length === 0) {
        throw new Error(`Formato inválido ao indexar a tradução ${translation}.`);
      }
      const bookMap = new Map<number, Map<number, Array<{ verse: number; text: string }>>>();
      for (const row of flat) {
        let chMap = bookMap.get(row.book);
        if (!chMap) {
          chMap = new Map();
          bookMap.set(row.book, chMap);
        }
        let verses = chMap.get(row.chapter);
        if (!verses) {
          verses = [];
          chMap.set(row.chapter, verses);
        }
        verses.push({ verse: Number(row.verse), text: String(row.text ?? '') });
      }
      const books: GetBibleFullBook[] = Array.from(bookMap.entries()).map(([nr, chMap]) => ({
        nr,
        name: getBookByNr(nr).name,
        chapters: Array.from(chMap.entries()).map(([chapter, verses]) => ({
          chapter,
          verses,
        })),
      }));
      fullBibleCache.set(translation, books);
      return books;
    }

    const resp = await fetch(`https://api.getbible.net/v2/${translation}.json`, {
      signal: AbortSignal.timeout(25000),
    });
    if (!resp.ok) {
      throw new Error(`Não foi possível carregar o índice completo da tradução ${translation}.`);
    }
    const data = (await resp.json()) as GetBibleFullResponse;
    if (!data.books || !Array.isArray(data.books)) {
      throw new Error('Formato inválido ao indexar tradução bíblica.');
    }
    fullBibleCache.set(translation, data.books);
    return data.books;
  })();

  fullBiblePromises.set(translation, promise);
  try {
    return await promise;
  } finally {
    fullBiblePromises.delete(translation);
  }
}

function parseScriptureReference(query: string): { bookNr: number; chapter: number; verse?: number } | null {
  const trimmed = query.trim();
  const match = trimmed.match(/^([1-3]?\s?[a-zA-ZÀ-ÿ]+)\s+(\d+)(?::(\d+))?$/);
  if (!match) return null;
  const bookPart = normalizeStr(match[1]).replace(/\s+/g, '');
  const chapter = parseInt(match[2], 10);
  const verse = match[3] ? parseInt(match[3], 10) : undefined;

  const found = BIBLE_BOOKS.find((b) => {
    const nName = normalizeStr(b.name).replace(/\s+/g, '');
    const nAbbr = normalizeStr(b.abbr).replace(/\s+/g, '');
    return nName === bookPart || nName.startsWith(bookPart) || nAbbr === bookPart;
  });
  if (!found || chapter < 1 || chapter > found.chapters) return null;
  return { bookNr: found.nr, chapter, verse };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Translations list
  app.get('/api/bible/translations', (_req, res) => {
    res.json({ translations: BIBLE_TRANSLATIONS });
  });

  // 2. Chapter reader endpoint
  app.get('/api/bible/chapter', async (req, res) => {
    try {
      const translation = String(req.query.translation || 'livre');
      const bookNr = parseInt(String(req.query.book || '43'), 10);
      const chapter = parseInt(String(req.query.chapter || '3'), 10);

      if (Number.isNaN(bookNr) || bookNr < 1 || bookNr > 66) {
        res.status(400).json({ error: 'Número de livro bíblico inválido (1 a 66).' });
        return;
      }
      if (Number.isNaN(chapter) || chapter < 1) {
        res.status(400).json({ error: 'Número de capítulo inválido.' });
        return;
      }

      const payload = await fetchChapterFromSource(translation, bookNr, chapter);
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao buscar capítulo bíblico.';
      res.status(502).json({ error: message });
    }
  });

  // 3. Verse of the Day (real scripture from API, deterministic by date)
  app.get('/api/bible/verse-of-day', async (req, res) => {
    try {
      const dateStr = String(req.query.date || new Date().toISOString().slice(0, 10));
      const translation = String(req.query.translation || 'livre');
      const dateObj = new Date(`${dateStr}T12:00:00Z`);
      const dayIndex = Number.isNaN(dateObj.getTime())
        ? 0
        : Math.floor(dateObj.getTime() / (1000 * 60 * 60 * 24));
      const ref = DAILY_VERSE_ROTATION[Math.abs(dayIndex) % DAILY_VERSE_ROTATION.length];

      const chData = await fetchChapterFromSource(translation, ref.bookNr, ref.chapter);
      const foundVerse = chData.verses.find((v) => v.verse === ref.verse) ?? chData.verses[0];

      res.json({
        date: dateStr,
        theme: ref.theme,
        translation: chData.translation,
        translationName: chData.translationName,
        bookNr: chData.bookNr,
        bookName: chData.bookName,
        chapter: chData.chapter,
        verse: foundVerse.verse,
        text: foundVerse.text,
        reference: `${chData.bookName} ${chData.chapter}:${foundVerse.verse}`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar versículo do dia.';
      res.status(502).json({ error: message });
    }
  });

  // 4. Intelligent Bible Search across all 66 books
  app.get('/api/bible/search', async (req, res) => {
    try {
      const rawQuery = String(req.query.q || '').trim();
      const translationReq = String(req.query.translation || 'livre');
      const testament = String(req.query.testament || 'all'); // 'all' | 'AT' | 'NT'
      const safeTr: BibleTranslationId =
        BIBLE_TRANSLATIONS.find((t) => t.id === translationReq)?.id ?? 'livre';

      if (!rawQuery || rawQuery.length < 2) {
        res.status(400).json({ error: 'Digite ao menos 2 caracteres para pesquisar.' });
        return;
      }

      // Check direct reference (e.g., "João 3:16", "Sl 23", "Rm 8:28")
      const refParsed = parseScriptureReference(rawQuery);
      if (refParsed) {
        const ch = await fetchChapterFromSource(safeTr, refParsed.bookNr, refParsed.chapter);
        const matches = refParsed.verse
          ? ch.verses.filter((v) => v.verse === refParsed.verse)
          : ch.verses;
        res.json({
          query: rawQuery,
          translation: ch.translation,
          translationName: ch.translationName,
          matchType: 'reference',
          total: matches.length,
          results: matches.map((v) => ({
            bookNr: ch.bookNr,
            bookName: ch.bookName,
            testament: getBookByNr(ch.bookNr).testament,
            chapter: ch.chapter,
            verse: v.verse,
            text: v.text,
            reference: `${ch.bookName} ${ch.chapter}:${v.verse}`,
          })),
        });
        return;
      }

      const books = await getFullBible(safeTr);
      const normQuery = normalizeStr(rawQuery);
      const topicKeywords = THEMATIC_SEARCH_TOPICS[normQuery]?.map(normalizeStr) ?? null;
      const searchTerms = topicKeywords ?? [normQuery];

      const results: Array<{
        bookNr: number;
        bookName: string;
        testament: 'AT' | 'NT';
        chapter: number;
        verse: number;
        text: string;
        reference: string;
      }> = [];

      let totalMatches = 0;

      for (const book of books) {
        const meta = getBookByNr(book.nr);
        if (testament === 'AT' && meta.testament !== 'AT') continue;
        if (testament === 'NT' && meta.testament !== 'NT') continue;

        for (const ch of book.chapters) {
          for (const v of ch.verses) {
            const cleanText = stripHtmlTags(v.text);
            const normText = normalizeStr(cleanText);
            const matched = searchTerms.some((term) => normText.includes(term));
            if (matched) {
              totalMatches += 1;
              if (results.length < 100) {
                results.push({
                  bookNr: meta.nr,
                  bookName: meta.name,
                  testament: meta.testament,
                  chapter: ch.chapter,
                  verse: v.verse,
                  text: cleanText,
                  reference: `${meta.name} ${ch.chapter}:${v.verse}`,
                });
              }
            }
          }
        }
      }

      res.json({
        query: rawQuery,
        translation: safeTr,
        translationName: BIBLE_TRANSLATIONS.find((t) => t.id === safeTr)?.name ?? safeTr,
        matchType: topicKeywords ? 'thematic' : 'text',
        expandedTerms: topicKeywords ?? undefined,
        total: totalMatches,
        results,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao pesquisar nas Escrituras.';
      res.status(502).json({ error: message });
    }
  });

  // 5. Gemini Biblical Assistant ("Assistente Bíblico Bíblia App Calvário")
  app.post('/api/ai/assistant', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Chave da API Gemini não configurada no servidor (Settings > Secrets).',
        });
        return;
      }

      const { messages, contextVerse } = req.body as {
        messages?: Array<{ role: 'user' | 'assistant'; text: string }>;
        contextVerse?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Envie uma pergunta válida.' });
        return;
      }

      const recentMessages = messages.slice(-10).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.text || '').slice(0, 3000) }],
      }));

      const systemInstruction = `Você é o "Assistente Bíblico Bíblia App Calvário", um estudioso bíblico reverente, acolhedor, rigoroso e equilibrado.
Regras obrigatórias de conduta e fidelidade bíblica:
1. Responda sempre em Português do Brasil (PT-BR) claro, respeitoso e bem estruturado.
2. Apresente sempre referências bíblicas reais (Livro, Capítulo e Versículo) ao fundamentar sua resposta.
3. NUNCA invente versículos, citações ou referências bíblicas. Caso cite o texto, seja fiel ao sentido real das Escrituras.
4. Explique contextos históricos, culturais, geográficos e literários quando aplicável.
5. Diferencie claramente o que é texto bíblico explícito do que é interpretação teológica ou aplicação prática.
6. Quando não houver consenso teológico entre as tradições cristãs (ex.: interpretações escatológicas, batismo, predestinação, dons), informe isso de forma transparente e respeitosa.
7. Respeite as diferentes tradições cristãs históricas (evangélica, protestante histórica, católica, ortodoxa).
8. Priorize sempre as Escrituras como fonte principal e NUNCA apresente respostas ou reflexões geradas por você como se fossem revelações diretas ou palavras literais de Deus.${
        contextVerse ? `\n\nContexto atual de leitura do usuário: ${String(contextVerse).slice(0, 500)}` : ''
      }`;

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
      let answer: string | undefined;
      let lastErr: unknown;

      for (const model of modelsToTry) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const response = await ai.models.generateContent({
              model,
              contents: recentMessages,
              config: {
                systemInstruction,
              },
            });
            if (response.text) {
              answer = response.text;
              break;
            }
          } catch (err) {
            lastErr = err;
            const msg = err instanceof Error ? err.message : String(err);
            const isTransient = msg.includes('503') || msg.includes('429') || msg.includes('UNAVAILABLE') || msg.includes('high demand');
            if (!isTransient || attempt === 1) break;
            await new Promise((r) => setTimeout(r, 650));
          }
        }
        if (answer) break;
      }

      if (!answer) {
        console.error('Gemini assistant exhausted retries:', lastErr);
        res.status(503).json({
          error: 'O Assistente Bíblico está com alta demanda no momento. Tente novamente em alguns segundos.',
        });
        return;
      }

      res.json({ answer });
    } catch (err) {
      console.error('Gemini assistant error:', err);
      res.status(502).json({ error: 'Não foi possível consultar o Assistente Bíblico agora. Tente novamente.' });
    }
  });

  // 6. Gemini Bible Audio TTS (Real WAV audio via gemini-3.8-flash-lite-tts)
  app.post('/api/ai/audio', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Serviço de áudio indisponível: chave GEMINI_API_KEY não configurada.',
        });
        return;
      }

      const { bookNr, chapter, translation, voiceName } = req.body as {
        bookNr?: number;
        chapter?: number;
        translation?: string;
        voiceName?: string;
      };

      const safeBookNr = Number(bookNr) || 19;
      const safeChapter = Number(chapter) || 23;
      const safeTr = String(translation || 'livre');
      const allowedVoices = ['Kore', 'Charon', 'Puck', 'Fenrir', 'Zephyr'];
      const safeVoice = allowedVoices.includes(String(voiceName)) ? String(voiceName) : 'Kore';

      const cacheKey = `${safeTr}:${safeBookNr}:${safeChapter}:${safeVoice}`;
      const cachedAudio = audioCache.get(cacheKey);
      if (cachedAudio) {
        res.json({ audioBase64: cachedAudio, mimeType: 'audio/wav', cached: true });
        return;
      }

      const chData = await fetchChapterFromSource(safeTr, safeBookNr, safeChapter);
      const readingText = `${chData.bookName}, capítulo ${chData.chapter}. ` +
        chData.verses.map((v) => `${v.verse}. ${v.text}`).join(' ');

      // Keep single unary TTS request within safe length (~4800 chars)
      const trimmedText = readingText.slice(0, 4800);

      let base64Audio: string | undefined;
      let lastTtsErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: trimmedText,
                    speechMetadata: {
                      style: 'Leitura bíblica serena, clara, acolhedora e bem articulada em português do Brasil',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: safeVoice },
                },
              },
            },
          });
          base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (base64Audio) break;
        } catch (err) {
          lastTtsErr = err;
          if (attempt === 0) await new Promise((r) => setTimeout(r, 650));
        }
      }

      if (!base64Audio) {
        console.error('Gemini TTS failed:', lastTtsErr);
        res.status(502).json({ error: 'Não foi possível gerar o áudio deste capítulo no momento. Tente novamente.' });
        return;
      }

      if (audioCache.size >= 16) {
        const firstKey = audioCache.keys().next().value;
        if (firstKey) audioCache.delete(firstKey);
      }
      audioCache.set(cacheKey, base64Audio);

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        truncated: readingText.length > 4800,
      });
    } catch (err) {
      console.error('Gemini TTS error:', err);
      res.status(502).json({ error: 'Erro ao gerar narração bíblica. Tente novamente em instantes.' });
    }
  });

  const httpServer = http.createServer(app);

  // Serve Vite or built dist
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Bíblia App Calvário server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
