# HANDOFF — Construtor ↔ Executor

Status: aprovado

> Passos 8 e 9 aceitos em 21/12/2026. Depois do aceite, o Pedro pediu para tirar os vídeos e a senha no servidor; o Construtor já fez e validou. **Não reintroduzir nenhum dos dois** e não redesenhar o site.

---

## Contexto & Objetivo

**Passo 10 — Painel de fotos (`/painel`)**

O Pedro quer uma tela só dele, usável **pelo celular**, para cada um dos 5 capítulos:
1. escolher a foto grande e as duas pequenas;
2. colocar e tirar quantas fotos quiser do álbum;
3. enviar fotos novas.

A mudança aparece no site publicado sem commit e sem novo deploy.

**Fora do escopo:** editar textos, legendas ou capítulos; vídeos; bonequinhos (`# FILA`); commit, push e deploy.

---

## Decisões de arquitetura

- **Armazenamento:** Vercel Blob, um store **público**, SDK `@vercel/blob`. Sem banco de dados.
- **Álbum = lista de endereços por capítulo.** A ordem já define tudo: 1ª = grande, 2ª e 3ª = pequenas, resto = álbum.
- **Nada é sobrescrito.** O Blob pode servir a versão antiga por até 60 s depois de sobrescrever. Por isso, cada salvamento cria um arquivo novo, e a leitura pega o mais recente.
- **As fotos atuais continuam em `public/media`** e são o álbum inicial, enquanto não houver nada salvo.
- **Login só no painel.** O site da Luíza não muda. O painel precisa de senha porque fica na internet e permite apagar fotos.

---

## Especificação / Arquivos

Ler antes de codar, em `node_modules/next/dist/docs/app/`: `api-reference/functions/updateTag.md`, `api-reference/functions/unstable_cache.md`, `api-reference/functions/cookies.md` e `guides/data-security.md`. Conferir as assinaturas do `@vercel/blob` nos tipos da versão instalada.

### 1. Dados

**`src/data/couple.ts`**: `StoryMedia` ganha `width: number` e `height: number`. O conteúdo atual segue como álbum inicial, com as medidas vindas de `MEDIA_SIZES`.

**`src/lib/album.ts`** (novo, sem segredos, usável no cliente e no servidor):
```ts
export type Album = Record<string, string[]>; // id do capítulo -> endereços em ordem
export interface AlbumSnapshot { version: string | null; album: Album }
```
- `initialAlbum()`: monta o `Album` a partir de `STORY_CHAPTERS`.
- `mediaFromSrc(src, chapterTitle)`: foto original mantém `alt`, legenda e medidas de `couple.ts`, mesmo se mudar de capítulo. Foto enviada tem as medidas lidas do próprio nome (`...-1600x1200.jpg`) e `alt` `Foto de Luíza e Pedro — {título do capítulo}`.
- `buildChapters(album)`: devolve `StoryChapter[]` com textos e `layout` atuais e as fotos do álbum. Ignora endereços desconhecidos ou de fora do projeto.
- `validateAlbum(value)`: aceita exatamente os 5 ids; cada endereço precisa ser de uma foto original ou de uma foto enviada ao store; sem repetição no álbum inteiro; máximo de 300 fotos.

**`src/lib/album-store.ts`** (novo, `import "server-only"`), com duas implementações da mesma interface (`readLatest`, `save`, `putPhoto`, `listPhotos`, `deletePhoto`):

| Modo | Quando | Álbum | Fotos |
|---|---|---|---|
| Blob | existe `BLOB_READ_WRITE_TOKEN` | `album/{Date.now()}.json` | `fotos/{uuid}-{L}x{A}.jpg` |
| Local | `NODE_ENV === "development"` sem o token | `.album-local/{Date.now()}.json` | `public/album-local/{uuid}-{L}x{A}.jpg` |
| Desligado | produção sem o token | nenhum | nenhum |

- `readLatest`: `list({ prefix: "album/" })`, maior `pathname`, lê o JSON e valida. Sem nenhum salvo, ou no modo desligado, devolve `{ version: null, album: initialAlbum() }`. **Erro de rede deve ser lançado**, nunca trocado pelo álbum inicial: assim a página em cache continua no ar com as fotos certas.
- `save(album, baseVersion)`: relê a versão mais recente; se for diferente de `baseVersion`, recusa com `conflict`. Depois de gravar, apaga as versões além das 20 mais recentes.
- Fotos: `access: "public"`, `contentType: "image/jpeg"`, `cacheControlMaxAge` de 1 ano.
- `deletePhoto`: só fotos enviadas, e só se não estiverem no álbum salvo.
- Colocar `/.album-local/` e `/public/album-local/` no `.gitignore`.

