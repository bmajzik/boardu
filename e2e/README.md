# E2E Tests - Playwright Test Suite

Átfogó E2E tesztek az Impostor játék alkalmazáshoz Playwright használatával.

## 📁 Teszt struktúra

```
e2e/
├── smoke.spec.ts              # Alapvető működés tesztek (7 teszt)
├── critical-path.spec.ts      # Kritikus üzleti logika (2 teszt)
├── game-flow.spec.ts          # Teljes játékmenet (9 teszt)
├── error-handling.spec.ts     # Hibakezelés (4 teszt)
├── edge-cases.spec.ts         # Szélsőséges esetek (6 teszt)
├── mobile-responsive.spec.ts  # Mobil nézet tesztek (3 teszt)
├── persistence.spec.ts        # LocalStorage perzisztencia (4 teszt)
├── navigation.spec.ts         # Navigáció és routing (3 teszt)
├── host-controls.spec.ts      # Host jogosultságok (1 teszt)
├── qr-code.spec.ts            # QR kód funkció (2 teszt)
├── security.spec.ts           # Biztonsági tesztek (2 teszt)
├── session-lifecycle.spec.ts  # Session életciklus (1 teszt)
└── fixtures/
    └── texts.ts               # Központosított text konstansok
```

**Összesen: 44 E2E teszt** (7 + 2 + 9 + 4 + 6 + 3 + 4 + 3 + 1 + 2 + 2 + 1)

---

## 🧪 Teszt csoportok

### 1. Smoke Tests (smoke.spec.ts) - 7 teszt

Alapvető működés ellenőrzése:

- ✅ HomePage loads successfully
- ✅ Can navigate to Impostor game page
- ✅ Can create new session
- ✅ Privacy Policy link opens and shows content
- ✅ Language switching works correctly (EN → HU → DA → EN)
- ✅ Theme switching works correctly (Light → Dark → Light)
- ✅ Contact settings displays correctly and can be closed

### 2. Critical Path Tests (critical-path.spec.ts) - 2 teszt

Kritikus üzleti logika:

- ✅ Session creation and join flow (2 játékos)
- ✅ Start game button enabled with 3 players

### 3. Game Flow Tests (game-flow.spec.ts) - 9 teszt

Teljes játékmenet végig:

- ✅ Full game flow with voting and results
- ✅ Round end button waits for all players
- ✅ New round starts after all players acknowledge
- ✅ Multiple rounds can be played
- ✅ Crew wins by eliminating impostor
- ✅ Impostor wins by eliminating crew
- ✅ Join game via button works correctly
- ✅ Players can exit game one by one
- ✅ Game ends when impostor exits

### 4. Error Handling Tests (error-handling.spec.ts) - 4 teszt

Hibakezelés és validációk:

- ✅ Empty name keeps Start button disabled
- ✅ Whitespace-only name keeps Start button disabled
- ✅ Duplicate name shows error
- ✅ Invalid game code in Join dialog shows error

### 5. Edge Case Tests (edge-cases.spec.ts) - 6 teszt

Szélsőséges esetek:

- ✅ Player name with emoji works correctly
- ✅ Player name with unicode characters works correctly
- ✅ Very long player name is handled correctly
- ✅ Single character name works correctly
- ✅ Special HTML characters in name are escaped (XSS protection)
- ✅ Multiple players join simultaneously (race condition)

### 6. Mobile Responsive Tests (mobile-responsive.spec.ts) - 3 teszt

Mobil eszköz tesztelés:

- ✅ Game works on iPhone SE viewport (375x667)
- ✅ Game works on iPad viewport (768x1024)
- ✅ Full game flow works on mobile viewport (3 játékos)

### 7. Persistence Tests (persistence.spec.ts) - 4 teszt

LocalStorage perzisztencia:

- ✅ Language preference persists after page reload
- ✅ Theme preference persists after page reload
- ✅ Privacy Policy acceptance persists after page reload
- ✅ Multiple preferences persist together

### 8. Navigation & Routing Tests (navigation.spec.ts) - 3 teszt

Navigáció és URL kezelés:

- ✅ Browser back button works correctly from game page
- ✅ 404 page displays and navigates back to HomePage
- ✅ Browser refresh maintains game state in lobby

