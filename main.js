const { app, BrowserWindow, shell, session, Menu, webFrameMain, net, nativeTheme, safeStorage, ipcMain } = require('electron');
const path = require('path');

const REPO = 'Gustav4k/PokeTV';

app.commandLine.appendSwitch('lang', 'pt-BR');
// vídeo parado com o som seguindo ao voltar para a janela: o Chromium deixa de desenhar a janela coberta, e a
// camada de vídeo separada do Windows (comum em placas AMD) às vezes não volta
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-direct-composition-video-overlays');
app.setAppUserModelId('io.github.poketv'); // o ícone fixado na barra de tarefas é o do app instalado
// uma cópia só: a segunda não consegue abrir o armazenamento e apareceria sem o "parei aqui"
if (!app.requestSingleInstanceLock()) app.exit();
const AUDIO_PT = require('fs').readFileSync(path.join(__dirname, 'audio-pt.js'), 'utf8');
const fora = url => { if (/^https:\/\//.test(url)) shell.openExternal(url); };
const ehPluto = url => url.startsWith('https://pluto.tv/');

// a Pluto guarda o login em cookie "de sessão", que sumiria ao fechar o app: regrava com validade de um ano
function manterLogin() {
  const ses = session.fromPartition('persist:pluto');
  ses.cookies.on('changed', (_e, c, _motivo, removido) => {
    if (removido || !c.session || !/(^|\.)pluto\.tv$/.test(c.domain)) return;
    const { session: _, hostOnly, domain, ...resto } = c;
    ses.cookies.set({
      ...resto, ...(hostOnly ? {} : { domain }), url: 'https://' + domain.replace(/^\./, '') + c.path,
      expirationDate: Date.now() / 1000 + 31536000,
    }).then(() => ses.cookies.flushStore()).catch(err => console.error('cookie da Pluto:', err.message));
  });
}

// na tela de um episódio: [endereço, título, segundo, duração]
const LER_PLUTO = `(() => { const v = document.querySelector('video');
  return location.pathname.includes('/episode/') && v && !v.paused ? [location.href, document.title.split(' | ')[0], Math.floor(v.currentTime), Math.floor(v.duration) || 0] : null })()`;

// o site oficial da Pluto TV numa janela do app (player e anúncios deles), com cookies à parte
function abrirPluto(url, principal) {
  const w = new BrowserWindow({
    width: 1100, height: 700, title: 'Pluto TV', icon: path.join(__dirname, 'icon.png'), backgroundColor: '#000000',
    autoHideMenuBar: true, webPreferences: { partition: 'persist:pluto', backgroundThrottling: false },
  });
  w.webContents.session.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'fullscreen'));
  w.webContents.setWindowOpenHandler(({ url }) => { fora(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, destino) => { if (!ehPluto(destino)) { e.preventDefault(); fora(destino); } });
  const relogio = setInterval(async () => {
    const p = await w.webContents.executeJavaScript(LER_PLUTO).catch(() => null);
    if (p && !principal.isDestroyed()) principal.webContents.executeJavaScript(`doPluto(...${JSON.stringify(p)})`).catch(() => {});
  }, 5000);
  w.on('closed', () => clearInterval(relogio));
  w.loadURL(url);
}

// baixa o instalador da versão que o latest.json anuncia e só o entrega se o SHA-256 bater com o publicado
async function baixarSetup(progresso) {
  const info = await net.fetch(`https://raw.githubusercontent.com/${REPO}/main/latest.json`, { cache: 'no-store' });
  if (!info.ok) throw new Error('latest.json: HTTP ' + info.status);
  const { tag_name: tag, sha256 } = await info.json(), esperado = sha256?.['PokeTV-Setup.exe'];
  if (!/^v\d+(\.\d+)*$/.test(tag) || !/^[0-9a-f]{64}$/.test(esperado)) throw new Error('latest.json sem versão ou hash');
  // nunca instala uma versão igual ou mais antiga
  if (tag.slice(1).localeCompare(app.getVersion(), 'en', { numeric: true }) <= 0) throw new Error('não é uma versão mais nova: ' + tag);
  const r = await net.fetch(`https://github.com/${REPO}/releases/download/${tag}/PokeTV-Setup.exe`, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const total = Number(r.headers.get('content-length')), partes = [];
  let feito = 0, antes = -1;
  for await (const parte of r.body) {
    partes.push(parte);
    feito += parte.length;
    const p = total ? Math.floor(feito / total * 100) : 0;
    if (p !== antes) progresso(antes = p);
  }
  const dados = Buffer.concat(partes);
  if (require('crypto').createHash('sha256').update(dados).digest('hex') !== esperado) throw new Error('o arquivo baixado não confere com o publicado');
  const arquivo = path.join(app.getPath('temp'), 'PokeTV-Setup.exe');
  require('fs').writeFileSync(arquivo, dados);
  return arquivo;
}

// a chave da sincronização é cifrada com o cofre do Windows (DPAPI); só a página local pode pedir
function cofre(nome, fazer) {
  ipcMain.handle('cofre:' + nome, (e, texto) =>
    e.senderFrame?.url.startsWith('file://') && safeStorage.isEncryptionAvailable() ? fazer(texto) : '');
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  nativeTheme.themeSource = 'dark'; // a barra da janela da Pluto fica escura em vez de branca
  manterLogin();
  cofre('cifrar', t => safeStorage.encryptString(t).toString('base64'));
  cofre('decifrar', t => safeStorage.decryptString(Buffer.from(t, 'base64')));
  // O player do YouTube recusa páginas sem Referer (file://, erro 153): identifica o app pelo ID dele.
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://www.youtube.com/*'] }, (d, cb) => {
    if (!d.requestHeaders.Referer) d.requestHeaders.Referer = 'https://io.github.poketv/';
    cb({ requestHeaders: d.requestHeaders });
  });
  // a página local não precisa de câmera, microfone, localização etc.; só tela cheia e copiar o relatório
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'fullscreen' || perm === 'clipboard-sanitized-write'));
  const win = new BrowserWindow({
    width: 1200, height: 820, minWidth: 380, minHeight: 560, title: 'PokeTV',
    icon: path.join(__dirname, 'icon.png'), backgroundColor: '#10121a', autoHideMenuBar: true,
    // sem a barra de título: só os botões da janela, na cor do app, sobre o topo da página (que arrasta a janela)
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#10121a', symbolColor: '#f2f3f8', height: 36 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  // Ctrl com + - 0 muda o tamanho do texto (sem menu, o Electron não traz esses atalhos)
  win.webContents.on('before-input-event', (e, tecla) => {
    if (!tecla.control || tecla.type !== 'keyDown') return;
    const passo = { '=': 0.5, '+': 0.5, '-': -0.5 }[tecla.key], wc = win.webContents;
    if (passo) wc.setZoomLevel(Math.max(-2, Math.min(4, wc.getZoomLevel() + passo)));
    else if (tecla.key === '0') wc.setZoomLevel(0);
    else return;
    e.preventDefault();
  });
  const pagina = js => win.webContents.executeJavaScript(js).catch(err => console.error(js, err.message));
  // com a página sempre "visível", minimizar não avisa a página: envia o "parei aqui" por aqui
  win.on('minimize', () => pagina('sincronizar()'));
  app.on('second-instance', () => { if (win.isDestroyed()) return; if (win.isMinimized()) win.restore(); win.focus(); });
  // antes de sair, envia o "parei aqui" para o GitHub (no máximo 3 s de espera) e grava o armazenamento no disco
  const guardar = async () => {
    await Promise.race([pagina('sincronizar()'), new Promise(r => setTimeout(r, 3000))]);
    session.defaultSession.flushStorageData();
  };
  let instalando = false, fechando = false;
  async function instalar() {
    if (instalando) return;
    instalando = true;
    try {
      const arquivo = await baixarSetup(p => pagina(`progresso(${p})`));
      await guardar();
      require('child_process').spawn(arquivo, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' })
        .on('spawn', () => { fechando = true; app.quit(); })
        .on('error', err => { console.error('instalar:', err.message); instalando = false; pagina('falhou()'); })
        .unref();
    } catch (err) {
      console.error('atualizar:', err.message);
      instalando = false;
      pagina('falhou()');
    }
  }
  // a Pluto toca dentro do app; os outros links de "onde assistir" abrem no navegador do usuário
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === 'poketv:instalar') instalar(); else if (ehPluto(url)) abrirPluto(url, win); else fora(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); fora(url); } });
  win.webContents.on('did-frame-finish-load', (_e, principal, pid, rid) => {
    const f = !principal && webFrameMain.fromId(pid, rid);
    if (f && f.url.startsWith('https://www.youtube.com/')) f.executeJavaScript(AUDIO_PT).catch(() => {});
  });
  win.on('close', e => {
    if (fechando) return;
    fechando = true;
    e.preventDefault();
    guardar().finally(() => win.destroy());
  });
  // fechou a janela principal, fechou o app (senão a da Pluto o mantinha vivo, sem ter onde anotar o progresso)
  win.on('closed', () => app.quit());
  win.loadFile('index.html');
});
app.on('window-all-closed', () => app.quit());
