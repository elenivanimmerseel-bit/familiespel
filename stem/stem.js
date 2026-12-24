// Speelt een gesproken zin uit tekst.js af. Ontbreekt de opname, dan blijft het stil: geen computerstem.
import { ZINNEN } from './tekst.js';

const banden = {};
let speelt = null;

export function haalZin(code) {
  if (!(code in ZINNEN)) return null;
  if (!banden[code]) {
    banden[code] = new Audio(new URL(`${code}.mp3`, import.meta.url).href);
    banden[code].preload = 'auto';
  }
  return banden[code];
}
export function stopZin() {
  if (speelt) speelt.pause();
  speelt = null;
}
export function zegZin(code) {
  stopZin();
  const a = haalZin(code);
  if (!a) return;
  speelt = a;
  try { a.currentTime = 0; } catch (e) { /* nog niet geladen */ }
  a.play().catch(() => {}); // zonder stem gaat het spel gewoon door
}
