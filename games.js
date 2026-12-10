// De vijf spellen. "ready: false" = nog niet gebouwd (slaapt op het startscherm).
export const GAMES = [
  { id: 'pinata', family: ['oma', 'opa'], ready: true, load: () => import('./pinata.js') },
  { id: 'fiets', family: ['mama', 'papa'], ready: false },
  { id: 'ski', family: ['moeke', 'vake'], ready: false },
  { id: 'eend', family: ['witse'], ready: false },
  { id: 'sprookje', family: ['neni'], ready: false },
];
export const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g]));
