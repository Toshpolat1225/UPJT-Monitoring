# CODE-02: uchta katta sahifani boʻlish — reja

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `MasterDataPage` (1266 qator), `EntriesPage` (1330) va `DashboardPage` (1168) ni maʼnoli modullarga boʻlish, ekran, soʻrovlar va fayl eksporti **oʻzgarmasin**.

**Architecture:** Avval hozirgi xatti-harakat yozib olinadi (etalon). Keyin kod qayta yozilmasdan koʻchiriladi: maʼlumot va holat hookʼlarga, koʻrinish komponentlarga. Har sahifadan keyin natija etalon bilan solishtiriladi.

**Tech Stack:** React 18, TypeScript, Vite 8, Playwright (vaqtinchalik konteynerda).

**Spec:** `codex-standard-v12-ru.md`, CODE-02.

## Global Constraints

- Commit, push va deploy qilinmaydi. Ishlayotgan tizim va bazaga tegilmaydi.
- Sahifa fayllarining yoʻli va eksport nomi oʻzgarmaydi (`src/App.tsx` tegilmaydi).
- Koʻchirish soʻzma-soʻz: ifoda, `useEffect`/`useMemo`/`useCallback` bogʻliqliklari, `className`, matnlar oʻzgarmaydi.
- **Komponent boshqa komponent ichida eʼlon qilinmaydi** (aks holda har renderda qayta yaratiladi va input fokusini yoʻqotadi).
- Holat (state) hozir qaysi darajada yashasa, oʻsha yerda qoladi: sahifa chaqiradigan hookʼda. Bolalar komponentiga koʻchirilmaydi.
- Koʻchirishda topilgan eski xatolar **tuzatilmaydi**, roʻyxatga yoziladi.
- Har bir yangi fayl 350 qatordan oshmaydi. Yangi paket qoʻshilmaydi.
- Komponent boʻlmagan yordamchilar `.ts` faylda (lint: `react-refresh/only-export-components`).

## Review Focus

- Filtr yoki forma maydoniga yozayotganda fokus yoʻqolmasligi.
- Soʻrovlar soni va tartibi: ortiqcha yoki yetishmayotgan `GET` boʻlmasligi (ayniqsa oyna ochilganda `opening-balance`).
- Eskirgan javob himoyasi (`latestLoad`, `active`) saqlanishi.
- Chop etish koʻrinishi va Excel fayli bir xil qolishi.
- Admin boʻlmagan rolda oʻchirish tugmalari yashirin qolishi.

## Xavfsizlik tartibi

1. **Nusxa (commit oʻrniga):** `tar czf backups/manual/pre_refactor.tar.gz src backend` (`backups/` gitʼga kirmaydi). Har sahifadan keyin alohida nusxa: `after_masterdata.tar.gz`, `after_entries.tar.gz`.
2. **Qaytarish:** yangi `src/components/<sahifa>/` papkasini oʻchirib, oxirgi nusxadan sahifa faylini tiklash.
3. **Toʻxtash qoidasi:** etalondan har qanday farq boʻlsa, shu sahifa qaytariladi. Farq "qabul qilinmaydi".
4. Tartib: eng soddasidan (`MasterData`) eng nozigiga (`Dashboard` hisob-kitoblari).

---

### Task 0: Etalon yozib olish vositasi

**Files (hammasi `backups/manual/refactor-baseline/` ichida, gitʼga kirmaydi):**
- Create: `seed.py`, `capture.py`, `compare.sh`
- Output: `before/`, `after/`

**Interfaces:**
- Produces: `./compare.sh <papka>` — stekni noldan koʻtaradi (Postgres, backend, nginx, hammasi vaqtinchalik), `seed.py`, `capture.py`, keyin `diff -r before <papka>`; chiqish kodi 0 = farq yoʻq.

- [ ] **Step 1: `seed.py` — qatʼiy bir xil maʼlumot**

Barcha ID lar `uuid5` (texnika ID si tanlash roʻyxatida koʻrinadi). 2 korxona; 3 sex (biri `is_total`); boʻlimli va boʻlimsiz sex; `DIESEL`, `PETROL`, `SPG`; matritsada bitta oʻchirilgan katak; ikki yoqilgʻili texnika; 2 oyga yozuvlar; limitlar shunday: bitta sex 80% dan past, bittasi 80–100%, bittasi 100% dan yuqori; rollar `admin`, `gsm`.

- [ ] **Step 2: `capture.py` — nimalar yoziladi**

Brauzer soati `page.clock.set_fixed_time("2026-12-15T10:00:00+05:00")`, vaqt zonasi `Asia/Tashkent`, oyna 1440×900. Har qadamda `main` ning HTML i (recharts va `useId` yaratgan id lar normallashtiriladi) va barcha `/api` soʻrovlari (usul, manzil, query, body; `request_id` normallashtiriladi).

