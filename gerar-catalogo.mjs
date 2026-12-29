// Gera catalogo.js. Episódios grátis vêm das playlists dos canais OFICIAIS de Pokémon no YouTube;
// o "onde assistir" abaixo foi conferido à mão em 07/12/2026 (JustWatch Brasil, Netflix, Prime Video, Globoplay).
// Rode de novo (node gerar-catalogo.mjs) para pegar episódios novos publicados nos canais.
import { writeFileSync } from 'node:fs';

const H = { 'Accept-Language': 'pt-BR,pt;q=0.9', Cookie: 'SOCS=CAI', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36' };
function* walk(o) { if (o && typeof o === 'object') { yield o; for (const v of Object.values(o)) yield* walk(v); } }
const html = async u => (await fetch(u, { headers: H })).text();

async function playlist(id) {
  // às vezes o YouTube devolve uma página sem os dados; esperar e pedir de novo resolve
  let t;
  for (let i = 0; i < 4 && !t?.includes('var ytInitialData'); i++) {
    if (i) await new Promise(r => setTimeout(r, 3000));
    t = await html('https://www.youtube.com/playlist?list=' + id);
  }
  const key = t.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1], clientVersion = t.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1];
  let data = JSON.parse(t.match(/var ytInitialData = (\{.*?\});<\/script>/s)[1]);
  const out = new Map();
  while (data) {
    let continuation = null;
    for (const o of walk(data)) {
      const l = o.lockupViewModel, p = o.playlistVideoRenderer;
      if (l?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') out.set(l.contentId, l.metadata.lockupMetadataViewModel.title.content);
      if (p) out.set(p.videoId, p.title.runs[0].text);
      if (o.continuationCommand?.request === 'CONTINUATION_REQUEST_TYPE_BROWSE') continuation = o.continuationCommand.token;
    }
    data = continuation && await (await fetch('https://www.youtube.com/youtubei/v1/browse?key=' + key, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion, hl: 'pt', gl: 'BR' } }, continuation }),
    })).json();
  }
  if (!out.size) throw new Error('playlist vazia (o YouTube mudou?): ' + id);
  return [...out];
}

// Especiais dos canais em inglês que têm faixa de áudio em português (conferido vídeo a vídeo em 07/12/2026).
// As temporadas 1 a 11 do Pokémon TV têm áudio pt-BR. Vídeo novo fora desta lista aparece como "em inglês".
const COM_PORTUGUES = new Set(['ZOSoQxSHKKE', 'liZuy6ufYMs', 'CIxj6cUMm7M', '3-144RjSRWI', '24jkD5LodAc']);

const semEmoji = s => s.replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/\s+/g, ' ').trim();
const antes = s => semEmoji(s.split('|')[0]);

const netflix = id => ['Netflix', 'https://www.netflix.com/title/' + id];
const prime = gti => ['Prime Video', 'https://app.primevideo.com/detail?gti=amzn1.dv.gti.' + gti];
const primeBusca = q => ['Prime Video', 'https://www.primevideo.com/search/?phrase=' + encodeURIComponent(q)];
const globoplay = ['Globoplay', 'https://globoplay.globo.com/pokemon-a-serie-sol-e-lua/t/FyNkd5knm9/'];
const pluto = slug => ['Pluto TV (grátis)', `https://pluto.tv/br/shows/${slug}/`];
const sbt = ['+SBT (grátis)', 'https://mais.sbt.com.br/serie/141936e0-609e-4d6a-a569-953f9a988e0d'];
const notaSolLua = 'O JustWatch indica que saiu do streaming no Brasil e não consegui confirmar no Globoplay.';
const semJornadas = 'Não encontrei streaming oficial: a série saiu do Prime Video.';

