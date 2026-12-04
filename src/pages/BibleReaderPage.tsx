import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  Headphones,
  History,
  Image as ImageIcon,
  Minus,
  Moon,
  NotebookPen,
  Plus,
  Share2,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BIBLE_BOOKS, BIBLE_TRANSLATIONS, getBookByNr } from '../data/bibleCatalog';
import { HighlightColor } from '../types/app';

interface ChapterData {
  translation: string;
  translationName: string;
  license: string;
  bookNr: number;
  bookName: string;
  chapter: number;
  verses: Array<{ verse: number; text: string }>;
}

const COLOR_STYLES: Record<HighlightColor, { label: string; bg: string; swatch: string }> = {
  gold: {
    label: 'Dourado',
    bg: 'bg-amber-100/80 dark:bg-amber-500/20',
    swatch: 'bg-amber-400',
  },
  sky: {
    label: 'Azul',
    bg: 'bg-sky-100/80 dark:bg-sky-500/20',
    swatch: 'bg-sky-400',
  },
  emerald: {
    label: 'Verde',
    bg: 'bg-emerald-100/80 dark:bg-emerald-500/20',
    swatch: 'bg-emerald-400',
  },
  rose: {
    label: 'Rosa',
    bg: 'bg-rose-100/80 dark:bg-rose-500/20',
    swatch: 'bg-rose-400',
  },
  violet: {
    label: 'Lilás',
    bg: 'bg-violet-100/80 dark:bg-violet-500/20',
    swatch: 'bg-violet-400',
  },
};

