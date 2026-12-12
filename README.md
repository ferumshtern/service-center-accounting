# ServiceCenter Accounting — Система обліку замовлень сервісного центру

Програмний продукт для автоматизації приймання пристроїв у ремонт, призначення сервісних інженерів, обліку виконаних робіт і запчастин, контролю життєвого циклу статусів та формування електронної квитанції.

## Виконавці (Група ТР-42, Команда 1)

* **Лавренюк Серафим** — налаштування базової архітектури, реєстрація замовлень, призначення інженерів, перевірка дублікатів (`UC-01`), пошук і фільтрація (`UC-04`).

* **Головань Євгенія** — фіксація діагностики, додавання робіт/деталей з автопідрахунком вартості (`UC-02`), контроль переходів станів та видача замовлення (`UC-03`).

## Реалізовані можливості випуску v2.1.0

Версія **v2.1.0** — стабілізаційний випуск на основі v2.0.0: нових можливостей немає; виправлено пошук за телефоном у різних форматах запису (ЛР №8) і додано перевірку цілісності таблиці стилів Bootstrap (ЛР №9). Зміни й відомі обмеження — у [примітках до випуску](docs/release-notes-v2.1.0.md).

* **`UC-01` (`POST /api/orders`):** реєстрація клієнта, пристрою та заявки на ремонт із призначенням інженера та блокуванням дублікатів активних серійних номерів (`409 duplicate_active_order`).

* **`UC-02` (`POST /api/orders/{id}/items`, `PATCH /api/orders/{id}/status`):** внесення результатів діагностики, додавання робіт і запчастин із автоматичним перерахунком `TotalCost` та валідацією ціни й кількості (`400 invalid_item_values`).

* **`UC-03` (`PATCH /api/orders/{id}/status`):** послідовне переведення замовлення між станами `Accepted -> InProgress -> Ready -> Issued` (і повернення `Ready -> InProgress`, якщо виявлено додаткову несправність) із фіксацією часу в `StatusHistory` та блокуванням редагування після видачі (`409 order_already_issued`).

* **`UC-04` (`GET /api/orders`):** пошук замовлень за номером квитанції та фільтрація за статусом; перегляд повної електронної квитанції через браузерний інтерфейс (Bootstrap) або консольний клієнт.

* **Спринт S1 (`GET /api/devices/{serialNumber}/orders`):** історія ремонтів пристрою за серійним номером — усі його замовлення від найстарішого; для пристрою, який не обслуговувався, — `404 device_not_found`. У вебінтерфейсі — блок «S1: Історія ремонтів пристрою» (поле серійного номера, перелік замовлень із переходом до картки).

* **Спринт S2 (`POST /api/orders/{id}/warranty-claims`):** гарантійне звернення за виданим замовленням — якщо від видачі минуло не більше 90 днів, створюється нове замовлення (вартість 0) і запис у таблиці `WarrantyClaims`; обидва записи зберігаються разом або не зберігається жоден. Відмови: `409 order_not_issued`, `409 warranty_claim_exists`, `409 warranty_expired`.

* **Спринт S2 (`GET /api/orders?phone=...`):** пошук замовлень за фрагментом телефону клієнта (наприклад, `phone=501234567`); порівнюються лише цифри, тому формат запису номера (пробіли, дефіси, дужки, `+38`) не впливає на результат; без збігів — порожній список.

* **Вебінтерфейс S2:** поле «Телефон» у переліку замовлень і форма «S2: Гарантійне звернення» в картці замовлення (опис несправності → «Оформити»; відмови показуються повідомленням сервера).

* **Спринт S3 (`GET /api/orders/summary`):** зведення для керівника — загальна кількість замовлень, кількість за кожним статусом (`Accepted`, `InProgress`, `Ready`, `Issued`) і виручка за виданими замовленнями. У вебінтерфейсі — блок «S3: Зведення для керівника» (кнопка «Оновити»).

## Зберігання даних

Починаючи зі спринту S1 (ЛР №5) дані зберігаються в базі **SQLite** через Entity Framework Core і **залишаються доступними після перезапуску сервера**. Обробники запитів працюють через контракт сховища `IOrderRepository`: на сервері його реалізує `SqliteOrderRepository`, а реалізація в пам'яті `InMemoryOrderRepository` (зберігання випуску v1.0.0) використовується модульними тестами.