// [saga, nome, playlist oficial, onde mais assistir, nota]
const TEMPORADAS = [
  ['Série original', 'Liga Índigo', 'PLRcHmntfmJ8CnSmj4C284-a1euH518aQa', [netflix(70297439), prime('a471e8c4-e8e6-4a23-81ab-b5149a6247db')]],
  ['Série original', 'Aventuras nas Ilhas Laranja', 'PLRcHmntfmJ8AtnKq7EHNIQBUNTs85bqwS'],
  ['Ouro e Prata', 'A Jornada Johto', 'PLRcHmntfmJ8DB8wgMrUZwf3JGkLM17yeL', [prime('2c101e0d-ea10-44cc-a3d6-9d7ca1af31a3')]],
  ['Ouro e Prata', 'Campeões da Liga Johto', 'PLRcHmntfmJ8A7vV0RYnAu0farLTV_T1i2', [prime('8c2d65f7-e7a4-45d9-ad80-5e4a54976327')]],
  ['Ouro e Prata', 'Master Quest', 'PLRcHmntfmJ8BNWmL3MICuc1Oh5Mxf2qEh'],
  ['Rubi e Safira', 'Advanced', 'PLRcHmntfmJ8AYULKvzhleQPgPRinNDpc0'],
  ['Rubi e Safira', 'Desafio Avançado', 'PLRcHmntfmJ8BWeT4kzalbhx1r43bJv7pI'],
  ['Rubi e Safira', 'Batalha Avançada', 'PLRcHmntfmJ8BdccTC3w86qIBdUjNDfPGV'],
  ['Rubi e Safira', 'Batalha da Fronteira', 'PLRcHmntfmJ8DzeYoWwk7RsAbl2w-sg0zR'],
  ['Diamante e Pérola', 'Diamante e Pérola', 'PLJCkfNkMHldU', [pluto('pokemon-diamond-and-pearl-ptv2')]],
  ['Diamante e Pérola', 'Dimensão de Batalha', 'PLcVo6_-BE45A', [pluto('pokemon-dp-battle-dimension-ptv2')], 'Temporada ainda sendo publicada no canal oficial: use "Tocar playlist do canal" para ver os episódios mais novos.'],
  ['Diamante e Pérola', 'Batalhas Galácticas', null, [pluto('pokemon-dp-galactic-battles-ptv2')]],
  ['Diamante e Pérola', 'Vencedores da Liga Sinnoh', null, [pluto('pokemon-dp-sinnoh-league-victors-ptv2')]],
  ['Preto e Branco', 'Preto e Branco', null, [primeBusca('pokemon preto e branco')]],
  ['Preto e Branco', 'Destinos Rivais', null, [primeBusca('pokemon preto e branco')]],
  ['Preto e Branco', 'Aventuras em Unova', null, [primeBusca('pokemon preto e branco')]],
  ['XY', 'XY', null, [netflix(80088367)]],
  ['XY', 'XY: Desafio em Kalos', null, [netflix(80088367)]],
  ['XY', 'XYZ', null, [netflix(80088367)]],
  ['Sol e Lua', 'Sol e Lua', null, [globoplay], notaSolLua],
  ['Sol e Lua', 'Sol e Lua: Ultra-Aventuras', null, [globoplay], notaSolLua],
  ['Sol e Lua', 'Sol e Lua: Ultralendas', null, [globoplay], notaSolLua],
  ['Jornadas', 'Jornadas', null, [sbt]],
  ['Jornadas', 'Jornadas de Mestre', null, [], semJornadas],
  ['Jornadas', 'Jornadas Supremas', null, [], semJornadas],
];
const HORIZONTES = [
  ['Horizontes', netflix(81696980)],
  ['Horizontes: A Busca por Laqua', netflix(81944585)],
  ['Horizontes: Altas Esperanças', netflix(82077961)],
];

const series = [];
for (const [i, [saga, nome, lista, onde = [], nota]] of TEMPORADAS.entries()) {
  const t = { saga, num: 'T' + (i + 1), nome, onde, nota };
  if (lista) {
    t.lista = lista;
    t.videos = (await playlist(lista)).map(([id, titulo]) => [id, antes(titulo)]);
  }
  series.push(t);
  console.log(t.num, nome, t.videos?.length || '');
}
// o único episódio completo de XY e de Sol e Lua nos canais oficiais (em espanhol e em inglês)
for (const [num, es, en] of [['T17', 'eRXbeo17tSM', 'SeJkcF6gYjA'], ['T20', 'WS6Yt1NEtBA', 'oVm96zTiSl0']])
  Object.assign(series.find(s => s.num === num), { amostra: true, videos: [[es, 'Episódio 1 (em espanhol)'], [en, 'Episódio 1', 1]] });
