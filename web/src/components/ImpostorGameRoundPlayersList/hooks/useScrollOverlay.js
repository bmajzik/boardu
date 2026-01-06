import { useCallback, useEffect, useRef } from 'react'

/**
 * USE SCROLL OVERLAY HOOK - SCROLL OVERLAY KEZELÉSE
 * ===================================================
 *
 * Ez a hook a SCROLL CONTAINER TETEJÉN ÉS ALJÁN MEGJELENŐ ELMOSÓDÓ OVERLAY-EKET kezeli.
 * Az overlay-ek vizuális jelzést adnak a felhasználónak, hogy van még tartalom felfele/lefele.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Top overlay kezelése (scrollTop > threshold)
 * 2. Bottom overlay kezelése (van még tartalom lefele)
 * 3. Scroll event handler (handleScroll)
 * 4. Automatikus scroll állapot ellenőrzés (mount + players változás)
 * 5. scrollContainerRef (ref a scroll container-hez)
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGameRoundPlayersList használja (játékosok lista scroll overlay-ekhez)
 * - Bármely scrollozható lista használhatja (újrafelhasználható hook)
 *
 * PARAMÉTEREK:
 * ============
 * @param {Function} setShowTopOverlay - Top overlay láthatóságát beállító függvény (useVotingState)
 * @param {Function} setShowBottomOverlay - Bottom overlay láthatóságát beállító függvény (useVotingState)
 * @param {Array} players - A játékosok listája (dependency trigger-hez)
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {Object} {
 *   scrollContainerRef: ref - A scroll container-hez tartozó ref (Box-hoz rendelni)
 *   handleScroll: function - Scroll event handler (onScroll event-re tenni)
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: HOOK INICIALIZÁLÁSA (mount)
 * ------------------------------------
 * 1. ImpostorGameRoundPlayersList rendereli ezt a hook-ot
 *    - setShowTopOverlay, setShowBottomOverlay, players prop-okkal
 * 2. scrollContainerRef inicializálása:
 *    - useRef(null) - null ref
 * 3. SCROLL_THRESHOLD konstans:
 *    - 5 pixel (ennyi görgetés alatt nem jelenik meg az overlay)
 * 4. Visszatérés: { scrollContainerRef, handleScroll }
 * 5. scrollContainerRef hozzárendelése:
 *    - ImpostorGameRoundPlayersList → Box → ref={scrollContainerRef}
 *
 * FLOW 2: AUTOMATIKUS SCROLL ÁLLAPOT ELLENŐRZÉS (mount) - useEffect
 * -------------------------------------------------------------------
 * 1. Komponens mount (ImpostorGameRoundPlayersList első render)
 * 2. useEffect fut (dependency: [players, setShowTopOverlay, setShowBottomOverlay]):
 *    a) checkScrollState() függvény definiálása:
 *       - scrollContainerRef.current létezik?
 *       - scrollTop, scrollHeight, clientHeight kiolvasása
 *       - Top overlay check: scrollTop > SCROLL_THRESHOLD (5px)
 *       - Bottom overlay check: scrollTop + clientHeight < scrollHeight - SCROLL_THRESHOLD
 *       - setShowTopOverlay(true/false)
 *       - setShowBottomOverlay(true/false)
 *    b) Azonnal futtatás: checkScrollState()
 *    c) setTimeout 100ms: checkScrollState() (DOM teljes renderelés biztosítása)
 * 3. State frissül (useVotingState):
 *    - showTopOverlay = false (nincs lefele görgetés)
 *    - showBottomOverlay = true (van még tartalom lefele)
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - Top overlay NEM jelenik meg (scrollTop === 0)
 *    - Bottom overlay megjelenik (van még tartalom)
 * 5. Cleanup: clearTimeout (unmount-kor)
 *
 * FLOW 3: USER GÖRGET (scroll event)
 * ------------------------------------
 * 1. User görget a játékosok listában (scroll event)
 *    → onScroll → handleScroll(event)
 * 2. handleScroll() végrehajtása (useCallback):
 *    a) event.target kiolvasása:
 *       - scrollTop: Mennyit görgetett lefele (px)
 *       - scrollHeight: A teljes tartalom magassága (px)
 *       - clientHeight: A látható terület magassága (px)
 *    b) Top overlay számítás:
 *       - scrollTop > SCROLL_THRESHOLD (5px)? → true
 *       - setShowTopOverlay(true)
 *    c) Bottom overlay számítás:
 *       - scrollTop + clientHeight < scrollHeight - SCROLL_THRESHOLD? → true
 *       - setShowBottomOverlay(true)
 * 3. State frissül (useVotingState):
 *    - showTopOverlay = true (lefele görgetett 5px-nél többet)
 *    - showBottomOverlay = true (van még tartalom lefele)
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - Top overlay megjelenik (fade-in)
 *    - Bottom overlay megjelenik
 *
 * FLOW 4: USER AZ ALJÁRA GÖRGETVE (scroll to bottom)
 * ----------------------------------------------------
 * 1. User az aljára görgetve (scroll event)
 *    → onScroll → handleScroll(event)
 * 2. handleScroll() végrehajtása:
 *    a) scrollTop + clientHeight >= scrollHeight - SCROLL_THRESHOLD
 *       Példa: 100 + 200 >= 300 - 5 → 300 >= 295 → true
 *    b) Bottom overlay számítás:
 *       - scrollTop + clientHeight < scrollHeight - SCROLL_THRESHOLD? → false
 *       - setShowBottomOverlay(false)
 *    c) Top overlay számítás:
 *       - scrollTop > SCROLL_THRESHOLD? → true (ha nem tetején van)
 *       - setShowTopOverlay(true)
 * 3. State frissül:
 *    - showTopOverlay = true (lefele görgetett)
 *    - showBottomOverlay = false (nincs már tartalom lefele)
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - Top overlay megjelenik
 *    - Bottom overlay eltűnik (fade-out)
 *
 * FLOW 5: USER VISSZA A TETEJÉRE GÖRGETVE (scroll to top)
 * ---------------------------------------------------------
 * 1. User vissza a tetejére görgetve (scroll event)
 *    → onScroll → handleScroll(event)
 * 2. handleScroll() végrehajtása:
 *    a) scrollTop <= SCROLL_THRESHOLD
 *       Példa: 3 <= 5 → true
 *    b) Top overlay számítás:
 *       - scrollTop > SCROLL_THRESHOLD? → false
 *       - setShowTopOverlay(false)
 *    c) Bottom overlay számítás:
 *       - scrollTop + clientHeight < scrollHeight - SCROLL_THRESHOLD? → true (ha van még tartalom)
 *       - setShowBottomOverlay(true)
 * 3. State frissül:
 *    - showTopOverlay = false (nincs lefele görgetés)
 *    - showBottomOverlay = true (van még tartalom lefele)
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - Top overlay eltűnik (fade-out)
 *    - Bottom overlay megjelenik (fade-in)
 *
 * FLOW 6: PLAYERS LISTA VÁLTOZIK (új játékos csatlakozik)
 * ---------------------------------------------------------
 * 1. Új játékos csatlakozik a játékhoz
 *    → players prop frissül (session query)
 * 2. useEffect fut újra (dependency: [players, ...]):
 *    a) checkScrollState() azonnal futtatása
 *    b) setTimeout 100ms: checkScrollState()
 * 3. scrollHeight változás detektálása:
 *    - scrollHeight: 300px → 350px (új játékos kártyája)
 * 4. Bottom overlay újraszámítás:
 *    - Ha scrollTop + clientHeight < scrollHeight - 5 → true (van még tartalom)
 *    - setShowBottomOverlay(true)
 * 5. State frissül:
 *    - showBottomOverlay = true (új tartalom miatt)
 * 6. ImpostorGameRoundPlayersList re-render:
 *    - Bottom overlay megjelenik (ha korábban nem volt)
 *
 * SCROLL_THRESHOLD LOGIKA:
 * =========================
 * - 5 pixel (konstans)
 * - Miért? Kis görgetéseknél (pl. érintéses device-ok) ne villódzzon az overlay
 * - Top overlay: Ha scrollTop > 5px → megjelenik
 * - Bottom overlay: Ha scrollTop + clientHeight < scrollHeight - 5 → megjelenik
 *
 * OVERLAY SZÁMÍTÁS RÉSZLETESEN:
 * ==============================
 * Top overlay (lefele görgetett?):
 * - scrollTop > SCROLL_THRESHOLD (5px)
 * - Ha 0px-en van → false (nincs overlay)
 * - Ha 6px-nél lejjebb → true (overlay megjelenik)
 *
 * Bottom overlay (van még tartalom lefele?):
 * - scrollTop + clientHeight < scrollHeight - SCROLL_THRESHOLD
 * - scrollTop: mennyit görgetett (pl. 100px)
 * - clientHeight: látható terület (pl. 200px)
 * - scrollHeight: teljes tartalom (pl. 350px)
 * - Számítás: 100 + 200 < 350 - 5 → 300 < 345 → true (van még tartalom)
 *
 * useCallback OPTIMALIZÁCIÓ:
 * ==========================
 * - handleScroll: useCallback (dependency: [setShowTopOverlay, setShowBottomOverlay])
 * - Miért? Elkerüli felesleges re-render-eket (scroll event handler ne változzon)
 *
 * useEffect DEPENDENCY ARRAY:
 * ===========================
 * - [players, setShowTopOverlay, setShowBottomOverlay]
 * - players: Ha változik → újraellenőrzi a scroll állapotot
 * - setShowTopOverlay, setShowBottomOverlay: setter függvények (állandóak)
 *
 * KOMPONENS HASZNÁLAT:
 * ====================
 * ImpostorGameRoundPlayersList:
 * 1. Hook hívás: useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
 * 2. scrollContainerRef hozzárendelése Box-hoz: ref={scrollContainerRef}
 * 3. handleScroll hozzárendelése scroll event-re: onScroll={handleScroll}
 * 4. Top overlay renderelése (conditionally): showTopOverlay && <Box sx={{ fade overlay }} />
 * 5. Bottom overlay renderelése (conditionally): showBottomOverlay && <Box sx={{ fade overlay }} />
 *
 * @hook
 */
