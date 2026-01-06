/**
 * E2E TEST FIXTURES - CENTRALIZED TEXT CONSTANTS
 * ==============================================
 *
 * Ez a fájl tartalmazza az összes szöveget, amit az E2E tesztekben használunk.
 * A szövegek az app i18n translation fájljaiból vannak importálva,
 * így biztosítva a single source of truth-t.
 *
 * ELŐNYÖK:
 * ========
 * 1. Single source of truth - csak egy helyen vannak a szövegek
 * 2. Automatikus frissítés - ha az appban változik, a teszt is frissül
 * 3. Nincs duplikáció - nem kell kétszer definiálni
 * 4. Könnyű karbantartani - egy helyen lehet módosítani
 *
 * HASZNÁLAT:
 * ==========
 * import { TEXTS } from './fixtures/texts'
 *
 * await expect(page.getByText(TEXTS.GAME_TITLE)).toBeVisible()
 * await expect(page.getByText(TEXTS.numberOfPlayers(2))).toBeVisible()
 */

// Importáljuk az i18n translation fájlt
import enCommon from '../../web/src/i18n/locales/en/common.json'

/**
 * STATIC TEXTS - Statikus szövegek az app-ból
 */
export const TEXTS = {
  // Game titles
  GAME_TITLE: enCommon.impostorGameTitle, // "Who is the imposter?"
  GAME_DESCRIPTION: enCommon.impostorGameText,

  // Buttons
  CREATE_GAME: enCommon.createGame, // "Create a game"
  START_GAME: enCommon.startGame, // "Start game"
  JOIN_GAME: enCommon.joinGame, // "Join game"
  BACK: enCommon.back, // "Back"
  EXIT: enCommon.exit, // "Exit"
  CANCEL: enCommon.cancel, // "Cancel"
  VOTE: enCommon.vote, // "Vote"
  CONTINUE: enCommon.continue, // "Continue"

  // Labels
  GAME_ID_LABEL: enCommon.gameId, // "Game ID:"
  NUMBER_OF_PLAYERS_LABEL: enCommon.numberOfPlayers, // "Number of players:"
  MY_GAME_NAME: enCommon.inGameName, // "My game name"
  GAME_CODE: enCommon.gameCode, // "Game code"

  // Messages
  MIN_PLAYERS_MESSAGE: enCommon.minPlayers, // "You need at least 3 players to start the game."
  WAIT_FOR_ORGANIZER: enCommon.waitForTheGameStart, // "Wait for the organizer to start the game!"
  NAME_TAKEN: enCommon.nameTaken, // "Such a name already exists in this game. Choose another one."
  INVALID_GAME_CODE: enCommon.invalidGameCode, // "Invalid game code."
  GAME_NOT_FOUND: enCommon.gameNotFound, // "Such a code is not found among the games."
  GAME_ALREADY_STARTED: enCommon.gameAlreadyStarted, // "This game has already started."

  // Welcome dialog
  WELCOME_TITLE: enCommon.welcomeTitle, // "Welcome!"
  WELCOME_BUTTON: enCommon.welcomeButton, // "Let's start!"
  PRIVACY_POLICY_LINK: enCommon.privacyPolicyLink, // "Privacy Policy"
  PRIVACY_POLICY_TITLE: enCommon.privacyPolicyTitle, // "Privacy Policy"
  PRIVACY_POLICY_CONTENT: enCommon.privacyPolicyContent, // "This application stores..."

  // Settings
  SETTINGS: enCommon.settings, // "Settings"
  SETTINGS_LANGUAGE: enCommon.settingsLanguage, // "Language setting"
  SETTINGS_LANGUAGE_HU: 'Nyelv beállítása', // Hungarian
  SETTINGS_LANGUAGE_DA: 'Sprogindstilling', // Danish
  SETTINGS_THEME: enCommon.settingsTheme, // "Set a theme"
  SETTINGS_CONTACT: enCommon.settingsContact, // "Contact"
  CONTACT_DESCRIPTION: enCommon.contactDescription, // "Do you have a good tip or question? Send me a message!"
  CONTACT_EMAIL: 'majzikbence@icloud.com', // Email address

  // Voting
  SELECT_PLAYER_TO_VOTE: enCommon.selectPlayerToVote, // "Who do you think is the imposter?"
  VOTE_SUBMITTED: enCommon.voteSubmitted, // "You cast your vote!"
  WAITING_FOR_OTHERS_TO_VOTE: enCommon.waitingForOthersToVote, // "Wait for the others to vote."
  VOTING_RESULTS: enCommon.votingResults, // "Voting result"

  // Game end
  CREW_WINS: enCommon.crewWins, // "The crew wins!"
  IMPOSTOR_WINS: enCommon.impostorWins, // "The impostor wins!"
  ROUND_END: enCommon.roundEnd, // "End of round"

  // Info dialog content
  CREATE_GAME_INFO: enCommon.createGameInfo, // "You can start a game on this page. After pressing the Start Game button, enter your in-game name, and a QR code will appear that other players must scan."
  ENTER_NAME_INFO: enCommon.enterNameInfo, // "Enter your in-game name, which others will see when voting."
  START_GAME_INFO: enCommon.startGameInfo, // "To connect, players must scan the QR code that appears."
} as const