### 2. Site público

- **`src/app/page.tsx`**: vira `async`. Lê o álbum por `unstable_cache(readLatest, ["album"], { tags: ["album"], revalidate: 86400 })` e passa `chapters={buildChapters(album)}` para `StorySection`. A rota `/` precisa continuar estática (`○`) no build.
- **`StorySection.tsx`**: recebe `chapters` por prop. Precisa funcionar com 0, 1, 2 ou 3+ fotos: com 0, mostra só o texto; com 1 pequena, ela não estica para a largura toda.
- **`MediaTile.tsx`**: usa `item.width` e `item.height`.
- **`next.config.ts`**: `remotePatterns` com `protocol: "https"`, `hostname: "*.public.blob.vercel-storage.com"`, `pathname: "/fotos/**"`.
- Nenhum link para `/painel` no site.

### 3. Login (`src/lib/painel-auth.ts`, com `server-only`)

- Variável `PAINEL_SENHA`: uma data escolhida pelo Pedro, guardada só com dígitos (`DDMMAAAA`). Ele já sabe que é uma senha simples; não exigir outra. Comparar só os dígitos do que foi digitado, para aceitar com ou sem barras. Campo com `inputMode="numeric"`. Variável ausente ou sem 8 dígitos: login recusado, com a mensagem "Painel ainda não configurado.".
- Cookie `noiva2026-painel` = `{expiraEm}.{HMAC-SHA256(PAINEL_SENHA, expiraEm)}`, com `httpOnly`, `sameSite: "strict"`, `secure` em produção, `path: "/"` e validade de 30 dias. Comparar com `timingSafeEqual`. O servidor confere assinatura **e** validade.
- Senha errada: esperar 1 s e mostrar "Senha incorreta.".
- **Toda** action e rota do painel chama `requirePainel()` na primeira linha. Conferir só na página não basta.

### 4. Painel (`src/app/painel/`)

**Servidor**
- `page.tsx`: sem sessão, mostra o login; com sessão, busca `readLatest()` **sem cache** e `listPhotos()`, e renderiza o editor.
- `actions.ts`: `entrar`, `sair`, `salvarAlbum(album, baseVersion)` (valida, salva, `updateTag("album")`, devolve a nova versão ou o erro) e `apagarFoto(src)`.
- `src/app/api/painel/foto/route.ts` (`POST`, uma foto por requisição): exige sessão, no máximo 4 MB, assinatura de arquivo JPEG (`FF D8 FF`) e medidas inteiras de 1 a 1600. Devolve `{ src }`. É rota, e não action, por causa do limite de tamanho das actions.

**Envio (no navegador)**
- `<input type="file" accept="image/jpeg,image/png,image/webp" multiple>`. Esse `accept` faz o iPhone converter HEIC para JPEG.
- Reduzir para no máximo 1600 px no maior lado, respeitando a orientação da foto, e exportar JPEG com qualidade 0,85 pelo canvas. Isso também remove a localização gravada na foto.
- Enviar até 3 por vez, com progresso ("Enviando 4 de 12"). A falha de uma não cancela as outras; mostrar quais falharam, com "Tentar de novo".
- Arquivo que o navegador não abre: "Não consegui abrir esta foto. Tente em JPG."

**Tela (celular primeiro, 390 px), com as cores, fontes e botões do site**
1. Topo: "Fotos do site", link "Ver o site" e "Sair".
2. Seletor com os 5 capítulos (título e quantidade de fotos).
3. **Destaques:** três espaços na mesma disposição do site, com os nomes "Grande", "Pequena 1" e "Pequena 2".
4. **Álbum:** grade com as demais fotos e o botão "Adicionar fotos". As enviadas entram no fim do álbum do capítulo aberto.
5. **Fotos guardadas:** todas as fotos, originais ou enviadas, que não estão em nenhum capítulo. É daqui que uma foto tirada pode voltar.
6. Barra fixa embaixo, só quando há mudança: "Descartar" e "Salvar e publicar".

Tocar em uma foto abre um menu (`<dialog>`) com as ações que valem para ela:
- "Usar como grande", "Usar como pequena 1", "Usar como pequena 2": **troca de lugar** com a foto que estava ali.
- "Mover para antes" e "Mover para depois".
- "Mudar de capítulo" (escolhe qual; entra no fim).
- "Tirar do capítulo" (vai para as guardadas; se era destaque, a próxima foto assume o lugar).
- Nas guardadas: "Colocar neste capítulo" e, só para fotos enviadas, "Apagar para sempre", com confirmação.

