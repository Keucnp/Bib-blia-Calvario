import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Bookmark,
  CalendarCheck2,
  Check,
  Headphones,
  Heart,
  Home,
  Image as ImageIcon,
  LogIn,
  Menu,
  Moon,
  NotebookPen,
  Quote,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { AppProvider, useApp } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { AssistantPage } from './pages/AssistantPage';
import { AudioBiblePage } from './pages/AudioBiblePage';
import { BibleReaderPage } from './pages/BibleReaderPage';
import { CommunityPage } from './pages/CommunityPage';
import { DashboardPage } from './pages/DashboardPage';
import { DevotionalsPage } from './pages/DevotionalsPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { NotesPage } from './pages/NotesPage';
import { PrayersPage } from './pages/PrayersPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReadingPlansPage } from './pages/ReadingPlansPage';
import { SearchPage } from './pages/SearchPage';
import { SettingsPage } from './pages/SettingsPage';
import { VerseImageEditorPage } from './pages/VerseImageEditorPage';
import { VerseOfDayPage } from './pages/VerseOfDayPage';
import { NavRoute } from './types/app';

interface NavItemDef {
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  featureKey?: string;
}

const PRIMARY_NAV: NavItemDef[] = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'biblia', label: 'Bíblia', icon: BookOpen, featureKey: 'biblia' },
  { id: 'buscar', label: 'Buscar', icon: Search, featureKey: 'buscar' },
  { id: 'planos', label: 'Planos', icon: CalendarCheck2, featureKey: 'planos' },
  { id: 'devocionais', label: 'Devocionais', icon: Sun, featureKey: 'devocionais' },
  { id: 'audio', label: 'Áudio', icon: Headphones, featureKey: 'audio' },
  { id: 'oracoes', label: 'Orações', icon: Heart, featureKey: 'oracoes' },
  { id: 'anotacoes', label: 'Anotações', icon: NotebookPen, featureKey: 'anotacoes' },
  { id: 'favoritos', label: 'Favoritos', icon: Bookmark, featureKey: 'favoritos' },
  { id: 'comunidade', label: 'Comunidade', icon: Users, featureKey: 'comunidade' },
  { id: 'assistente', label: 'Assistente Bíblico', icon: Sparkles, featureKey: 'assistente' },
  { id: 'perfil', label: 'Meu Perfil', icon: UserIcon },
];

const SECONDARY_NAV: NavItemDef[] = [
  { id: 'versiculo-dia', label: 'Versículo do Dia', icon: Quote },
  { id: 'editor-imagem', label: 'Criar Imagem', icon: ImageIcon, featureKey: 'editor-imagem' },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
];

const ROUTE_TITLES: Record<NavRoute, string> = {
  inicio: 'Início',
  biblia: 'Bíblia Sagrada',
  buscar: 'Busca Bíblica',
  planos: 'Planos de Leitura',
  devocionais: 'Devocional Diário',
  audio: 'Bíblia em Áudio',
  oracoes: 'Área de Orações',
  anotacoes: 'Caderno de Anotações',
  favoritos: 'Favoritos e Marcações',
  comunidade: 'Comunidade Cristã',
  assistente: 'Assistente Bíblico',
  perfil: 'Meu Perfil',
  'versiculo-dia': 'Versículo do Dia',
  'editor-imagem': 'Criador de Imagens',
  configuracoes: 'Configurações',
  admin: 'Painel Administrativo',
};

