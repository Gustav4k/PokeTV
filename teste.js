// Confere o catálogo: nada faltando, e todo link aponta só para serviço oficial.
// "node teste.js --online" também confere, vídeo a vídeo, se é de canal oficial e se pode ser incorporado.
const assert = require('assert');
const C = require('./catalogo.js');

const OFICIAIS = ['www.netflix.com', 'app.primevideo.com', 'www.primevideo.com', 'globoplay.globo.com', 'tv.apple.com', 'play.hbomax.com', 'www.youtube.com', 'pluto.tv', 'mais.sbt.com.br'];
assert.strictEqual(C.series.length, 28, '25 temporadas da série com Ash + 3 de Horizontes');
assert.strictEqual(C.filmes.length, 25, '23 filmes animados (o 14º em duas versões) + Detetive Pikachu');
assert.strictEqual(new Set(C.filmes.map(f => f.num)).size, 24, 'numeração dos filmes');
assert.strictEqual(C.filmes[23].num, 'Filme 23');
for (const s of C.series.slice(0, 11)) assert(s.videos?.length >= 40, 'temporada incompleta: ' + s.nome);
const itens = [...C.series, ...C.filmes, ...C.especiais];
for (const x of itens) {
  assert(x.nome, 'item sem nome');
  for (const [nome, url] of x.onde) assert(nome && OFICIAIS.includes(new URL(url).host), 'link fora da lista oficial: ' + url);
}
const videos = itens.flatMap(x => x.videos || []);
for (const [id, titulo] of videos) assert(/^[\w-]{11}$/.test(id) && titulo, 'vídeo inválido: ' + id);
assert.strictEqual(new Set(videos.map(v => v[0])).size, videos.length, 'vídeo repetido');
console.log(`ok: ${C.series.length} temporadas, ${C.filmes.length} filmes, ${C.especiais.length} especiais, ${videos.length} vídeos no app`);

const fonte = f => require('fs').readFileSync(__dirname + '/' + f, 'utf8');