Regras:
- Nada muda no site antes de "Salvar e publicar". Avisar ao sair da página com mudança não salva (`beforeunload`).
- Sucesso: "Publicado." Conflito: "O álbum foi alterado em outro aparelho. Recarregue para ver a versão atual.", sem perder o que está na tela.
- "Apagar para sempre" só fica disponível se a foto também não estiver no álbum **salvo**.
- Botões com pelo menos 44 px, tudo acessível por teclado, sem arrastar e soltar.
- A lógica das ações fica em funções puras em `src/lib/album-edit.ts`.

### 5. Configuração e documentação
- `npm install @vercel/blob server-only`.
- `.env.example` com `PAINEL_SENHA=` e `BLOB_READ_WRITE_TOKEN=`. O `.env.local` já existe com a `PAINEL_SENHA` escolhida pelo Pedro: usar essa e não escrever o valor em arquivos versionados nem no relatório.
- Atualizar `.agents/rules/projeto.md`: painel, armazenamento, variáveis e modo local.

---

## Critérios de Aceitação

- [x] Sem login, `/painel` só mostra a senha; `POST /api/painel/foto` responde 401; as actions recusam. Cookie adulterado ou vencido não entra.
- [x] Dá para trocar a grande e as duas pequenas, e o site mostra a escolha depois de salvar.
- [x] Dá para enviar várias fotos de uma vez, tirar, recolocar, mover de capítulo e apagar uma enviada.
- [x] Nenhuma foto some: a soma de capítulos e guardadas é sempre igual ao total, exceto após "Apagar para sempre".
- [x] Uma foto na vertical tirada no celular (com orientação EXIF) aparece em pé e sem dados de localização.
- [x] Salvar em duas abas: a segunda recebe o aviso de conflito e não apaga o trabalho da primeira.
- [x] Capítulos com 0, 1, 2, 3 e 40 fotos aparecem bem no site em 390×844 e 1280×800.
- [x] Sem nada salvo, o site fica igual ao de hoje (83 imagens com os álbuns abertos).
- [x] `/` continua estática (`○`); `PAINEL_SENHA` e o token não aparecem em `.next/static`.
- [x] 0 erros no console, 0 erros 404, sem overflow; `tsc`, `lint` e `build` com exit code `0`.

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit; "tsc=$LASTEXITCODE"
npm run lint; "lint=$LASTEXITCODE"
npm run build; "build=$LASTEXITCODE"
```
- Testar o painel no modo local com `npm run dev`. Se a porta 3000 já estiver em uso, é o servidor do Pedro: usar esse mesmo e não encerrar.
- Testar `album-edit.ts` e `validateAlbum` com um script temporário fora do repositório.
- No fim, apagar `.album-local/` e `public/album-local/` criados no teste.
- **O modo Blob só pode ser testado com o store criado.** Sem o token, registrar "Blob não testado" no relatório. Isso não impede o `aprovado`; o Construtor valida depois do deploy.

---

## Pendências do Pedro (o Executor não faz)

- [ ] Autorizar commit e push, e criar o projeto na Vercel.
- [ ] Na Vercel, criar um Blob store **Public** e conectar ao projeto com a opção **"Add a read-write token env var to this connection"** marcada.
- [ ] Na Vercel, cadastrar `PAINEL_SENHA` (o mesmo valor do `.env.local`) e refazer o deploy.
- [ ] Organizar as fotos pelo painel. Hoje a foto do beijo aparece na capa do site e também no capítulo 2.

---

## Relatório do Executor

- **Status final:** `aprovado` (21/12/2026). Todos os critérios passaram no modo local.
- **Blob real não testado** (falta criar o store). O driver do Blob foi exercitado com a API da Vercel **emulada**; ver abaixo.

**Comandos executados**
- `npm install @vercel/blob server-only` (`@vercel/blob` 3.0.1), 0 vulnerabilidades.
- `npx tsc --noEmit` = 0; `npm run lint` = 0; `npm run build` = 0, com `/` estática (`○`, revalidação de 1 dia).
- `PAINEL_SENHA` e token: nenhuma ocorrência em `.next/static`; a senha não está em nenhum arquivo versionável.

**Evidências: funções puras** (script fora do repositório, 30 testes)
- `validateAlbum` recusa host falso, `../`, repetidas, ids a mais ou a menos, medidas acima de 1600 e mais de 300 fotos.
- 2.000 ações aleatórias seguidas: nenhuma foto some nem se repete.

**Evidências: acesso**
- Sem cookie, vencido, com validade alterada, assinado com outra senha ou inválido: a página mostra só o login e a rota responde 401.
- `salvarAlbum` e `apagarFoto` chamadas sem cookie: recusadas (500), sem gravar nem apagar nada.
- Com sessão: não JPEG e medidas inválidas = 400; mais de 4 MB = 413.

**Evidências: navegador (Chrome headless, `dev` na porta 3000, 390×844 e 1280×800)**
- Senha errada, senha certa com barras, trocas, mover, tirar, recolocar, mudar de capítulo, publicar e sair. O total de fotos foi conferido após cada operação.
- Envio de 5 arquivos com 1 falha de rede e 1 arquivo inválido: progresso, lista de falhas e "Tentar de novo" corretos.
- Foto com orientação EXIF e GPS: saiu em pé (1200×1600) e sem EXIF. PNG transparente: fundo branco.
- Duas abas: a segunda recebeu o aviso de conflito e manteve o trabalho na tela.
- Sem nada salvo: 83 imagens carregadas. Painel e site sem overflow, 0 erros no console e 0 respostas 4xx.

**Evidências: Blob emulado (build de produção com token falso, porta 3100)**
- Login com cookie `secure`, 6 envios, listagem paginada, publicação refletida em `/` sem novo build, 23 salvamentos mantendo 20 versões e "Apagar para sempre".
- Capítulos com 0, 1, 2, 3 e 40 fotos conferidos nos dois tamanhos.
- Blob fora do ar com a página em cache: o site continua respondendo.
- O otimizador aceita o endereço do Blob e recusa outros, mas **a exibição de uma foto vinda do Blob não foi vista**: ele busca a imagem na rede real, fora da emulação.

**Desvios e decisões**
1. Mensagem extra ao salvar, quando uma foto do álbum foi apagada em outra aba ("Uma das fotos foi apagada em outro aparelho."). Sem isso, o site publicaria uma imagem quebrada.
2. O seletor mostra a quantidade antes do título ("24 · Onde tudo começou…"), porque no fim ela era cortada no celular.
3. Capítulo sem nenhuma foto: texto centralizado.

**Riscos para o Construtor avaliar**
1. **Força bruta:** a espera de 1 s vale por tentativa, não limita tentativas em paralelo. Além disso, o cookie é assinado com a própria senha; como ela é uma data, dá para testar cookies forjados sem passar pela espera. Correção possível: uma chave aleatória separada para assinar, e limite de tentativas.
2. **Blob fora do ar entre salvar e a primeira visita:** `/` fica esperando (mais de 15 s na medida, por causa das tentativas do SDK). Caso raro; não testei a recuperação.
3. **Dois salvamentos no mesmo instante** podem passar pela checagem de conflito, porque o Blob não tem trava. A versão anterior fica guardada entre as 20.

**Validar após o deploy:** enviar uma foto pelo iPhone (HEIC para JPEG), publicar e ver a foto no site. Não testado em celular físico nem no Safari.

- **Erros / Pendências do Executor:** nenhum. Arquivos de teste removidos e site local de volta ao álbum inicial. Sem commit, push ou deploy.

---

# FILA — Passo 11: Novos Bonequinhos do Pedro (Pedro, Luíza & Bento) + Interação Refeita

> **O Executor NÃO deve executar esta seção.** O Pedro adiou os bonequinhos em 21/12/2026. Ela só vale quando o Construtor a promover para o topo, com `Status: pronto-para-executar`.

### Resolver antes de promover (auditoria de 21/12/2026)

1. **Não existe ciclo de caminhada nas imagens.** `walk-1` e `walk-2` são quase o mesmo desenho, no Pedro e na Luíza. O `walk-3` do Pedro anda para a **direita**, então o ciclo especificado faria ele virar de lado a cada passo; o da Luíza repete a mesma passada. Opções: gerar quadros novos (contato, passagem, contato oposto, passagem, todos para o mesmo lado) ou usar só o `walk-1` com um balanço de boneco de papel.
2. **As imagens não olham todas para a esquerda.** `bonk`, `propose` e o `walk-3` do Pedro olham para a direita. O manifesto precisa do lado original de cada sprite.
3. **`couple-hands` não é o casal em pé de mãos dadas.** É o Pedro ajoelhado com a aliança e a Luíza dando a mão. A cena do pedido deve usar a figura assim.
4. **Recorte:** a remoção a partir das bordas não alcança áreas brancas fechadas (entre braço e corpo, por exemplo). Elas apareceriam no tema escuro.
5. **Lugar na página:** fixos no rodapé, eles cobrem a carta e as fotos. Recomendação: uma cena própria depois de "Nossos planos". Falta o Pedro decidir.
6. **Botões e rostos** devem seguir a UI atual.

### Contexto & Objetivo

O Pedro **desenhou/gerou e aprovou ele mesmo** um conjunto novo de personagens (estilo caricatura 2D, jaqueta marrom no Pedro, jaleco na Luíza, e o **Bento**). Esses sprites **substituem por completo** os bonequinhos antigos. O Pedro também reprovou a interação anterior ("muito ruim"). Os motivos técnicos foram:
- Cada pose era redimensionada para a mesma altura, então o personagem "mudava de tamanho" quando trocava de pose.
- Eram poses estáticas deslizando pela tela, sem ciclo de caminhada.
- A física de colisão com `[data-ledge]` era instável com o scroll.

Neste passo vamos:
1. Recortar os 8 sheets novos em sprites PNG transparentes com **escala consistente por personagem**, gerando um manifesto tipado automaticamente.
2. Reescrever a camada de personagens do zero (`src/components/mascots/`). O "chão" fica fixo na base da viewport, com **caminhada animada**, comportamento autônomo, arremesso do Pedro, resgate da Dra. Luíza, Bento seguindo os dois e a cena do pedido com o sprite do casal de mãos dadas.
3. Remover todo o código e os assets antigos dos bonequinhos.

Sheets brutos já salvos em `public/avatars/v2-raw/`:

| Arquivo | Conteúdo (ordem de leitura: linha a linha, da esquerda para a direita) | Qtd |
|---|---|---|
| `pedro-body.jpg` | idle, wave, walk-1, walk-2, walk-3, sit, jump (surpreso), think | 8 |
| `pedro-hurt.jpg` | hurt-scratch (em pé, coçando a cabeça), hurt-sit (sentado pedindo ajuda), air (caindo), bonk (batendo na parede, com estrelinhas), ko (deitado nocauteado) | 5 |
| `pedro-faces.jpg` | face-smile, face-neutral, face-wink, face-surprised, face-thinking, face-sleeping (**tem rótulos de texto embaixo, que devem ser descartados**) | 6 |
| `luiza-body.jpg` | idle, wave, walk-1, walk-2, walk-3, sit, jump (surpresa), think | 8 |
| `luiza-care.jpg` | worried, crouch (agachada estendendo a mão), bandage (ajoelhada com curativo e maleta) | 3 |
| `luiza-faces.jpg` | face-smile, face-neutral, face-wink, face-surprised, face-thinking, face-sleeping (**com rótulos de texto**) | 6 |
| `bento.jpg` | sit, bark, walk-1, walk-2, run-1, run-2 | 6 |
| `proposal.jpg` | pedro-propose (ajoelhado com aliança), luiza-moved (emocionada, mãos no rosto), couple-hands (Pedro ajoelhado com a aliança e Luíza dando a mão, figura única) | 3 |

---

### Especificação / Arquivos

#### 1. Script de recorte por componentes conectados (`scripts/slice-characters.mjs`)
Substitui `scripts/slice-mascots.mjs` (apagar o antigo). Usa o `sharp` já instalado.

**Algoritmo (obrigatório):**
1. Carregar cada sheet como RGBA cru.
2. **Remover o fundo com flood-fill BFS a partir de todas as bordas**, marcando como transparentes só os pixels quase brancos conectados ao fundo externo (`r,g,b >= 235`). **Nunca** remover branco globalmente: o jaleco, os olhos, os dentes e os tênis brancos precisam ficar opacos. Aplicar uma suavização de 1px na borda (pixels claros, `>= 215`, adjacentes ao fundo recebem alpha parcial) para não sobrar halo.
3. **Rotular componentes conectados** dos pixels opacos (`alpha > 20`, vizinhança 8).
4. Tratar os componentes pequenos conforme o `mode` do sheet:
   - `mode: "merge"` (todos, menos faces): componentes com área `< 12%` da mediana dos componentes grandes são **fundidos ao componente grande mais próximo** se a distância entre bounding boxes for `<= 90px`; caso contrário, descartados. Isso preserva as estrelinhas do `bonk`, a espiral do `ko`, as linhas de latido do Bento e a maleta da Luíza.
   - `mode: "discard-small"` (`pedro-faces.jpg`, `luiza-faces.jpg`): **descartar** todo componente com altura de bounding box `< 70px` (remove as letras dos rótulos). Depois disso, descartar qualquer componente cujo topo esteja abaixo de 90% da altura da sua linha (proteção extra contra os rótulos).
5. **Ordenar** os componentes finais em leitura natural: agrupar em linhas pelo centro Y (tolerância de 25% da altura média) e ordenar cada linha por X.
6. **Validar a contagem esperada** por sheet (tabela acima). Se não bater, imprimir as bounding boxes encontradas e **sair com código 1** (o Executor ajusta os limiares e roda de novo; nada de sprite errado passar em silêncio).
7. **Escala consistente (essencial para não "pulsar" de tamanho):** cada sheet tem um `referenceIndex` e uma `referenceHeight`. O fator `scale = referenceHeight / alturaDoSpriteDeReferencia` é aplicado **igualmente a todos os sprites daquele sheet**:
   - `pedro-body`: ref `0` (idle) → `300`
   - `pedro-hurt`: ref `0` (hurt-scratch) → `300`
   - `luiza-body`: ref `0` (idle) → `290`
   - `luiza-care`: ref `0` (worried) → `290`
   - `proposal`: ref `1` (luiza-moved) → `290`
   - `bento`: ref `1` (bark) → `150`
   - faces (`pedro-faces`, `luiza-faces`): escala individual → altura `128` (só viram avatares dos balões)
8. Recortar com margem de `4px`, aplicar `resize` com o fator e salvar PNG com `compressionLevel: 9` em:
   - `public/characters/pedro/{idle,wave,walk-1,walk-2,walk-3,sit,jump,think,hurt-scratch,hurt-sit,air,bonk,ko,propose}.png`
   - `public/characters/pedro/faces/{smile,neutral,wink,surprised,thinking,sleeping}.png`
   - `public/characters/luiza/{idle,wave,walk-1,walk-2,walk-3,sit,jump,think,worried,crouch,bandage,moved}.png`
   - `public/characters/luiza/faces/{smile,neutral,wink,surprised,thinking,sleeping}.png`
   - `public/characters/bento/{sit,bark,walk-1,walk-2,run-1,run-2}.png`
   - `public/characters/couple/hands.png`
9. **Gerar automaticamente `src/components/mascots/sprite-manifest.ts`**:
   ```ts
   export interface SpriteInfo { src: string; w: number; h: number; }
   export const SPRITES = {
     pedro: { idle: { src: "/characters/pedro/idle.png", w: 0, h: 0 }, /* ... */ },
     luiza: { /* ... */ },
     bento: { /* ... */ },
     couple: { hands: { /* ... */ } },
     faces: { pedro: { smile: {/*...*/}, /* ... */ }, luiza: { /* ... */ } },
   } as const;
   export const BASE_HEIGHT = { human: 300, bento: 150 } as const;
   ```
   (Com `w`/`h` reais medidos na saída.)
10. Gerar também uma **folha de conferência** `public/characters/_preview.png` (todos os sprites lado a lado sobre fundo azul bebê `#eaf4fc`) e **anexar o caminho no relatório**. Ela serve para o Construtor auditar transparência e recortes. Esse arquivo **não** deve ir para produção, então coloque-o no `.gitignore`.

