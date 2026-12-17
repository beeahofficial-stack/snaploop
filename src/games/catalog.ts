export type GameCategory = 'Arcade' | 'Puzzle' | 'Strategy' | 'Quick play';
export type GameDef = { id: string; name: string; emoji: string; category: GameCategory; tag?: 'new' | 'hot' };

// Game ids are stored with saved scores, so keep an id when you rename a game.
// Names must be our own: never use another company's game title.
export const GAMES = [
  { id: 'dash', name: 'Loop Dash', emoji: '🏃', category: 'Arcade', tag: 'new' },
  { id: 'pins', name: 'Pin Spin', emoji: '🎯', category: 'Arcade', tag: 'new' },
  { id: 'pump', name: 'Pump It', emoji: '🎈', category: 'Quick play', tag: 'new' },
  { id: 'hilo', name: 'Hi-Lo Streak', emoji: '🃏', category: 'Quick play', tag: 'new' },
  { id: 'tiles', name: 'Tile Rush', emoji: '🎹', category: 'Quick play', tag: 'new' },
  { id: 'catch', name: 'Star Catch', emoji: '⭐', category: 'Arcade', tag: 'new' },
  { id: 'chess', name: 'Chess', emoji: '♟️', category: 'Strategy' },
  { id: 'snake', name: 'Snake', emoji: '🐍', category: 'Arcade', tag: 'hot' },
  { id: '2048', name: 'Merge Tiles', emoji: '🔢', category: 'Puzzle', tag: 'hot' },
  { id: 'wordle', name: 'Daily Word Puzzle', emoji: '📝', category: 'Puzzle' },
  { id: 'sudoku', name: 'Sudoku', emoji: '🧩', category: 'Puzzle' },
  { id: 'flappy', name: 'Sky Hopper', emoji: '🪽', category: 'Arcade', tag: 'hot' },
  { id: 'memory', name: 'Memory Match', emoji: '🍓', category: 'Puzzle' },
  { id: 'tic-tac-toe', name: 'Tic-Tac-Toe', emoji: '❎', category: 'Strategy' },
  { id: 'breaker', name: 'Brick Breaker', emoji: '🧱', category: 'Arcade' },
  { id: 'trivia', name: 'Trivia Blitz', emoji: '💡', category: 'Quick play' },
  { id: 'bubble', name: 'Bubble Pop', emoji: '🫧', category: 'Quick play' },
  { id: 'color', name: 'Color Clash', emoji: '🎨', category: 'Quick play' },
  { id: 'stack', name: 'Stack Tower', emoji: '🏗️', category: 'Arcade' },
  { id: 'reaction', name: 'Reaction Tap', emoji: '⚡', category: 'Quick play' },
  { id: 'simon', name: 'Echo Pads', emoji: '🎵', category: 'Puzzle' },
  { id: 'maze', name: 'Ghost Maze', emoji: '👻', category: 'Arcade' },
  { id: 'doodle', name: 'Cloud Jumper', emoji: '🦘', category: 'Arcade' },
  { id: 'mines', name: 'Mine Sweep', emoji: '💣', category: 'Puzzle' },
  { id: 'hangman', name: 'Word Guess', emoji: '🔤', category: 'Puzzle' },
  { id: 'sliding', name: 'Sliding Puzzle', emoji: '🟩', category: 'Puzzle' },
  { id: 'mole', name: 'Mole Bop', emoji: '🐹', category: 'Quick play' },
  { id: 'rhythm', name: 'Rhythm Tap', emoji: '🥁', category: 'Arcade' },
  { id: 'crossy', name: 'Road Hopper', emoji: '🐔', category: 'Arcade' },
  { id: 'connect', name: 'Four in a Row', emoji: '🔴', category: 'Strategy' },
  { id: 'math', name: 'Math Sprint', emoji: '➕', category: 'Quick play' },
] as const satisfies readonly GameDef[];
export type GameId = (typeof GAMES)[number]['id'];
export const ALL_GAMES: readonly GameDef[] = GAMES;
export const CATEGORIES = ['All', 'Arcade', 'Puzzle', 'Strategy', 'Quick play'] as const;
export const ARCADE_IDS: readonly string[] = ['snake', 'flappy', 'breaker', 'stack', 'maze', 'doodle', 'rhythm', 'crossy', 'dash', 'pins', 'catch'];
export const QUICK_IDS: readonly string[] = ['trivia', 'bubble', 'color', 'reaction', 'mole', 'math'];
export const HOOK_IDS: readonly string[] = ['pump', 'hilo', 'tiles'];
