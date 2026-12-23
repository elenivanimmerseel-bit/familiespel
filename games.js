// De zes spellen. "ready: false" = nog niet gebouwd (slaapt op het startscherm).
export const GAMES = [
  { id: 'pinata', family: ['oma', 'opa'], ready: true, load: () => import('./pinata.js') },
  { id: 'fiets', family: ['mama', 'papa'], ready: true, load: () => import('./fiets.js') },
  { id: 'ski', family: ['moeke', 'vake'], ready: true, load: () => import('./ski.js') },
  { id: 'eend', family: ['witse'], ready: true, load: () => import('./eend.js') },
  { id: 'sprookje', family: ['neni'], ready: true, load: () => import('./kasteel/tv.js') },
  { id: 'zee', family: ['bompa'], ready: true, load: () => import('./zee.js') },
];
// Zo heten ze voor de kinderen. Wie hier niet staat, heet zoals zijn id, met een hoofdletter.
const NAAM = { witse: 'Nonkel Witse', neni: 'Tante Neni' };
// Van wie is het spel? "Moeke en Vake", voor op de naambordjes en om voor te lezen.
export const wiens = (id) => GAME[id].family.map((c) => NAAM[c] || c[0].toUpperCase() + c.slice(1)).join(' en ');
export const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g]));