#### 2. Nova camada de personagens (`src/components/mascots/CoupleMascots.tsx` + `src/components/mascots/brain.ts`)
- `"use client"`. Overlay `fixed inset-0 z-30 pointer-events-none overflow-hidden`. Só os sprites e controles recebem `pointer-events-auto`.
- **Renderização:** `<img>` absoluto (`// eslint-disable-next-line @next/next/no-img-element`) posicionado com `transform: translate3d(x, y, 0) scaleX(dir)` e `transform-origin: bottom center`. **Tamanho na tela = `w,h` do manifesto × `displayScale`**, em que `displayScale = alturaAlvo / BASE_HEIGHT.human`. A altura-alvo humana é `124px` em telas `>= 640px` e `88px` no mobile; o Bento usa o mesmo `displayScale`, então ele já sai proporcional. **Nunca** forçar a mesma altura para poses diferentes.
- **Âncora:** o ponto `(x, floorY)` é o **centro inferior** do sprite. Com `floorY = innerHeight - 14px` (respeitar `env(safe-area-inset-bottom)` no iOS).
- **Loop único** de `requestAnimationFrame` (`dt` limitado a `0.033`). O estado vive em `useRef` (máquina de estados em `brain.ts`), e o React só re-renderiza quando muda o sprite, o balão ou a posição. A posição vai direto no `style.transform` via ref, **sem `setState` por frame**.
- **Pré-carregar** todos os sprites do manifesto antes de mostrar os personagens (fade-in de 300ms quando tudo carregar).
- **Ciclo de caminhada:** `walk-1 → walk-2 → walk-3 → walk-2` a **9 fps** enquanto anda (velocidade de `70px/s`; correndo a `190px/s` e 13 fps). Bento: `walk-1 ↔ walk-2` a 8 fps (andando) e `run-1 ↔ run-2` a 12 fps (correndo). Virar com `scaleX(-1)` conforme a direção. **Os sheets desenham os personagens andando para a ESQUERDA**, então ajuste o sinal: `dir = 1` quando vão para a esquerda.