| Sahifa | Ssenariylar |
|---|---|
| MasterData | 6 tab; har tabda qoʻshish va tahrirlash oynasi; oʻchirish tasdigʻi; matritsa katagini almashtirish; texnika yaratish; takror yaratishdagi xato |
| Entries | boshlangʻich koʻrinish; har bir filtr; ustun filtriga 3 belgi ketma-ket yozish + fokus joyidami; ikki tomonga saralash; yangi yozuv (sex → texnika qidiruvi → yoqilgʻi → saqlash); tahrirlash; oʻchirish; Excel yuklab olib kataklar va ustun kengliklarini `openpyxl` bilan matnga aylantirish; `emulate_media("print")` |
| Dashboard | boshlangʻich koʻrinish; davr sanalarini oʻzgartirish; ikkala blok sanalari; notoʻgʻri oraliq; chop etish koʻrinishi |
| Umumiy | `gsm` roli bilan uchala sahifa; backend oʻchiq holatda xato ekrani |

- [ ] **Step 3: Vosita barqarorligini tekshirish**

Run: `./compare.sh before`, keyin oʻzgarmagan kodda `./compare.sh after`.
Expected: farq yoʻq. Farq chiqsa (animatsiya, vaqt), vosita tuzatiladi.

- [ ] **Step 4: Vosita xatoni tutishini tekshirish**

Vaqtincha bitta `className` ni oʻzgartirib `./compare.sh after`.
Expected: FAIL. Oʻzgarish qaytariladi, `./compare.sh after` yana 0.

### Task 1: `MasterDataPage`

**Files:**
- Modify: `src/pages/MasterDataPage.tsx` (~150 qator qoladi)
- Create `src/components/masterData/`:

| Fayl | Koʻchadigan qatorlar (hozirgi) |
|---|---|
| `types.ts` | 22–76: `TabKey`, formalar, `EMPTY_*`, `FUEL_UNITS` |
| `styles.ts` | 119–127 |
| `ui.tsx` | 82–117, 129–186: `Modal`, `Field`, `FormActions`, `EmptyRow`, `ErrorBanner` |
| `useMasterData.ts` | 200–224, 242–372, 587–619: maʼlumot, yuklash, `refreshActive`, matritsa |
| `useMasterDataForm.ts` | 227–238, 376–564: formalar, ochish, saqlash, oʻchirish |
| `RowActions.tsx` | besh jadvalda takrorlangan tahrirlash/oʻchirish tugmalari |
| `CompaniesTable.tsx`, `DepartmentsTable.tsx`, `SectionsTable.tsx`, `VehiclesTable.tsx`, `FuelMatrixTable.tsx`, `FuelTypesTable.tsx` | 673–1022 |
| `MasterDataForm.tsx` | 1029–1224 |
| `DeleteConfirm.tsx` | 1230–1261 |

**Interfaces (Produces):**
- `useMasterData(activeTab: TabKey)` → `{ departments, sections, vehicles, fuelTypes, companies, matrix, matrixSaving, loading, error, refreshActive, toggleMatrixCell }`
- `useMasterDataForm(activeTab, data, refreshActive)` → `{ modalOpen, editingId, saving, forms, setters, openCreate, openEdit, closeModal, handleSubmit, deleteTarget, setDeleteTarget, deleting, confirmDelete }`
- `RowActions({ onEdit: () => void, onDelete: () => void })`

- [ ] **Step 1:** `types.ts`, `styles.ts`, `ui.tsx` — `npm run typecheck && npm run build` oʻtadi.
- [ ] **Step 2:** ikkita hook — typecheck, build.
- [ ] **Step 3:** jadvallar, forma, oʻchirish oynasi — typecheck, lint (yangi ogohlantirish yoʻq), build.
- [ ] **Step 4:** `./compare.sh after` → farq yoʻq. `after_masterdata.tar.gz` olinadi.

### Task 2: `EntriesPage`

**Files:**
- Modify: `src/pages/EntriesPage.tsx` (~150 qator)
- Create `src/components/entries/`:

| Fayl | Qatorlar |
|---|---|
| `types.ts` | 26–48: `EntryRow`, `FormState`, `SortKey` |
| `format.ts` | 54–103: sana, son va guruh yordamchilari, `emptyForm` |
| `VehiclePicker.tsx` | 105–271 |
| `useEntriesData.ts` | 299–315, 327–388 |
| `useEntryForm.ts` | 318–322, 393–582 (`requestId` shu yerga) |
| `useEntryFilters.ts` | 283–297: filtr va saralash holati |
| `useEntryView.ts` | 587–694, 788–827: hosila qiymatlar |
| `exportEntries.ts` | 696–765 |
| `EntryFilters.tsx` | 895–965 |
| `FuelSummaryCards.tsx` | 966–993 |
| `EntryTable.tsx` | 774–783, 995–1109 (`renderColumnFilter` → modul darajasidagi `ColumnFilter`) |
| `EntryFormModal.tsx` | 1111–1327 |

**Interfaces (Produces):**
- `useEntriesData(filters: { dateFrom: string; dateTo: string; dept: string; vehicle: string })` → `{ departments, sections, vehicles, fuelTypes, enabledFuels, entries, limits, loading, loadError, reload, loadEntries }`
- `useEntryForm({ vehicles, fuelTypes, sections, enabledFuels, loadEntries })` → forma holati va `openCreate`, `openEdit`, `handleSave`, `handleDelete`, `deletingId`
- `useEntryFilters()` → har bir filtr, `columnFilters`, `sortKey`, `sortAsc`, ularning setterʼlari va `toggleSort`
- `useEntryView({ filters, entries, limits, departments, sections, vehicles, fuelTypes })` → `displayedEntries`, `numericTotals`, `fuelNumericTotals`, `summaryRows`, `activeFilters`
- `exportEntries(args: { rows, summaryRows, filterDateFrom, filterDateTo, filterDept, t, ln, lang }): void`

Chaqirish tartibi: `useEntryFilters` → `useEntriesData` → `useEntryForm` → `useEntryView`. Shunda `useEffect`lar hozirgi tartibda ishlaydi va soʻrovlar tartibi saqlanadi.

- [ ] **Step 1:** `types.ts`, `format.ts`, `VehiclePicker.tsx` — typecheck, build.
- [ ] **Step 2:** hookʼlar va `exportEntries.ts` — typecheck, build.
- [ ] **Step 3:** koʻrinish komponentlari — typecheck, lint, build.
- [ ] **Step 4:** `./compare.sh after` → farq yoʻq (DOM, soʻrovlar, Excel, chop etish, fokus). `after_entries.tar.gz`.

### Task 3: `DashboardPage`

**Files:**
- Modify: `src/pages/DashboardPage.tsx` (~150 qator)
- Create `src/components/dashboard/`:

| Fayl | Qatorlar |
|---|---|
| `constants.ts` | 26–42 |
| `format.ts` | 51–78, 653–666 |
| `types.ts` | 537–547, 624–630: `BreakdownRow`, `Warning` |
| `useDashboardData.ts` | 104–245 |
| `useDashboardMetrics.ts` | 250–381, 469–532, 632–648 |
| `useBreakdownRows.ts` | 383–467, 549–619 |
| `FuelBarCharts.tsx` | 737–832 |
| `FuelSummaryCards.tsx` | 834–896 |
| `DailyTrendCharts.tsx` | 898–932 |
| `BreakdownTable.tsx` | 934–1119 |
| `WarningsList.tsx` | 1121–1163 |

- [ ] **Step 1:** `constants.ts`, `format.ts`, `types.ts` — typecheck, build.
- [ ] **Step 2:** uchta hook — typecheck, build.
- [ ] **Step 3:** beshta komponent — typecheck, lint, build.
- [ ] **Step 4:** `./compare.sh after` → farq yoʻq.

### Task 4 (alohida qaror): ikki davr blokidagi takror kodni birlashtirish

1- va 2-blok hisobi (383–467) bir xil kodning ikki nusxasi; CODE-02 "nusxa koʻchirilgan kod"ni ham sanaydi.

- [ ] **Step 1:** `usePeriodBlock(from: string, to: string, limits: MonthlyLimit[], entries: DailyEntry[])` → `{ valid, getLimit, getFact }`, ikki marta chaqiriladi.
- [ ] **Step 2:** `./compare.sh after` → farq yoʻq. Farq chiqsa, faqat shu task qaytariladi.

### Task 5: Yakuniy tekshiruv

- [ ] **Step 1:** `npm run typecheck && npm run lint && npm run build`; `wc -l` — hech bir yangi yoki sahifa fayli 350 dan oshmaydi.
- [ ] **Step 2:** toʻliq `./compare.sh after` → farq yoʻq; backend testlari PASS.
- [ ] **Step 3:** vaqtinchalik konteyner va imageʼlar oʻchiriladi; koʻchirishda topilgan eski xatolar roʻyxati foydalanuvchiga beriladi.

`FleetMonitoringPage.tsx` (728 qator) bu rejaga kirmaydi: standartdagi "minglab qator"ga yetmaydi.
