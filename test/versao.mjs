// Rode antes de publicar: carimba uma versão nova em todos os arquivos, para nenhum navegador misturar código antigo.
import fs from 'node:fs'; import path from 'node:path';
const v = process.argv[2] || new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
for (const f of files('js')) { const a = fs.readFileSync(f, 'utf8'), b = a.replace(/(\bfrom '\.[^'?]+\.js)(\?v=\w+)?'/g, `$1?v=${v}'`).replace(/const VERSION = '\w*'/, `const VERSION = '${v}'`); if (a !== b) fs.writeFileSync(f, b); }
fs.writeFileSync('index.html', fs.readFileSync('index.html', 'utf8').replace(/(css\/style\.css|js\/app\.js)(\?v=\w+)?"/g, `$1?v=${v}"`));
fs.writeFileSync('versao.json', JSON.stringify({ v }) + '\n'); console.log('versão', v);
