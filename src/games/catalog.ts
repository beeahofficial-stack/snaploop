export const GAMES = [
 {id:'chess',name:'Chess',emoji:'♟️',category:'Strategy'}, {id:'snake',name:'Snake',emoji:'🐍',category:'Arcade'},
 {id:'2048',name:'2048',emoji:'🔢',category:'Puzzle'}, {id:'wordle',name:'Daily Word Puzzle',emoji:'📝',category:'Puzzle'},
 {id:'sudoku',name:'Sudoku',emoji:'🧩',category:'Puzzle'}, {id:'flappy',name:'Flappy Bird',emoji:'🐦',category:'Arcade'},
 {id:'memory',name:'Memory Match',emoji:'🍓',category:'Puzzle'}, {id:'tic-tac-toe',name:'Tic-Tac-Toe',emoji:'❎',category:'Strategy'},
 {id:'breaker',name:'Brick Breaker',emoji:'🧱',category:'Arcade'}, {id:'trivia',name:'Trivia Blitz',emoji:'💡',category:'Quick play'},
 {id:'bubble',name:'Bubble Pop',emoji:'🫧',category:'Quick play'}, {id:'color',name:'Color Switch',emoji:'🎨',category:'Quick play'},
 {id:'stack',name:'Stack Tower',emoji:'🏗️',category:'Arcade'}, {id:'reaction',name:'Reaction Tap',emoji:'⚡',category:'Quick play'},
 {id:'simon',name:'Simon Says',emoji:'🎵',category:'Puzzle'}, {id:'maze',name:'Pac-Maze',emoji:'👻',category:'Arcade'},
 {id:'doodle',name:'Doodle Jump',emoji:'🦘',category:'Arcade'}, {id:'mines',name:'Minesweeper',emoji:'💣',category:'Puzzle'},
 {id:'hangman',name:'Hangman',emoji:'🔤',category:'Puzzle'}, {id:'sliding',name:'Sliding Puzzle',emoji:'🟩',category:'Puzzle'},
 {id:'mole',name:'Whack-a-Mole',emoji:'🐹',category:'Quick play'}, {id:'rhythm',name:'Rhythm Tap',emoji:'🥁',category:'Arcade'},
 {id:'crossy',name:'Crossy Hop',emoji:'🐔',category:'Arcade'}, {id:'connect',name:'Connect Four',emoji:'🔴',category:'Strategy'},
 {id:'math',name:'Math Sprint',emoji:'➕',category:'Quick play'},
] as const;
export type GameId=typeof GAMES[number]['id'];
export const CATEGORIES=['All','Arcade','Puzzle','Strategy','Quick play'] as const;
