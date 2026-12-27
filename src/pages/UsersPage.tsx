import { useEffect, useState } from 'react';
import apiClient from '../lib/client';
import { type Profile, type AppRole, type Company } from '../types';
import { useI18n } from '../lib/i18n';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/errorMessage';
import { LoadError } from '../components/LoadError';
import { Plus, Pencil, Trash2, X, KeyRound, Power } from 'lucide-react';
import { toast } from 'sonner';

const ROLES: AppRole[] = ['admin', 'gsm', 'operator', 'master', 'management'];

interface Dept { id: string; name_uz: string }
type UserProfile = Profile & { roles?: AppRole[] };

export function UsersPage() {
  const { t } = useI18n();
  const { hasRole } = useAuth();

  if (!hasRole('admin')) {
    return <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{t('noPermission')}</div>;
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">{t('users')}</h1>
      <UsersTab />
    </div>
  );
}

function UsersTab() {
  const { t, ln } = useI18n();
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [depts, setDepts] = useState<Dept[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', department_id: '', company_id: '', roles: [] as string[], password: '', passwordConfirm: '', ad_login: '' });

  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    setLoadError(null);
    try {
      const [p, d, c] = await Promise.all([
        apiClient.get('/users'),
        apiClient.get('/master-data/departments'),
        apiClient.get('/master-data/companies'),
      ]);
      setProfiles((p.data ?? []) as UserProfile[]);
      setDepts((d.data ?? []) as Dept[]);
      setCompanies((c.data ?? []) as Company[]);
    } catch (err: unknown) {
      setLoadError(getErrorMessage(err, t('error')));
    }
  };
  useEffect(() => { void load(); }, []);

  const userRoles = (uid: string) => profiles.find((p) => p.id === uid)?.roles ?? [];

  const openNew = () => { setEditing(null); setForm({ full_name: '', email: '', department_id: '', company_id: '', roles: [], password: '', passwordConfirm: '', ad_login: '' }); setOpen(true); };
  const openEdit = (p: Profile) => { setEditing(p); setForm({ full_name: p.full_name ?? '', email: p.email ?? '', department_id: p.department_id ?? '', company_id: p.company_id ?? '', roles: userRoles(p.id), password: '', passwordConfirm: '', ad_login: p.ad_login ?? '' }); setOpen(true); };

  const save = async () => {
    if (!form.full_name.trim()) { toast.error(t('fullName')); return; }
    if (!form.email.trim()) { toast.error(t('email')); return; }
    if (!form.department_id) { toast.error(t('selectDept')); return; }
    if (!form.company_id) { toast.error(t('selectCompany')); return; }
    if (!form.roles.length) { toast.error(t('selectRole')); return; }

    const adLogin = form.ad_login.trim();
    if (adLogin && !/^[A-Za-z0-9._-]{1,64}$/.test(adLogin)) { toast.error(t('adLoginInvalid')); return; }
    // Domen login berilgan boʻlsa, lokal parol ixtiyoriy.
    if (!editing && (!adLogin || form.password || form.passwordConfirm)) {
      if (!form.password || form.password.length < 8) { toast.error(t('passwordTooShort')); return; }
      if (form.password !== form.passwordConfirm) { toast.error(t('passwordMismatch')); return; }
    }

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      department_id: form.department_id || null,
      company_id: form.company_id || null,
      roles: form.roles,
      ad_login: adLogin || null,
    };
    setCreating(true);
    try {
      if (editing) {
        await apiClient.put(`/users/${editing.id}`, payload);
        toast.success(t('saved'));
      } else {
        await apiClient.post('/users', { ...payload, password: form.password || null });
        toast.success(t('userCreated'));
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, editing ? t('error') : t('userCreateFailed')));
      return;
    } finally {
      setCreating(false);
    }
    setOpen(false);
    await load();
  };

  const setStatus = async (p: UserProfile) => {
    if (p.id === user?.id) { toast.error(t('noPermission')); return; }
    try {
      await apiClient.put(`/users/${p.id}/status`, { is_active: !p.is_active });
      await load();
    } catch (err: unknown) { toast.error(getErrorMessage(err, t('error'))); }
  };

  const resetPassword = async (p: UserProfile) => {
    const password = window.prompt('Yangi parol (kamida 8 belgi)');
    if (!password) return;
    const confirmation = window.prompt('Yangi parolni tasdiqlang');
    if (password !== confirmation) { toast.error(t('passwordMismatch')); return; }
    try {
      await apiClient.put(`/users/${p.id}/password`, { password });
      toast.success(t('saved'));
    } catch (err: unknown) { toast.error(getErrorMessage(err, t('error'))); }
  };

  const del = async (p: Profile) => {
    if (!confirm(t('confirmDelete'))) return;
    try {
      await apiClient.delete(`/users/${p.id}`);
      toast.success(t('saved'));
      await load();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, t('error')));
    }
  };

  if (loadError) return <LoadError message={loadError} onRetry={() => void load()} />;

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <button onClick={openNew} className="mb-3 inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:bg-primary/90">
        <Plus className="h-4 w-4" />{t('newUser')}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-foreground/30 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h2 className="font-semibold text-foreground">{editing ? t('edit') : t('newUser')}</h2>
              <button onClick={() => setOpen(false)} className="rounded p-1 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 p-5">
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">{t('fullName')}</label>
                <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">{t('email')}</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary" />
              </div>
              <div>
                <label htmlFor="user-ad-login" className="mb-1 block text-sm font-medium text-foreground">{t('adLogin')}</label>
                <input id="user-ad-login" value={form.ad_login} onChange={(e) => setForm({ ...form, ad_login: e.target.value })}
                  autoComplete="off" autoCapitalize="none" spellCheck={false}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary" />
                <p className="mt-1 text-xs text-muted-foreground">{t('adLoginHint')}</p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">{t('department')}</label>
                <select value={form.department_id || ''} onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary">
                  <option value="">—</option>
                  {depts.map((d) => <option key={d.id} value={d.id}>{ln(d)}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">{t('company')}</label>
                <select value={form.company_id || ''} onChange={(e) => setForm({ ...form, company_id: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary">
                  <option value="">{t('selectCompany')}</option>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.short_name} — {c.full_name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">{t('role')}</label>
                <div className="flex flex-wrap gap-1">
                  {ROLES.map((r) => {
                    const checked = form.roles.includes(r);
                    return (
                      <button key={r} type="button" onClick={() => setForm({ ...form, roles: checked ? form.roles.filter((x) => x !== r) : [...form.roles, r] })}
                        className={`rounded px-2.5 py-1 text-xs transition-colors ${checked ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground'}`}>
                        {r}
                      </button>
                    );
                  })}
                </div>
              </div>
              {!editing && (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">{t('password')}</label>
                    <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                      placeholder="••••••••" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">{t('passwordConfirm')}</label>
                    <input type="password" value={form.passwordConfirm} onChange={(e) => setForm({ ...form, passwordConfirm: e.target.value })}
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                      placeholder="••••••••" />
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button onClick={() => setOpen(false)} className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted">{t('cancel')}</button>
              <button onClick={save} disabled={creating} className="rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                {creating ? t('creating') : t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="py-2 font-medium">{t('fullName')}</th>
              <th className="py-2 font-medium">{t('email')}</th>
              <th className="py-2 font-medium">{t('company')}</th>
              <th className="py-2 font-medium">{t('department')}</th>
              <th className="py-2 font-medium">{t('role')}</th>
              <th className="py-2 font-medium">Holat</th>
              <th className="py-2 text-right font-medium">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id} className="border-b border-border/50">
                <td className="py-2 font-medium text-foreground">{p.full_name || '—'}</td>
                <td className="py-2 text-muted-foreground">
                  {p.email}
                  {p.ad_login && <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-xs">AD: {p.ad_login}</span>}
                </td>
                <td className="py-2 text-muted-foreground">{companies.find((c) => c.id === p.company_id)?.short_name ?? '—'}</td>
                <td className="py-2 text-muted-foreground">{ln(depts.find((d) => d.id === p.department_id) ?? null)}</td>
                <td className="py-2">
                  <div className="flex flex-wrap gap-1 text-xs">
                    {userRoles(p.id).map((r) => (
                      <span key={r} className="rounded bg-muted px-1.5 py-0.5">{r}</span>
                    ))}
                  </div>
                </td>
                <td className="py-2"><span className={`rounded px-2 py-0.5 text-xs ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground'}`}>{p.is_active ? 'Faol' : 'Faol emas'}</span></td>
                <td className="py-2 text-right">
                  <button onClick={() => openEdit(p)} className="rounded p-1 text-muted-foreground hover:bg-muted"><Pencil className="h-4 w-4" /></button>
                  {p.has_password && <button title="Yangi parol oʻrnatish" onClick={() => resetPassword(p)} className="rounded p-1 text-muted-foreground hover:bg-muted"><KeyRound className="h-4 w-4" /></button>}
                  <button title={p.is_active ? 'Faolsizlantirish' : 'Faollashtirish'} onClick={() => setStatus(p)} disabled={p.id === user?.id} className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"><Power className="h-4 w-4" /></button>
                  <button onClick={() => del(p)} disabled={p.id === user?.id} className="rounded p-1 text-destructive hover:bg-muted disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