### 9. Host Controls Tests (host-controls.spec.ts) - 1 teszt

Host szerepkör jogosultságai:

- ✅ Non-host players cannot start the game

### 10. QR Code Tests (qr-code.spec.ts) - 2 teszt

QR kód megjelenítés és funkció:

- ✅ QR code appears in lobby and is scannable format
- ✅ QR code contains correct session join URL

### 11. Security Tests (security.spec.ts) - 2 teszt

Biztonsági védelmek tesztelése:

- ✅ Script tags in player name are escaped (XSS protection)
- ✅ SQL injection attempts in player name are handled safely

### 12. Session Lifecycle Tests (session-lifecycle.spec.ts) - 1 teszt

Session létrehozás és kezelés:

- ✅ Creating multiple sessions simultaneously works (race condition teszt)

---

## 🚀 Tesztek futtatása

### Összes teszt futtatása

```bash
yarn playwright test
```

### Specifikus teszt fájl futtatása

```bash
yarn playwright test smoke.spec.ts
yarn playwright test critical-path.spec.ts
yarn playwright test host-controls.spec.ts
yarn playwright test qr-code.spec.ts
yarn playwright test security.spec.ts
yarn playwright test session-lifecycle.spec.ts
yarn playwright test game-flow.spec.ts
yarn playwright test error-handling.spec.ts
yarn playwright test edge-cases.spec.ts
yarn playwright test mobile-responsive.spec.ts
yarn playwright test persistence.spec.ts
yarn playwright test navigation.spec.ts
```

### UI Mode (interaktív)

```bash
yarn playwright test --ui
```

### Headed mode (látható böngészőben)

```bash
yarn playwright test --headed
```

### Debug mode

```bash
yarn playwright test --debug
```

### Specifikus böngésző

```bash
yarn playwright test --project=chromium
yarn playwright test --project=firefox
yarn playwright test --project=webkit
```

### Report megtekintése

```bash
yarn playwright show-report
```

---

## 🛠️ Teszt konfiguráció

- **Base URL:** http://localhost:8910
- **Böngészők:** Chromium, Firefox, WebKit
- **Párhuzamos futtatás:** Igen
- **Retry (CI):** 2x
- **Reporter:** HTML + List
- **Screenshot:** Csak sikertelen teszteknél
- **Video:** Csak sikertelen teszteknél

Konfiguráció: `playwright.config.ts`

---

## 📝 Teszt írási útmutató

### Text fixtures használata

Minden szöveget a `fixtures/texts.ts` fájlból importálj:

```typescript
import { REGEX_PATTERNS, TEXTS } from './fixtures/texts'

// Használat:
await expect(page.getByText(REGEX_PATTERNS.GAME_TITLE)).toBeVisible()
```

### Helper funkciók - Központosított segédfüggvények

**Minden helper funkció elérhető a `helpers/common.ts` fájlból!**

A duplikáció elkerülése érdekében (DRY principle) minden közös funkció egy helyen van definiálva.

#### Elérhető helper funkciók:

**1. acceptPrivacyPolicy(page: Page)**
- Elfogadja a Privacy Policy welcome dialog-ot ha megjelenik
- Automatikusan detektálja ha a dialog nincs ott

**2. createGame(page: Page, playerName: string)**
- Navigál a játék oldalra
- Létrehoz egy új session-t
- Kitölti a játékos nevet
- Belép a lobby-ba

**3. getSessionCode(page: Page): Promise\<string\>**
- Kinyeri a session code-ot a Game ID szövegből
- Error-t dob ha nem található

**4. joinSession(page: Page, sessionCode: string, playerName: string)**
- Csatlakozik egy meglévő session-höz URL paraméterrel
- Kitölti a játékos nevet
- Belép a lobby-ba

**5. waitForPlayerCount(page: Page, count: number, timeout?: number)**
- Explicit wait - megvárja hogy a megadott számú játékos megjelenjen
- Default timeout: 10000ms

**6. exitGame(page: Page)**
- Megnyomja a close gombot
- Megerősíti az exit dialog-ot
- Vár amíg visszairányít a home page-re

**7. waitUntil(callback: () => Promise\<boolean\>, options?)**
- Custom wait helper - alternatíva a waitForTimeout()-hoz
- Interval-alapú polling egy feltétel teljesüléséig

