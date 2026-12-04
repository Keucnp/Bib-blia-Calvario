import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Calendar as CalendarIcon,
  CheckCircle2,
  Copy,
  Headphones,
  Heart,
  Image as ImageIcon,
  NotebookPen,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getBookByNr } from '../data/bibleCatalog';
import { APP_IMAGES } from '../data/plansAndDevotionals';

interface DailyVerseData {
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

export const DashboardPage: React.FC = () => {
  const {
    user,
    publicProfile,
    settings,
    reading,
    openBibleAt,
    setRoute,
    planProgressList,
    allPlans,
    allDevotionals,
    prayers,
    notes,
    highlights,
    saveHighlight,
    openVerseImageEditor,
    toast,
  } = useApp();

  const [dailyVerse, setDailyVerse] = useState<DailyVerseData | null>(null);
  const [loadingVerse, setLoadingVerse] = useState(true);

  useEffect(() => {
    let active = true;
    setLoadingVerse(true);
    fetch(`/api/bible/verse-of-day?translation=${encodeURIComponent(settings.defaultTranslation || 'livre')}`)
      .then((r) => r.json())
      .then((data) => {
        if (active && data.text) setDailyVerse(data as DailyVerseData);
      })
      .catch(() => {
        // offline fallback handled gracefully
      })
      .finally(() => {
        if (active) setLoadingVerse(false);
      });
    return () => {
      active = false;
    };
  }, [settings.defaultTranslation]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  }, []);

  const firstName = useMemo(() => {
    const raw = publicProfile?.displayName || user?.displayName || '';
    return raw ? raw.split(' ')[0] : 'Visitante';
  }, [publicProfile?.displayName, user?.displayName]);

  const currentBook = getBookByNr(reading.bookNr);
  const activePlan = planProgressList.find((p) => !p.isPaused) || planProgressList[0];
  const todayDevotional = allDevotionals[0];
  const recommendedPlans = allPlans.slice(0, 3);
  const favoriteHighlights = highlights.filter((h) => h.isFavorite).slice(0, 4);
  const recentNotes = [...notes].slice(0, 3);
  const activePrayers = prayers.filter((p) => !p.isAnswered).slice(0, 3);

