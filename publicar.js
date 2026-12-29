// Publica a versão do package.json (depois de "npm run dist" e "npm run apk"): a release com os dois
// arquivos e seus SHA-256, e o latest.json, a cópia que o app lê e usa para conferir o que baixou.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const local = path.join(require('os').homedir(), 'Tools/gh/bin/gh.exe');
const gh = process.env.GH || (fs.existsSync(local) ? local : 'gh'), repo = 'Gustav4k/PokeTV';
const rodar = (...args) => execFileSync(gh, args, { encoding: 'utf8' });
const tag = 'v' + require('./package.json').version, notas = fs.readFileSync('NOVIDADES.md', 'utf8');
const arquivos = ['dist/PokeTV-Setup.exe', 'PokeTV.apk'];
const sha256 = Object.fromEntries(arquivos.map(a => [path.basename(a), crypto.createHash('sha256').update(fs.readFileSync(a)).digest('hex')]));

const somas = Object.entries(sha256).map(([nome, soma]) => `${soma}  ${nome}`).join('\n');
const pagina = path.join(require('os').tmpdir(), 'poketv-notas.md');
fs.writeFileSync(pagina, `${notas}\n## Conferir o download (SHA-256)\n\n\`\`\`\n${somas}\n\`\`\`\n`);
console.log(rodar('release', 'create', tag, ...arquivos, '--repo', repo, '--title', 'PokeTV ' + tag.slice(1), '--notes-file', pagina).trim());

// só depois dos arquivos no ar, para ninguém ser avisado do que ainda não dá para baixar
const caminho = `repos/${repo}/contents/latest.json`;
let sha;
try { sha = rodar('api', caminho, '-q', '.sha').trim(); } catch { /* primeira vez: ainda não existe */ }
const mensagem = ['latest.json ' + tag, process.env.ASSINATURA].filter(Boolean).join('\n\n');
// o commit sai com o e-mail privado do GitHub, para o e-mail da conta não ficar público
// (no GitHub Actions o commit já sai como o robô do GitHub)
let quem = [];
if (!process.env.GITHUB_ACTIONS) {
  const eu = JSON.parse(rodar('api', 'user')), email = `${eu.id}+${eu.login}@users.noreply.github.com`;
  quem = ['author', 'committer'].flatMap(p => ['-f', `${p}[name]=${eu.login}`, '-f', `${p}[email]=${email}`]);
}
rodar('api', '-X', 'PUT', caminho, ...quem, '-f', 'message=' + mensagem,
  '-f', 'content=' + Buffer.from(JSON.stringify({ tag_name: tag, body: notas, sha256 })).toString('base64'), ...(sha ? ['-f', 'sha=' + sha] : []));
console.log('latest.json atualizado para ' + tag);