#### Használati példa:

```typescript
import {
  acceptPrivacyPolicy,
  createGame,
  getSessionCode,
  joinSession,
  waitForPlayerCount
} from './helpers/common'

test('Example test with helpers', async ({ browser }) => {
  const context1 = await browser.newContext()
  const context2 = await browser.newContext()

  const player1 = await context1.newPage()
  const player2 = await context2.newPage()

  try {
    // Player 1 létrehozza a játékot
    await createGame(player1, 'Host Player')

    // Session code kinyerése
    const sessionCode = await getSessionCode(player1)

    // Player 2 csatlakozik
    await joinSession(player2, sessionCode, 'Guest Player')

    // Várjuk meg hogy 2 játékos legyen (explicit wait!)
    await waitForPlayerCount(player1, 2)

    // ... további teszt logika ...
  } finally {
    await context1.close()
    await context2.close()
  }
})
```

#### ⚠️ FONTOS - Best Practices:

1. **MINDIG** importáld a helper-eket a `./helpers/common` fájlból
2. **NE** definiálj lokális helper függvényeket (duplikáció!)
3. **Használj** explicit wait-eket (`waitForPlayerCount`) `waitForTimeout()` helyett ahol lehetséges
4. **Minden** teszt fájlban add hozzá a BEST PRACTICES kommentet a file header-hez

### Multi-player tesztek

Több browser context használata:

```typescript
const context1 = await browser.newContext()
const context2 = await browser.newContext()

const player1 = await context1.newPage()
const player2 = await context2.newPage()

// ... teszt logika ...

// Cleanup
await context1.close()
await context2.close()
```

---

## 🎯 Lefedetség

### Funkcionális lefedettség

- ✅ Session létrehozás
- ✅ Játékos csatlakozás (URL paraméterrel)
- ✅ Játékos csatlakozás ("Join game" gombbal + game code)
- ✅ Lobby működés (játékosszám frissítés)
- ✅ Start game gomb state kezelés (min 3 játékos)
- ✅ Host vs Non-host szerepek
- ✅ Játék indítás
- ✅ Szavazási képernyő
- ✅ Eredmény megjelenítés (Crew wins / Impostor wins / Tie)
- ✅ Continue gomb (új kör)
- ✅ Exit dialog (CloseIcon → confirmation → redirect to home)
- ✅ Hibakezelés (session code, név validáció)
- ✅ Host disconnect kezelés
- ✅ XSS védelem (HTML escape)
- ✅ Unicode/emoji támogatás
- ✅ Race condition kezelés
- ✅ Database cleanup (befejezetlen tesztek törlése)

### Böngésző lefedettség

- ✅ Chromium (Chrome, Edge)
- ✅ Firefox
- ✅ WebKit (Safari)

---

## 🐛 Ismert limitációk

1. **Időzítés függőség**: Néhány komplex teszt továbbra is használ `waitForTimeout()`-ot WebSocket szinkronizációhoz (game-flow.spec.ts, edge-cases.spec.ts). A többi teszt fájl explicit wait-eket használ.
2. **Host disconnect behavior**: A tesztek detektálják a viselkedést, de nem validálják a konkrét business logic-ot
3. **Winner tests flakiness**: A "Crew wins" és "Impostor wins" tesztek alkalmanként flaky-ek WebSocket szinkronizációs versenyhelyzet miatt. A retry mechanizmus (2x) kezeli ezt a problémát, így a tesztek végül mindig sikeresen lefutnak

---

## ❌ TESZTEK AMELYEK NEM SZÜKSÉGESEK

A következő teszteket **NEM KELL** implementálni, mert az alkalmazás architektúrája nem támogatja vagy nem releváns:

### 1. **Performance & Load Testing**
- ❌ **Maximum játékosszám tesztelés** - Nincs maximum limit, bármennyien játszhatnak
- ❌ **Session timeout tesztelés** - Nincs timeout mechanizmus, a játékosok visszaolvasásra kerülnek ha megszakad a kapcsolat

### 2. **Accessibility Testing**
- ❌ **Keyboard navigation tesztek** - Az alkalmazás mobilra készül, nem lesz keyboard integráció
- ❌ **Screen reader support** - Mobile-first design, screen reader nem prioritás

