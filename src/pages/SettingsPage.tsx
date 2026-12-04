import React from 'react';
import { Bell, Check, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BIBLE_TRANSLATIONS } from '../data/bibleCatalog';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const SettingsPage: React.FC = () => {
  const { settings, theme, toggleTheme, updateSettings, notifications, markNotificationRead, createNotification, toast } =
    useApp();

  const requestBrowserNotifications = async () => {
    if (!('Notification' in window)) {
      toast('Este navegador não suporta notificações push.', 'info');
      return;
    }
    const perm = await window.Notification.requestPermission();
    if (perm === 'granted') {
      await updateSettings({ notificationsEnabled: true });
      await createNotification(
        'Lembretes ativados no Bíblia App Calvário',
        'Você receberá lembretes do Versículo do Dia e do seu horário de leitura.',
        'verse'
      );
      toast('Notificações ativadas com sucesso!', 'success');
    } else {
      toast('Permissão de notificação negada no navegador.', 'info');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
            Configurações e Notificações
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Personalize aparência, preferências de leitura, tradução padrão, notificações e privacidade.
          </p>
        </div>
        <PWAInstallButton />
      </div>

      {/* Appearance & Reading Preferences */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
          Aparência e Leitura
        </h2>

        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Tema da interface</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Alterne entre o modo claro e o modo escuro confortável para leitura noturna.
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            {theme === 'dark' ? 'Modo Escuro' : 'Modo Claro'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Tradução bíblica padrão</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Usada no Versículo do Dia e na abertura inicial da Bíblia.
            </div>
          </div>
          <select
            value={settings.defaultTranslation}
            onChange={(e) =>
              updateSettings({
                defaultTranslation: e.target.value as typeof settings.defaultTranslation,
              })
            }
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-white"
          >
            {BIBLE_TRANSLATIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">
              Tamanho da fonte ({settings.fontSize}px)
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Ajuste o conforto tipográfico do texto bíblico.
            </div>
          </div>
          <input
            type="range"
            min={14}
            max={28}
            value={settings.fontSize}
            onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
            className="w-44 accent-[#0F2342] dark:accent-amber-400"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Idioma</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Idioma principal da plataforma.</div>
          </div>
          <select
            value={settings.language}
            onChange={(e) => updateSettings({ language: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-white"
          >
            <option value="pt-BR">Português (Brasil)</option>
          </select>
        </div>
      </section>

      {/* Notifications Settings */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-500" />
            Lembretes e Notificações
          </h2>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.notificationsEnabled}
              onChange={(e) => updateSettings({ notificationsEnabled: e.target.checked })}
              className="accent-[#0F2342] dark:accent-amber-400"
            />
            Ativar notificações
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Horário do Versículo do Dia e Leitura
            </label>
            <input
              type="time"
              value={settings.verseReminderTime}
              onChange={(e) => updateSettings({ verseReminderTime: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white font-tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Horário do Lembrete de Oração
            </label>
            <input
              type="time"
              value={settings.prayerReminderTime}
              onChange={(e) => updateSettings({ prayerReminderTime: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white font-tabular"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={requestBrowserNotifications}
          className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Autorizar notificações neste dispositivo
        </button>

        {notifications.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-500">Notificações recentes</div>
            {notifications.slice(0, 5).map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</div>
                  <div className="text-xs text-slate-500">{n.body}</div>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                    title="Marcar como lida"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Privacy & Cloud Sync */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex items-start gap-4">
        <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Privacidade, Segurança e LGPD
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Suas anotações privadas, marcações e pedidos de oração particulares são protegidos por regras de isolamento no Firestore, acessíveis apenas à sua conta autenticada. Capítulos já abertos permanecem armazenados localmente para leitura offline.
          </p>
        </div>
      </section>
    </div>
  );
};
