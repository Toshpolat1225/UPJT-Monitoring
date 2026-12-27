# DATA-03: texnikani takror qoʻshishdan himoya — reja

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ikki marta bosish, qayta yuborish yoki takror kiritish ikkinchi bir xil texnika yozuvini yaratmasin.

**Architecture:** Bazada maʼno boʻyicha unikal indeks. Ilova kodida yangi mantiq yoʻq: mavjud `IntegrityError` ishlovchisi 409 qaytaradi, frontend uni allaqachon oʻzbekcha koʻrsatadi va oynani ochiq qoldiradi.

**Tech Stack:** PostgreSQL 15, SQLAlchemy 2.0, Alembic, pytest.

**Spec:** `codex-standard-v12-ru.md`, DATA-03 va DATA-04.

## Nima uchun shunday

Unikallik kaliti: **(sex, kod, nom, yoqilgʻi turi)**. Kod va nom katta-kichik harf hamda chetdagi boʻshliqlarsiz solishtiriladi.

Baza nusxasidagi oʻlchov (2026-12-25, 140 texnika):

- (sex, kod, nom) bir xil 8 guruh bor, har birida 2 yozuv;
- 8 guruhning hammasida yoqilgʻi turi **har xil**, juftliklar 13–20 soniya oraliqda kiritilgan, 7 tasida ikkala yozuvga ham kunlik yozuvlar bogʻlangan;
- demak bular takror emas, ikki yoqilgʻili texnika. Toʻrtlik kalit boʻyicha toʻqnashuv **0 ta**.

Rad etilgan variantlar:

| Variant | Nega yoʻq |
|---|---|
| Faqat `request_id` | Qayta yuborishni toʻsadi, oynani qayta ochib yana qoʻshishni toʻsmaydi |
| Kalit (sex, kod, nom) | 8 ta haqiqiy juftlikni buzadi |
| Koddagi "bormi?" tekshiruvi | Parallel soʻrovda oʻtib ketadi; DATA-04 buni kamchilik deb sanaydi |

Bitta oqibat: tarmoq uzilib javob yoʻqolsa va foydalanuvchi qayta bossa, "bunday yozuv mavjud" xabarini koʻradi. Yozuv saqlangan boʻladi, ikkinchisi yaratilmaydi.

## Global Constraints

- Commit, push va deploy qilinmaydi. Ishlayotgan bazaga yozilmaydi.
- Bazadagi mavjud yozuvlar oʻzgartirilmaydi va oʻchirilmaydi.
- API javob shakli, rollar va frontend kodi oʻzgarmaydi.
- Baza oʻzgarishi faqat Alembic migratsiyasi orqali.

## Review Focus

- Ikki yoqilgʻili juftlik (bir xil kod va nom, boshqa yoqilgʻi) avvalgidek yaratilishi kerak.
- Tahrirlash texnikani boshqasining nusxasiga aylantira olmasligi kerak.
- Jonli bazada dump olinganidan keyin takror paydo boʻlgan boʻlsa, migratsiya yiqiladi va backend ishga tushmaydi. Deploydan oldingi tekshiruv shart (Task 2).
- `alembic check` ifodali indeksni yolgʻon farq deb koʻrsatishi mumkin.

---

### Task 1: Unikal indeks va testlar

**Files:**
- Modify: `backend/app/models/vehicle.py`
- Create: `backend/migrations/versions/d5e8f1a2c3b4_vehicle_identity.py` (`down_revision = "c4d2a7e9f1b3"`)
- Test: `backend/tests/test_data.py` (oxiriga qoʻshiladi)

**Interfaces:**
- Consumes: `as_role`, `data` fikstura (`backend/tests/conftest.py`).
- Produces: `uq_vehicles_identity` indeksi.

- [ ] **Step 1: Yiqiladigan testlarni yozish**