export const BibleReaderPage: React.FC = () => {
  const {
    reading,
    openBibleAt,
    settings,
    theme,
    toggleTheme,
    updateSettings,
    recordChapterRead,
    readingHistory,
    highlights,
    saveHighlight,
    removeHighlight,
    saveNote,
    openVerseImageEditor,
    setRoute,
    appConfig,
    toast,
  } = useApp();

  const [chapterData, setChapterData] = useState<ChapterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookSearch, setBookSearch] = useState('');
  const [testamentTab, setTestamentTab] = useState<'ALL' | 'AT' | 'NT'>('ALL');
  const [showReaderControls, setShowReaderControls] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCategory, setNoteCategory] = useState('Estudo Bíblico');

  const bookMeta = getBookByNr(reading.bookNr);
  const availableTranslations = useMemo(
    () =>
      BIBLE_TRANSLATIONS.filter((t) =>
        appConfig.enabledTranslations.length > 0 ? appConfig.enabledTranslations.includes(t.id) : true
      ),
    [appConfig.enabledTranslations]
  );

  // Fetch chapter with local offline cache fallback
  useEffect(() => {
    let active = true;
    const cacheKey = `bv_ch_${reading.translation}_${reading.bookNr}_${reading.chapter}`;
    setLoading(true);
    setErrorMsg(null);
    setSelectedVerses([]);

    fetch(
      `/api/bible/chapter?translation=${encodeURIComponent(reading.translation)}&book=${reading.bookNr}&chapter=${reading.chapter}`
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Falha ao carregar capítulo');
        return data as ChapterData;
      })
      .then((data) => {
        if (!active) return;
        setChapterData(data);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(data));
        } catch {
          // ignore quota error
        }
        void recordChapterRead(data.bookNr, data.bookName, data.chapter, data.translation);
      })
      .catch((err) => {
        if (!active) return;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          try {
            setChapterData(JSON.parse(cached) as ChapterData);
            toast('Exibindo capítulo salvo para leitura offline.', 'info');
            return;
          } catch {
            // corrupted cache entry, ignore
          }
        }
        setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar capítulo bíblico.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reading.bookNr, reading.chapter, reading.translation]);

  const highlightByVerse = useMemo(() => {
    const map = new Map<number, (typeof highlights)[number]>();
    highlights
      .filter((h) => h.bookNr === reading.bookNr && h.chapter === reading.chapter)
      .forEach((h) => map.set(h.verse, h));
    return map;
  }, [highlights, reading.bookNr, reading.chapter]);

  const toggleVerseSelection = (v: number) => {
    setSelectedVerses((prev) =>
      prev.includes(v) ? prev.filter((item) => item !== v) : [...prev, v].sort((a, b) => a - b)
    );
  };

  const selectedVerseObjects = useMemo(() => {
    if (!chapterData) return [];
    return chapterData.verses.filter((v) => selectedVerses.includes(v.verse));
  }, [chapterData, selectedVerses]);

  const selectedReference = useMemo(() => {
    if (!chapterData || selectedVerses.length === 0) return '';
    if (selectedVerses.length === 1) return `${chapterData.bookName} ${chapterData.chapter}:${selectedVerses[0]}`;
    return `${chapterData.bookName} ${chapterData.chapter}:${selectedVerses[0]}-${selectedVerses[selectedVerses.length - 1]}`;
  }, [chapterData, selectedVerses]);

  const selectedCombinedText = useMemo(
    () => selectedVerseObjects.map((v) => `${v.verse} ${v.text}`).join(' '),
    [selectedVerseObjects]
  );

  const handleApplyHighlight = async (color: HighlightColor) => {
    if (!chapterData || selectedVerseObjects.length === 0) return;
    for (const v of selectedVerseObjects) {
      await saveHighlight({
        translation: chapterData.translation,
        bookNr: chapterData.bookNr,
        bookName: chapterData.bookName,
        chapter: chapterData.chapter,
        verse: v.verse,
        verseText: v.text,
        color,
        folder: 'Destaques',
        isFavorite: true,
      });
    }
    setSelectedVerses([]);
  };

  const handleRemoveSelectedHighlights = async () => {
    for (const v of selectedVerses) {
      const existing = highlightByVerse.get(v);
      if (existing) await removeHighlight(existing.id);
    }
    setSelectedVerses([]);
  };

  const handleCopySelected = async () => {
    if (!selectedCombinedText || !selectedReference || !chapterData) return;
    const text = `"${selectedCombinedText}" — ${selectedReference} (${chapterData.translationName})`;
    try {
      await navigator.clipboard.writeText(text);
      toast('Versículos copiados.', 'success');
    } catch {
      toast('Não foi possível copiar automaticamente.', 'error');
    }
    setSelectedVerses([]);
  };

  const handleShareSelected = async () => {
    if (!selectedCombinedText || !selectedReference || !chapterData) return;
    const text = `"${selectedCombinedText}" — ${selectedReference} (${chapterData.translationName})`;
    if (navigator.share) {
      try {
        await navigator.share({ title: selectedReference, text });
      } catch {
        // user cancelled share
      }
    } else {
      try {
        await navigator.clipboard.writeText(text);
        toast('Texto copiado para compartilhar.', 'success');
      } catch {
        toast('Não foi possível copiar automaticamente.', 'error');
      }
    }
  };

  const handleOpenNoteModal = () => {
    setNoteTitle(`Reflexão sobre ${selectedReference}`);
    setNoteContent('');
    setNoteModalOpen(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterData) return;
    await saveNote({
      title: noteTitle,
      content: noteContent,
      category: noteCategory,
      bookNr: chapterData.bookNr,
      bookName: chapterData.bookName,
      chapter: chapterData.chapter,
      verse: selectedVerses[0] || 1,
      isFavorite: false,
      isPrivate: true,
    });
    setNoteModalOpen(false);
    setSelectedVerses([]);
  };

  const goPrevChapter = () => {
    if (reading.chapter > 1) {
      openBibleAt(reading.bookNr, reading.chapter - 1);
    } else if (reading.bookNr > 1) {
      const prevBook = getBookByNr(reading.bookNr - 1);
      openBibleAt(prevBook.nr, prevBook.chapters);
    }
  };

  const goNextChapter = () => {
    if (reading.chapter < bookMeta.chapters) {
      openBibleAt(reading.bookNr, reading.chapter + 1);
    } else if (reading.bookNr < 66) {
      openBibleAt(reading.bookNr + 1, 1);
    }
  };

  const filteredBooks = useMemo(() => {
    return BIBLE_BOOKS.filter((b) => {
      if (testamentTab !== 'ALL' && b.testament !== testamentTab) return false;
      if (!bookSearch.trim()) return true;
      return b.name.toLowerCase().includes(bookSearch.toLowerCase()) || b.abbr.toLowerCase().includes(bookSearch.toLowerCase());
    });
  }, [bookSearch, testamentTab]);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24">
      {/* Top Reader Toolbar */}
      <div className="sticky top-0 z-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowBookModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 text-sm font-semibold text-slate-900 dark:text-white transition-colors min-h-[40px]"
          >
            <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>
              {bookMeta.name} {reading.chapter}
            </span>
          </button>

          <select
            value={reading.translation}
            onChange={(e) =>
              openBibleAt(reading.bookNr, reading.chapter, e.target.value as typeof reading.translation)
            }
            aria-label="Selecionar tradução bíblica"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 min-h-[40px] focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          >
            {availableTranslations.map((t) => (
              <option key={t.id} value={t.id}>
                {t.shortName} — {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRoute('audio')}
            title="Ouvir capítulo em áudio"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <Headphones className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowHistoryModal(true)}
            title="Histórico de leitura"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowReaderControls((v) => !v)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
          >
            Aa
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            title="Alternar modo de leitura claro/noturno"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Typography Settings Popover */}
      {showReaderControls && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Tamanho da fonte</span>
            <button
              type="button"
              onClick={() => updateSettings({ fontSize: Math.max(14, settings.fontSize - 2) })}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Diminuir fonte"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-tabular font-semibold w-10 text-center">{settings.fontSize}px</span>
            <button
              type="button"
              onClick={() => updateSettings({ fontSize: Math.min(28, settings.fontSize + 2) })}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Aumentar fonte"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Espaçamento</span>
            {[
              { label: 'Compacto', val: 1.45 },
              { label: 'Confortável', val: 1.75 },
              { label: 'Amplo', val: 2.05 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => updateSettings({ lineHeight: opt.val })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  Math.abs(settings.lineHeight - opt.val) < 0.1
                    ? 'bg-[#0F2342] text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Scripture Content */}
      <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-8 sm:px-12 sm:py-12">
        <header className="mb-8 pb-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
              {bookMeta.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento'} · {bookMeta.group}
            </p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-white font-editorial">
              {bookMeta.name} {reading.chapter}
            </h1>
          </div>
          {chapterData && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {chapterData.translationName} · {chapterData.license}
            </p>
          )}
        </header>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-5 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : errorMsg ? (
          <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-6 text-center">
            <p className="text-sm text-red-700 dark:text-red-300">{errorMsg}</p>
            <button
              type="button"
              onClick={() => openBibleAt(reading.bookNr, reading.chapter, reading.translation)}
              className="mt-4 rounded-xl bg-[#0F2342] text-white px-4 py-2 text-xs font-semibold"
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <div className="space-y-2.5" style={{ fontSize: `${settings.fontSize}px`, lineHeight: settings.lineHeight }}>
            {chapterData?.verses.map((v) => {
              const isSelected = selectedVerses.includes(v.verse);
              const hl = highlightByVerse.get(v.verse);
              const hlClass = hl ? COLOR_STYLES[hl.color].bg : '';
              return (
                <p
                  key={v.verse}
                  onClick={() => toggleVerseSelection(v.verse)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 transition-colors font-editorial ${hlClass} ${
                    isSelected
                      ? 'ring-2 ring-[#0F2342] dark:ring-amber-400 bg-slate-100 dark:bg-slate-800/80'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <sup className="mr-2 text-xs font-sans font-semibold text-amber-700 dark:text-amber-400 font-tabular select-none">
                    {v.verse}
                  </sup>
                  <span className="text-slate-800 dark:text-slate-100">{v.text}</span>
                </p>
              );
            })}
          </div>
        )}

        {/* Chapter Navigation */}
        <footer className="mt-10 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={goPrevChapter}
            disabled={reading.bookNr === 1 && reading.chapter === 1}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors min-h-[44px]"
          >
            <ChevronLeft className="w-4 h-4" />
            Capítulo anterior
          </button>

          <span className="text-xs font-tabular text-slate-500 dark:text-slate-400">
            Cap. {reading.chapter} de {bookMeta.chapters}
          </span>

          <button
            type="button"
            onClick={goNextChapter}
            disabled={reading.bookNr === 66 && reading.chapter === 22}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-40 transition-colors min-h-[44px]"
          >
            Próximo capítulo
            <ChevronRight className="w-4 h-4" />
          </button>
        </footer>
      </article>

      {/* Multi-verse Selection Action Bar */}
      {selectedVerses.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Selecionado: {selectedReference} ({selectedVerses.length}{' '}
              {selectedVerses.length === 1 ? 'versículo' : 'versículos'})
            </span>
            <button
              type="button"
              onClick={() => setSelectedVerses([])}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Limpar seleção"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            {/* Highlight colors */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Marcar:</span>
              {(Object.keys(COLOR_STYLES) as HighlightColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleApplyHighlight(c)}
                  title={`Marcar com ${COLOR_STYLES[c].label}`}
                  className={`w-7 h-7 rounded-full ${COLOR_STYLES[c].swatch} ring-offset-2 hover:ring-2 ring-slate-400 transition`}
                />
              ))}
              {selectedVerses.some((v) => highlightByVerse.has(v)) && (
                <button
                  type="button"
                  onClick={handleRemoveSelectedHighlights}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline ml-1"
                >
                  Remover
                </button>
              )}
            </div>

            {/* Verse Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleApplyHighlight('gold')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <Bookmark className="w-3.5 h-3.5" />
                Favoritar
              </button>
              <button
                type="button"
                onClick={handleOpenNoteModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <NotebookPen className="w-3.5 h-3.5" />
                Anotar
              </button>
              <button
                type="button"
                onClick={handleCopySelected}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar
              </button>
              <button
                type="button"
                onClick={handleShareSelected}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <Share2 className="w-3.5 h-3.5" />
                Compartilhar
              </button>
              <button
                type="button"
                onClick={() => openVerseImageEditor(selectedCombinedText, selectedReference)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 text-amber-800 dark:text-amber-300 px-3 py-2 text-xs font-semibold hover:bg-amber-500/30"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Imagem
              </button>
              <button
                type="button"
                onClick={() => setRoute('assistente')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2342] text-white px-3 py-2 text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Estudar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Book & Chapter Selector Modal */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                Selecionar Livro e Capítulo (66 Livros)
              </h2>
              <button
                type="button"
                onClick={() => setShowBookModal(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Filtrar livro (ex.: Salmos, João, Isaías)..."
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
              />
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {[
                  { id: 'ALL' as const, label: 'Todos (66)' },
                  { id: 'AT' as const, label: 'Antigo (39)' },
                  { id: 'NT' as const, label: 'Novo (27)' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTestamentTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      testamentTab === tab.id
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredBooks.map((b) => (
                  <div
                    key={b.nr}
                    className={`rounded-xl border p-3 ${
                      b.nr === reading.bookNr
                        ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-500/10'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{b.name}</span>
                      <span className="text-xs text-slate-500 font-tabular">{b.chapters} caps</span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {Array.from({ length: b.chapters }, (_, i) => i + 1).map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => {
                            openBibleAt(b.nr, ch);
                            setShowBookModal(false);
                          }}
                          className={`w-8 h-8 rounded-lg text-xs font-tabular font-medium transition-colors ${
                            b.nr === reading.bookNr && ch === reading.chapter
                              ? 'bg-[#0F2342] text-white dark:bg-amber-500 dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reading History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                Histórico de Leitura
              </h2>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {readingHistory.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum capítulo registrado ainda.</p>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {readingHistory.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      openBibleAt(item.bookNr, item.chapter, item.translation as typeof reading.translation);
                      setShowHistoryModal(false);
                    }}
                    className="w-full text-left py-3 flex items-center justify-between hover:opacity-80"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        {item.bookName} {item.chapter}
                      </div>
                      <div className="text-xs text-slate-500">{item.translation.toUpperCase()}</div>
                    </div>
                    <span className="text-xs text-slate-400 font-tabular">
                      {new Date(item.at).toLocaleDateString('pt-BR')}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Linked Note Modal */}
      {noteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveNote}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                Nova Anotação · {selectedReference}
              </h2>
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Título</label>
              <input
                type="text"
                required
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Categoria</label>
              <input
                type="text"
                value={noteCategory}
                onChange={(e) => setNoteCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Anotação pessoal</label>
              <textarea
                rows={5}
                required
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Escreva suas reflexões, estudos ou aplicações..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0F2342] text-white px-5 py-2 text-xs font-semibold"
              >
                Salvar anotação
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
