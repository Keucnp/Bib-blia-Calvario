import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flag, Heart, Lock, Plus, Trash2, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { APP_IMAGES } from '../data/plansAndDevotionals';
import { PrayerItem } from '../types/app';

const PRAYER_CATEGORIES = ['Pessoal', 'Família', 'Saúde', 'Trabalho', 'Igreja', 'Gratidão', 'Sabedoria'];

export const PrayersPage: React.FC = () => {
  const { user, prayers, savePrayer, removePrayer, incrementPrayedCount, reportContent } = useApp();
  const [tab, setTab] = useState<'minhas' | 'compartilhadas' | 'respondidas'>('minhas');
  const [showModal, setShowModal] = useState(false);
  const [testimonyModal, setTestimonyModal] = useState<PrayerItem | null>(null);
  const [testimonyText, setTestimonyText] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Pessoal');
  const [visibility, setVisibility] = useState<'private' | 'shared'>('private');

  const filteredPrayers = useMemo(() => {
    if (tab === 'minhas') {
      return prayers.filter((p) => p.userId === user?.uid);
    }
    if (tab === 'compartilhadas') {
      return prayers.filter((p) => p.visibility === 'shared' && !p.isAnswered);
    }
    return prayers.filter((p) => p.isAnswered);
  }, [prayers, tab, user?.uid]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePrayer({
      title,
      description,
      category,
      visibility,
      isAnswered: false,
    });
    setTitle('');
    setDescription('');
    setCategory('Pessoal');
    setVisibility('private');
    setShowModal(false);
  };

  const handleConfirmAnswered = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testimonyModal) return;
    await savePrayer({
      id: testimonyModal.id,
      title: testimonyModal.title,
      description: testimonyModal.description,
      category: testimonyModal.category,
      visibility: testimonyModal.visibility,
      isAnswered: true,
      testimony: testimonyText,
    });
    setTestimonyModal(null);
    setTestimonyText('');
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0F2342] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <img
          src={APP_IMAGES.prayerSanctuary}
          alt="Espaço de oração sereno"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F2342]/95 via-[#0F2342]/80 to-[#0F2342]/45" />
        <div className="relative z-10 max-w-xl">
          <h1 className="text-3xl font-semibold font-editorial">Área de Oração</h1>
          <p className="mt-1.5 text-sm text-slate-200">
            Registre seus pedidos de oração pessoais ou compartilhe motivos de intercessão e testemunhos com a comunidade.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="relative z-10 inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F2342] px-5 py-3 text-xs font-semibold transition-colors shrink-0 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          Novo pedido de oração
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
        {[
          { id: 'minhas' as const, label: 'Minhas Orações' },
          { id: 'compartilhadas' as const, label: 'Mural Compartilhado' },
          { id: 'respondidas' as const, label: 'Respondidas & Testemunhos' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
              tab === t.id
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Prayers List */}
      {filteredPrayers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <Heart className="w-8 h-8 text-amber-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white font-editorial">
            {tab === 'minhas'
              ? 'Sua lista de oração está vazia'
              : tab === 'compartilhadas'
              ? 'Nenhum pedido compartilhado no momento'
              : 'Nenhuma oração marcada como respondida ainda'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cadastre um pedido para acompanhar suas orações e celebrar respostas de fé.
          </p>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="mt-4 rounded-xl bg-[#0F2342] text-white px-5 py-2.5 text-xs font-semibold"
          >
            Cadastrar pedido
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPrayers.map((p) => {
            const isOwner = p.userId === user?.uid;
            return (
              <article
                key={p.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      {p.visibility === 'private' ? (
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      )}
                      {p.category} · {p.visibility === 'private' ? 'Privado' : `Por ${p.authorName}`}
                    </span>
                    {p.isAnswered && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Respondida
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                    {p.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {p.description}
                  </p>

                  {p.testimony && (
                    <div className="mt-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 p-3.5">
                      <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        Testemunho
                      </div>
                      <p className="mt-1 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                        {p.testimony}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {p.visibility === 'shared' && (
                      <button
                        type="button"
                        onClick={() => incrementPrayedCount(p)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 px-3 py-1.5 text-xs font-semibold"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        Orar junto · <span className="font-tabular">{p.prayedCount}</span>
                      </button>
                    )}

                    {!isOwner && (
                      <button
                        type="button"
                        onClick={() => reportContent('prayer', p.id, 'Conteúdo impróprio')}
                        className="p-2 rounded-lg text-slate-400 hover:text-amber-600"
                        title="Reportar à moderação"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-2">
                      {!p.isAnswered && (
                        <button
                          type="button"
                          onClick={() => {
                            setTestimonyModal(p);
                            setTestimonyText('');
                          }}
                          className="rounded-xl border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                        >
                          Marcar respondida
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removePrayer(p.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-red-600"
                        title="Excluir pedido"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* New Prayer Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                Novo Pedido de Oração
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Título do pedido
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Sabedoria para nova etapa profissional"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  {PRAYER_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Privacidade
                </label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as 'private' | 'shared')}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  <option value="private">Privada (só eu vejo)</option>
                  <option value="shared">Compartilhada na comunidade</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Motivo da oração
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva seu pedido ou agradecimento..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium"
              >
                Cancelar
              </button>
              <button type="submit" className="rounded-xl bg-[#0F2342] text-white px-5 py-2 text-xs font-semibold">
                Salvar pedido
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Answered Testimony Modal */}
      {testimonyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleConfirmAnswered}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
              Registrar Testemunho
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pedido: {testimonyModal.title}
            </p>
            <textarea
              rows={4}
              value={testimonyText}
              onChange={(e) => setTestimonyText(e.target.value)}
              placeholder="Conte como Deus respondeu a esta oração (opcional)..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTestimonyModal(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium"
              >
                Cancelar
              </button>
              <button type="submit" className="rounded-xl bg-emerald-700 text-white px-5 py-2 text-xs font-semibold">
                Confirmar resposta
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