```python
def _vehicle(data, **overrides):
    payload = {"code": "01A777", "name_uz": "Yuk mashina",
               "department_id": data["department_a"], "fuel_type_id": data["fuel"]}
    payload.update(overrides)
    return payload


def _count_vehicles(code):
    with engine.connect() as connection:
        return connection.execute(
            text("SELECT count(*) FROM vehicles WHERE lower(btrim(code)) = :c"), {"c": code.lower()}
        ).scalar_one()


def test_same_vehicle_cannot_be_added_twice(as_role, data):
    admin = as_role("admin")
    assert admin.post("/api/master-data/vehicles", json=_vehicle(data)).status_code == 200
    again = admin.post("/api/master-data/vehicles", json=_vehicle(data, code=" 01a777 ", name_uz="YUK MASHINA"))
    assert again.status_code == 409
    assert _count_vehicles("01A777") == 1


def test_same_vehicle_with_another_fuel_is_a_separate_record(as_role, data):
    admin = as_role("admin")
    gas = admin.post("/api/master-data/fuel-types", json={"code": "GAS", "name_uz": "Gaz", "unit": "m3"}).json()
    assert admin.post("/api/master-data/vehicles", json=_vehicle(data)).status_code == 200
    second = admin.post("/api/master-data/vehicles", json=_vehicle(data, fuel_type_id=gas["id"]))
    assert second.status_code == 200, second.text
    assert _count_vehicles("01A777") == 2


def test_edit_cannot_turn_a_vehicle_into_a_copy(as_role, data):
    admin = as_role("admin")
    admin.post("/api/master-data/vehicles", json=_vehicle(data))
    other = admin.post("/api/master-data/vehicles", json=_vehicle(data, code="01A888")).json()
    changed = admin.put(f"/api/master-data/vehicles/{other['id']}", json={"code": "01A777"})
    assert changed.status_code == 409
```

`engine` va `text` importlari faylda yoʻq boʻlsa qoʻshiladi.

- [ ] **Step 2: Testlar yiqilishini koʻrish**

Run: `docker compose -f docker-compose.test.yml run --rm --build tests`
Expected: birinchi va uchinchi test FAIL (`200 != 409`), ikkinchisi PASS (u himoya testi).

- [ ] **Step 3: Migratsiya va model**

Migratsiya `upgrade()`:

```python
op.execute(
    "CREATE UNIQUE INDEX uq_vehicles_identity ON vehicles "
    "(department_id, lower(btrim(code)), lower(btrim(name_uz)), fuel_type_id)"
)
```

`downgrade()`: `DROP INDEX uq_vehicles_identity`.

Model: `Vehicle.__table_args__` ga xuddi shu nom va ifodalar bilan `Index(..., text("lower(btrim(code))"), text("lower(btrim(name_uz))"), ..., unique=True)`.

- [ ] **Step 4: Testlar oʻtishini koʻrish**

Run: `docker compose -f docker-compose.test.yml run --rm --build tests`
Expected: hammasi PASS (60 eski + 3 yangi).

### Task 2: Migratsiyani baza nusxasida tekshirish va deploy tekshiruvi

**Files:**
- Modify: `README.md` ("Production'ga chiqarish" boʻlimidagi takrorlarni tekshirish qadami)
- Modify (faqat Step 2 talab qilsa): `backend/migrations/env.py`

- [ ] **Step 1: Vaqtinchalik Postgresʼda dumpni tiklash va migratsiya**

`backups/manual/pre_codex_2026-12-25-1645.dump` vaqtinchalik konteynerga tiklanadi, `alembic upgrade head`.
Expected: texnika 140, yozuvlar 7101, oʻzgarish yoʻq.

- [ ] **Step 2: Sxema mosligi va orqaga qaytarish**

`alembic check`, keyin `alembic downgrade c4d2a7e9f1b3` va `alembic upgrade head`.
Expected: "No new upgrade operations detected", ikkala yoʻnalish ham xatosiz.
Agar `alembic check` faqat shu indeksni farq deb koʻrsatsa: `env.py` filtriga `uq_vehicles_identity` nomi qoʻshiladi va sabab izohda yoziladi.

- [ ] **Step 3: README ga deploydan oldingi soʻrovni qoʻshish**

```sql
select department_id, lower(btrim(code)), lower(btrim(name_uz)), fuel_type_id, count(*)
from vehicles group by 1,2,3,4 having count(*) > 1;
```

Kutiladigan natija: 0 qator. Qator chiqsa, deploy toʻxtatiladi va yozuvlar foydalanuvchi bilan koʻrib chiqiladi.

- [ ] **Step 4: Vaqtinchalik konteyner va imageʼlarni oʻchirish**

Faqat shu reja yaratganlari.