export const useScrollOverlay = (
  setShowTopOverlay,
  setShowBottomOverlay,
  players
) => {
  // ============================================
  // REF A SCROLL CONTAINER-HEZ
  // ============================================

  // Ezt a ref-et kell hozzárendelni a scrollozható Box-hoz
  const scrollContainerRef = useRef(null)

  // Scroll threshold (pixelben) - ennyi görgetés alatt nem jelenik meg az overlay
  const SCROLL_THRESHOLD = 5

  // ============================================
  // SCROLL EVENT HANDLER
  // ============================================

  /**
   * Scroll esemény kezelése
   *
   * Amikor a felhasználó görget, ellenőrzi:
   * - scrollTop: Mennyit görgetett lefele (px)
   * - scrollHeight: A teljes tartalom magassága (px)
   * - clientHeight: A látható terület magassága (px)
   *
   * Top overlay: Ha scrollTop > threshold (lefele görgetett)
   * Bottom overlay: Ha scrollTop + clientHeight < scrollHeight - threshold (van még tartalom lefele)
   */
  const handleScroll = useCallback(
    (event) => {
      const { scrollTop, scrollHeight, clientHeight } = event.target

      // Top overlay: Megjelenik, ha lefele görgettünk
      setShowTopOverlay(scrollTop > SCROLL_THRESHOLD)

      // Bottom overlay: Megjelenik, ha van még tartalom lefele
      setShowBottomOverlay(
        scrollTop + clientHeight < scrollHeight - SCROLL_THRESHOLD
      )
    },
    [setShowTopOverlay, setShowBottomOverlay]
  )

  // ============================================
  // AUTOMATIKUS SCROLL ÁLLAPOT ELLENŐRZÉS
  // ============================================

  /**
   * Scroll állapot ellenőrzése programatikusan
   *
   * Ez fut le:
   * - Komponens mount-kor
   * - Amikor a players lista megváltozik (új játékos csatlakozott/távozott)
   *
   * Biztosítja, hogy a kezdeti renderkor is helyes overlay-ek jelenjenek meg,
   * még mielőtt a felhasználó elkezdene görgetni.
   */
  useEffect(() => {
    const checkScrollState = () => {
      if (scrollContainerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } =
          scrollContainerRef.current

        // Ugyanaz a logika, mint a handleScroll-ban
        setShowTopOverlay(scrollTop > SCROLL_THRESHOLD)
        setShowBottomOverlay(
          scrollTop + clientHeight < scrollHeight - SCROLL_THRESHOLD
        )
      }
    }

    // Azonnal ellenőrizzük
    checkScrollState()

    // Majd 100ms múlva is (biztosítjuk, hogy a DOM teljesen renderelődött)
    const timer = setTimeout(checkScrollState, 100)

    // Cleanup: Timer törlése unmount-kor
    return () => clearTimeout(timer)
  }, [players, setShowTopOverlay, setShowBottomOverlay])

  // Visszaadjuk a ref-et és a scroll handler-t
  return {
    scrollContainerRef, // Ezt kell a scrollozható Box-ra tenni
    handleScroll, // Ezt kell az onScroll event-re tenni
  }
}
