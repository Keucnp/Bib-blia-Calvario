import {
  BIBLE_BOOKS,
  BIBLE_TRANSLATIONS,
  BibleTranslationId,
  DAILY_VERSE_ROTATION,
  THEMATIC_SEARCH_TOPICS,
  getBookByNr,
} from '../data/bibleCatalog';

export interface ChapterData {
  translation: string;
  translationName: string;
  license: string;
  bookNr: number;
  bookName: string;
  chapter: number;
  verses: Array<{ verse: number; text: string }>;
}

export interface DailyVerseItem {
  date: string;
  theme: string;
  translation: string;
  translationName: string;
  bookNr: number;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
  reference: string;
}

export interface SearchResultItem {
  bookNr: number;
  bookName: string;
  testament: 'AT' | 'NT';
  chapter: number;
  verse: number;
  text: string;
  reference: string;
}

export interface SearchBibleResponse {
  query: string;
  translation: string;
  translationName: string;
  matchType: string;
  total: number;
  results: SearchResultItem[];
}

interface IndexedBook {
  nr: number;
  name: string;
  chapters: Array<{
    chapter: number;
    verses: Array<{ verse: number; text: string }>;
  }>;
}

const clientChapterCache = new Map<string, ChapterData>();
const clientFullBibleCache = new Map<string, IndexedBook[]>();
const clientFullBiblePromises = new Map<string, Promise<IndexedBook[]>>();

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

async function tryBackendJson<T>(url: string): Promise<T | null> {
  try {
    const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const ct = resp.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error((data as { error?: string }).error || 'Erro ao carregar dados bíblicos.');
    }
    return data as T;
  } catch (err) {
    if (err instanceof Error && err.message && !err.message.includes('Failed to fetch') && !err.message.includes('timed out')) {
      throw err;
    }
    return null;
  }
}

