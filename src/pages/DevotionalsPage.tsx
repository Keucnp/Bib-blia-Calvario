import React, { useMemo, useState } from 'react';
import { Bookmark, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { APP_IMAGES } from '../data/plansAndDevotionals';
import { DevotionalItem } from '../types/app';

export const DevotionalsPage: React.FC = () => {
  const { allDevotionals, saveNote, toast } = useApp();
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedDev, setSelectedDev] = useState<DevotionalItem | null>(allDevotionals[0] ?? null);

  const categories = useMemo(() => {
    const set = new Set<string>(['Todos']);
    allDevotionals.forEach((d) => set.add(d.category));
    return Array.from(set);
  }, [allDevotionals]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'Todos') return allDevotionals;
    return allDevotionals.filter((d) => d.category === selectedCategory);
  }, [allDevotionals, selectedCategory]);

  const active = selectedDev || filtered[0] || allDevotionals[0];

  const handleShare = async (d: DevotionalItem) => {
    const text = `${d.title}\n"${d.verseText}" (${d.verseRef})\n\n${d.reflection}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: d.title, text });
      } catch {
        // cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(text);
        toast('Devocional copiado para compartilhar.', 'success');
      } catch {
        toast('Não foi possível copiar automaticamente.', 'error');
      }
    }
  };

  const handleFavoriteDevotional = async (d: DevotionalItem) => {
    await saveNote({
      title: `Devocional: ${d.title}`,
      content: `${d.verseRef} — "${d.verseText}"\n\nReflexão:\n${d.reflection}\n\nAplicação:\n${d.application}\n\nOração:\n${d.prayer}`,
      category: 'Devocionais Favoritos',
      isFavorite: true,
      isPrivate: true,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
            Devocional Diário
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Reflexões bíblicas diárias com aplicação prática, pergunta de meditação e oração.
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#0F2342] text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Active Devotional Reader */}
        {active && (
          <article className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="relative h-56 sm:h-64">
              <img
                src={active.image || APP_IMAGES.devotionalPeace}
                alt={active.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
              <div className="absolute bottom-5 left-6 right-6 text-white">
                <div className="text-xs text-amber-300 font-medium">
                  {active.category} · {active.publishDate}
                </div>
                <h2 className="mt-1 text-2xl sm:text-3xl font-semibold font-editorial">{active.title}</h2>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 p-5">
                <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  Versículo Principal · {active.verseRef}
                </div>
                <blockquote className="mt-2 text-lg font-editorial text-slate-900 dark:text-white leading-relaxed">
                  “{active.verseText}”
                </blockquote>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Reflexão</h3>
                <p className="mt-2 text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                  {active.reflection}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Aplicação Prática</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {active.application}
                </p>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10 p-5">
                <h3 className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Pergunta para Reflexão
                </h3>
                <p className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-100">
                  {active.question}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Oração Final</h3>
                <p className="mt-2 text-sm italic font-editorial text-slate-700 dark:text-slate-200 leading-relaxed">
                  {active.prayer}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleFavoriteDevotional(active)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Salvar nos favoritos
                </button>
                <button
                  type="button"
                  onClick={() => handleShare(active)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F2342] text-white px-4 py-2.5 text-xs font-semibold"
                >
                  <Share2 className="w-4 h-4" />
                  Compartilhar devocional
                </button>
              </div>
            </div>
          </article>
        )}

        {/* History Sidebar */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white font-editorial">
            Histórico de devocionais
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((item) => {
              const isSelected = active?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedDev(item)}
                  className={`w-full text-left py-3.5 px-3 rounded-xl transition-colors ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-slate-800'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                    {item.category} · {item.publishDate}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{item.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.verseRef}</div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
