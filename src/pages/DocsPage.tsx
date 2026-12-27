import { useMemo, useState } from 'react';
import { searchKey } from '../lib/search';
import { useI18n } from '../lib/i18n';
import { BookOpen, Code2, Search } from 'lucide-react';

type Article = { id: string; title: string; body: string };

const userArticles: Article[] = [
  {
    id: 'overview',
    title: "Tizim haqida",
    body: "Yoqilgʻi sarfi — UPJT boʻyicha yoqilgʻining kunlik harakati, limit va faktini hisobga oluvchi monitoring tizimi. Asosiy maqsad: har bir texnika va boʻlim boʻyicha sarfni nazorat qilish, limitdan oshishni aniqlash, hisobotlarni avtomatlashtirish.",
  },
  {
    id: 'hierarchy',
    title: 'Iyerarxiya',
    body: "Yoqilgʻi turi → Sex (Department) → Boʻlim (Subdivision) → Texnika (Vehicle). Sex jamlamasi — uning boʻlimlari yigʻindisi. Boʻlim jamlamasi — texnika kiritmalari yigʻindisi.",
  },
  {
    id: 'day',
    title: 'Operativ kun (07:00–07:00)',
    body: "Hisobot kuni soat 07:00 dan keyingi kunning 07:00 gacha. Barcha kunlik kiritishlar shu davrga tegishli.",
  },
  {
    id: 'entries',
    title: 'Kunlik kiritish',
    body: "Har bir texnika uchun: boshlangʻich qoldiq, AYOQSHdan qabul, boshqalardan qabul, boshqalarga uzatildi, sarf (fakt), yakuniy qoldiq. Yakuniy qoldiq = boshlangʻich + qabul − uzatish − sarf.",
  },
  {
    id: 'limits',
    title: 'Limitlar',
    body: "Limit oylik tarzda Sex × Yoqilgʻi turi (ixtiyoriy ravishda Boʻlim) boʻyicha kiritiladi. Kunlik limit = oylik / oydagi kunlar soni. Foiz = Fakt / Limit × 100.",
  },
  {
    id: 'dashboard',
    title: 'Boshqaruv paneli',
    body: "Bugungi va oylik fakt, limit, ogʻish va foiz; sex/boʻlim/yoqilgʻi turi kesimida diagrammalar; drill-down: Yoqilgʻi → Sex → Boʻlim.",
  },
  {
    id: 'alerts',
    title: 'Ogohlantirishlar',
    body: "Limitning 80% yetganda — ogohlantirish; 100% dan oshganda — overlimit. Dashboardda alohida bloklar.",
  },
  {
    id: 'audit',
    title: 'Audit jurnali',
    body: "Hozircha faqat foydalanuvchilarni boshqarish amallari (yaratish, oʻzgartirish, holat, parol, oʻchirish) jurnalga yoziladi. Admin/GSM/Operator koʻra oladi.",
  },
  {
    id: 'roles',
    title: 'Rollar va ruxsatlar',
    body: "admin — toʻliq boshqaruv. gsm — yozuvlar, limitlar, yoqilgʻi matritsasi, audit. operator — yozuvlar, ma'lumotnomalar, yoqilgʻi matritsasi, audit. master — yozuvlar va limitlarda faqat oʻz sexi (boshqa roli boʻlmasa). management — koʻrish; server unga limit va yoqilgʻi matritsasini oʻzgartirishga ham ruxsat beradi.",
  },
];

const devArticles: Article[] = [
  {
    id: 'arch',
    title: 'Arxitektura',
    body: "Frontend: React + Vite + Tailwind CSS. Backend: FastAPI (Python) + SQLAlchemy. Ma'lumotlar bazasi: PostgreSQL. Sessiya: serverda saqlanadi, brauzerda faqat httpOnly cookie.",
  },
  {
    id: 'schema',
    title: "Ma'lumotlar bazasi sxemasi",
    body: "Jadvallar: companies, departments, sections, fuel_types, vehicles, vehicle_fuel_types, department_fuel_matrix, users, profiles, roles, user_roles, user_sessions, login_attempts, monthly_limits, daily_entries, audit_log. Sxema Alembic migratsiyalari bilan boshqariladi.",
  },
  {
    id: 'access',
    title: 'Ruxsatlarni tekshirish',
    body: "Har bir soʻrov serverda tekshiriladi (backend/app/core/access.py). Interfeys faqat tugmalarni yashiradi.",
  },
  {
    id: 'balances',
    title: 'Qoldiq zanjiri',
    body: "Boshlangʻich va yakuniy qoldiqni server hisoblaydi: texnika va yoqilgʻi turi boʻyicha oldingi yozuvdan olinadi. Manfiy qoldiqqa olib keladigan amal rad etiladi.",
  },
];

export function DocsPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<'user' | 'dev'>('user');
  const [search, setSearch] = useState('');
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});

  const articles = tab === 'user' ? userArticles : devArticles;

  const filtered = useMemo(() => {
    if (!search) return articles;
    const q = searchKey(search);
    return articles.filter((a) => {
      const title = searchKey(a.title);
      const body = searchKey(a.body);
      return title.includes(q) || body.includes(q);
    });
  }, [articles, search]);

  const toggle = (id: string) => setOpenItems((p) => ({ ...p, [id]: !p[id] }));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">{t('docs')}</h1>

      <div className="inline-flex rounded-lg border border-border p-0.5">
        <button onClick={() => setTab('user')} className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-sm transition-colors ${tab === 'user' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
          <BookOpen className="h-4 w-4" />{t('userGuide')}
        </button>
        <button onClick={() => setTab('dev')} className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-sm transition-colors ${tab === 'dev' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
          <Code2 className="h-4 w-4" />{t('devGuide')}
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          placeholder={t('search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="space-y-2">
        {filtered.map((a) => {
          const isOpen = !!openItems[a.id];
          return (
            <div key={a.id} className="overflow-hidden rounded-lg border border-border bg-card">
              <button
                onClick={() => toggle(a.id)}
                className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-muted/30"
              >
                <span className="font-medium text-foreground">{a.title}</span>
                <span className="text-muted-foreground">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && (
                <div className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
                  {a.body}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="py-8 text-center text-sm text-muted-foreground">{t('noData')}</div>
        )}
      </div>
    </div>
  );
}
