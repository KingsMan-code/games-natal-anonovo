import desenho from './desenho.js?v=20261231180204';
import cartas from './cartas.js?v=20261231180204';
import tabuleiro from './tabuleiro.js?v=20261231180204';
import palavras from './palavras.js?v=20261231180204';
import festa from './festa.js?v=20261231180204';
export const LIST = [...desenho, ...cartas, ...tabuleiro, ...palavras, ...festa];
export const GAMES = Object.fromEntries(LIST.map(g => [g.id, g]));