**Comportamento autônomo (quando ninguém está interagindo):**
- **Pedro e Luíza:** a cada `3.5–7s` sorteiam uma ação: andar até um X aleatório (dentro de `[60, innerWidth-60]`), `wave`, `think` (2.5s), `sit` (4–6s) ou "ir até o outro" (andam até ficar a `~70px` de distância e trocam um balão curto).
- **Bento:** segue quem estiver mais longe do centro, a `~55px` de distância. Se a distância passar de `220px`, corre; se for menor, anda. Parado, alterna entre `sit` e `bark` (o `bark` dura 0.8s e mostra o balão "Au au! 🐾" com 30% de chance).
- Com `prefers-reduced-motion`, **não há** comportamento autônomo nem caminhada: os três ficam parados em `idle`/`sit` e só reagem a cliques (trocando sprite e balão).

**Interações:**
1. **Arrastar e arremessar o Pedro** (Pointer Events + `setPointerCapture`, `touch-action: none` só no Pedro):
   - Arrastando: sprite `air` e balão com rosto `surprised` ("Ei, me põe no chão!").
   - Ao soltar: física com gravidade `1800 px/s²` e velocidade de arremesso limitada a `±1400 px/s`. Teto em `y = 80` (abaixo da Navbar).
   - **Batida na parede lateral** com `|vx| > 450`: mostrar o sprite `bonk` encostado na parede por `350ms` e depois continuar caindo (`vx *= -0.25`).
   - **Pouso:** com `vy > 900`, sprite `ko` + balão (rosto `sleeping`) "Tô vendo estrelas..."; com `vy` entre `350` e `900`, sprite `hurt-sit` + balão (rosto `surprised`) "Socorro, Dra. Luíza!"; com `vy < 350`, volta direto para `idle`.