  // Reading calendar for current month
  const calendarDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = new Date(year, month, 1).getDay();
    const readSet = new Set(settings.readingDays || []);
    const cells: Array<{ day: number | null; iso?: string; read?: boolean; isToday?: boolean }> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        iso,
        read: readSet.has(iso),
        isToday: d === now.getDate(),
      });
    }
    return {
      monthLabel: now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
      cells,
      monthReadCount: cells.filter((c) => c.read).length,
    };
  }, [settings.readingDays]);

  const copyVerse = async () => {
    if (!dailyVerse) return;
    try {
      await navigator.clipboard.writeText(`"${dailyVerse.text}" — ${dailyVerse.reference} (${dailyVerse.translationName})`);
      toast('Versículo copiado para a área de transferência.', 'success');
    } catch {
      toast('Não foi possível copiar automaticamente.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* Greeting & Quick Continue Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-white font-editorial tracking-tight">
            {greeting}, {firstName}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openBibleAt(reading.bookNr, reading.chapter, reading.translation)}
          className="inline-flex items-center justify-between gap-4 rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white px-5 py-3 text-sm font-semibold transition-colors min-h-[48px] shrink-0"
        >
          <span className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-amber-300" />
            <span>
              Continuar leitura · {currentBook.name} {reading.chapter}
            </span>
          </span>
          <ArrowRight className="w-4 h-4 text-amber-300" />
        </button>
      </div>

      {/* Verse of the Day Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0F2342] text-white min-h-[280px] flex items-end">
        <img
          src={APP_IMAGES.heroMorning}
          alt="Paisagem matinal de oliveiras ao nascer do sol"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#091529]/95 via-[#0F2342]/65 to-[#0F2342]/30" />

        <div className="relative z-10 w-full p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
              <span>Versículo do Dia</span>
              <span aria-hidden="true">·</span>
              <span>{dailyVerse?.theme || 'Palavra Diária'}</span>
            </div>

            {loadingVerse ? (
              <div className="mt-4 space-y-2">
                <div className="h-6 w-3/4 bg-white/15 rounded animate-pulse" />
                <div className="h-6 w-1/2 bg-white/15 rounded animate-pulse" />
              </div>
            ) : dailyVerse ? (
              <>
                <blockquote className="mt-3 text-xl sm:text-2xl lg:text-3xl font-editorial leading-snug text-white">
                  “{dailyVerse.text}”
                </blockquote>
                <div className="mt-4 flex items-center gap-2 text-sm text-slate-200">
                  <span className="font-semibold text-amber-300">{dailyVerse.reference}</span>
                  <span aria-hidden="true">·</span>
                  <span>{dailyVerse.translationName}</span>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-200">
                Conecte-se à internet para carregar o versículo do dia ou leia seus capítulos salvos offline.
              </p>
            )}
          </div>

          {dailyVerse && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => openBibleAt(dailyVerse.bookNr, dailyVerse.chapter)}
                className="inline-flex items-center gap-2 rounded-xl bg-white text-[#0F2342] px-4 py-2.5 text-xs font-semibold hover:bg-amber-50 transition-colors min-h-[40px]"
              >
                <BookOpen className="w-4 h-4" />
                Ler capítulo
              </button>
              <button
                type="button"
                onClick={copyVerse}
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-medium backdrop-blur-sm transition-colors min-h-[40px]"
              >
                <Copy className="w-4 h-4" />
                Copiar
              </button>
              <button
                type="button"
                onClick={() =>
                  saveHighlight({
                    translation: dailyVerse.translation,
                    bookNr: dailyVerse.bookNr,
                    bookName: dailyVerse.bookName,
                    chapter: dailyVerse.chapter,
                    verse: dailyVerse.verse,
                    verseText: dailyVerse.text,
                    color: 'gold',
                    folder: 'Versículo do Dia',
                    isFavorite: true,
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-medium backdrop-blur-sm transition-colors min-h-[40px]"
              >
                <Bookmark className="w-4 h-4" />
                Favoritar
              </button>
              <button
                type="button"
                onClick={() => openVerseImageEditor(dailyVerse.text, dailyVerse.reference)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500/90 hover:bg-amber-500 text-[#0F2342] px-3.5 py-2.5 text-xs font-semibold transition-colors min-h-[40px]"
              >
                <ImageIcon className="w-4 h-4" />
                Criar imagem
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Quick Shortcuts */}
      <section aria-label="Atalhos rápidos">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { route: 'biblia' as const, label: 'Ler Bíblia', sub: '66 livros', icon: BookOpen },
            { route: 'buscar' as const, label: 'Busca Bíblica', sub: 'Temas e termos', icon: Search },
            { route: 'audio' as const, label: 'Bíblia em Áudio', sub: 'Narração por IA', icon: Headphones },
            { route: 'oracoes' as const, label: 'Orações', sub: 'Pedidos e fé', icon: Heart },
            { route: 'editor-imagem' as const, label: 'Criar Imagem', sub: 'Arte em PNG', icon: ImageIcon },
            { route: 'assistente' as const, label: 'Assistente', sub: 'Estudo bíblico', icon: Sparkles },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setRoute(item.route)}
                className="group flex flex-col items-start gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-left hover:border-amber-500/50 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0F2342] dark:text-amber-300 flex items-center justify-center group-hover:bg-[#0F2342] group-hover:text-white dark:group-hover:bg-amber-500/20 transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-Column Editorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 cols */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Reading Plan + Daily Devotional */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Active Reading Plan Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    Plano de Leitura Atual
                  </span>
                  <button
                    type="button"
                    onClick={() => setRoute('planos')}
                    className="text-xs font-medium text-slate-500 hover:text-[#0F2342] dark:hover:text-white"
                  >
                    Ver planos
                  </button>
                </div>

                {activePlan ? (
                  <>
                    <h2 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                      {activePlan.planTitle}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {activePlan.completedDays.length} de {activePlan.totalDays} dias concluídos
                      {activePlan.isPaused ? ' · Pausado' : ''}
                    </p>
                    <div className="mt-4 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#C6933A] rounded-full transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((activePlan.completedDays.length / activePlan.totalDays) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="mt-3 text-right text-xs font-tabular text-slate-500 dark:text-slate-400">
                      {Math.round((activePlan.completedDays.length / activePlan.totalDays) * 100)}% concluído
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                      Comece uma jornada diária
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Escolha entre planos anuais, Evangelhos, Salmos, vida de oração ou crie seu próprio plano.
                    </p>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setRoute('planos')}
                className="mt-5 w-full rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {activePlan ? 'Continuar meu plano' : 'Explorar planos de leitura'}
              </button>
            </div>

            {/* Daily Devotional Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between">
              <div className="relative h-32">
                <img
                  src={todayDevotional.image || APP_IMAGES.devotionalPeace}
                  alt={todayDevotional.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <div className="text-[11px] text-amber-300 font-medium">
                    Devocional Diário · {todayDevotional.category}
                  </div>
                  <h2 className="text-base font-semibold font-editorial leading-snug line-clamp-1">
                    {todayDevotional.title}
                  </h2>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#0F2342] dark:text-amber-300">
                    {todayDevotional.verseRef}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {todayDevotional.reflection}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoute('devocionais')}
                  className="mt-4 w-full rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 py-2.5 text-xs font-semibold text-slate-900 dark:text-white transition-colors"
                >
                  Ler devocional completo
                </button>
              </div>
            </div>
          </div>

          {/* Recommended Reading Plans */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                  Planos de leitura recomendados
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Caminhos guiados para fortalecer sua leitura diária
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('planos')}
                className="text-xs font-semibold text-[#0F2342] dark:text-amber-300 hover:underline"
              >
                Todos os planos
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {recommendedPlans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setRoute('planos')}
                  className="text-left group rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-amber-500/50 transition-colors"
                >
                  <div className="h-24 overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={plan.image || APP_IMAGES.planWisdom}
                      alt={plan.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-tabular">
                      {plan.durationDays} dias · {plan.category}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
                      {plan.title}
                    </h3>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Recent Notes & Favorite Verses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <NotebookPen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Últimas anotações
                </h2>
                <button
                  type="button"
                  onClick={() => setRoute('anotacoes')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Abrir caderno
                </button>
              </div>
              {recentNotes.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                  Suas anotações pessoais de estudo aparecerão aqui.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentNotes.map((n) => (
                    <div key={n.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-white">{n.title}</div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {n.category}
                        {n.bookName ? ` · ${n.bookName} ${n.chapter}:${n.verse}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Versículos favoritos
                </h2>
                <button
                  type="button"
                  onClick={() => setRoute('favoritos')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Ver todos
                </button>
              </div>
              {favoriteHighlights.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                  Toque em qualquer versículo durante a leitura para favoritar ou destacar.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {favoriteHighlights.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => openBibleAt(h.bookNr, h.chapter)}
                      className="w-full text-left py-3 first:pt-0 last:pb-0 hover:opacity-80"
                    >
                      <div className="text-xs font-semibold text-[#0F2342] dark:text-amber-300">
                        {h.bookName} {h.chapter}:{h.verse}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {h.verseText}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Right 4 cols: Calendar + Prayer Area + Community */}
        <div className="lg:col-span-4 space-y-6">
          {/* Bible Reading Calendar */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Calendário de leitura
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{calendarDays.monthLabel}</p>
              </div>
              <span className="text-xs font-semibold font-tabular text-[#0F2342] dark:text-amber-300">
                {calendarDays.monthReadCount} dias lidos
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400 mb-2">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <div key={i}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center font-tabular">
              {calendarDays.cells.map((cell, idx) =>
                cell.day === null ? (
                  <div key={idx} className="h-8" />
                ) : (
                  <div
                    key={cell.iso}
                    className={`h-8 flex items-center justify-center rounded-lg text-xs transition-colors ${
                      cell.read
                        ? 'bg-[#0F2342] text-amber-300 font-semibold dark:bg-amber-500/20 dark:text-amber-300'
                        : cell.isToday
                        ? 'border border-amber-500 text-slate-900 dark:text-white font-semibold'
                        : 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50'
                    }`}
                    title={cell.read ? `Leitura registrada em ${cell.iso}` : cell.iso}
                  >
                    {cell.day}
                  </div>
                )
              )}
            </div>
          </section>

          {/* Prayer Area Summary */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Heart className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Área de orações
              </h2>
              <button
                type="button"
                onClick={() => setRoute('oracoes')}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Gerenciar
              </button>
            </div>
            {activePrayers.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Cadastre seus motivos de oração pessoais ou compartilhe pedidos com a comunidade.
              </p>
            ) : (
              <div className="space-y-3">
                {activePrayers.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3"
                  >
                    <div className="text-sm font-medium text-slate-900 dark:text-white">{p.title}</div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {p.category} · {p.visibility === 'shared' ? 'Compartilhada' : 'Privada'}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setRoute('oracoes')}
              className="mt-4 w-full rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white py-2.5 text-xs font-semibold transition-colors"
            >
              Abrir área de oração
            </button>
          </section>

          {/* Community & Assistant Callout */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Estudo e Comunhão
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Converse sobre passagens bíblicas com o Assistente Bíblico ou participe de grupos de estudo com outros leitores.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRoute('assistente')}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Assistente Bíblico Bíblia Viva
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRoute('comunidade')}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Comunidade e Grupos de Estudo
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRoute('versiculo-dia')}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Arquivo do Versículo do Dia
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
