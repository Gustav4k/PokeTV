# Privacidade

O PokeTV não tem servidor, não tem cadastro, não tem estatísticas de uso e não envia nada ao autor.

## No seu aparelho

- Onde você parou e o que marcou como visto.
- A chave da sincronização, se você ligar, cifrada pelo sistema (DPAPI no Windows, Android Keystore no Android).
- Os últimos 30 erros do app, sem a chave. Só saem se você copiar o relatório e colar em algum lugar.
- O login da Pluto TV (cookies da própria Pluto), se você entrar. O app aumenta a validade desses cookies para um ano, para o login não se perder ao fechar.

No Android, o backup do sistema pode guardar esses dados na sua conta Google. A chave cifrada não abre em outro aparelho: lá é preciso colar de novo.

## O que sai do aparelho

- **GitHub, para ver se há versão nova:** um pedido comum, sem identificação sua.
- **GitHub, se você ligar a sincronização:** o progresso vai para um gist não listado **da sua conta**. Quem tiver o link do gist consegue ler.
- **YouTube e Pluto TV:** ao tocar um vídeo, você usa o player ou o site deles, que coletam dados conforme as políticas deles ([YouTube](https://policies.google.com/privacy), Pluto TV (no rodapé de [pluto.tv](https://pluto.tv))). As capas dos episódios são carregadas de i.ytimg.com.

## Como apagar

- No app: "Desconectar este aparelho" apaga a chave.
- No GitHub: revogue a chave em [github.com/settings/tokens](https://github.com/settings/tokens) e apague o gist em [gist.github.com](https://gist.github.com).
- Para apagar tudo do aparelho: no Android, "Limpar dados" do app; no Windows, desinstale e apague a pasta `%APPDATA%\poketv`.
