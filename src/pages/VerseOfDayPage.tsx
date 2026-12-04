import React, { useEffect, useState } from 'react';
import { BookOpen, Bookmark, Calendar, Copy, Image as ImageIcon, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { APP_IMAGES } from '../data/plansAndDevotionals';

interface DailyVerseItem {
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

export const VerseOfDayPage: React.FC = () => {
  const { settings, openBibleAt, saveHighlight, openVerseImageEditor, toast } = useApp();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [currentVerse, setCurrentVerse] = useState<DailyVerseItem | null>(null);
  const [previousVerses, setPreviousVerses] = useState<DailyVerseItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(
      `/api/bible/verse-of-day?date=${encodeURIComponent(selectedDate)}&translation=${encodeURIComponent(
        settings.defaultTranslation || 'livre'
      )}`
    )
      .then((r) => r.json())
      .then((d) => {
        if (active && d.text) setCurrentVerse(d as DailyVerseItem);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDate, settings.defaultTranslation]);

  useEffect(() => {
    const dates: string[] = [];
    const base = new Date();
    for (let i = 1; i <= 5; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      dates.push(d.toISOString().slice(0, 10));
    }
    Promise.all(
      dates.map((dt) =>
        fetch(
          `/api/bible/verse-of-day?date=${dt}&translation=${encodeURIComponent(settings.defaultTranslation || 'livre')}`
        ).then((r) => r.json())
      )
    )
      .then((list) => {
        setPreviousVerses(list.filter((item) => item && item.text) as DailyVerseItem[]);
      })
      .catch(() => {});
  }, [settings.defaultTranslation]);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
            Versículo do Dia
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Medite na Palavra diária e consulte os versículos dos dias anteriores.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={selectedDate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-tabular text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>

      {/* Featured Card */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0F2342] text-white min-h-[300px] flex items-end">
        <img
          src={APP_IMAGES.heroMorning}
          alt="Paisagem matinal"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#091529]/95 via-[#0F2342]/65 to-transparent" />
        <div className="relative z-10 w-full p-8 sm:p-10 space-y-5">
          {loading ? (
            <div className="h-16 bg-white/10 rounded-xl animate-pulse" />
          ) : currentVerse ? (
            <>
              <div className="text-xs font-medium text-amber-300">
                {new Date(`${currentVerse.date}T12:00:00Z`).toLocaleDateString('pt-BR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}{' '}
                · {currentVerse.theme}
              </div>
              <blockquote className="text-2xl sm:text-3xl font-editorial leading-snug">
                “{currentVerse.text}”
              </blockquote>
              <div className="text-sm text-slate-200">
                <strong className="text-amber-300">{currentVerse.reference}</strong> · {currentVerse.translationName}
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => openBibleAt(currentVerse.bookNr, currentVerse.chapter)}
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-[#0F2342] px-4 py-2.5 text-xs font-semibold"
                >
                  <BookOpen className="w-4 h-4" />
                  Ler capítulo
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(`"${currentVerse.text}" — ${currentVerse.reference}`);
                      toast('Versículo copiado.', 'success');
                    } catch {
                      toast('Não foi possível copiar automaticamente.', 'error');
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-4 py-2.5 text-xs font-medium"
                >
                  <Copy className="w-4 h-4" />
                  Copiar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const text = `"${currentVerse.text}" — ${currentVerse.reference}`;
                    if (navigator.share) {
                      try {
                        await navigator.share({ title: currentVerse.reference, text });
                      } catch {
                        // cancelled
                      }
                    } else {
                      try {
                        await navigator.clipboard.writeText(text);
                        toast('Texto copiado para compartilhar.', 'success');
                      } catch {
                        toast('Não foi possível copiar automaticamente.', 'error');
                      }
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-4 py-2.5 text-xs font-medium"
                >
                  <Share2 className="w-4 h-4" />
                  Compartilhar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveHighlight({
                      translation: currentVerse.translation,
                      bookNr: currentVerse.bookNr,
                      bookName: currentVerse.bookName,
                      chapter: currentVerse.chapter,
                      verse: currentVerse.verse,
                      verseText: currentVerse.text,
                      color: 'gold',
                      folder: 'Versículo do Dia',
                      isFavorite: true,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-4 py-2.5 text-xs font-medium"
                >
                  <Bookmark className="w-4 h-4" />
                  Favoritar
                </button>
                <button
                  type="button"
                  onClick={() => openVerseImageEditor(currentVerse.text, currentVerse.reference)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 text-[#0F2342] px-4 py-2.5 text-xs font-semibold"
                >
                  <ImageIcon className="w-4 h-4" />
                  Criar imagem
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-200">Não foi possível carregar o versículo.</p>
          )}
        </div>
      </section>

      {/* Previous Days */}
      {previousVerses.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
            Versículos anteriores
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {previousVerses.map((v) => (
              <div
                key={v.date}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-tabular">
                    {v.date} · {v.theme}
                  </div>
                  <p className="mt-2 text-base font-editorial text-slate-800 dark:text-slate-100 leading-relaxed">
                    “{v.text}”
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-[#0F2342] dark:text-amber-300">{v.reference}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedDate(v.date)}
                    className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
                  >
                    Visualizar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