2. **Resgate da Dra. Luíza** (sempre que o Pedro entrar em `ko` ou `hurt-sit`):
   - Balão (rosto `surprised`) "Ai meu Deus, o que você tá fazendo?! Deixa eu cuidar dele…" e sprite `worried` por 0.7s.
   - Corre até ficar a `~60px` do Pedro, usando o ciclo de caminhada a 13 fps.
   - Faz `crouch` por 1.2s e depois `bandage` por 2.4s, com balão (rosto `thinking`) rotativo:
     - "Diagnóstico: teimoso e apaixonado. Alta liberada!"
     - "Prescrição: 1 beijo e menos voo livre até 09.08.2027."
     - "Batimentos acelerados… normal, olhando pra mim."
   - O Pedro vai para `hurt-scratch` por 1.2s e depois `idle`, com balão (rosto `smile`) "Obrigado, Dra. Luíza 💙".
   - **Bento** corre junto até o Pedro e fica em `bark` durante o resgate.
3. **Tentar mexer na Luíza** (pointerdown): ela **não sai do lugar**. Faz `jump` por 0.5s (com shake horizontal de 6px), depois `think` por 2s, com balão (rosto `surprised` e depois `wink`) rotativo:
   - "Ei! A médica aqui sou eu."
   - "Sem amassar o jaleco da UERJ."
   - "Em mim ninguém mexe — tenta jogar o Pedro 😉"
