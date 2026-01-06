import { db } from 'src/lib/db'

/**
 * Segédfüggvény: Véletlen index generálása egy tömbhöz
 *
 * Egy adott hosszúságú tömbből véletlen indexet választ ki (0 és len-1 között).
 * Ezt használjuk az impostor és szópár random kiválasztásához.
 *
 * @param len - A tömb hossza
 * @returns Véletlen index 0 és len-1 között
 *
 * Példa: pickRandomIndex(5) -> 0, 1, 2, 3 vagy 4 (véletlenszerűen)
 */
export function pickRandomIndex(len: number): number {
  return Math.floor(Math.random() * len)
}

/**
 * Nyelvi kód alapjának kinyerése locale string-ből
 *
 * A locale kódokból (pl. "hu-HU", "en-US") csak az alap nyelvi kódot nyeri ki.
 * Ez azért fontos, mert ha nincs pontos találat (pl. "en-GB"), akkor az
 * alap nyelvvel ("en") próbálkozzunk.
 *
 * @param locale - Teljes locale string (pl. "hu-HU", "en-US")
 * @returns Alap nyelvi kód (pl. "hu", "en") vagy üres string
 *
 * Példák:
 * - "en-US" -> "en"
 * - "hu-HU" -> "hu"
 * - "hu" -> "hu"
 * - null -> ""
 */
export function baseLang(locale?: string | null): string {
  if (!locale) return ''
  const idx = locale.indexOf('-')
  return idx > 0 ? locale.slice(0, idx) : locale
}

/**
 * A legjobb fordítás kiválasztása szópárhoz a nyelvi preferencia alapján
 *
 * Ez a függvény adja vissza a megfelelő fordítást egy szópárhoz a játékos
 * nyelvi beállításai alapján. Többlépcsős fallback logikát használ:
 *
 * Keresési sorrend:
 * 1. Pontos egyezés (pl. "hu-HU")
 * 2. Alap nyelv egyezés (pl. "hu")
 * 3. Fallback locale (általában "en")
 * 4. Angol ("en")
 * 5. Első elérhető fordítás
 *
 * @param wordPairId - A szópár azonosítója az adatbázisban
 * @param locale - A játékos által preferált nyelv (pl. "hu-HU")
 * @param fallbackLocale - Tartalék nyelv, ha nincs pontos találat (általában "en")
 * @returns A kiválasztott fordítás objektum (first, second, locale mezőkkel) vagy null
 *
 * Működés példa:
 * - Játékos nyelve: "hu-HU"
 * - Elérhető fordítások: ["en", "de", "hu"]
 * - Eredmény: "hu" fordítást választja (alap nyelv egyezés)
 */
export async function pickTranslationForLocale(
  wordPairId: string,
  locale: string,
  fallbackLocale?: string | null
) {
  // Lekérdezzük az összes elérhető fordítást ehhez a szópárhoz
  const trs = await db.wordPairTranslation.findMany({
    where: { wordPairId },
    select: { locale: true, first: true, second: true },
  })
  if (!trs.length) return null

  // Normalizáljuk a nyelveket kisbetűsre az összehasonlításhoz
  const want = (locale || '').toLowerCase()
  const wantBase = baseLang(locale).toLowerCase()
  const fb = (fallbackLocale || 'en').toLowerCase()

  // 1. Próba: Pontos egyezés keresése (pl. "hu-HU")
  const byExact = trs.find((t) => t.locale.toLowerCase() === want)
  if (byExact) return byExact

  // 2. Próba: Alap nyelv egyezés (pl. "hu-HU" -> "hu")
  if (wantBase && wantBase !== want) {
    const byBase = trs.find((t) => t.locale.toLowerCase() === wantBase)
    if (byBase) return byBase
  }

  // 3. Próba: Fallback locale használata (általában "en")
  const byFallback = trs.find((t) => t.locale.toLowerCase() === fb)
  if (byFallback) return byFallback

  // 4. Próba: Angol fordítás keresése
  const byEn = trs.find((t) => t.locale.toLowerCase() === 'en')
  if (byEn) return byEn

  // 5. Végső fallback: Az első elérhető fordítás visszaadása
  return trs[0]
}