// episódios 1 e 2 de cada temporada, em português, no canal @PokemonOficialPT
const AMOSTRAS_HZ = [['4peE47ST-mw', 'R--INUiUisY'], ['dcy4Ku-mEwQ', 'hhc_eoDXBcY'], ['qaL9Q6U0xE8', 'eOPnzt2WNkw']];
HORIZONTES.forEach(([nome, onde], i) => series.push({ saga: 'Horizontes (Liko e Roy)', num: 'H' + (i + 1), nome, onde: [onde],
  amostra: true, videos: AMOSTRAS_HZ[i].map((id, n) => [id, 'Episódio ' + (n + 1)]) }));

// especiais grátis nos canais oficiais; vídeo sem áudio em português leva a marca 1
async function especial(nome, itens, titulo = antes, extra = {}) {
  const videos = [];
  for (const [id, t] of itens) videos.push(COM_PORTUGUES.has(id) ? [id, titulo(t)] : [id, titulo(t), 1]);
  console.log(nome, videos.length);
  return { saga: 'Grátis no YouTube oficial', nome, videos, onde: [], ...extra };
}
const depoisDe = sep => s => semEmoji(s.split(sep).pop());
// playlist em português do canal oficial @PokemonOficialPT (sem trailers)
async function emPortugues(id) {
  const v = (await playlist(id)).filter(([, t]) => /Episódio \d/.test(t));
  v.forEach(([x]) => COM_PORTUGUES.add(x));
  return v;
}
const paldea = [...await emPortugues('PLx_bKsaA4ZQTfRgF-XSoVMCF1IbFc-Lal'), ['3dYrLv5HULQ', 'Breathe Together']];
const especiais = [
  await especial('Pokémon: Asas do Crepúsculo', await playlist('PLQWzKIaERiryMDB8B_caWOhHcv1LITC2I'), depoisDe('|')),
  await especial('Pokémon: Ventos de Paldea', paldea, t => t.match(/Episódio \d+: (.+?) - /)?.[1] ?? t),
  await especial('Pokémon Evoluções', await emPortugues('PLx_bKsaA4ZQTVAxofgFjRrn_mFUfKbU9z')),
  await especial('Pokémon Gerações', await emPortugues('PLx_bKsaA4ZQTr3GCFNjFt0UvviyreQmLS'), depoisDe(': ')),
  await especial('Pokémon: Neve de Hisui', await playlist('PLQWzKIaERiry9FsHDilmlXGXIoX2Jmbpz')),
  await especial('Pokémon: Path to the Peak', [['xlUj-m6EO0s', 'The Club'], ['qPws8VTHNL4', 'Regionals'], ['-DzYtJ6w3Ys', 'Internationals'], ['acNGmBPQi9U', 'Worlds']]),
  await especial('POKÉTOON (curtas)', await playlist('PLQWzKIaERirzy0nmVDUuTF_vxvZXPEoR-')),
  { saga: 'Em outros serviços', nome: 'A Concierge Pokémon', onde: [netflix(81186864)] },
  { saga: 'Em outros serviços', nome: 'Pokémon: As Crônicas de Arceus', onde: [netflix(81605060)] },
  { saga: 'Sem streaming oficial no Brasil', nome: 'Mestre Pokémon: A Série (despedida do Ash)', onde: [], nota: semJornadas },
  { saga: 'Sem streaming oficial no Brasil', nome: 'Pokémon: As Origens', onde: [], nota: 'O canal brasileiro oficial só tem os trailers.' },
  { saga: 'Sem streaming oficial no Brasil', nome: 'Crônicas Pokémon', onde: [], nota: 'Não encontrei nenhum serviço oficial no Brasil.' },
];

