# Yoqilgʻi va transport monitoringi (fuel.agmk.uz)

FastAPI + PostgreSQL (backend/) va React + Vite (src/). Production'da nginx statik fayllarni beradi va `/api/` soʻrovlarini backendga uzatadi.

## Ishga tushirish

```sh
cp .env.example .env && chmod 600 .env   # qiymatlarni toʻldiring
docker compose up -d --build             # baza, backend (127.0.0.1:8000), frontend (127.0.0.1:3000)
```

Backend ishga tushishda `alembic upgrade head` bajaradi.

Frontendni alohida ishlab chiqish: `npm ci && npm run dev` (`/api` 127.0.0.1:8000 ga proksilanadi).

### Birinchi administrator (faqat boʻsh bazada)

```sh
docker exec -it sttb_backend python -c '
import getpass, uuid
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import Profile, Role, User, UserRole
email = input("Email: "); password = getpass.getpass("Parol (kamida 8 belgi): ")
assert len(password) >= 8, "Parol juda qisqa"
with SessionLocal() as db:
    user = User(id=uuid.uuid4(), email=email, hashed_password=hash_password(password))
    db.add(user); db.flush()
    db.add(UserRole(user_id=user.id, role_id=db.query(Role).filter(Role.name == "admin").one().id))
    db.add(Profile(id=uuid.uuid4(), user_id=user.id, full_name="Administrator"))
    db.commit()
'
```

## Domen (AD) orqali kirish

Ulanish faqat LDAPS (636), sertifikat `backend/certs/agmk-DC-R-CA-3.crt` ildiz CA bilan tekshiriladi.
Sertifikat ochiq fayl, maxfiy emas. Xizmat hisobi kerak emas.

- Kirish oynasiga `@` belgisisiz yozilgan qiymat domen logini, `@` bilan yozilgani email (lokal parol) hisoblanadi.
- AD faqat parolni tekshiradi. Kim kira olishini tizim hal qiladi: administrator "Foydalanuvchilar" sahifasida
  hisobga **Domen (AD) login** yozadi. Roʻyxatda yoʻq login domenga umuman yuborilmaydi.
- Mavjud hisobga domen login qoʻshilsa, u ikkala yoʻl bilan ham kiradi. Yangi hisobni lokal parolsiz yaratish mumkin.
- Birinchi domen kirishida hisob `objectGUID` bilan bogʻlanadi. Login boshqa xodimga berilsa, kirish rad etiladi;
  administrator domen loginini olib tashlab, qayta yozadi.
- 3 ta xato paroldan keyin login 15 daqiqaga qulflanadi (AD 5 ta xatodan keyin domen hisobini qulflaydi).
- Kamida bitta lokal parolli administratorni qoldiring: domen kontrollerlari ishlamasa, shu hisob bilan kiriladi.
- Hamma domenga oʻtgach `.env` da `LOCAL_LOGIN_ENABLED=False` qiling.

## Testlar

Alohida, vaqtinchalik bazada ishlaydi; ishlayotgan tizimga tegmaydi.

```sh
docker compose -f docker-compose.test.yml run --rm --build tests
docker compose -f docker-compose.test.yml down
npm run typecheck && npm run lint && npm run build
```

## Production'ga chiqarish

Frontend va backend **birga** yangilanishi shart (kirish usuli ikkalasida bir xil boʻlishi kerak). Barcha foydalanuvchilar qayta kirishi kerak boʻladi.

1. Zaxira nusxa oling: `docker exec sttb_db pg_dump -U postgres -Fc sttb_monitoring > backups/manual/pre_deploy.dump`
   Orqaga qaytarish uchun hozir ishlayotgan imageʼlarni belgilab, baza reviziyasini yozib oling (bu reliz oldidan `9d3e7a1b2c4f`):

   ```sh
   docker tag "$(docker inspect -f '{{.Image}}' sttb_backend)" fuel-backend:pre-deploy
   docker tag "$(docker inspect -f '{{.Image}}' sttb_frontend)" fuel-frontend:pre-deploy
   docker tag "$(docker inspect -f '{{.Image}}' upjt_nginx_prod)" fuel-nginx-local:pre-deploy
   docker exec sttb_db psql -U postgres -d sttb_monitoring -tAc "select version_num from alembic_version"
   ```
2. Takroriy limit, korxona (`short_name`) va boʻlim (`sex + nomi`) yoʻqligini tekshiring: migratsiya unikal cheklov qoʻshadi.
   Texnikani ham tekshiring (natija 0 qator boʻlishi shart, aks holda backend ishga tushmaydi — chiqarishni toʻxtating):

   ```sh
   docker exec sttb_db psql -U postgres -d sttb_monitoring -c "select department_id, lower(btrim(code)), lower(btrim(name_uz)), fuel_type_id, count(*) from vehicles group by 1,2,3,4 having count(*) > 1"
   ```
3. Backend: `docker compose up -d --build --no-deps backend`
4. Nginx: `docker build -t fuel-nginx-local -f nginx/Dockerfile .` soʻng `docker compose -f docker-compose.prod.yml up -d --no-deps nginx`
5. Ichki frontend konteyneri: `docker compose up -d --build --no-deps frontend` (eski nusxa yangi backend bilan ishlamaydi).
6. Portlarni faqat 127.0.0.1 ga bogʻlash va zaxira xizmatini tuzatish (bazada qisqa uzilish boʻladi):
   `docker compose up -d --no-deps db`,
   `docker compose -f docker-compose.prod.yml up -d --no-deps prometheus`,
   `docker compose -f docker-compose.prod.yml up -d --build --no-deps backup-service`.
7. Tekshiring: `curl -k https://127.0.0.1/api/health` va brauzerda kirish.

Diqqat: `docker compose -f docker-compose.prod.yml up` buyrugʻini `db` xizmati bilan ishlatmang: u ayni volume ichida boshqa PGDATA katalogini ishlatadi.

### Orqaga qaytarish

Avval bazani yozib olingan reviziyaga qaytaring. Buni **yangi** backend image bilan qiling: eski imageʼda bu migratsiyalar yoʻq.

```sh
docker stop sttb_backend
docker compose run --rm --no-deps --entrypoint alembic backend downgrade 9d3e7a1b2c4f
```

Keyin eski imageʼlarni qaytaring:

```sh
docker tag fuel-backend:pre-deploy fuel-backend
docker tag fuel-frontend:pre-deploy fuel-frontend
docker tag fuel-nginx-local:pre-deploy fuel-nginx-local
docker compose up -d --no-deps --no-build --force-recreate backend frontend
docker compose -f docker-compose.prod.yml up -d --no-deps --no-build --force-recreate nginx
```

- Deploydan keyin kiritilgan yozuvlar saqlanib qoladi.
- Sessiyalar, kirish urinishlari va `request_id` oʻchadi; hamma qayta kiradi.
- AD loginlari oʻchadi, faqat domen orqali kirganlarga tasodifiy parol qoʻyiladi: qayta chiqarilgandan keyin AD loginlarini qaytadan biriktirish kerak.
- `pre_deploy.dump` ni faqat baza buzilgan boʻlsa tiklang: deploydan keyingi yozuvlar yoʻqoladi.

## Ruxsatlar

Barcha rol qoidalari bitta faylda: `backend/app/core/access.py`.

## Boshqa hujjatlar

- `docs/BACKUP_RESTORE_RUNBOOK.md` — zaxira nusxa va tiklash
- `docs/WIALON_INTEGRATION.md` — GPS integratsiyasi