4. **Clicar no Bento:** `bark` + balão "Au au!" e depois uma corridinha de ida e volta (`run`) de `~160px`.
5. **Cena do pedido** (botão `Pedido`, com ícone `Heart`; ou duplo clique no Pedro):
   - Pedro e Luíza andam até ficar a `90px` de distância, no centro da tela.
   - Pedro passa para `propose` + balão (rosto `smile`) "Casa comigo dia 09.08.2027?"; Luíza passa para `moved`.
   - Depois de 2.2s, **os dois sprites são trocados pelo único `couple/hands.png`**, centralizado entre eles, com balão (rosto `wink` da Luíza) "Mil vezes sim!! 💙" e 5 corações azul bebê subindo (Framer Motion) por 3.5s.
   - Bento fica sentado ao lado em `sit` e dá um `bark` no final.
   - Por último, os sprites individuais voltam a `idle`.

**Balões de fala:**
- Cartão `bg-[var(--bg-elevated)] border border-[var(--border)] shadow-md rounded-2xl px-3 py-2 text-xs font-medium max-w-[220px]` com o **avatar do rosto (28px, `rounded-full`, fundo `var(--surface)`)** da expressão indicada, à esquerda do texto.
- Posicionado acima da cabeça (`y - alturaNaTela - 10px`) e limitado às bordas da viewport (nunca cortado), com duração de 2.8s (ou até a próxima fala).
- `aria-live="polite"` num `<p className="sr-only">` espelhando a fala atual.