// o script que roda no player do YouTube faz só o que o SECURITY.md promete
{
  const codigo = fonte('audio-pt.js');
  assert(!/fetch|XMLHttpRequest|cookie|Storage|sendBeacon|WebSocket|indexedDB|\.click\(/.test(codigo), 'o script do player passou a fazer mais do que o documentado');
  const rodar = pathname => {
    const ouvintes = {}, enviado = [], trocas = [];
    const faixa = id => ({ getLanguageInfo: () => ({ id }) });
    const player = { estado: 1, anuncio: false, audio: faixa('en-US.4'), getVideoData: () => ({ video_id: 'abc' }), getPlayerState: () => player.estado,
      classList: { contains: () => player.anuncio }, getCurrentTime: () => 65.9, getDuration: () => 1300,
      getAudioTrack: () => player.audio, getAvailableAudioTracks: () => [faixa('en-US.4'), faixa('pt-BR.3')],
      setAudioTrack: t => { trocas.push(t.getLanguageInfo().id); player.audio = t; } };
    require('vm').runInNewContext(codigo, { location: { pathname }, parent: { postMessage: m => enviado.push(m.poketv) }, Date,
      document: { getElementById: () => player, addEventListener: (tipo, f) => (ouvintes[tipo] ||= []).push(f) } });
    const tocar = (segundo = 10) => ouvintes.timeupdate?.forEach(f => f({ target: { currentTime: segundo } }));
    return { ouvintes, enviado, trocas, player, tocar };
  };
  assert.strictEqual(Object.keys(rodar('/watch').ouvintes).length, 0, 'fora do player incorporado não deve fazer nada');
  const p = rodar('/embed/abc');
  p.player.anuncio = true; p.tocar(1);
  assert.strictEqual(p.enviado.length, 0, 'informou posição durante anúncio');
  p.player.anuncio = false; p.player.estado = 2;
  p.tocar(1);
  assert.strictEqual(p.enviado.length, 0, 'informou posição com o vídeo parado');
  p.player.estado = 1; p.tocar(10);
  assert.strictEqual(JSON.stringify(p.enviado), '[["abc",65,1300]]');
  assert.strictEqual(p.trocas.join(), 'pt-BR.3');
  p.player.audio = { getLanguageInfo: () => ({ id: 'en-US.4' }) }; // a pessoa troca na engrenagem
  p.tocar(20);
  assert.strictEqual(p.trocas.length, 1, 'não deveria forçar o português de novo');
  p.ouvintes.pause.forEach(f => f({}));
  assert.strictEqual(p.enviado.at(-1), 'pausa');
  console.log('ok: script do player');
}

// sincronização: "aparelhos" rodando o script da página contra um GitHub de mentira
(async () => {
  const script = require('fs').readFileSync(__dirname + '/index.html', 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
  // conta "a" e conta "b" (a chave é 'ghp_a' ou 'ghp_b'), cada uma com o seu gist
  const gists = {}, pedidos = [];
  let relogio = 1000000, falha = null; // falha(método) devolve a resposta de erro, ou null
  const resposta = (status, cab = {}, message = '') => ({ ok: false, status, headers: { get: h => cab[h] ?? null }, json: async () => ({ message }) });
  const github = async (url, op = {}) => {
    const conta = op.headers.Authorization.slice(-1), metodo = op.method || 'GET';
    pedidos.push(metodo);
    const erro = falha?.(metodo);
    if (erro === 'rede') throw new TypeError('Failed to fetch');
    if (erro) return erro;
    if (op.body) gists[conta] = { id: 'g' + conta, created_at: '', owner: { login: conta }, files: JSON.parse(op.body).files };
    return { ok: true, json: async () => url.includes('/gists?') ? (gists[conta] ? [gists[conta]] : []) : gists[conta] };
  };
  const cofre = { cifrar: async t => 'cifrado:' + Buffer.from(t).toString('base64'), decifrar: async c => Buffer.from(c.slice(8), 'base64').toString() };
  const aparelho = (guardado = {}, comCofre = true) => {
    const el = { value: '', addEventListener() {}, toggleAttribute() {}, focus() {} };
    const ctx = {
      CATALOGO: C, location: { hash: '' }, scrollTo() {}, addEventListener() {}, setTimeout: () => 1, setInterval: () => 1, fetch: github,
      Date: class extends Date { static now() { return ++relogio; } }, navigator: { userAgent: 'teste' },
      document: { querySelector: s => ['#continuar', '#estado'].includes(s) ? null : el, querySelectorAll: () => [] },
      localStorage: { getItem: k => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = v; }, removeItem: k => delete guardado[k] },
    };
    ctx.window = ctx;
    if (comCofre) ctx.cofre = cofre;
    require('vm').runInNewContext(script + ';this.app = { anota, conectar, sincronizar, marcar, jaViu, continuar, P, registrar, relatorio, botaoSync, filtrados: (f, tipo) => { filtro = f; return filtrados(tipo); }, situacao: () => situacao }', ctx);
    return { ...ctx.app, guardado };
  };
  const celular = aparelho(), pc = aparelho(), onde = a => a.P.v.video?.[0];
  await celular.conectar('ghp_a');
  celular.anota('video', 300, 1300);
  await celular.sincronizar();
  await pc.conectar('ghp_a');
  await pc.sincronizar();
  assert.strictEqual(onde(pc), 300, 'o PC não recebeu o que o celular gravou');
  pc.anota('video', 600, 1300);
  await pc.sincronizar();
  await celular.sincronizar();
  assert.strictEqual(onde(celular), 600, 'o celular não recebeu o que o PC gravou');

  // a chave nunca fica em texto puro no aparelho
  assert(!JSON.stringify(pc.guardado).includes('ghp_a'), 'chave em texto puro');
  const reaberto = aparelho(pc.guardado);
  pc.anota('video', 650, 1300);
  await pc.sincronizar();
  await reaberto.sincronizar();
  assert.strictEqual(onde(reaberto), 650, 'ao reabrir, a chave cifrada deveria continuar valendo');
  // a 1.6.3 guardava em texto puro: ao abrir, cifra sem pedir a chave de novo
  const antigo = aparelho({ 'poketv-github': JSON.stringify({ token: 'ghp_a', gist: 'ga', login: 'a' }) });
  await antigo.sincronizar();
  assert.strictEqual(onde(antigo), 650, 'a conta da versão antiga se perdeu');
  assert(!antigo.guardado['poketv-github'].includes('ghp_a'), 'a chave antiga continuou em texto puro');
  // sem cofre a chave não vai para o disco
  const semCofre = aparelho({}, false);
  await semCofre.conectar('ghp_a');
  assert(!JSON.stringify(semCofre.guardado).includes('ghp_a'));

  // limites do GitHub: 403 com contador zerado, 429 com Retry-After e limite secundário sem prazo.
  // Em todos: mensagem de pausa, nenhum pedido durante a pausa, nada se perde, e depois retoma
  const limites = [
    ['403 zerado', () => resposta(403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.ceil(relogio / 1000) + 600) }), 700000],
    ['429 Retry-After', () => resposta(429, { 'retry-after': '120' }), 121000],
    ['secundário', () => resposta(403, {}, 'You have exceeded a secondary rate limit.'), 61000],
  ];
  let ponto = 700;
  for (const [nome, erro, passa] of limites) {
    falha = m => m === 'PATCH' ? erro() : null;
    pc.anota('video', ++ponto, 1300);
    await pc.sincronizar();
    assert(/pediu uma pausa/.test(pc.situacao()) && !/permissão/.test(pc.situacao()), nome + ': ' + pc.situacao());
    falha = null;
    pedidos.length = 0;
    await pc.sincronizar();
    assert(!pedidos.includes('PATCH'), nome + ': gravou durante a pausa');
    assert.strictEqual(onde(pc), ponto, nome + ': perdeu o ponto');
    relogio += passa;
    await pc.sincronizar();
    await celular.sincronizar();
    assert.strictEqual(onde(celular), ponto, nome + ': não retomou');
  }
  // um 403 de permissão não é limite
  falha = () => resposta(403, { 'x-ratelimit-remaining': '4999' }, 'Resource not accessible');
  await pc.sincronizar();
  assert(/permissão/.test(pc.situacao()), pc.situacao());

  // sem internet, e conexão que cai no meio (leu, não gravou): o ponto fica e vai na próxima
  for (const cai of [() => 'rede', m => m === 'PATCH' ? 'rede' : null]) {
    falha = cai;
    pc.anota('video', ++ponto, 1300);
    await pc.sincronizar();
    assert(/sem internet/.test(pc.situacao()), pc.situacao());
    falha = null;
    await pc.sincronizar();
    await celular.sincronizar();
    assert.strictEqual(onde(celular), ponto, 'depois de cair a internet, não enviou');
  }

  // conflito: os dois mudam sem se falar; o mais recente vence e um episódio não apaga o outro
  pc.anota('video', 900, 1300);
  celular.anota('video', 950, 1300);
  pc.anota('outro', 111, 1300);
  await celular.sincronizar();
  await pc.sincronizar();
  await celular.sincronizar();
  assert.strictEqual(onde(pc), 950);
  assert.strictEqual(celular.P.v.outro[0], 111);

  // trocar de conta: o progresso do aparelho fica e passa a ir para a conta nova
  await pc.botaoSync('sair').catch(() => {});
  assert(!pc.guardado['poketv-github'], 'desconectar deveria apagar a chave');
  await pc.conectar('ghp_b');
  assert.strictEqual(JSON.parse(gists.b.files['poketv-progresso.json'].content).v.video[0], 950);

  // o relatório de problema não leva a chave
  pc.registrar('teste', 'erro com ghp_abc123 e github_pat_11AA_bb no meio');
  assert(!/ghp_abc|github_pat_11/.test(pc.relatorio()) && pc.relatorio().includes('***'), pc.relatorio());

  // filtros do catálogo
  const conta = (f, tipo) => pc.filtrados(f, tipo).match(/class="card"/g)?.length || 0;
  for (const tipo of ['s', 'e']) assert.strictEqual(conta('app', tipo) + conta('fora', tipo), conta('', tipo), 'filtro de disponibilidade');
  assert(conta('pt', 's') >= 13 && conta('pt', 's') < conta('', 's'), 'filtro em português');
  assert(!pc.filtrados('pt', 'e').includes('POKÉTOON'), 'POKÉTOON é em inglês');

  // marcar à mão: sincroniza, desmarca, e não muda o que está em "Continuar assistindo"
  const eps = C.series[0].videos.map(v => v[0]), qual = a => +(a.continuar().match(/href="#s\/0\/(\d+)"/)?.[1] ?? -1);
  falha = null;
  const tv = aparelho(), tablet = aparelho();
  await tv.conectar('ghp_t');
  await tablet.conectar('ghp_t');
  tv.anota(eps[2], 300, 1300);
  tv.marcar(eps[0]);
  assert.strictEqual(qual(tv), 2, 'marcar um episódio antigo mudou o "Continuar assistindo"');
  tv.marcar(eps[3]);
  tv.marcar(eps[2]);
  assert.strictEqual(qual(tv), 4, 'deveria pular os já vistos');
  await tv.sincronizar();
  await tablet.sincronizar();
  assert(tablet.jaViu(eps[0]) && tablet.jaViu(eps[2]) && tablet.jaViu(eps[3]), 'as marcas não chegaram ao outro aparelho');
  tablet.marcar(eps[0]);
  await tablet.sincronizar();
  await tv.sincronizar();
  assert(!tv.jaViu(eps[0]), 'desmarcar não chegou ao outro aparelho');
  tv.marcar(eps[2]);
  assert.strictEqual(qual(tv), 2, 'desmarcar o último tocado deve voltar a ele');

  console.log('ok: sincronização entre dois aparelhos');
})().catch(e => { console.error(e); process.exitCode = 1; });