const AppShell: React.FC = () => {
  const {
    route,
    setRoute,
    user,
    publicProfile,
    isAdmin,
    isModerator,
    theme,
    toggleTheme,
    setShowAuthModal,
    notifications,
    markNotificationRead,
    appConfig,
    toasts,
    dismissToast,
    refreshVerification,
    resendVerification,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const isFeatureEnabled = (featureKey?: string) => {
    if (!featureKey) return true;
    if (!appConfig?.enabledFeatures?.length) return true;
    return appConfig.enabledFeatures.includes(featureKey);
  };

  const navigateTo = (target: NavRoute) => {
    setRoute(target);
    setMobileMenuOpen(false);
    setNotifOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentNavDef = useMemo(
    () => [...PRIMARY_NAV, ...SECONDARY_NAV].find((item) => item.id === route),
    [route]
  );

  const renderPage = () => {
    if (currentNavDef?.featureKey && !isFeatureEnabled(currentNavDef.featureKey) && !isAdmin) {
      return (
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center my-10">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white font-editorial">
            Módulo temporariamente indisponível
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Este recurso foi desabilitado momentaneamente pela administração da plataforma.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('inicio')}
            className="mt-5 rounded-xl bg-[#0F2342] text-white px-5 py-2.5 text-sm font-medium hover:bg-[#162D50] transition-colors"
          >
            Voltar ao Início
          </button>
        </div>
      );
    }

    switch (route) {
      case 'inicio':
        return <DashboardPage />;
      case 'biblia':
        return <BibleReaderPage />;
      case 'buscar':
        return <SearchPage />;
      case 'planos':
        return <ReadingPlansPage />;
      case 'devocionais':
        return <DevotionalsPage />;
      case 'audio':
        return <AudioBiblePage />;
      case 'oracoes':
        return <PrayersPage />;
      case 'anotacoes':
        return <NotesPage />;
      case 'favoritos':
        return <FavoritesPage />;
      case 'comunidade':
        return <CommunityPage />;
      case 'assistente':
        return <AssistantPage />;
      case 'perfil':
        return <ProfilePage />;
      case 'versiculo-dia':
        return <VerseOfDayPage />;
      case 'editor-imagem':
        return <VerseImageEditorPage />;
      case 'configuracoes':
        return <SettingsPage />;
      case 'admin':
        return <AdminPage />;
      default:
        return <DashboardPage />;
    }
  };

  const displayName = publicProfile?.displayName || user?.displayName || '';
  const userInitial = displayName ? displayName.charAt(0).toUpperCase() : 'B';

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => navigateTo('inicio')}
            className="flex items-center gap-3 text-left group"
          >
            <span className="w-9 h-9 rounded-xl bg-[#0F2342] dark:bg-amber-500/20 text-[#D4AF37] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-tight text-[#0F2342] dark:text-white font-editorial leading-tight">
                Bíblia App Calvário
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Palavra, estudo e comunhão
              </span>
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navegação principal">
          {PRIMARY_NAV.filter((item) => isFeatureEnabled(item.featureKey) || isAdmin).map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F2342] text-white dark:bg-amber-500/15 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#D4AF37]' : 'text-slate-400 dark:text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Recursos
            </p>
            {SECONDARY_NAV.filter((item) => isFeatureEnabled(item.featureKey) || isAdmin).map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0F2342] text-white dark:bg-amber-500/15 dark:text-amber-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#D4AF37]' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

            {(isAdmin || isModerator) && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  route === 'admin'
                    ? 'bg-[#0F2342] text-white dark:bg-amber-500/15 dark:text-amber-300'
                    : 'text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span className="truncate">Painel Administrativo</span>
              </button>
            )}
          </div>
        </nav>
      </aside>

      {/* Main Content Shell */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-[#FAF9F6]/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left Zone */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigateTo('inicio')}
              className="lg:hidden flex items-center gap-2 shrink-0"
            >
              <span className="w-8 h-8 rounded-lg bg-[#0F2342] text-[#D4AF37] flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </span>
              <span className="text-sm sm:text-base font-bold text-[#0F2342] dark:text-white font-editorial whitespace-nowrap">
                Bíblia App Calvário
              </span>
            </button>
            <h1 className="hidden lg:block text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
              {ROUTE_TITLES[route]}
            </h1>
          </div>

          {/* Right Zone */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Notificações"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-4 z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">Notificações</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigateTo('configuracoes');
                      }}
                      className="text-xs text-[#0F2342] dark:text-amber-300 font-medium hover:underline"
                    >
                      Preferências
                    </button>
                  </div>
                  <div className="mt-2 max-h-64 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        Nenhuma notificação no momento.
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl p-3 text-xs border ${
                            n.read
                              ? 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500'
                              : 'border-amber-200/70 dark:border-amber-500/20 bg-amber-50/40 dark:bg-amber-500/10 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold">{n.title}</p>
                            {!n.read && (
                              <button
                                type="button"
                                onClick={() => void markNotificationRead(n.id)}
                                className="text-amber-700 dark:text-amber-300 hover:underline shrink-0"
                                title="Marcar como lida"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="mt-1 opacity-85 leading-relaxed">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => navigateTo('perfil')}
                className="h-10 pl-1.5 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName || 'Perfil'}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-lg object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-lg bg-[#0F2342] text-[#D4AF37] text-xs font-bold flex items-center justify-center">
                    {userInitial}
                  </span>
                )}
                <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[110px] truncate">
                  {displayName.split(' ')[0] || 'Perfil'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="h-10 px-3.5 rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
          {user && !user.emailVerified && (
            <div className="mb-6 rounded-2xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                Confirme seu e-mail ({user.email}) para sincronizar marcações, anotações e orações na nuvem.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void resendVerification()}
                  className="rounded-lg border border-amber-400/60 px-3 py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 whitespace-nowrap"
                >
                  Reenviar e-mail
                </button>
                <button
                  type="button"
                  onClick={() => void refreshVerification()}
                  className="rounded-lg bg-[#0F2342] text-white px-3 py-1.5 text-xs font-semibold hover:bg-[#162D50] whitespace-nowrap"
                >
                  Já verifiquei
                </button>
              </div>
            </div>
          )}

          {renderPage()}
        </main>

        <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-8 border-t border-slate-200/70 dark:border-slate-800/80 text-center text-xs text-slate-500 dark:text-slate-400">
          <p>© LocalHost_Company(Keu)</p>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 grid grid-cols-5 items-center"
        aria-label="Navegação móvel"
      >
        {(
          [
            { id: 'inicio', label: 'Início', icon: Home },
            { id: 'biblia', label: 'Bíblia', icon: BookOpen },
            { id: 'buscar', label: 'Buscar', icon: Search },
            { id: 'planos', label: 'Planos', icon: CalendarCheck2 },
          ] as Array<{ id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTo(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                active
                  ? 'text-[#0F2342] dark:text-amber-300 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
            mobileMenuOpen ? 'text-[#0F2342] dark:text-amber-300 font-semibold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span>Menu</span>
        </button>
      </nav>

      {/* Mobile Drawer Sheet */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/60 backdrop-blur-sm">
          <div className="rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-base font-semibold text-slate-900 dark:text-white font-editorial">
                Todos os recursos
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[...PRIMARY_NAV, ...SECONDARY_NAV]
                .filter((item) => isFeatureEnabled(item.featureKey) || isAdmin)
                .map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#0F2342] bg-[#0F2342] text-white dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}

              {(isAdmin || isModerator) && (
                <button
                  type="button"
                  onClick={() => navigateTo('admin')}
                  className="col-span-2 flex items-center gap-2.5 rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3.5 py-3 text-left text-xs font-semibold text-amber-800 dark:text-amber-300"
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>Painel Administrativo</span>
                </button>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <PWAInstallButton />
              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowAuthModal(true);
                  }}
                  className="rounded-xl bg-[#0F2342] text-white px-4 py-2.5 text-xs font-semibold"
                >
                  Entrar / Criar conta
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${
                t.type === 'error'
                  ? 'border-red-200 bg-red-600 text-white'
                  : t.type === 'success'
                  ? 'border-emerald-700/20 bg-[#0F2342] text-white dark:bg-emerald-900 dark:border-emerald-700'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100'
              }`}
            >
              <span className="leading-snug">{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-75 hover:opacity-100 shrink-0"
                aria-label="Fechar aviso"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <AuthModal />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
