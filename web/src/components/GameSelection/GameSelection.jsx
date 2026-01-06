/**
 * GAME SELECTION - JÁTÉKOK LISTÁJA (KÁRTYA/LISTA NÉZET)
 * ======================================================
 *
 * Ez a komponens a JÁTÉKOK LISTÁJÁT jeleníti meg a HomePage-en.
 * Két nézet között vált: kártya nézet és lista nézet.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Játékok listájának generálása (GAMES objektumból)
 * 2. Nézet váltás (kártya ↔ lista)
 * 3. Játék kiválasztása → navigálás GamePage-re
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől: HomePage.jsx):
 * - filtered: Melyik nézet látszik? (false = kártya, true = lista)
 *   Forrás: HomePage → filtered state → itt
 * - items (optional): Custom játékok listája (override)
 *   Forrás: HomePage (opcionális override) → itt
 *   Default: null (GAMES objektumból generálódik)
 *
 * KONSTANSOK:
 * - GAMES: Játékok konfiguráció objektum (src/games.js)
 *   Formátum: { impostor: { title, description, icon, ... }, ... }
 *
 * LOCAL STATE (useMemo):
 * - items: Játékok listája (memoizált)
 *   Forrás: itemsProp VAGY GAMES objektumból generált
 *   Formátum: [{ id, title }, { id, title }, ...]
 *   Memoization: Csak akkor újragenerálódik, ha itemsProp vagy t() változik
 *
 * I18N (internationalization):
 * - t(): Fordítási függvény (useTranslation hook)
 *   Forrás: react-i18next → locales/*.json
 *   Használat: Játék címek fordítása (t('impostor.title') → "Impostor")
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: KOMPONENS BETÖLTŐDIK (KÁRTYA NÉZET)
 * --------------------------------------------
 * 1. HomePage rendereli ezt a komponenst
 *    - filtered = false (alapértelmezett)
 *    - items = null (nem override-olva)
 * 2. items generálása (useMemo):
 *    a) itemsProp ellenőrzés: null → GAMES objektumból generálás
 *    b) Object.entries(GAMES) → [['impostor', {...}], ...]
 *    c) Map minden játékra:
 *       - id: 'impostor'
 *       - title: t('impostor.title') → "Impostor" (i18n fordítás)
 *    d) Eredmény: [{ id: 'impostor', title: 'Impostor' }, ...]
 * 3. UI renderelése:
 *    - filtered === false → GameSectionCard renderelődik
 *    - items prop átadása GameSectionCard-nak
 *    - handleOpenGame callback átadása
 *
 * FLOW 2: JÁTÉK KIVÁLASZTÁSA (KÁRTYA NÉZETRE KATTINTÁS)
 * ------------------------------------------------------
 * 1. User rákattint egy játék kártyára (pl. "Impostor")
 *    → GameSectionCard → onClick → onOpenGame(game)
 * 2. onOpenGame callback hívódik:
 *    → handleOpenGame({ id: 'impostor', title: 'Impostor' })
 * 3. handleOpenGame():
 *    → navigate(routes.game({ id: 'impostor' })) → /impostor
 * 4. Navigálás GamePage-re (lásd GamePage.jsx dokumentáció)
 *
 * FLOW 3: NÉZET VÁLTÁS (FILTER TOGGLE)
 * -------------------------------------
 * 1. User megnyomja a filter toggle gombot (HomePage ButtonBar-ban)
 *    → HomePage → toggleFilter() → setFiltered(!filtered)
 * 2. Props frissül: filtered = true
 * 3. Re-render:
 *    - filtered === true → GameSectionList renderelődik
 *    - items prop átadása GameSectionList-nek
 *    - handleOpenGame callback átadása
 * 4. UI megjelenítése:
 *    - GameSectionCard eltűnik
 *    - GameSectionList megjelenik (lista nézet)
 *
 * FLOW 4: JÁTÉK KIVÁLASZTÁSA (LISTA NÉZETBEN)
 * --------------------------------------------
 * 1. User rákattint egy játék listaelemre (pl. "Impostor")
 *    → GameSectionList → onClick → onOpenGame(game)
 * 2. Ugyanaz történik, mint FLOW 2 (kártya nézet)
 *
 * ITEMS GENERÁLÁS LOGIKA:
 * =======================
 * 1. Ha itemsProp létezik ÉS itemsProp.length > 0:
 *    → itemsProp használata (custom lista)
 * 2. Különben:
 *    → GAMES objektumból generálás:
 *      a) Object.entries(GAMES) → [[key, value], ...]
 *      b) Map minden entry-re:
 *         - id: key (pl. 'impostor')
 *         - title: t(value.title) VAGY key (ha nincs title)
 *           Példa: t('impostor.title') → "Impostor"
 *      c) Eredmény: [{ id, title }, ...]
 *
 * MEMOIZATION (useMemo):
 * ======================
 * Miért? items generálás költséges (Object.entries + map + fordítás)
 * Dependency array: [itemsProp, t]
 * - Csak akkor újragenerálódik, ha:
 *   1. itemsProp változik (custom lista override)
 *   2. t() függvény változik (nyelv váltás)
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * GameSelection (játékok lista wrapper)
 * └─ Box (margin wrapper)
 *    └─ Conditional rendering:
 *       ├─ filtered === false:
 *       │  └─ GameSectionCard (kártya nézet)
 *       │     ├─ items prop (játékok listája)
 *       │     └─ onOpenGame callback
 *       └─ filtered === true:
 *          └─ GameSectionList (lista nézet)
 *             ├─ items prop (játékok listája)
 *             └─ onOpenGame callback
 *
 * STATE MANAGEMENT:
 * =================
 * - filtered: Props (HomePage-ből)
 * - items: Local memoized (useMemo) - GAMES objektumból generált
 * - Összes többi: Props (parent komponensekből)
 *
 * PROP FLOW (teljes útvonal):
 * ===========================
 * GAMES (src/games.js) → GameSelection → GameSectionCard/GameSectionList
 * HomePage (filtered state) → GameSelection
 *
 * @component
 */

import React, { useMemo } from 'react'

import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { navigate, routes } from '@redwoodjs/router'

import GameSectionCard from 'src/components/GameSectionCard'
import GameSectionList from 'src/components/GameSectionList'
import { GAMES } from 'src/games'
import { isWebBrowser } from 'src/utils/isPlatform/isPlatform'

export default function GameSelection({ filtered = false, items: itemsProp }) {
  const { t } = useTranslation()
  const isWeb = isWebBrowser()

  const items = useMemo(() => {
    if (itemsProp && itemsProp.length) return itemsProp

    return Object.entries(GAMES).map(([id, config]) => {
      const rawTitle = config?.title ?? id
      const title = t(rawTitle, rawTitle)
      return { id, title, comingSoon: config?.comingSoon ?? false }
    })
  }, [itemsProp, t])

  const handleOpenGame = (game) => {
    // Web böngészőben ne engedje új játék indítását
    if (isWeb) {
      return
    }
    navigate(routes.game({ id: game.id }))
  }

  return (
    <Box sx={{ mx: '20px', my: '36px', height: '100%' }}>
      {filtered ? (
        <GameSectionList
          items={items}
          onOpenGame={handleOpenGame}
          disabled={isWeb}
        />
      ) : (
        <GameSectionCard
          items={items}
          onOpenGame={handleOpenGame}
          disabled={isWeb}
        />
      )}
    </Box>
  )
}
