# Boardu - Party Game Platform

> A full-stack, real-time multiplayer party game platform with native mobile apps for iOS and Android.

[![Test Coverage](https://img.shields.io/badge/coverage-94%25-brightgreen)](./ARCHITECTURE.md)
[![RedwoodJS](https://img.shields.io/badge/RedwoodJS-8.9-red)](https://redwoodjs.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![GraphQL](https://img.shields.io/badge/GraphQL-E10098?logo=graphql&logoColor=white)](https://graphql.org/)
[![Material--UI](https://img.shields.io/badge/Material--UI-007FFF?logo=mui&logoColor=white)](https://mui.com/)
[![Emotion](https://img.shields.io/badge/Emotion-D36AC2?logo=emotion)](https://emotion.sh/)
[![Storybook](https://img.shields.io/badge/Storybook-FF4785?logo=storybook&logoColor=white)](https://storybook.js.org/)
[![i18next](https://img.shields.io/badge/i18next-26A69A?logo=i18next&logoColor=white)](https://www.i18next.com/)
[![Capacitor](https://img.shields.io/badge/Capacitor-7-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Yarn](https://img.shields.io/badge/Yarn-2C8EBB?logo=yarn&logoColor=white)](https://yarnpkg.com/)
[![Jest](https://img.shields.io/badge/Jest-C21325?logo=jest&logoColor=white)](https://jestjs.io/)

### 🎮 Overview

Boardu is a sophisticated multiplayer party game platform designed for real-time social gameplay as a mobile-first application. Players join ephemeral game sessions by scanning a QR code containing a temporary link, with no registration required. The platform currently features the **Impostor** social deduction game, with **Don't Touch the Color!** and **Wavelength** coming soon.

**Live Demo:** [Coming Soon]

---

### ✨ Key Features

#### 🎯 Core Gameplay
- **Real-time multiplayer** - Up to 8 players per session
- **QR code join** - Scan QR code to join sessions instantly, no registration required
- **Current game:**
  - **Impostor** - Social deduction game with roles, voting, and word guessing
- **Coming soon:**
  - **Don't Touch the Color!** - Fast-paced color reaction game
  - **Wavelength** - Team game where players guess a position on a two-ended spectrum based on a single clue
- **Live game state synchronization** - All players see updates in real-time
- **Host controls** - Session creator manages game flow
- **Automated cleanup** - Sessions auto-delete after completion

#### 📱 Mobile Native Apps (Coming Soon)
- **iOS app** (Capacitor + Xcode) - In development
- **Android app** (Capacitor + Android Studio) - In development
- **Expo integration** for enhanced native capabilities
- Native device features (haptics, preferences, dark mode)
- Optimized mobile UI/UX

#### 🎨 User Experience
- **Dark/Light mode** with system preference detection
- **Internationalization (i18n)** - Danish, English, and Hungarian translations
- **Mobile-optimized design** - Built specifically for mobile devices
- **Storybook component library** - 20+ documented components

#### 🔒 Security & Performance
- **Custom session-based token authentication** (no passwords)
- **Automatic abuse prevention** - Protects against spam and manipulation
- **GraphQL API** with comprehensive type safety
- **CORS protection** with configurable origins
- **HTTPS enforced** in production

---

### 🏗️ Tech Stack

**Frontend:** React 18, RedwoodJS 8.9, GraphQL, Material-UI (MUI), Emotion, Storybook, i18next, Capacitor

**Backend:** Node.js, RedwoodJS GraphQL Server, Prisma ORM, PostgreSQL, SQLite

**Mobile:** Capacitor 7, iOS (Xcode), Android (Android Studio), Native APIs

**Development & Testing:** Jest (94% coverage), React Testing Library, Playwright, ESLint, Yarn

---

### 📊 Project Statistics

- **Test Coverage:** 94% overall (100% on all custom components)
- **Tests:** 1,544 passing tests across 69 test suites
- **Components:** 30+ React components (all with 100% coverage)
- **Storybook Stories:** 20+ documented component stories
- **API Endpoints:** 25+ GraphQL mutations and queries
- **Database Models:** 8 Prisma models
- **Translations:** 3 languages (Danish, English, Hungarian)
- **Mobile Platforms:** iOS + Android

---

### 🎯 Technical Highlights

#### 1. Custom Authentication Architecture
**Challenge:** Traditional user/password authentication is overkill for ephemeral party games.

**Solution:** Implemented custom session-based token authentication:
- Players join sessions with a name, receive a unique token (CUID)
- Tokens stored securely in device storage (Capacitor Preferences API)
- All mutations validate tokens at service layer
- Automatic session cleanup removes all data after games end
- No passwords, no email verification, no account management overhead

**Benefits:**
- Zero-friction onboarding (join with one click)
- Perfect for temporary 5-30 minute gaming sessions
- Enhanced privacy (no personal data stored)

📖 **Read more:** [SECURITY.md](./SECURITY.md)

#### 2. GraphQL API Design
**Full type-safe API** with 25+ operations covering:
- Session management (create, join, leave)
- Game state mutations (start round, submit vote, process results)
- Real-time queries (session details, player lists, round state)
- Error handling with descriptive GraphQL errors

📖 **Read more:** [API.md](./API.md)

#### 3. Rate Limiting Implementation
**In-memory rate limiting** without external dependencies (no Redis):
- Sliding window algorithm per IP address
- Configurable limits per mutation type
- Critical operations protected: `submitVote`, `joinSession`, `startRound`, `processVoteResults`
- Prevents vote manipulation and spam

#### 4. Comprehensive Testing
**94% test coverage** across the codebase, with **100% coverage on all custom components**:
- **All UI components, hooks, and utilities: 100% coverage** (69 test suites, 1544 tests)
- Unit tests for all services and utilities
- Integration tests for GraphQL resolvers
- Component tests with React Testing Library
- Storybook stories for visual testing
- E2E tests with Playwright

📖 **Read more:** [ARCHITECTURE.md](./ARCHITECTURE.md)

#### 5. Mobile Development Workflow
**Custom build scripts** for efficient mobile development:
- `rebuild-ios.sh` - Full automated build and deploy to simulator
- `sync-ios.sh` - Fast web-only sync for Xcode iteration
- `dev-android.sh` - Live reload Android development with IP routing
- Chrome DevTools integration for mobile debugging

📖 **Read more:** [DEBUG_ANDROID.md](./DEBUG_ANDROID.md)

#### 6. Internationalization (i18n)
**Multi-language support** with i18next:
- Language detection from system preferences
- Manual language switching
- 3 complete translations (Danish, English, Hungarian)
- Namespace-based organization
- Translation keys validated at build time

📊 **[View translations spreadsheet](https://docs.google.com/spreadsheets/d/1mjkF-b2obX34HQEPREx7M4-eJjJELEnLGgIpvm5pA_s/edit?usp=sharing)**

#### 7. Component-Driven Development
**Storybook integration** for isolated component development:
- 20+ component stories
- Visual regression testing
- Accessibility testing
- Dark/Light mode preview
- Mock data scenarios

---

### 🏛️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     MOBILE APPS                             │
│  ┌──────────────────────┐   ┌──────────────────────┐       │
│  │   iOS (Capacitor)    │   │ Android (Capacitor)  │       │
│  └──────────┬───────────┘   └──────────┬───────────┘       │
│             │                           │                   │
└─────────────┼───────────────────────────┼───────────────────┘
              │                           │
              └───────────┬───────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                   WEB CLIENT (React)                        │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │  Game Pages │  │  Components  │  │  Hooks & Utils  │   │
│  └─────────────┘  └──────────────┘  └─────────────────┘   │
└─────────────────────────┬───────────────────────────────────┘
                          │ GraphQL Queries/Mutations
┌─────────────────────────▼───────────────────────────────────┐
│                   API SERVER (GraphQL)                      │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │   Schema    │  │  Resolvers   │  │  Rate Limiting  │   │
│  └─────────────┘  └──────┬───────┘  └─────────────────┘   │
│                           │                                 │
│  ┌────────────────────────▼──────────────────────────────┐ │
│  │          Services (Business Logic)                    │ │
│  │  • Token Validation                                   │ │
│  │  • Game State Management                              │ │
│  │  • Vote Processing                                    │ │
│  └────────────────────────┬──────────────────────────────┘ │
└───────────────────────────┼─────────────────────────────────┘
                            │ Prisma ORM
┌───────────────────────────▼─────────────────────────────────┐
│                   DATABASE (PostgreSQL)                     │
│  • GameSessions                                             │
│  • SessionPlayers (with tokens)                             │
│  • Rounds                                                   │
│  • Votes                                                    │
│  • Words                                                    │
└─────────────────────────────────────────────────────────────┘
```

**Key Design Decisions:**
- **Monorepo structure** - Web and API in single RedwoodJS workspace
- **Colocated tests** - 95% of files have adjacent test files
- **Service layer validation** - Auth logic in services, not directives
- **Ephemeral sessions** - Auto-cleanup prevents database bloat
- **Mobile-first design** - Web app optimized for Capacitor webview

📖 **Full architecture documentation:** [ARCHITECTURE.md](./ARCHITECTURE.md)

---

### 🚀 Quick Start

**Prerequisites:** Node.js v20.x+, Yarn, PostgreSQL

```bash
# Clone and install
git clone https://github.com/yourusername/myApp.git
cd myApp
yarn install

# Setup database
yarn rw prisma migrate dev
yarn rw prisma db seed

# Start development
yarn rw dev
```

---

### 🔧 Common Commands

#### Development
```bash
# Start development server (web + api)
yarn rw dev

# Start only web dev server
yarn rw dev web

# Start only api dev server
yarn rw dev api

# Open Storybook for component development
yarn rw storybook
```

#### Testing
```bash
# Run unit tests with coverage report
yarn rw test web --collect-coverage --watchAll=false

# Run E2E tests with UI
yarn test:e2e:ui
```

#### Database
```bash
# Create new migration
yarn rw prisma migrate dev

# Reset database and apply all migrations
yarn rw prisma migrate reset

# Seed database with initial data
yarn rw prisma db seed

# Open Prisma Studio (database GUI)
yarn rw prisma studio

# Generate Prisma client after schema changes
yarn rw prisma generate
```

#### Mobile Development
```bash
# iOS Development
./dev-ios.sh              # Start iOS dev server with live reload
./rebuild-ios.sh          # Full rebuild and deploy to iOS simulator
./sync-ios.sh             # Quick sync web changes to Xcode

# Android Development
./dev-android.sh          # Start Android dev server with live reload
./rebuild-android.sh      # Full rebuild and deploy to Android emulator

# Build mobile apps
yarn rw build web         # Build web for mobile
npx cap sync             # Sync web build to mobile projects
npx cap open ios         # Open iOS project in Xcode
npx cap open android     # Open Android project in Android Studio
```

#### GraphQL
```bash
# Generate GraphQL types
yarn rw generate types

# Open GraphQL Playground (when dev server is running)
# Visit: http://localhost:8911/graphql
```

---

### 📖 Documentation

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Technical architecture and design decisions
- **[API.md](./API.md)** - GraphQL API reference
- **[SECURITY.md](./SECURITY.md)** - Authentication strategy
- **[DEBUG_ANDROID.md](./DEBUG_ANDROID.md)** - Android debugging guide
- **Privacy Policy** - Available in-app at `/privacy-policy` route (supports 3 languages)

### 🎨 Design Resources

- **[Figma Design Files](https://www.figma.com/design/5CJ4xh2TBjPGXEGdl7ibTA/Boardu?m=auto&t=P4A2py8YEx9XSg4R-1)** - Complete UI/UX designs and prototypes
- **[Translation Spreadsheet](https://docs.google.com/spreadsheets/d/1mjkF-b2obX34HQEPREx7M4-eJjJELEnLGgIpvm5pA_s/edit?usp=sharing)** - All language translations

---

### 👤 Author

**Bence Majzik**

This project showcases:
- Full-stack development (React, GraphQL, Node.js)
- Mobile development (iOS, Android, Capacitor)
- System architecture and design
- Authentication and security
- Test-driven development (94% coverage)
- DevOps and automation
- Technical documentation

**Last Updated:** December 11, 2025
