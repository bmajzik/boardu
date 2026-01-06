import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

type TR = { first: string; second: string }
type SeedPair = {
  key: string
  category?: string | null
  difficulty?: number | null
  translations: {
    hu: TR
    en: TR
    da: TR
  }
}

const SEED_PAIRS: SeedPair[] = [
  {
    key: 'food_pizza_burger',
    category: 'food',
    difficulty: 1,
    translations: {
      hu: { first: 'Pizza', second: 'Hamburger' },
      en: { first: 'Pizza', second: 'Burger' },
      da: { first: 'Pizza', second: 'Burger' },
    },
  },
  {
    key: 'animals_cat_tiger',
    category: 'animals',
    difficulty: 1,
    translations: {
      hu: { first: 'Macska', second: 'Tigris' },
      en: { first: 'Cat', second: 'Tiger' },
      da: { first: 'Kat', second: 'Tiger' },
    },
  },
  {
    key: 'nature_river_stream',
    category: 'nature',
    difficulty: 1,
    translations: {
      hu: { first: 'Folyó', second: 'Patak' },
      en: { first: 'River', second: 'Stream' },
      da: { first: 'Flod', second: 'Bæk' },
    },
  },
  {
    key: 'space_star_planet',
    category: 'space',
    difficulty: 1,
    translations: {
      hu: { first: 'Csillag', second: 'Bolygó' },
      en: { first: 'Star', second: 'Planet' },
      da: { first: 'Stjerne', second: 'Planet' },
    },
  },
  {
    key: 'transport_bus_tram',
    category: 'transport',
    difficulty: 1,
    translations: {
      hu: { first: 'Busz', second: 'Villamos' },
      en: { first: 'Bus', second: 'Tram' },
      da: { first: 'Bus', second: 'Sporvogn' },
    },
  },
  {
    key: 'tech_laptop_tablet',
    category: 'tech',
    difficulty: 1,
    translations: {
      hu: { first: 'Laptop', second: 'Tablet' },
      en: { first: 'Laptop', second: 'Tablet' },
      da: { first: 'Bærbar', second: 'Tablet' },
    },
  },
  {
    key: 'sport_football_rugby',
    category: 'sport',
    difficulty: 2,
    translations: {
      hu: { first: 'Foci', second: 'Rögbi' },
      en: { first: 'Football', second: 'Rugby' },
      da: { first: 'Fodbold', second: 'Rugby' },
    },
  },
  {
    key: 'home_chair_sofa',
    category: 'home',
    difficulty: 1,
    translations: {
      hu: { first: 'Szék', second: 'Kanapé' },
      en: { first: 'Chair', second: 'Sofa' },
      da: { first: 'Stol', second: 'Sofa' },
    },
  },
  {
    key: 'weather_rain_drizzle',
    category: 'weather',
    difficulty: 2,
    translations: {
      hu: { first: 'Eső', second: 'Szitálás' },
      en: { first: 'Rain', second: 'Drizzle' },
      da: { first: 'Regn', second: 'Støvregn' },
    },
  },
  {
    key: 'music_guitar_ukulele',
    category: 'music',
    difficulty: 2,
    translations: {
      hu: { first: 'Gitár', second: 'Ukulele' },
      en: { first: 'Guitar', second: 'Ukulele' },
      da: { first: 'Guitar', second: 'Ukulele' },
    },
  },
]

export async function seed() {
  // Check if WordPairs already exist
  const existingCount = await db.wordPair.count()

  if (existingCount > 0) {
    console.log(
      `Seed skipped: ${existingCount} word-pairs already exist in database.`
    )
    return
  }

  console.log('Seeding database with initial word-pairs...')
  let createdPairs = 0

  for (const p of SEED_PAIRS) {
    const wp = await db.wordPair.upsert({
      where: { key: p.key },
      update: {
        category: p.category ?? null,
        difficulty: p.difficulty ?? null,
        isActive: true,
      },
      create: {
        key: p.key,
        category: p.category ?? null,
        difficulty: p.difficulty ?? null,
        isActive: true,
      },
      select: { id: true },
    })

    for (const [locale, tr] of Object.entries(p.translations)) {
      await db.wordPairTranslation.upsert({
        where: { wordPairId_locale: { wordPairId: wp.id, locale } },
        update: { first: tr.first, second: tr.second },
        create: {
          wordPairId: wp.id,
          locale,
          first: tr.first,
          second: tr.second,
        },
      })
    }

    createdPairs++
  }

  console.log(
    `Seed done: ${createdPairs} word-pairs upserted with translations (hu/en/da).`
  )
}

export default seed
