import React, { useState } from 'react';
import { BookOpen, Bookmark, Copy, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BIBLE_TRANSLATIONS, BibleTranslationId, THEMATIC_SEARCH_TOPICS } from '../data/bibleCatalog';

interface SearchResultItem {
  bookNr: number;
  bookName: string;
  testament: 'AT' | 'NT';
  chapter: number;
  verse: number;
  text: string;
  reference: string;
}

export const SearchPage: React.FC = () => {
  const { openBibleAt, saveHighlight, settings, toast } = useApp();
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<'all' | 'AT' | 'NT'>('all');
  const [translation, setTranslation] = useState<BibleTranslationId>(settings.defaultTranslation || 'livre');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [matchType, setMatchType] = useState<string | null>(null);

  const runSearch = async (searchText: string, overrideTestament = testament, overrideTr = translation) => {
    const clean = searchText.trim();
    if (clean.length < 2) {
      setErrorMsg('Digite pelo menos 2 caracteres para buscar.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(
        `/api/bible/search?q=${encodeURIComponent(clean)}&translation=${overrideTr}&testament=${overrideTestament}`
      );
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Erro ao buscar nas Escrituras.');
      setResults(data.results || []);
      setTotal(data.total ?? 0);
      setMatchType(data.matchType || 'text');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro na pesquisa.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const topics = Object.keys(THEMATIC_SEARCH_TOPICS);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
          Busca Bíblica Inteligente
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Pesquise palavras, frases, referências (ex.: João 3:16) ou temas bíblicos em todos os 66 livros.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ex.: fé, amor, Salmos 23:1, Moisés, perdão..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-50 min-h-[44px]"
          >
            {loading ? 'Pesquisando...' : 'Pesquisar'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {[
              { id: 'all' as const, label: 'Toda a Bíblia' },
              { id: 'AT' as const, label: 'Antigo Testamento' },
              { id: 'NT' as const, label: 'Novo Testamento' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTestament(t.id);
                  if (query.trim().length >= 2) void runSearch(query, t.id, translation);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  testament === t.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={translation}
            onChange={(e) => {
              const tr = e.target.value as BibleTranslationId;
              setTranslation(tr);
              if (query.trim().length >= 2) void runSearch(query, testament, tr);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            {BIBLE_TRANSLATIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Thematic Quick Suggestions */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">Temas populares:</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => {
                  setQuery(topic);
                  void runSearch(topic);
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium capitalize text-slate-700 dark:text-slate-200 hover:border-amber-500/60 hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-colors"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </form>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Results */}
      {total !== null && !loading && (
        <section className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {total === 0
                ? 'Nenhum versículo encontrado para sua pesquisa.'
                : `${total} ocorrências encontradas${total > 100 ? ' (exibindo as 100 primeiras)' : ''}`}
            </span>
            {matchType === 'thematic' && <span>Busca temática expandida</span>}
          </div>

          <div className="space-y-3">
            {results.map((item, idx) => (
              <div
                key={`${item.bookNr}-${item.chapter}-${item.verse}-${idx}`}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#0F2342] dark:text-amber-300">
                    {item.reference}
                    <span className="ml-2 text-xs font-normal text-slate-400">
                      · {item.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(`"${item.text}" — ${item.reference}`);
                          toast('Versículo copiado.', 'success');
                        } catch {
                          toast('Não foi possível copiar automaticamente.', 'error');
                        }
                      }}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Copiar"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        saveHighlight({
                          translation,
                          bookNr: item.bookNr,
                          bookName: item.bookName,
                          chapter: item.chapter,
                          verse: item.verse,
                          verseText: item.text,
                          color: 'gold',
                          folder: 'Pesquisa',
                          isFavorite: true,
                        })
                      }
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Favoritar"
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openBibleAt(item.bookNr, item.chapter, translation)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Abrir capítulo
                    </button>
                  </div>
                </div>
                <p className="mt-2.5 text-base font-editorial text-slate-800 dark:text-slate-100 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