async function fetchChapterDirect(
  translation: string,
  bookNr: number,
  chapter: number
): Promise<ChapterData> {
  const validTr = BIBLE_TRANSLATIONS.find((t) => t.id === translation) ?? BIBLE_TRANSLATIONS[0];
  const bookMeta = getBookByNr(bookNr);
  const safeChapter = Math.max(1, Math.min(chapter, bookMeta.chapters));
  const cacheKey = `${validTr.id}:${bookMeta.nr}:${safeChapter}`;

  const cached = clientChapterCache.get(cacheKey);
  if (cached) return cached;

  const isGetBibleTr = validTr.id === 'livre' || validTr.id === 'almeida' || validTr.id === 'livretr';

  if (!isGetBibleTr) {
    const bollsCode = validTr.id === 'A21' ? 'ALM21' : validTr.id;
    const resp = await fetch(
      `https://bolls.life/get-chapter/${bollsCode}/${bookMeta.nr}/${safeChapter}/`,
      { signal: AbortSignal.timeout(12000) }
    );
    if (!resp.ok) throw new Error(`Falha ao buscar capítulo (${resp.status}).`);
    const data = (await resp.json()) as Array<{ verse: number; text: string }>;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Conteúdo bíblico indisponível para este capítulo.');
    }
    const payload: ChapterData = {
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
    clientChapterCache.set(cacheKey, payload);
    return payload;
  }

  const resp = await fetch(
    `https://api.getbible.net/v2/${validTr.id}/${bookMeta.nr}/${safeChapter}.json`,
    { signal: AbortSignal.timeout(12000) }
  );
  if (!resp.ok) throw new Error(`Falha ao carregar texto bíblico (${resp.status}).`);
  const data = (await resp.json()) as { verses?: Array<{ verse: number; text: string }> };
  if (!data.verses || data.verses.length === 0) {
    throw new Error('Capítulo não encontrado na tradução selecionada.');
  }
  const payload: ChapterData = {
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
  clientChapterCache.set(cacheKey, payload);
  return payload;
}

export async function fetchBibleChapter(
  translation: string,
  bookNr: number,
  chapter: number
): Promise<ChapterData> {
  const backend = await tryBackendJson<ChapterData>(
    `./api/bible/chapter?translation=${encodeURIComponent(translation)}&book=${bookNr}&chapter=${chapter}`
  ).catch(() => null);
  if (backend && Array.isArray(backend.verses)) return backend;
  return fetchChapterDirect(translation, bookNr, chapter);
}

export async function fetchVerseOfDay(
  dateStr: string,
  translation: string
): Promise<DailyVerseItem> {
  const backend = await tryBackendJson<DailyVerseItem>(
    `./api/bible/verse-of-day?date=${encodeURIComponent(dateStr)}&translation=${encodeURIComponent(translation)}`
  ).catch(() => null);
  if (backend && backend.text) return backend;

  const dateObj = new Date(`${dateStr}T12:00:00Z`);
  const dayIndex = Number.isNaN(dateObj.getTime())
    ? 0
    : Math.floor(dateObj.getTime() / (1000 * 60 * 60 * 24));
  const ref = DAILY_VERSE_ROTATION[Math.abs(dayIndex) % DAILY_VERSE_ROTATION.length];
  const chData = await fetchChapterDirect(translation, ref.bookNr, ref.chapter);
  const foundVerse = chData.verses.find((v) => v.verse === ref.verse) ?? chData.verses[0];
  return {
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
  };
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

async function getFullBibleClient(translation: BibleTranslationId): Promise<IndexedBook[]> {
  const cached = clientFullBibleCache.get(translation);
  if (cached) return cached;
  const inflight = clientFullBiblePromises.get(translation);
  if (inflight) return inflight;

  const promise = (async () => {
    const isGetBibleTr = translation === 'livre' || translation === 'almeida' || translation === 'livretr';
    if (!isGetBibleTr) {
      const bollsCode = translation === 'A21' ? 'ALM21' : translation;
      const resp = await fetch(`https://bolls.life/static/translations/${bollsCode}.json`, {
        signal: AbortSignal.timeout(25000),
      });
      if (!resp.ok) throw new Error(`Não foi possível indexar a tradução ${translation}.`);
      const flat = (await resp.json()) as Array<{ book: number; chapter: number; verse: number; text: string }>;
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
      const books: IndexedBook[] = Array.from(bookMap.entries()).map(([nr, chMap]) => ({
        nr,
        name: getBookByNr(nr).name,
        chapters: Array.from(chMap.entries()).map(([chapter, verses]) => ({ chapter, verses })),
      }));
      clientFullBibleCache.set(translation, books);
      return books;
    }

    const resp = await fetch(`https://api.getbible.net/v2/${translation}.json`, {
      signal: AbortSignal.timeout(25000),
    });
    if (!resp.ok) throw new Error(`Não foi possível indexar a tradução ${translation}.`);
    const data = (await resp.json()) as { books?: IndexedBook[] };
    if (!data.books) throw new Error('Formato inválido ao indexar tradução bíblica.');
    clientFullBibleCache.set(translation, data.books);
    return data.books;
  })();

  clientFullBiblePromises.set(translation, promise);
  try {
    return await promise;
  } finally {
    clientFullBiblePromises.delete(translation);
  }
}

export async function searchBibleScripture(
  rawQuery: string,
  translationReq: BibleTranslationId,
  testament: 'all' | 'AT' | 'NT'
): Promise<SearchBibleResponse> {
  const backend = await tryBackendJson<SearchBibleResponse>(
    `./api/bible/search?q=${encodeURIComponent(rawQuery)}&translation=${encodeURIComponent(
      translationReq
    )}&testament=${encodeURIComponent(testament)}`
  ).catch(() => null);
  if (backend && Array.isArray(backend.results)) return backend;

  const safeTr = BIBLE_TRANSLATIONS.find((t) => t.id === translationReq)?.id ?? 'livre';
  const refParsed = parseScriptureReference(rawQuery);
  if (refParsed) {
    const ch = await fetchChapterDirect(safeTr, refParsed.bookNr, refParsed.chapter);
    const matches = refParsed.verse ? ch.verses.filter((v) => v.verse === refParsed.verse) : ch.verses;
    return {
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
    };
  }

  const books = await getFullBibleClient(safeTr);
  const normQuery = normalizeStr(rawQuery);
  const topicKeywords = THEMATIC_SEARCH_TOPICS[normQuery]?.map(normalizeStr) ?? null;
  const searchTerms = topicKeywords ?? [normQuery];
  const results: SearchResultItem[] = [];
  let totalMatches = 0;

  for (const book of books) {
    const meta = getBookByNr(book.nr);
    if (testament === 'AT' && meta.testament !== 'AT') continue;
    if (testament === 'NT' && meta.testament !== 'NT') continue;

    for (const ch of book.chapters) {
      for (const v of ch.verses) {
        const cleanText = stripHtmlTags(v.text);
        const normText = normalizeStr(cleanText);
        if (searchTerms.some((term) => normText.includes(term))) {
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

  return {
    query: rawQuery,
    translation: safeTr,
    translationName: BIBLE_TRANSLATIONS.find((t) => t.id === safeTr)?.name ?? safeTr,
    matchType: topicKeywords ? 'thematic' : 'text',
    total: totalMatches,
    results,
  };
}