/**
 * DYNAMIC TEXTS - Dinamikus szövegek (interpoláció szükséges)
 *
 * Ezek a függvények dinamikus szövegeket generálnak,
 * pl. játékosok számával, nevekkel, stb.
 */
export const DYNAMIC_TEXTS = {
  /**
   * Játékosok száma szöveg generálása
   * @example numberOfPlayers(3) → "Number of players: 3"
   */
  numberOfPlayers: (count: number) =>
    `${TEXTS.NUMBER_OF_PLAYERS_LABEL} ${count}`,

  /**
   * Impostor eliminált szöveg generálása
   * @example impostorEliminated("John") → "John was the imposter. Nice work!"
   */
  impostorEliminated: (name: string) =>
    enCommon.impostorEliminated.replace('{{name}}', name),

  /**
   * Crew member eliminált szöveg generálása
   * @example crewMemberEliminated("John") → "John was not the imposter."
   */
  crewMemberEliminated: (name: string) =>
    enCommon.crewMemberEliminated.replace('{{name}}', name),
} as const

/**
 * REGEX PATTERNS - Regex minták a szövegek kereséséhez
 *
 * Ezeket használjuk a Playwright locator-okhoz,
 * amikor a szöveg dinamikus vagy case-insensitive keresés kell.
 */
export const REGEX_PATTERNS = {
  GAME_TITLE: new RegExp(TEXTS.GAME_TITLE, 'i'),
  CREATE_GAME: /create.*game/i,
  START_GAME: /start.*game/i,
  GAME_ID: /game id:/i,
  NUMBER_OF_PLAYERS: (count: number) =>
    new RegExp(`number of players:\\s*${count}`, 'i'),
  MIN_PLAYERS: /you need at least 3 players/i,
  WAIT_FOR_ORGANIZER: /wait for the organizer/i,
  WELCOME: /welcome/i,
  PRIVACY_POLICY: /privacy policy/i,
  LETS_START: /let's start/i,
  // Settings
  SETTINGS: /settings/i,
  SETTINGS_LANGUAGE_EN: /language setting/i,
  SETTINGS_LANGUAGE_HU: /nyelv beállítása/i,
  SETTINGS_LANGUAGE_DA: /sprogindstilling/i,
  SETTINGS_THEME: /set a theme/i,
  SETTINGS_CONTACT: /contact/i,
  CONTACT_DESCRIPTION: /do you have a good tip or question/i,
  // Voting & Results
  SELECT_PLAYER_TO_VOTE: /who do you think is the imposter/i,
  VOTE_SUBMITTED: /you cast your vote/i,
  WAITING_FOR_OTHERS_TO_VOTE: /wait for the others to vote/i,
  VOTING_RESULTS: /voting result/i,
  CREW_WINS: /the crew wins/i,
  IMPOSTOR_WINS: /the impostor wins/i,
  TIE: /it's a tie/i,
  VOTE: /vote/i,
  CONTINUE: /continue/i,
  ROUND_END: /end of round/i,
  // Exit confirmation
  CONFIRM_EXIT_QUESTION: /are you sure you want to exit/i,
  EXIT: /exit/i,
  // Impostor left
  IMPOSTOR_LEFT_TITLE: /the round is over/i,
  IMPOSTOR_LEFT_MESSAGE: /the imposter has left the game/i,
  // Join game
  JOIN_GAME: /join.*game/i,
  // Error messages
  NAME_TAKEN: /such a name already exists/i,
  INVALID_GAME_CODE: /invalid game code/i,
  GAME_NOT_FOUND: /such a code is not found/i,
  GAME_ALREADY_STARTED: /this game has already started/i,
  GAME_CODE: /game code/i,
  // Info content
  CREATE_GAME_INFO: /you can start a game on this page.*qr code will appear/i,
  ENTER_NAME_INFO:
    /enter your in-game name.*which others will see when voting/i,
  START_GAME_INFO: /to connect.*players must scan the qr code/i,
  INFO: /info/i,
} as const