**Controles** (`fixed bottom-4 right-4 z-40`, já existentes no visual antigo; reaproveite o estilo): botão `Pedido` e botão `Esconder`/`Mostrar personagens`, com a preferência salva em `localStorage["noiva2026-mascots-v2"]` (hidratação segura via `useSyncExternalStore`).

**Robustez:**
- Ao redimensionar a janela, limitar todos os X à nova largura e recalcular o `floorY`.
- Pausar o loop quando `document.visibilityState === "hidden"`.
- Garantir zero overflow horizontal, inclusive no meio do arremesso.

#### 3. Faces no PrivacyGate (toque extra)
- Em `src/components/PrivacyGate.tsx`, acima do título, mostrar lado a lado os rostos `faces.pedro.smile` e `faces.luiza.smile` (64px cada, levemente sobrepostos, com borda `2px` de `var(--bg-elevated)` e `rounded-full`).

#### 4. Limpeza do legado
- Apagar `src/components/MascotPlayground.tsx` e `scripts/slice-mascots.mjs`.
- Apagar de `public/avatars/` os `pedro-*.png`, os `luiza-*.png`, `pedro-sheet-raw.jpg` e `luiza-sheet-raw.jpg` (antigos).
- **Manter** `public/avatars/v2-raw/` (fonte dos sprites, para conseguir regerar).
- Em `src/app/page.tsx`, renderizar `<CoupleMascots />` no lugar do antigo.

#### 5. Comandos de Validação (PowerShell 5.1)
```powershell
node scripts/slice-characters.mjs
npx tsc --noEmit
npm run lint
npm run build
```
Iniciar `npm run dev`, abrir `http://localhost:3000` (desbloquear com `09082027`) e validar:
1. `_preview.png` gerado: todos os sprites recortados sem fundo branco, jaleco opaco, sem letras dos rótulos nos rostos, estrelinhas do `bonk` presentes e maleta junto da Luíza no `bandage`.
2. **Tamanho estável:** trocar de pose não muda a escala do personagem (comparar a altura em `idle` com a altura em `walk` e `think`: diferença de no máximo 6%).
3. Pedro, Luíza e Bento andam com ciclo de caminhada visível, viram na direção certa e o Bento segue os dois.
4. Arremessar o Pedro contra a parede mostra o `bonk`; um pouso forte leva ao `ko` e dispara o resgate completo (`worried` → corrida → `crouch` → `bandage`), com o Bento junto.
5. Clicar na Luíza: ela não se move e mostra a reação com balão. Clicar no Bento: ele late e dá a corridinha.
6. `Pedido`: `propose` + `moved` → `couple/hands.png` + corações.
7. Balões com avatar de rosto, nunca cortados. `Esconder`/`Mostrar` persiste após reload.
8. Desktop (`1280×800`) e Mobile (`390×844`): zero overflow, **0 erros no console, 0 erros 404**. Encerrar o servidor ao final.

---

### Critérios de Aceitação
- [ ] `scripts/slice-characters.mjs` gera os 45 PNGs (14 do Pedro, 12 da Luíza, 6 do Bento, 1 do casal, 12 rostos) com transparência correta, escala consistente por sheet e `sprite-manifest.ts` automático; falha com código 1 se a contagem não bater.
- [ ] `CoupleMascots.tsx` com caminhada animada, comportamento autônomo, arremesso (`air`/`bonk`/`ko`/`hurt-sit`), resgate da Luíza (`worried`/`crouch`/`bandage`), Bento seguindo/latindo e cena do pedido com `couple/hands.png`.
- [ ] Balões com avatar de rosto; `prefers-reduced-motion` respeitado; toggle persistido.
- [ ] Legado removido (`MascotPlayground.tsx`, `slice-mascots.mjs`, PNGs antigos).
- [ ] `tsc`, `lint` e `build` com exit code `0`; validação visual Desktop + Mobile com 0 erros no console e 0 erros 404.

---

### Relatório do Executor (Passo 11)
*(A preencher pelo Executor.)*