// aviso de versão nova: aparece, "depois" cala até fechar o app, e o botão continua lá
(async () => {
  const pagina = require('fs').readFileSync(__dirname + '/index.html', 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
  const versao = require('./package.json').version;
  assert(pagina.includes(`const VERSAO = '${versao}'`), 'VERSAO da página diferente da do package.json');
  const guardado = {};
  const abrir = async (tag, recusa = () => false, assistindo = false) => {
    const els = {};
    const el = s => els[s] ||= { value: '', hidden: s === '#atualizar', ouve: {}, addEventListener(t, f) { this.ouve[t] = f; }, toggleAttribute() {},
      showModal() { this.open = true; this.vezes = (this.vezes || 0) + 1; }, close() { this.open = false; this.ouve.close(); } };
    const ctx = {
      CATALOGO: C, location: { hash: '' }, scrollTo() {}, addEventListener() {}, setTimeout: () => 1, setInterval: () => 1,
      navigator: { userAgent: 'teste' }, fetch: async url => ({ ok: !recusa(url), json: async () => ({ tag_name: tag, body: '- Uma <novidade>\n\n- **Outra**' }) }),
      document: { querySelector: s => s === '#continuar' || (s === '#tela iframe' && !assistindo) ? null : el(s), querySelectorAll: () => [] },
      localStorage: { getItem: k => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = v; }, removeItem: k => delete guardado[k] },
    };
    ctx.window = ctx;
    require('vm').runInNewContext(pagina + ';this.depois = depois; this.denovo = () => { olhouEm = 0; return procurarVersao(); }', ctx);
    await new Promise(r => setImmediate(r));
    return { el, depois: ctx.depois, denovo: ctx.denovo };
  };
  for (const tag of ['v' + versao, 'v0.9.9', 'qualquer-coisa']) {
    const p = await abrir(tag);
    assert(!p.el('#aviso').open && p.el('#atualizar').hidden, 'avisou sem versão nova: ' + tag);
  }
  let p = await abrir('v1.10.0');
  assert(p.el('#aviso').open && !p.el('#atualizar').hidden, 'não avisou da versão nova');
  assert.strictEqual(p.el('#aviso-notas').innerHTML, '<li>Uma &#60;novidade&#62;</li><li>Outra</li>');
  assert.strictEqual(p.depois(), true);
  assert.strictEqual(p.depois(), false);
  await p.denovo();
  assert(!p.el('#aviso').open && !p.el('#atualizar').hidden, '"depois" deve calar o aviso e manter o botão');
  p.el('#atualizar').ouve.click();
  assert(p.el('#aviso').open, 'o botão não reabre o aviso');
  assert((await abrir('v1.10.0')).el('#aviso').open, 'ao abrir o app de novo, o aviso deve voltar');
  p = await abrir('v1.10.0', undefined, true);
  assert(!p.el('#aviso').open && !p.el('#atualizar').hidden, 'no meio de um vídeo, só o botão');
  const semCopia = url => url.startsWith('https://raw.');
  assert((await abrir('v1.12.0', semCopia)).el('#aviso').open, 'sem o latest.json, deveria perguntar à API');
  assert((await abrir('v1.12.0', url => url.startsWith('https://api.'))).el('#aviso').open, 'com a API recusando, o latest.json basta');
  assert(!(await abrir('v1.13.0', () => true)).el('#aviso').open, 'avisou sem resposta nenhuma');
  assert(require('fs').readFileSync(__dirname + '/index.html', 'utf8').includes('connect-src https://api.github.com https://raw.githubusercontent.com'), 'o CSP bloquearia o latest.json');
  console.log('ok: aviso de atualização');
})().catch(e => { console.error(e); process.exitCode = 1; });

if (process.argv.includes('--online')) (async () => {
  const canais = new Set(['Pokémon TV', 'The Official Pokémon YouTube channel', 'O Canal Oficial da Pokémon em Português', 'PokemonOficialES']), ruins = [], fila = [...videos];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let v; (v = fila.pop());) {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${v[0]}`);
      const autor = r.ok ? (await r.json()).author_name : 'HTTP ' + r.status;
      if (!canais.has(autor.normalize())) ruins.push([v[0], autor, v[1]]);
    }
  }));
  assert.strictEqual(ruins.length, 0, 'vídeos com problema:\n' + ruins.join('\n'));
  console.log('ok: todos os vídeos são de canal oficial e podem ser incorporados');
})();
