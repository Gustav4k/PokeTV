# PokeTV

[![Versão](https://img.shields.io/github/v/release/Gustav4k/PokeTV?label=vers%C3%A3o)](https://github.com/Gustav4k/PokeTV/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Gustav4k/PokeTV/total)](https://github.com/Gustav4k/PokeTV/releases)

> **App pessoal e não oficial.** Pokémon é marca da Nintendo, Creatures e GAME FREAK. Este projeto não tem vínculo com elas, nem com o YouTube ou a Pluto TV.

O PokeTV organiza o catálogo de Pokémon em ordem, para Windows e Android, sem anúncios próprios. Toca só o que os canais oficiais publicam no YouTube (e a Pluto TV, no site dela); o resto ele mostra onde assistir e abre no serviço oficial. Nenhum vídeo é hospedado, copiado ou baixado.

Feito por [Gustav4k](https://github.com/Gustav4k).

![Navegando pelo catálogo](docs/navegar.gif)

| Windows | Android |
|---|---|
| ![PokeTV no Windows](docs/tela-windows.png) | ![PokeTV no Android](docs/tela-android.png) |

## Instalar

Baixe a versão mais nova em [Releases](https://github.com/Gustav4k/PokeTV/releases/latest).

- **Windows 10 ou 11 (64 bits):** `PokeTV-Setup.exe`. O instalador não é assinado com certificado, então o SmartScreen avisa: "Mais informações" → "Executar assim mesmo".
- **Android 7 ou mais novo:** `PokeTV.apk` (o Android pede para permitir "instalar apps desconhecidos").

### Conferir o que você baixou

Cada release lista o SHA-256 dos dois arquivos. No PowerShell:

```powershell
Get-FileHash .\PokeTV-Setup.exe -Algorithm SHA256
```

O número tem que ser igual ao da página da release. A atualização de dentro do app faz essa conferência sozinha e recusa um arquivo diferente.

**De onde vêm os arquivos:** são gerados no computador do autor, com electron-builder (Windows) e Gradle (Android). O APK é sempre assinado com a mesma chave, por isso o Android aceita a atualização por cima.

**Versões com suporte:** só a mais nova.

## O que o app acessa

| Para quê | Endereço |
|---|---|
| Player e capas | youtube.com, i.ytimg.com |
| Saber se há versão nova e baixá-la | github.com, raw.githubusercontent.com |
| Sincronizar (opcional) | api.github.com |
| Temporadas pela Pluto TV (opcional) | pluto.tv |

No Android, as permissões são internet e "instalar apps" (usada só no botão "Instalar agora"). Os detalhes do que fica guardado estão em [PRIVACY.md](PRIVACY.md).

## Sincronizar PC e celular (opcional)

1. No app, abra **Sincronizar** e use o link para criar uma chave (token clássico) do GitHub marcando **só `gist`**.
2. Cole a chave nos dois aparelhos (ou crie uma para cada um).

- **Permissão:** `gist` é a menor que o GitHub oferece para isso. Ela vale para todos os gists da sua conta (não dá para limitar a um só); o app só usa o dele.
- **Onde a chave fica:** cifrada no aparelho (DPAPI no Windows, Android Keystore no celular).
- **O que é enviado:** para cada episódio tocado ou marcado, o ID do vídeo (ou o endereço na Pluto), o segundo, a duração e a data; nos episódios da Pluto, também o título. Vai para o arquivo `poketv-progresso.json` num gist não listado da sua conta (quem tiver o link consegue ler).
- **Frequência:** no máximo a cada 2 minutos enquanto você assiste, ao pausar e ao sair; lê ao abrir ou voltar ao app. O GitHub aceita 100 gravações por hora; se pedir pausa, o app espera e retoma.
- **Desligar:** "Desconectar este aparelho" no app. **Revogar:** apague a chave em [github.com/settings/tokens](https://github.com/settings/tokens). Para apagar os dados, apague o gist em [gist.github.com](https://gist.github.com).

## Fontes oficiais

Vídeos que tocam dentro do app vêm destes canais e serviços:

- [@pokemon](https://www.youtube.com/@pokemon), canal oficial em inglês
- [@PokemonOficialPT](https://www.youtube.com/@PokemonOficialPT), canal oficial em português
- [Pokémon TV](https://www.youtube.com/@OfficialPoke%CC%81monTV)
- [@PokemonOficialES](https://www.youtube.com/@PokemonOficialES), canal oficial em espanhol (um episódio de XY e um de Sol e Lua)
- [Pluto TV](https://pluto.tv), no site dela, com os anúncios dela

Os botões "onde assistir" abrem Netflix, Prime Video, Globoplay, HBO Max, Apple TV ou +SBT. A lista de episódios é gerada a partir das playlists desses canais por [`gerar-catalogo.mjs`](gerar-catalogo.mjs), e `node teste.js --online` confere vídeo a vídeo se é de um deles e se pode ser incorporado.

O player é o incorporado do próprio YouTube. O app acrescenta um script dentro dele para duas coisas: ler em que segundo o vídeo está e escolher o áudio em português (o player começa em inglês). Os anúncios e controles do YouTube não são alterados. Ao assistir, valem os [Termos de Serviço do YouTube](https://www.youtube.com/t/terms) e os da Pluto TV.

## Como é feito

Uma única página (`index.html`) com o catálogo em um arquivo gerado, dentro do Electron no Windows e do Capacitor no Android. Não há servidor próprio: o app fala direto com o YouTube, a Pluto TV e o GitHub. `node teste.js` confere o catálogo, o aviso de atualização e a sincronização (limites do GitHub, falta de internet, conflitos, troca de conta e dados de versões antigas).

## Problemas e sugestões

Abra uma [issue](https://github.com/Gustav4k/PokeTV/issues/new/choose). No rodapé do app, "Copiar relatório de problema" junta a versão, o aparelho e os últimos erros (sem a sua chave) para colar lá. Nada é enviado sozinho.

Falha de segurança, e o que o app roda dentro do player: veja [SECURITY.md](SECURITY.md). O código é público para conferência, com [todos os direitos reservados](LICENSE). O histórico de versões está em [CHANGELOG.md](CHANGELOG.md).
