import desenho from './desenho.js?v=20261231191752';
import cartas from './cartas.js?v=20261231191752';
import tabuleiro from './tabuleiro.js?v=20261231191752';
import palavras from './palavras.js?v=20261231191752';
import festa from './festa.js?v=20261231191752';
// Só estes aparecem no site (aprovados pela turma). Os outros continuam no código: para trazer um de volta, acrescente o id aqui.
export const REV = ['imagem', 'mimica', 'telefone', 'ludo', 'velha', 'xadrez', 'damas', 'um', 'domino', 'forca', 'memoria', 'codigo', 'impostor', 'stop', 'provavel'];
export const LIST = [...desenho, ...cartas, ...tabuleiro, ...palavras, ...festa];
export const GAMES = Object.fromEntries(LIST.map(g => [g.id, g]));
