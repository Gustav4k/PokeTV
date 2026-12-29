# Segurança

Só a versão mais nova recebe correções.

Para avisar de uma falha sem expor os detalhes em público, use **Security → Report a vulnerability** neste repositório. Se o botão não aparecer, abra uma issue dizendo apenas que há um problema de segurança, sem os detalhes, para combinarmos um canal.

Nunca cole a sua chave do GitHub em uma issue. Se ela vazar, revogue em [github.com/settings/tokens](https://github.com/settings/tokens).

## Como o app se protege

- A atualização só é instalada se o SHA-256 do arquivo baixado for o publicado em `latest.json`. No Android, o sistema também exige a mesma assinatura.
- A chave da sincronização fica cifrada pelo sistema.
- A página do app só conecta em api.github.com e raw.githubusercontent.com (Content Security Policy).

## O que o app roda dentro das páginas de vídeo

**Player do YouTube** ([`audio-pt.js`](audio-pt.js), só nos endereços `youtube.com/embed/`):

- informa ao app o vídeo, o segundo e a duração, a cada 4 segundos, só enquanto toca e fora dos anúncios, e avisa quando você pausa (é o que permite continuar de onde parou);
- escolhe o áudio em português quando o episódio tem, porque o player começa em inglês. Depois que o português entra, não mexe mais, e você pode trocar na engrenagem.

Ele não faz pedidos de rede, não lê cookies nem dados da sua conta, não clica em nada e não mexe em anúncios nem nos controles. Usa uma função do player que o YouTube não documenta (`setAudioTrack`), então ela pode parar de funcionar.

**Pluto TV** (na janela ou tela dela): a cada 5 segundos, com um episódio tocando, o app lê o endereço, o título, o segundo e a duração. Ele também aumenta para um ano a validade dos cookies de login da própria Pluto, para o login não se perder ao fechar.

Limites conhecidos: o instalador do Windows não tem assinatura de certificado; o hash vem da mesma conta do GitHub que os arquivos, então ele protege contra download corrompido ou trocado, não contra a invasão dessa conta; e o cofre do sistema não protege a chave de um programa malicioso rodando como o seu usuário.
