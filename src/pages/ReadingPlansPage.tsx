import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Pause, Play, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { APP_IMAGES, PLAN_CATEGORIES } from '../data/plansAndDevotionals';
import { ReadingPlanCatalogItem } from '../types/app';

export const ReadingPlansPage: React.FC = () => {
  const {
    allPlans,
    planProgressList,
    startOrTogglePlanDay,
    togglePlanPaused,
    createCustomPlan,
    deletePlanProgress,
    openBibleAt,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [activePlanModal, setActivePlanModal] = useState<ReadingPlanCatalogItem | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customDays, setCustomDays] = useState(14);

  const filteredPlans = useMemo(() => {
    if (selectedCategory === 'Todas') return allPlans;
    return allPlans.filter((p) => p.category === selectedCategory);
  }, [allPlans, selectedCategory]);

  const progressByPlanId = useMemo(() => {
    const map = new Map<string, (typeof planProgressList)[number]>();
    planProgressList.forEach((p) => map.set(p.planId, p));
    return map;
  }, [planProgressList]);

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    await createCustomPlan(customTitle, customDesc, customDays);
    setCustomTitle('');
    setCustomDesc('');
    setCustomDays(14);
    setShowCustomModal(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
            Planos de Leitura Bíblica
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organize sua rotina espiritual com planos temáticos ou crie seu próprio plano personalizado.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCustomModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white px-4 py-2.5 text-xs font-semibold transition-colors min-h-[42px] shrink-0"
        >
          <Plus className="w-4 h-4" />
          Criar plano personalizado
        </button>
      </div>

      {/* User Active / Paused Plans */}
      {planProgressList.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
            Meus planos em andamento
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {planProgressList.map((prog) => {
              const catalogPlan = allPlans.find((p) => p.id === prog.planId);
              const pct = Math.min(100, Math.round((prog.completedDays.length / prog.totalDays) * 100));
              return (
                <div
                  key={prog.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                          {prog.category || 'Plano'}
                          {prog.isPaused ? ' · Pausado' : ''}
                        </span>
                        <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white font-editorial">
                          {prog.planTitle}
                        </h3>
                      </div>
                      <span className="text-xs font-tabular font-semibold text-slate-700 dark:text-slate-200">
                        {pct}%
                      </span>
                    </div>

                    {prog.customDescription && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{prog.customDescription}</p>
                    )}

                    <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-[#C6933A] rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-2 text-xs font-tabular text-slate-500 dark:text-slate-400">
                      {prog.completedDays.length} de {prog.totalDays} dias concluídos
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => togglePlanPaused(prog)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        {prog.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        {prog.isPaused ? 'Retomar' : 'Pausar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePlanProgress(prog.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                        title="Remover plano"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {catalogPlan ? (
                      <button
                        type="button"
                        onClick={() => setActivePlanModal(catalogPlan)}
                        className="rounded-xl bg-[#0F2342] text-white px-4 py-2 text-xs font-semibold"
                      >
                        Abrir leituras
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const nextDay = prog.completedDays.length + 1;
                          if (nextDay <= prog.totalDays) {
                            void startOrTogglePlanDay(
                              {
                                id: prog.planId,
                                title: prog.planTitle,
                                description: prog.customDescription || '',
                                category: prog.category || 'Personalizado',
                                durationDays: prog.totalDays,
                                devotionalTheme: '',
                                dailyReadings: [],
                                isActive: true,
                              },
                              nextDay
                            );
                          }
                        }}
                        className="rounded-xl bg-[#0F2342] text-white px-4 py-2 text-xs font-semibold"
                      >
                        Concluir próximo dia
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {['Todas', ...PLAN_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat
                ? 'bg-[#0F2342] text-white dark:bg-amber-500 dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Plans Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPlans.map((plan) => {
          const prog = progressByPlanId.get(plan.id);
          return (
            <article
              key={plan.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-40 bg-slate-100 dark:bg-slate-800">
                  <img
                    src={plan.image || APP_IMAGES.planWisdom}
                    alt={plan.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white">
                    <span className="font-medium text-amber-300">{plan.category}</span>
                    <span className="font-tabular">{plan.durationDays} dias</span>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                    {plan.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {plan.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    Tema devocional: {plan.devotionalTheme}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActivePlanModal(plan)}
                  className="flex-1 rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white py-2.5 text-xs font-semibold transition-colors min-h-[40px]"
                >
                  {prog ? `Continuar (${prog.completedDays.length}/${plan.durationDays})` : 'Iniciar plano'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Plan Detail & Daily Readings Modal */}
      {activePlanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  {activePlanModal.category} · {activePlanModal.durationDays} dias
                </p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white font-editorial">
                  {activePlanModal.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePlanModal(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activePlanModal.description}
              </p>

              {!progressByPlanId.has(activePlanModal.id) && (
                <button
                  type="button"
                  onClick={() => startOrTogglePlanDay(activePlanModal)}
                  className="w-full rounded-xl bg-[#0F2342] text-white py-3 text-sm font-semibold"
                >
                  Inscrever-se neste plano
                </button>
              )}

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activePlanModal.dailyReadings.slice(0, 60).map((item) => {
                  const prog = progressByPlanId.get(activePlanModal.id);
                  const done = prog?.completedDays.includes(item.day) ?? false;
                  return (
                    <div key={item.day} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => startOrTogglePlanDay(activePlanModal, item.day)}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
                            done
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-slate-700 text-transparent hover:border-amber-500'
                          }`}
                          aria-label={`Marcar dia ${item.day}`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <div>
                          <div className="text-xs font-tabular text-slate-500 dark:text-slate-400">
                            Dia {item.day}
                          </div>
                          <div className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActivePlanModal(null);
                          openBibleAt(item.bookNr, item.chapter);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Ler agora
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Plan Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateCustom}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                Criar Plano Personalizado
              </h2>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Nome do plano
              </label>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Ex.: Leitura das Cartas de Paulo"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Descrição e livros previstos
              </label>
              <textarea
                rows={3}
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder="Ex.: Ler 2 capítulos por manhã..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Duração (dias)
              </label>
              <input
                type="number"
                min={1}
                max={366}
                required
                value={customDays}
                onChange={(e) => setCustomDays(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-tabular"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0F2342] text-white px-5 py-2 text-xs font-semibold"
              >
                Criar plano
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
