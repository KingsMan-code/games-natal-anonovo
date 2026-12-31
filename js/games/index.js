import desenho from './desenho.js?v=20261231192252';
import cartas from './cartas.js?v=20261231192252';
import tabuleiro from './tabuleiro.js?v=20261231192252';
import palavras from './palavras.js?v=20261231192252';
import festa from './festa.js?v=20261231192252';
// REV: aprovados pela turma (ganham a estrela). SHOW: o que aparece no site; os outros continuam no código, é só acrescentar o id.
export const REV = ['imagem', 'mimica', 'telefone', 'ludo', 'velha', 'xadrez', 'damas', 'um', 'domino', 'forca', 'memoria', 'codigo', 'impostor', 'stop', 'provavel', 'quemsou'];
export const SHOW = [...REV];
export const LIST = [...desenho, ...cartas, ...tabuleiro, ...palavras, ...festa];
export const GAMES = Object.fromEntries(LIST.map(g => [g.id, g]));
