// Roda dentro do player do YouTube. Duas tarefas: contar à página do app em que vídeo e segundo está
// (para retomar depois) e pôr o áudio em português: os episódios oficiais têm, mas o player começa em inglês.
// Insiste até o português "pegar" (o player pode desfazer a troca enquanto carrega) e depois não mexe mais,
// para a pessoa poder escolher outro idioma na engrenagem.
(() => {
  // só no player incorporado que o app abre; em qualquer outra página do YouTube não faz nada
  if (!location.pathname.startsWith('/embed/')) return;
  // só informa posição com o vídeo tocando: um player parado num ponto antigo não passa por cima do outro aparelho
  let enviado = 0;
  document.addEventListener('timeupdate', () => {
    const p = document.getElementById('movie_player'), id = p?.getVideoData?.().video_id;
    if (!id || p.getPlayerState() !== 1 || p.classList.contains('ad-showing') || Date.now() - enviado < 4000) return;
    enviado = Date.now();
    parent.postMessage({ poketv: [id, Math.floor(p.getCurrentTime()), Math.floor(p.getDuration())] }, '*');
  }, true);
  document.addEventListener('pause', () => parent.postMessage({ poketv: 'pausa' }, '*'), true);

  let feito = '', video = '', tentativas = 0;
  document.addEventListener('timeupdate', ev => {
    const p = document.getElementById('movie_player'), id = p?.getVideoData?.().video_id;
    if (!id || id === feito) return;
    if (id !== video) { video = id; tentativas = 0; }
    if (p.getAudioTrack?.().getLanguageInfo().id.startsWith('pt-BR')) {
      if (ev.target.currentTime > 3) feito = id;
      return;
    }
    const pt = p.getAvailableAudioTracks?.().find(t => t.getLanguageInfo().id.startsWith('pt-BR'));
    if (pt && tentativas++ < 12) p.setAudioTrack(pt);
  }, true);
})();