// [nome, ano, onde]
const gp = (slug, id) => ['Globoplay', `https://globoplay.globo.com/${slug}/t/${id}/`];
const telecine = gti => ['Prime Video (canal Telecine)', 'https://app.primevideo.com/detail?gti=amzn1.dv.gti.' + gti];
const apple = caminho => ['Apple TV (alugar/comprar)', 'https://tv.apple.com/br/movie/' + caminho];
const filmes = [
  ['Mewtwo Contra-Ataca', 1998, [gp('pokemon-o-filme', 'ctyqbfkTzH'), telecine('84cf858d-b347-4ded-897f-c1acdb1efd5d'), apple('pokemon-2000-o-filme/umc.cmc.3k1egai8xp5evz9hfmo8gvsa3')]],
  ['O Poder de Um (Pokémon 2000)', 1999, [gp('pokemon-2000-o-filme', 'kX5f7gdcsw'), telecine('a8655027-c417-4db8-b390-dfd1eebe2082'), apple('pokemon-2000-o-filme-o-poder-de-um/umc.cmc.4ynd8ooqzh1s99zzsc9d70bhr')]],
  ['O Feitiço dos Unown', 2000, [apple('pokemon-3-o-feitico-dos-unown/umc.cmc.5yewcm5q8b3gqm3whsw0dqlfv')]],
  ['4Ever: Celebi, a Voz da Floresta', 2001, [apple('pokemon-4ever/umc.cmc.6zvznr17dvm32xzav7tzhyzvd')]],
  ['Heróis Pokémon: Latios e Latias', 2002, []],
  ['Jirachi: Realizador de Desejos', 2003, [apple('pokemon-jirachi-wish-maker/umc.cmc.oj100s7jzubx7gibme5ahaje')]],
  ['Alma Gêmea (Deoxys)', 2004, [apple('pokemon---o-filme-alma-gemea/umc.cmc.5y8cwwtlgtzr1o323aa8z0zal')]],
  ['Lucario e o Mistério de Mew', 2005, [gp('pokemon-lucario-e-o-misterio-de-mew', 'BYqxFjmnYB'), telecine('eaf061ff-1b2a-416f-a293-2902b72a13b5'), apple('pokemon-lucario-e-o-misterio-de-mew/umc.cmc.5tkbtg57koxuib23ixh2akop')]],
  ['Pokémon Ranger e o Lendário Templo do Mar', 2006, [gp('pokemon-ranger-e-o-lendario-templo-do-mar', '1nLCqmcYGD'), telecine('ffdc4d91-19ed-4185-9e41-b7d4f7a32515'), apple('pokemon-ranger-e-o-lendario-templo-do-mar/umc.cmc.1r7b9usb1ohfi5f0nvf3n3pyu')]],
  ['O Pesadelo de Darkrai', 2007, [gp('pokemon-o-pesadelo-de-darkrai', 'cjhvsnKgfx'), apple('pokemon-o-pesadelo-de-darkrai/umc.cmc.5spw73lhr5lx1fsqc9b96rlyw')]],
  ['Giratina e o Cavaleiro do Céu', 2008, [gp('pokemon-giratina-e-o-cavaleiro-do-ceu', '2MLW11b26L'), telecine('f51e16c9-d408-4fdf-8e45-d11998fbfbf7'), apple('pokemon-giratina-e-o-cavaleiro-do-ceu/umc.cmc.62nvw8lmf2isop0021xk2j5q5')]],
  ['Arceus e a Joia da Vida', 2009, [gp('pokemon-arceus-e-a-joia-da-vida', '8BRvfXNMc9'), telecine('83fba4e9-f9cf-41f9-a909-d1bd257ba340'), apple('pokemon-arceus-e-a-joia-da-vida/umc.cmc.5ld0r5pv68q4z6bd1b1elm402')]],
  ['Zoroark: Mestre das Ilusões', 2010, [gp('pokemon-zoroark-mestre-das-ilusoes', '8NK5KKYcpd'), telecine('ff9f166e-2b6f-4273-b21a-638aac28993f'), apple('pokemon---zoroark-mestre-das-ilusoes/umc.cmc.1hnu5xv14hmvmc3brl8eosi2l')]],
  ['Preto: Victini e Reshiram', 2011, [apple('pokemon-o-filme-preto---victini-e-reshiram/umc.cmc.4dwl85ip7d1666a56wbxw0bwy')]],
  ['Branco: Victini e Zekrom', 2011, [apple('pokemon-o-filme-branco-victini-e-zekrom/umc.cmc.1sn357tbrm0gf0wuedht1y12l')]],
  ['Kyurem Contra a Espada da Justiça', 2012, [apple('pokemon-o-filme-kyurem-contra-a-espada-da-justica/umc.cmc.6gx42soab0fgoylj5sap8u9qq')]],
  ['Genesect e a Lenda Revelada', 2013, [apple('pokemon-o-filme-genesect-e-a-lenda-revelada/umc.cmc.6zv33oxsm9mvn955c46r5qpsf')]],
  ['Diancie e o Casulo da Destruição', 2014, [apple('pokemon-o-filme-diancie-e-o-casulo-da-destruicao/umc.cmc.4aynr6ayohbpliztdle7k09tp')]],
  ['Hoopa e o Duelo Lendário', 2015, [gp('pokemon-o-filme-hoopa-e-o-duelo-lendario', 'NjygsMrr2B'), telecine('407a591a-4331-4701-ad50-aaf7ce27af01'), apple('pokemon-o-filme-hoopa-e-o-duelo-lendario/umc.cmc.3y863z5v2os7o7xkck8xpp5ji')]],
  ['Volcanion e a Maravilha Mecânica', 2016, [gp('pokemon-o-filme-volcanion-e-a-maravilha-mecanica', '71jg95yqfp'), telecine('900da1e2-9f14-4f24-b73a-4dc00dfa59a8'), apple('pokemon-o-filme-volcanion-e-a-maravilha-mecanica/umc.cmc.3d4kfeel6el10suhun3tk1alk')]],
  ['Eu Escolho Você!', 2017, [apple('pokemon-o-filme-eu-escolho-voce/umc.cmc.4b5nlyr7k2l6rtsy4ogl9a3wm')]],
  ['O Poder de Todos', 2018, [apple('pokemon-o-filme-o-poder-de-todos/umc.cmc.3bkgz4nwrbycetkawm71nsn06')]],
  ['Mewtwo Contra-Ataca: Evolução', 2019, [netflix(81223075), apple('pokemon-mewtwo-contra-ataca--evolucao/umc.cmc.3o3ii6992jk900h6ec0i46h3f')]],
  ['Segredos da Selva', 2020, [netflix(81346307), apple('pokemon-o-filme-segredos-da-selva/umc.cmc.755c1259dtvqixwtw9zcm07gq')]],
  ['Detetive Pikachu (com atores)', 2019, [prime('52b5cd83-2af9-2200-bf23-9914c8bb569c'), ['HBO Max', 'https://play.hbomax.com/show/3b4fec41-1037-438a-b40d-afe0e5731e9c'], apple('pokemon-detetive-pikachu/umc.cmc.2f3ohdbkpol7ui73lvygtcge2')]],
].map(([nome, ano, onde], i) => ({ num: i < 24 ? 'Filme ' + (i < 14 ? i + 1 : i) : 'Extra', nome, ano, onde }));

const data = new Date().toLocaleDateString('pt-BR');
writeFileSync(new URL('catalogo.js', import.meta.url), `// gerado por gerar-catalogo.mjs, não edite à mão\nconst CATALOGO = ${JSON.stringify({ videos: data, disponibilidade: '07/12/2026', series, filmes, especiais })};\nif (typeof module !== 'undefined') module.exports = CATALOGO;\n`);
console.log('Pronto: catalogo.js');
