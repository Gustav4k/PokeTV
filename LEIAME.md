# PokeTV

App pessoal (Windows e Android) com o catálogo de Pokémon. Toca só o que os canais oficiais publicam no YouTube; o resto abre no serviço oficial.

- Windows: `dist\PokeTV-Setup.exe` (instalador; o SmartScreen avisa porque não é assinado). Feche o PokeTV antigo antes, e depois fixe o novo ícone na barra de tarefas.
- Android: `PokeTV.apk` (permitir "instalar apps desconhecidos").
- A aba "Meus filmes" abre seus aluguéis e compras no YouTube (o YouTube não entrega essa lista a outros apps).

## Versões novas
O app consulta o GitHub ao abrir, ao voltar a ele e de 5 em 5 minutos (`latest.json` do repositório; se falhar, a API). Havendo versão nova, mostra o que há de novo, "Instalar agora" e "Deixar para depois". Adiando, o botão "Atualizar" fica no topo e o aviso volta na próxima abertura. Durante um vídeo aparece só o botão.

Para lançar uma: mude a versão em `package.json` e `VERSAO` em `index.html`, escreva o "O que há de novo" em `NOVIDADES.md`, rode `npm run dist`, `npm run apk`, faça commit e push do código e só então `node publicar.js` (a tag da release sai do que está no GitHub). Outro caminho, sem montar no PC: com o segredo `CHAVE_APK_B64` cadastrado no repositório (a `debug.keystore` em base64), `git tag vX.Y.Z` e `git push origin vX.Y.Z` fazem o GitHub Actions montar, atestar e publicar (`.github/workflows/release.yml`). Ele grava no `latest.json` o SHA-256 dos dois arquivos; o app recusa instalar uma versão sem esse número ou com número diferente. O APK (build de release) é assinado com a chave de depuração deste PC (`%USERPROFILE%\.android\debug.keystore`): sem ela o celular recusa a atualização.

## O que toca dentro do app (grátis)
- Temporadas 1 a 11, com áudio em português (555 episódios). O canal pula alguns episódios, e a 11 ainda está sendo publicada.
- Especiais: Gerações, Evoluções e Ventos de Paldea (eps. 1 a 3) em português, do canal @PokemonOficialPT. Asas do Crepúsculo, Neve de Hisui, Path to the Peak e POKÉTOON quase sempre em inglês.
- Horizontes: episódios 1 e 2 de cada temporada, em português.
- XY e Sol e Lua: só o episódio 1, em espanhol ou inglês.

## Onde parei e login
- A tela inicial tem "Continuar assistindo", e a lista mostra "parou em" ou "visto" em cada episódio. Para o PC e o celular mostrarem o mesmo, ligue a sincronização (abaixo).
- Pluto TV: depois de um tempo ela pede uma conta. Faça o login na própria tela da Pluto dentro do app; ele continua salvo ao fechar. Ao retomar, ela pode abrir pausada: aperte o play.

## Sincronizar PC e celular (pelo seu GitHub)
1. Instale a versão atual nos dois (no celular, por cima da anterior: o "parei em" continua).
2. No app, abra "Sincronizar" e use o link para criar uma chave do GitHub só com a permissão `gist`. Copie (começa com `ghp_`).
3. Cole nos dois aparelhos e toque em "Conectar" (ou crie uma chave para cada um).

- O progresso vai para um gist não listado da sua conta (`poketv-progresso.json`): não aparece no seu perfil, mas quem tiver o link consegue ler.
- A chave fica salva cifrada (DPAPI no Windows, Android Keystore no celular). Para anular, apague-a em github.com/settings/tokens.
- A chave tem validade: quando vencer, o app avisa que o GitHub a recusou; crie outra.
- Envia enquanto você assiste (no máximo a cada 2 min: o GitHub deixa 100 gravações por hora), ao pausar e ao sair; recebe ao abrir ou voltar ao app. Precisa de internet.
- Se o player ficou aberto num ponto antigo, volte à tela inicial e use "Continuar assistindo".
- Pluto: o app mostra o episódio e o minuto, mas quem retoma é a própria Pluto. Se ela não retomar, arraste a barra.

## Onde está o resto (conferido em 07/12/2026)
| Conteúdo | Onde |
|---|---|
| Temporadas 10 a 13 (Diamante e Pérola) | Pluto TV, grátis; abre numa tela do próprio app, com anúncios (10 e 11 também tocam pelo YouTube) |
| 14 a 16 (Preto e Branco) | Prime Video (menos certo: vem de notícias, o botão faz uma busca) |
| 17 a 19 (XY, Kalos) | Netflix |
| 20 a 22 (Sol e Lua, Alola) | Globoplay (não confirmado: o JustWatch diz que saiu) |
| 23 (Jornadas) | +SBT, grátis com conta |
| 24 e 25 | não achei streaming oficial |
| Horizontes (3 temporadas) | Netflix |
| Filmes | Globoplay, Netflix, Prime Video, HBO Max ou Apple TV, conforme o filme; Heróis Pokémon (5º) não está em nenhum |
| Concierge, Crônicas de Arceus | Netflix |

## Atualizar
- Episódios novos do canal: `npm run catalogo`, depois `npm run dist` e `npm run apk`.
- "Onde assistir" é fixo: edite em `gerar-catalogo.mjs`.
- APK: precisa de `JAVA_HOME` e `ANDROID_HOME` apontando para `%USERPROFILE%\Android`.
- `node teste.js --online` confere se todo vídeo é de canal oficial e continua incorporável.
