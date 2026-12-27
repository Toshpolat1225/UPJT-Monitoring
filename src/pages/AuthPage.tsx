import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../lib/client';
import { useI18n } from '../lib/i18n';
import { Fuel } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../lib/errorMessage';

export function AuthPage() {
  const { refresh } = useAuth();
  const { t } = useI18n();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    try {
      await apiClient.post('/auth/login', { login: login.trim(), password });
      await refresh();
      toast.success(t('welcome'));
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Kirib boʻlmadi'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-background via-muted to-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Fuel className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">{t('appName')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <form onSubmit={signIn} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">{t('loginOrEmail')}</label>
              <input
                type="text"
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">{t('password')}</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? t('loading') : t('signIn')}
            </button>
          </form>


          <p className="mt-4 text-center text-xs text-muted-foreground">
            Akkaunt faqat administrator tomonidan yaratiladi.
          </p>
        </div>
      </div>
    </main>
  );
}
