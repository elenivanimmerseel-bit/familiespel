// De zes spellen. "ready: false" = nog niet gebouwd (slaapt op het startscherm).
export const GAMES = [
  { id: 'pinata', family: ['oma', 'opa'], ready: true, load: () => import('./pinata.js') },
  { id: 'fiets', family: ['mama', 'papa'], ready: true, load: () => import('./fiets.js') },
  { id: 'ski', family: ['moeke', 'vake'], ready: true, load: () => import('./ski.js') },
  { id: 'eend', family: ['witse'], ready: true, load: () => import('./eend.js') },
  { id: 'sprookje', family: ['neni'], ready: true, load: () => import('./sprookje.js') },
  { id: 'zee', family: ['bompa'], ready: true, load: () => import('./zee.js') },
];
export const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g]));
