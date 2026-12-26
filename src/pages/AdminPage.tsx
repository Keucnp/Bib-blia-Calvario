import React, { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from '../lib/localFirestore';
import { Shield, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BIBLE_TRANSLATIONS } from '../data/bibleCatalog';
import { PLAN_CATEGORIES } from '../data/plansAndDevotionals';
import { OperationType, createId, db, logFirestoreError } from '../lib/firebase';
import { UserPublicProfile } from '../types/app';

export const AdminPage: React.FC = () => {
  const { user, isAdmin, isModerator, allDevotionals, allPlans, communityPosts, prayers, appConfig, toast } = useApp();
  const [tab, setTab] = useState<'resumo' | 'devocionais' | 'planos' | 'moderacao' | 'usuarios' | 'config'>('resumo');

  const [usersList, setUsersList] = useState<UserPublicProfile[]>([]);
  const [reports, setReports] = useState<Array<{ id: string; targetType: string; targetId: string; reason: string; status: string }>>([]);
  const [adminLogs, setAdminLogs] = useState<Array<{ id: string; adminEmail: string; action: string; target: string }>>([]);

  // New Devotional Form
  const [devTitle, setDevTitle] = useState('');
  const [devCat, setDevCat] = useState('Sabedoria');
  const [devRef, setDevRef] = useState('');
  const [devVerse, setDevVerse] = useState('');
  const [devReflection, setDevReflection] = useState('');
  const [devApp, setDevApp] = useState('');
  const [devQuestion, setDevQuestion] = useState('');
  const [devPrayer, setDevPrayer] = useState('');

  // New Reading Plan Form
  const [planTitle, setPlanTitle] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [planCat, setPlanCat] = useState(PLAN_CATEGORIES[0]);
  const [planDays, setPlanDays] = useState(14);

  const logAction = async (action: string, target: string, details = '') => {
    if (!user || !isAdmin) return;
    const id = createId('log');
    try {
      await setDoc(doc(db, 'adminLogs', id), {
        id,
        adminId: user.uid,
        adminEmail: user.email || 'admin',
        action,
        target,
        details,
        createdAt: serverTimestamp(),
      });
    } catch {
      // ignore if non-admin
    }
  };

  useEffect(() => {
    if (!user || !isModerator) return;
    getDocs(query(collection(db, 'users'), where('uid', '>', '')))
      .then((s) => setUsersList(s.docs.map((d) => d.data() as UserPublicProfile)))
      .catch(() => {});

    if (isAdmin) {
      getDocs(collection(db, 'reports'))
        .then((s) => setReports(s.docs.map((d) => d.data() as (typeof reports)[number])))
        .catch(() => {});
      getDocs(collection(db, 'adminLogs'))
        .then((s) => setAdminLogs(s.docs.map((d) => d.data() as (typeof adminLogs)[number])))
        .catch(() => {});
    }
  }, [isAdmin, isModerator, user]);

  if (!isModerator) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
        <Shield className="w-10 h-10 text-slate-400 mx-auto" />
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white font-editorial">Acesso Restrito</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Esta área é exclusiva para administradores e moderadores autorizados.
        </p>
      </div>
    );
  }

  const handleCreateDevotional = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    const id = createId('dev');
    try {
      await setDoc(doc(db, 'devotionals', id), {
        id,
        title: devTitle.trim().slice(0, 200),
        category: devCat.trim().slice(0, 80),
        verseRef: devRef.trim().slice(0, 120),
        verseText: devVerse.trim().slice(0, 1500),
        reflection: devReflection.trim().slice(0, 5000),
        application: devApp.trim().slice(0, 2000),
        question: devQuestion.trim().slice(0, 1000),
        prayer: devPrayer.trim().slice(0, 2000),
        publishDate: new Date().toISOString().slice(0, 10),
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAction('Criar devocional', devTitle);
      setDevTitle('');
      setDevRef('');
      setDevVerse('');
      setDevReflection('');
      setDevApp('');
      setDevQuestion('');
      setDevPrayer('');
      toast('Devocional publicado!', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `devotionals/${id}`);
      toast('Não foi possível publicar o devocional.', 'error');
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    const id = createId('plan');
    try {
      await setDoc(doc(db, 'readingPlans', id), {
        id,
        title: planTitle.trim().slice(0, 200),
        description: planDesc.trim().slice(0, 2000),
        category: planCat,
        durationDays: Math.min(366, Math.max(1, Number(planDays))),
        isActive: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAction('Criar plano de leitura', planTitle);
      setPlanTitle('');
      setPlanDesc('');
      toast('Plano de leitura cadastrado!', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `readingPlans/${id}`);
      toast('Não foi possível salvar o plano de leitura.', 'error');
    }
  };

  const handleSetRole = async (targetUser: UserPublicProfile, role: 'user' | 'moderator' | 'admin') => {
    if (!user || !isAdmin) return;
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      if (role === 'admin' || role === 'moderator') {
        await setDoc(doc(db, 'admins', targetUser.uid), {
          uid: targetUser.uid,
          role,
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
      } else {
        await deleteDoc(doc(db, 'admins', targetUser.uid)).catch(() => {});
      }
      await logAction('Alterar permissão', targetUser.displayName, `Novo papel: ${role}`);
      setUsersList((prev) => prev.map((u) => (u.uid === targetUser.uid ? { ...u, role } : u)));
      toast(`Papel de ${targetUser.displayName} atualizado para ${role}.`, 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
      toast('Não foi possível atualizar o papel do usuário.', 'error');
    }
  };

  const handleToggleTranslation = async (trId: string) => {
    if (!user || !isAdmin) return;
    const current = appConfig.enabledTranslations || [];
    const next = current.includes(trId) ? current.filter((x) => x !== trId) : [...current, trId];
    if (next.length === 0) {
      toast('Mantenha ao menos uma tradução ativa.', 'error');
      return;
    }
    try {
      await setDoc(doc(db, 'appConfig', 'main'), {
        id: 'main',
        enabledFeatures: appConfig.enabledFeatures,
        enabledTranslations: next,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await logAction('Atualizar traduções', trId);
      toast('Traduções atualizadas.', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, 'appConfig/main');
      toast('Não foi possível atualizar as configurações.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
          Painel Administrativo
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Gestão de usuários, devocionais, planos de leitura, moderação comunitária e logs de auditoria.
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto">
        {[
          { id: 'resumo' as const, label: 'Estatísticas & Logs' },
          { id: 'devocionais' as const, label: 'Devocionais' },
          { id: 'planos' as const, label: 'Planos' },
          { id: 'moderacao' as const, label: 'Moderação' },
          { id: 'usuarios' as const, label: 'Usuários e Permissões' },
          { id: 'config' as const, label: 'Traduções e Recursos' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${
              tab === t.id
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'resumo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Usuários cadastrados', val: usersList.length },
              { label: 'Devocionais ativos', val: allDevotionals.length },
              { label: 'Planos cadastrados', val: allPlans.length },
              { label: 'Publicações & Orações', val: communityPosts.length + prayers.length },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="text-2xl font-bold font-tabular text-[#0F2342] dark:text-amber-300">{s.val}</div>
                <div className="mt-1 text-xs text-slate-500">{s.label}</div>
              </div>
            ))}
          </div>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Logs administrativos</h2>
            {adminLogs.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma ação administrativa registrada ainda.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {adminLogs.slice(0, 15).map((l) => (
                  <div key={l.id} className="py-2.5 text-xs flex justify-between gap-4">
                    <span>
                      <strong>{l.action}</strong> — {l.target}
                    </span>
                    <span className="text-slate-400">{l.adminEmail}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'devocionais' && isAdmin && (
        <form
          onSubmit={handleCreateDevotional}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 max-w-2xl"
        >
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
            Cadastrar Novo Devocional
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={devTitle}
              onChange={(e) => setDevTitle(e.target.value)}
              placeholder="Título do devocional"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              required
              value={devCat}
              onChange={(e) => setDevCat(e.target.value)}
              placeholder="Categoria"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <input
            type="text"
            required
            value={devRef}
            onChange={(e) => setDevRef(e.target.value)}
            placeholder="Referência do versículo (ex.: Salmos 23:1)"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <textarea
            rows={2}
            required
            value={devVerse}
            onChange={(e) => setDevVerse(e.target.value)}
            placeholder="Texto bíblico fiel"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <textarea
            rows={4}
            required
            value={devReflection}
            onChange={(e) => setDevReflection(e.target.value)}
            placeholder="Reflexão"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <textarea
            rows={2}
            required
            value={devApp}
            onChange={(e) => setDevApp(e.target.value)}
            placeholder="Aplicação prática"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <input
            type="text"
            required
            value={devQuestion}
            onChange={(e) => setDevQuestion(e.target.value)}
            placeholder="Pergunta para reflexão"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <textarea
            rows={2}
            required
            value={devPrayer}
            onChange={(e) => setDevPrayer(e.target.value)}
            placeholder="Oração final"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <button type="submit" className="rounded-xl bg-[#0F2342] text-white px-5 py-2.5 text-xs font-semibold">
            Publicar devocional
          </button>
        </form>
      )}

      {tab === 'planos' && isAdmin && (
        <form
          onSubmit={handleCreatePlan}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 max-w-2xl"
        >
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
            Cadastrar Plano de Leitura
          </h2>
          <input
            type="text"
            required
            value={planTitle}
            onChange={(e) => setPlanTitle(e.target.value)}
            placeholder="Nome do plano"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={planCat}
              onChange={(e) => setPlanCat(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              {PLAN_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={366}
              value={planDays}
              onChange={(e) => setPlanDays(Number(e.target.value))}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm font-tabular text-slate-900 dark:text-white"
            />
          </div>
          <textarea
            rows={3}
            required
            value={planDesc}
            onChange={(e) => setPlanDesc(e.target.value)}
            placeholder="Descrição do plano"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <button type="submit" className="rounded-xl bg-[#0F2342] text-white px-5 py-2.5 text-xs font-semibold">
            Salvar plano
          </button>
        </form>
      )}

      {tab === 'moderacao' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Denúncias pendentes</h2>
            {reports.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma denúncia registrada.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {reports.map((r) => (
                  <div key={r.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {r.targetType} · {r.targetId}
                      </div>
                      <div className="text-slate-500">{r.reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'reports', r.id), { status: 'reviewed' });
                          setReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'reviewed' } : x)));
                          toast('Denúncia marcada como revisada.', 'info');
                        } catch (err) {
                          logFirestoreError(err, OperationType.UPDATE, `reports/${r.id}`);
                          toast('Não foi possível atualizar a denúncia.', 'error');
                        }
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1"
                    >
                      {r.status === 'reviewed' ? 'Revisada' : 'Marcar revisada'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Moderar publicações</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {communityPosts.map((p) => (
                <div key={p.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{p.authorName}</div>
                    <p className="text-slate-500 line-clamp-2">{p.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteDoc(doc(db, 'communityPosts', p.id));
                        await logAction('Remover publicação', p.id);
                        toast('Publicação removida.', 'info');
                      } catch (err) {
                        logFirestoreError(err, OperationType.DELETE, `communityPosts/${p.id}`);
                        toast('Não foi possível remover a publicação.', 'error');
                      }
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Remover publicação"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'usuarios' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Gerenciar usuários e permissões
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {usersList.map((u) => (
              <div key={u.uid} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{u.displayName}</div>
                  <div className="text-xs text-slate-500 font-tabular">ID: {u.uid} · Papel atual: {u.role}</div>
                </div>
                {isAdmin && (
                  <select
                    value={u.role}
                    onChange={(e) => void handleSetRole(u, e.target.value as 'user' | 'moderator' | 'admin')}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="user">Usuário comum</option>
                    <option value="moderator">Moderador</option>
                    <option value="admin">Administrador</option>
                  </select>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'config' && isAdmin && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 max-w-2xl">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Traduções bíblicas disponíveis
          </h2>
          <div className="space-y-2.5">
            {BIBLE_TRANSLATIONS.map((t) => {
              const enabled = appConfig.enabledTranslations.includes(t.id);
              return (
                <div key={t.id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">{t.name}</div>
                    <div className="text-xs text-slate-500">{t.license}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleTranslation(t.id)}
                    className={`rounded-xl px-4 py-1.5 text-xs font-semibold ${
                      enabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {enabled ? 'Ativa' : 'Desativada'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