## Вимоги до середовища

* Установлений **.NET 9.0 SDK / Runtime** (`net9.0`).
* Для тестів вебсторінки — **Node.js 20** або новіший (вбудований засіб `node --test`, пакети не потрібні).

## Інструкція зі складання, тестування та запуску з вихідного коду

Інструкція стосується поточної версії **v2.1.0** (спринти S1–S3, база SQLite) і призначена для розробників. Запуск із готового пакета без вихідного коду — у розділі [«Запуск із пакета випуску v2.1.0»](#запуск-із-пакета-випуску-v210-servicecenter-210zip).

1. **Складання рішення та запуск автоматичних тестів (`xUnit` і тести вебсторінки):**

   ```
   dotnet build ServiceCenter.sln
   dotnet test ServiceCenter.sln
   node --test tests/web/api.test.js
   
   ```

2. **Створення бази даних (один раз і після кожної нової міграції):**

   ```
   dotnet tool restore
   dotnet ef database update --project src/ServiceCenter.Api
   ```

   * `dotnet tool restore` встановлює засіб міграцій `dotnet-ef` версії з `.config/dotnet-tools.json`.
   * База створюється за міграціями з `src/ServiceCenter.Api/Migrations` у файлі поза каталогом коду: Windows — `%LOCALAPPDATA%\ServiceCenter\servicecenter.db`, Linux/macOS — `~/.local/share/ServiceCenter/servicecenter.db`. Файл бази в Git не зберігається.
   * Інший файл бази можна задати змінною середовища `ConnectionStrings__ServiceCenter` (наприклад, PowerShell: `$env:ConnectionStrings__ServiceCenter="Data Source=C:\Data\servicecenter.db"`). Її треба задати однаково і для `dotnet ef`, і для сервера.
   * Якщо базу не створено, сервер не запуститься й підкаже цю команду.

3. **Запуск сервера (`ServiceCenter.Api`):**

   ```
   dotnet run --project src/ServiceCenter.Api --urls http://localhost:5080
   
   ```

   * Веб-інтерфейс користувача (Bootstrap) доступний у браузері за адресою: `http://localhost:5080`

   * Перевірка стану сервера: `http://localhost:5080/health`

4. **Запуск консольного клієнта (`ServiceCenter.Client`) у другому терміналі:**

   ```
   dotnet run --project src/ServiceCenter.Client
   
   ```

   Клієнт автоматично виконує контрольний наскрізний сценарій: кроки 1–10 (`AC-01`–`AC-05`, `AC-07`), кроки 11–13 спринту S1 (історія ремонтів пристрою і відмова для невідомого серійного номера), кроки 14–18 спринту S2 (гарантійне звернення, дві відмови й пошук за телефоном) та крок 19 спринту S3 (зведення для керівника). Кожен запуск використовує новий серійний номер, тому сценарій можна повторювати на тій самій базі.

5. **Перевірка збереження після перезапуску:** зупиніть сервер (`Ctrl+C`), запустіть його знову й прочитайте історію пристрою з останнього прогону (серійний номер клієнт виводить наприкінці):

   ```
   dotnet run --project src/ServiceCenter.Client -- history SN-IPH15-20261123190557
   ```

   Адреса сервера за замовчуванням — `http://localhost:5080`; іншу можна задати змінною середовища `API_BASE_URL` (bash: `API_BASE_URL=http://localhost:5081 dotnet run --project src/ServiceCenter.Client`; PowerShell: `$env:API_BASE_URL="http://localhost:5081"; dotnet run --project src/ServiceCenter.Client`).

## Складання пакета випуску v2.1.0 (`ServiceCenter-2.1.0.zip`)

Пакет збирається з перевіреного коміту `2cf211b` (позначки `v2.1.0-rc.2` і `v2.1.0`) у чистій робочій копії. Тип пакета — із залежністю від середовища виконання .NET (як і `v1.0.0`); засіб створення бази `efbundle.exe` — автономний для Windows x64.

```powershell
git status
git switch --detach v2.1.0-rc.2
git rev-parse HEAD
dotnet test ServiceCenter.sln -c Release
dotnet publish src/ServiceCenter.Api/ServiceCenter.Api.csproj -c Release -p:Version=2.1.0 -o artifacts/ServiceCenter-2.1.0/server
dotnet publish src/ServiceCenter.Client/ServiceCenter.Client.csproj -c Release -p:Version=2.1.0 -o artifacts/ServiceCenter-2.1.0/client
dotnet tool restore
dotnet ef migrations bundle --project src/ServiceCenter.Api --configuration Release --target-runtime win-x64 --self-contained --output artifacts/ServiceCenter-2.1.0/tools/efbundle.exe
git switch main
Copy-Item README.md artifacts/ServiceCenter-2.1.0/
Compress-Archive -Path artifacts/ServiceCenter-2.1.0/* -DestinationPath artifacts/ServiceCenter-2.1.0.zip
Get-FileHash -Path artifacts/ServiceCenter-2.1.0.zip -Algorithm SHA256
```

`git rev-parse HEAD` має показати `2cf211b…`. Бінарні файли зібрано з цього коміту; `README.md` (ця інструкція) береться з `main`, де після `2cf211b` змінювалася лише документація. Контрольну суму архіву записано в [примітках до випуску](docs/release-notes-v2.1.0.md) та у випуску GitHub **v2.1.0**.

## Запуск із пакета випуску v2.1.0 (`ServiceCenter-2.1.0.zip`)

**Версія:** `2.1.0` · **Коміт:** `2cf211b` (позначка `v2.1.0`) · **Контрольна сума SHA-256 архіву:** в описі випуску GitHub **v2.1.0** і в `docs/release-notes-v2.1.0.md` репозиторію.

**Вимоги:**

* Windows 10/11 x64 (засіб створення бази `tools\efbundle.exe` зібрано для Windows x64);
* **ASP.NET Core Runtime 9.0** (у ньому є й .NET Runtime 9.0) — сторінка завантаження .NET 9.0 на dotnet.microsoft.com, розділ *ASP.NET Core Runtime*, Windows x64. Перевірка: `dotnet --list-runtimes` показує `Microsoft.AspNetCore.App 9.0.…` і `Microsoft.NETCore.App 9.0.…`. .NET SDK і вихідний код не потрібні;
* вільний порт `5080`.

**Налаштування:**

| Параметр | Як задати | За замовчуванням |
| :--- | :--- | :--- |
| Файл бази даних | змінна `ConnectionStrings__ServiceCenter`, наприклад `Data Source=C:\ServiceCenter\data\servicecenter.db` | `%LOCALAPPDATA%\ServiceCenter\servicecenter.db` |
| Адреса сервера (для сервера) | параметр `--urls` | — |
| Адреса сервера (для клієнта) | змінна `API_BASE_URL` | `http://localhost:5080` |

Файли програми й база зберігаються в окремих каталогах, щоб пакет можна було замінити, не видаляючи даних.

**1. Розпакування й каталог даних** (PowerShell):

```powershell
New-Item -ItemType Directory -Force C:\ServiceCenter\app, C:\ServiceCenter\data
Expand-Archive ServiceCenter-2.1.0.zip -DestinationPath C:\ServiceCenter\app\ServiceCenter-2.1.0
Get-FileHash ServiceCenter-2.1.0.zip -Algorithm SHA256
```

Значення `Get-FileHash` має збігатися з контрольною сумою з опису випуску GitHub **v2.1.0**.

**2. Створення бази** (один раз для нового файла бази):

```powershell
C:\ServiceCenter\app\ServiceCenter-2.1.0\tools\efbundle.exe --connection "Data Source=C:\ServiceCenter\data\servicecenter.db"
```

Наприкінці має з'явитися `Done.`. Сервер не запускається з базою, до якої не застосовано міграції; у його повідомленні згадано `dotnet ef` — для пакета замість цього виконайте `efbundle.exe`.

**3. Сервер** — перше вікно PowerShell. Запускати з каталогу `server`: там лежать `wwwroot` (вебінтерфейс) і `appsettings.json`.

```powershell
$env:ConnectionStrings__ServiceCenter = "Data Source=C:\ServiceCenter\data\servicecenter.db"
cd C:\ServiceCenter\app\ServiceCenter-2.1.0\server
dotnet ServiceCenter.Api.dll --urls http://localhost:5080
```

Сервер готовий, коли з'явиться `Now listening on: http://localhost:5080`. Вебінтерфейс — `http://localhost:5080`, стан сервера — `http://localhost:5080/health`.

**4. Клієнт** — друге вікно PowerShell:

```powershell
$env:API_BASE_URL = "http://localhost:5080"
dotnet C:\ServiceCenter\app\ServiceCenter-2.1.0\client\ServiceCenter.Client.dll
```

Клієнт виконує основний сценарій (кроки 1–19). Очікуваний результат: крок 1 — `HTTP 201`; відмови з кодами `409` (кроки 2, 5, 9, 16, 17), `400` (кроки 3, 7) і `404` (крок 13); решта запитів — `200` або `201`; жодного `500`. Наприкінці клієнт виводить серійні номери пристроїв; підказку `dotnet run --project …` для пакета замініть командою з кроку 5.

**5. Збереження після перезапуску:** зупиніть сервер (`Ctrl+C`), запустіть знову (крок 3) і прочитайте історію пристрою з останнього прогону:

```powershell
dotnet C:\ServiceCenter\app\ServiceCenter-2.1.0\client\ServiceCenter.Client.dll history SN-IPH15-<номер з виводу клієнта>
```

Очікувано `HTTP 200` і замовлення цього пристрою.

**Відомі обмеження:** дефекти #42 (підписи полів форм не пов'язані з полями) і #35 (немає інтеграційного тесту фільтра за телефоном для SQLite) неблокувальні; `efbundle.exe` — лише для Windows x64; повідомлення сервера й підказки клієнта згадують команди для вихідного коду (`dotnet ef`, `dotnet run`) — для пакета використовуйте команди з цього розділу. Повний перелік — у `docs/release-notes-v2.1.0.md` репозиторію та в описі випуску GitHub.

> Розділи нижче стосуються випуску **v1.0.0** (зберігання в пам'яті, без бази даних).

## Складання релізного пакета (`ServiceCenter-v1.0.0.zip`)

Пакет збирається з коміту, позначеного міткою `v1.0.0`, після успішних тестів:

```
git switch --detach v1.0.0
dotnet test ServiceCenter.sln -c Release
dotnet publish src/ServiceCenter.Api/ServiceCenter.Api.csproj -c Release -o artifacts/ServiceCenter-v1.0.0/server
dotnet publish src/ServiceCenter.Client/ServiceCenter.Client.csproj -c Release -o artifacts/ServiceCenter-v1.0.0/client
cp README.md docs/release-notes-v1.0.0.md artifacts/ServiceCenter-v1.0.0/   # у PowerShell: Copy-Item
```

Каталог `artifacts/ServiceCenter-v1.0.0` архівується в `ServiceCenter-v1.0.0.zip` і додається до випуску GitHub **v1.0.0** разом із [примітками до випуску](docs/release-notes-v1.0.0.md).

## Запуск із готового релізного пакета (`ServiceCenter-v1.0.0.zip`)

Потрібен **.NET 9.0 Runtime** (ASP.NET Core Runtime 9.0 для сервера).

1. Розпакуйте архів `ServiceCenter-v1.0.0.zip` у довільну папку.

2. У першому терміналі перейдіть у каталог `server` і запустіть сервер. Запускати потрібно саме з цього каталогу: сервер шукає `wwwroot` (вебінтерфейс) і `appsettings.json` у поточному каталозі.

   ```
   cd server
   dotnet ServiceCenter.Api.dll --urls http://localhost:5080
   ```

3. У другому терміналі запустіть консольний клієнт (або відкрийте `http://localhost:5080` у браузері):

   ```
   dotnet ./client/ServiceCenter.Client.dll
   ```

   Якщо сервер працює на іншій адресі, задайте її змінною `API_BASE_URL`.

4. Перевірка обмеження v1.0: зупиніть сервер (`Ctrl+C`), запустіть його знову й відкрийте `http://localhost:5080/api/orders` — список замовлень порожній (`[]`).
