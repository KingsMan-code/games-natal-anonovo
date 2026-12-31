import desenho from './desenho.js';
import cartas from './cartas.js';
import tabuleiro from './tabuleiro.js';
import palavras from './palavras.js';
import festa from './festa.js';
export const LIST = [...desenho, ...cartas, ...tabuleiro, ...palavras, ...festa];
export const GAMES = Object.fromEntries(LIST.map(g => [g.id, g]));
