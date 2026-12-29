# Segurança

Só a versão mais nova recebe correções.

Para avisar de uma falha sem expor os detalhes em público, use **Security → Report a vulnerability** neste repositório. Se o botão não aparecer, abra uma issue dizendo apenas que há um problema de segurança, sem os detalhes, para combinarmos um canal.

Nunca cole a sua chave do GitHub em uma issue. Se ela vazar, revogue em [github.com/settings/tokens](https://github.com/settings/tokens).

## Como o app se protege

- A atualização só é instalada se o SHA-256 do arquivo baixado for o publicado em `latest.json`. No Android, o sistema também exige a mesma assinatura.
- A chave da sincronização fica cifrada pelo sistema.
- A página do app só conecta em api.github.com e raw.githubusercontent.com (Content Security Policy).

Limites conhecidos: o instalador do Windows não tem assinatura de certificado; o hash vem da mesma conta do GitHub que os arquivos, então ele protege contra download corrompido ou trocado, não contra a invasão dessa conta; e o cofre do sistema não protege a chave de um programa malicioso rodando como o seu usuário.