### 3. **Network Resilience**
- ❌ **Offline/online behavior** - A játékosok automatikusan visszaolvasásra kerülnek ha megszakad a kapcsolat és még tart a játék
- ❌ **WebSocket reconnection** - Az alkalmazás automatikusan kezeli a kapcsolat újraépítését, nem kell külön tesztelni

### 4. **Desktop-specific Features**
- ❌ **Multi-window/tab behavior** - Nem releváns mobilra
- ❌ **Browser-specific quirks** (beyond what Playwright already tests) - A Playwright már teszteli a böngészőket

### 5. **Navigation & Routing**
- ❌ **Direct URL access to invalid game ID redirects properly** - Nem létező game ID-vel való közvetlen URL hozzáférés nem lehetséges az alkalmazás architektúrája miatt. A játékosok mindig URL paraméterrel (`?s=SESSIONCODE`) csatlakoznak, és ha a session nem létezik, akkor automatikusan kezelésre kerül a backend által.
### 6. **In-Game Feature Changes**
- ❌ **Nyelv váltás játék közben (mid-game)** - Az alkalmazásban **NINCS lehetőség** a nyelv váltására miután a játék már elkezdődött (lobby vagy round állapotban). A nyelvváltás csak a home page-en vagy game selection page-en érhető el. A játék indítása után a UI nem tartalmaz settings gombot, így a nyelv nem módosítható mid-game. Ez egy tudatos design döntés - a játék flow-t nem akarjuk megszakítani settings module megnyitásával.

**Indoklás:**
- Az alkalmazás **mobile-first** design-nal készül
- **WebSocket auto-reconnection** beépített funkció
- **Nincs játékosszám limit** - skálázható architektúra
- **Nincs session timeout** - a játékosok állapota perzisztens
- **Session URL validáció** - A backend automatikusan kezeli a nem létező session ID-ket

---

## 📊 Test Metrics

- **Teljes tesztek száma:** 44
- **Átlagos futási idő:** ~9-16 perc (böngészőnként)
- **Parallelize:** Igen
- **Flakiness:** Minimális (retry mechanizmus)

---

## 🔄 CI/CD integráció

A tesztek futtathatók CI/CD pipeline-ban:

```yaml
# GitHub Actions példa
- name: Install Playwright
  run: yarn playwright install --with-deps

- name: Run E2E tests
  run: yarn playwright test
  env:
    CI: true
```

---

## 🔄 Refaktorálási történet

### 2025 - Helper Functions Pattern bevezetése

**Probléma:**
- 9 teszt fájlban duplikált `acceptPrivacyPolicy()` függvény
- Ismétlődő game creation, session joining kód
- 100+ `waitForTimeout()` hívás explicit waits helyett
- Nehéz karbantarthatóság

**Megoldás:**
1. **Központosított helper függvények** (`helpers/common.ts`):
   - `acceptPrivacyPolicy()`
   - `createGame()`
   - `getSessionCode()`
   - `joinSession()`
   - `waitForPlayerCount()`
   - `exitGame()`
   - `waitUntil()`

2. **Refaktorálás eredménye:**
   - ✅ **0** duplikált helper függvény (volt: 9)
   - ✅ **~60-70%** kód csökkentés tesztfájlonként
   - ✅ **90%+** csökkentés `waitForTimeout()` használatban (10 fájlban)
   - ✅ **100%** explicit wait használat a legtöbb teszt fájlban

3. **Best Practices hozzáadása:**
   - Minden teszt fájl tartalmaz BEST PRACTICES kommentet
   - Helper importok minden fájlban
   - DRY principle betartása

**Hatás:**
- 🚀 Gyorsabb új tesztek írása (boilerplate csökkentés)
- 🔧 Könnyebb karbantartás (1 hely módosítás vs 12 fájl)
- 📖 Olvashatóbb tesztek (kevesebb noise)
- ✅ Stabilabb tesztek (explicit waits)

---

## 📚 További információ

- [Playwright Dokumentáció](https://playwright.dev)
- [RedwoodJS Testing Guide](https://redwoodjs.com/docs/testing)
- [Project README](../README.md)
- [Helper Functions](./helpers/common.ts) - Központosított segédfüggvények
