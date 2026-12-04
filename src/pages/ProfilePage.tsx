import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  LogOut,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ProfilePage: React.FC = () => {
  const {
    user,
    publicProfile,
    settings,
    isAdmin,
    isModerator,
    setRoute,
    setShowAuthModal,
    logout,
    updateDisplayNameAndBio,
    deleteAccount,
    refreshVerification,
    resendVerification,
    highlights,
    notes,
    prayers,
    planProgressList,
  } = useApp();

  const [displayName, setDisplayName] = useState(publicProfile?.displayName || user?.displayName || '');
  const [bio, setBio] = useState(publicProfile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setDisplayName(publicProfile?.displayName || user?.displayName || '');
    setBio(publicProfile?.bio || '');
  }, [publicProfile, user]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-4">
        <UserIcon className="w-10 h-10 text-amber-500 mx-auto" />
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white font-editorial">
          Meu Perfil
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Faça login ou crie sua conta para sincronizar seus dados, favoritos, anotações e progresso de leitura.
        </p>
        <button
          type="button"
          onClick={() => setShowAuthModal(true)}
          className="rounded-xl bg-[#0F2342] text-white px-6 py-3 text-sm font-semibold"
        >
          Entrar ou cadastrar
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDisplayNameAndBio(displayName, bio);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
            Meu Perfil
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Gerencie seus dados pessoais, acompanhe sua jornada bíblica e acesse suas configurações.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRoute('configuracoes')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Settings className="w-4 h-4" />
            Configurações
          </button>
          {(isAdmin || isModerator) && (
            <button
              type="button"
              onClick={() => setRoute('admin')}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/40 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
            >
              <Shield className="w-4 h-4" />
              Painel Administrativo
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </div>

      {!user.emailVerified && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Confirme seu e-mail</strong> para liberar a sincronização na nuvem. Verifique sua caixa de entrada.
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resendVerification}
              className="rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-200"
            >
              Reenviar link
            </button>
            <button
              type="button"
              onClick={refreshVerification}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 text-white px-3 py-1.5 text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Já confirmei
            </button>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Dias de leitura', value: settings.readingDays?.length || 0 },
          { label: 'Versículos salvos', value: highlights.length },
          { label: 'Anotações', value: notes.length },
          { label: 'Orações & Planos', value: prayers.filter((p) => p.userId === user.uid).length + planProgressList.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <div className="text-2xl font-bold font-tabular text-[#0F2342] dark:text-amber-300">
              {stat.value}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Edit Profile Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
          Dados pessoais
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Nome de exibição
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              E-mail da conta
            </label>
            <input
              type="email"
              disabled
              value={user.email || ''}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Sobre mim (visível na comunidade)
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Compartilhe seu versículo favorito ou testemunho breve..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
          >
            {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>
      </form>

      {/* Account Deletion (LGPD) */}
      <div className="rounded-2xl border border-red-200 dark:border-red-900/40 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">Excluir conta</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Remove permanentemente sua conta e dados pessoais armazenados conforme a LGPD.
          </p>
        </div>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-300 dark:border-red-800 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Solicitar exclusão
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={deleteAccount}
              className="rounded-xl bg-red-600 text-white px-4 py-2 text-xs font-semibold"
            >
              Confirmar exclusão
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
