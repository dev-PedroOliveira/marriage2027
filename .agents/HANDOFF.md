# HANDOFF — Construtor ↔ Executor

Status: aprovado

> **Passo 11 auditado e aceito pelo Construtor em 22/12/2026, sem correções.** Próximo: Passo 12, aguardando os desenhos novos do Pedro.
>
> Passo 10 aceito em 22/12/2026. O site está no ar em `https://lupemarriage.vercel.app`, com o Blob real funcionando: o Pedro já enviou e publicou foto pelo painel. **Todo push na `main` publica o site.**

---

## Contexto & Objetivo

**Passo 11 — Painel de fotos mais organizado**

O Pedro gostou do painel, mas quer uma tela melhor organizada, com cara de painel comum, **sem precisar seguir a estética do site**. Ele também não achou como remover fotos: a ação existe, mas fica escondida no menu.

1. Refazer a interface de `/painel` (login e editor).
2. Deixar a remoção à vista, com lixeira em cada foto.
3. Permitir apagar do painel também as fotos que vieram com o site.
4. Permitir agir em várias fotos de uma vez.

**Fora do escopo:** o site público, o login (regras e cookie), o envio (`upload.ts` e a rota), arrastar e soltar, textos e legendas, bonequinhos (`# FILA`), commit, push e deploy.

---

## Especificação

### 1. Fotos originais ocultas (dados)

As originais ficam em `public/media` e não podem ser apagadas pelo painel. "Apagar" uma delas significa **ocultar**.

- `src/lib/album.ts`: o `Album` ganha a chave reservada `ocultas` (`HIDDEN_KEY`), com endereços de fotos originais.
- `validateAlbum`: aceita os 5 capítulos **com ou sem** `ocultas`, e devolve sempre a chave (vazia, se faltar). **Os álbuns já publicados não têm essa chave e precisam continuar válidos**, senão o site do Pedro para de atualizar. Em `ocultas`, recusar foto enviada. A regra de não repetir vale para tudo; o limite de 300 conta só os capítulos.
- `initialAlbum()` inclui `ocultas: []`.
- `buildChapters` não muda: já ignora chaves que não são capítulos.
- `storedPhotos` também não muda: uma foto oculta conta como usada e some das guardadas. Conferir que `total` no editor não some as ocultas.
- `src/lib/album-edit.ts`: funções puras `hidePhotos(album, srcs)` e `restoreHidden(album)` (voltam para as guardadas), e versões para várias fotos de tirar e de mudar de capítulo.

### 2. Visual

- Neutro e funcional: fundo cinza muito claro, painéis brancos, bordas finas, texto quase preto, um azul de destaque e vermelho só para apagar. Só a fonte `Plus Jakarta Sans`, sem serifada.
- Sempre claro, mesmo que o site esteja no tema escuro. Cores definidas dentro do painel, sem alterar as variáveis de `globals.css`.
- Ícones do `lucide-react`, sempre com texto ou `aria-label`.

### 3. Organização da tela

**Computador (≥ 1024 px):** duas colunas.
- **Esquerda, fixa (cerca de 280 px):** os 5 capítulos, cada um com miniatura da foto grande, título e quantidade. Depois de um separador, **"Guardadas"** com a quantidade.
- **Direita:** o item aberto.
- **Topo, fixo:** "Fotos do site", situação ("Tudo publicado" ou "Mudanças não publicadas"), "Descartar", "Salvar e publicar", "Ver o site" e "Sair". "Descartar" e "Salvar" ficam desativados sem mudanças.

**Celular:** uma coluna.
- Topo compacto com título, "Ver o site" e "Sair".
- Capítulos e "Guardadas" em uma fileira de botões que rola para o lado, com título curto e quantidade. Títulos curtos só para o painel, em uma constante: "O começo", "Oito anos", "Medicina", "Bento", "O lugar".
- "Descartar" e "Salvar e publicar" em barra fixa embaixo, só quando há mudança.

**Capítulo aberto**
1. Título completo, quantidade e o botão "Adicionar fotos".
2. **Destaques:** um painel com as três fotos na proporção do site, com etiqueta "Grande", "Pequena 1" e "Pequena 2". No computador, no máximo 420 px de altura, para o álbum aparecer sem rolar muito.
3. **Álbum:** grade de miniaturas quadradas (3 colunas no celular, 5 ou mais no computador), numeradas na ordem do site.

**Guardadas** vira uma tela própria, e não o fim da página. Explicação: "Estas fotos não aparecem no site." Se houver ocultas, um link no fim: "Restaurar fotos apagadas que vieram com o site (N)".

### 4. Ações

**Em cada foto do capítulo**
- **Lixeira** visível no canto (sempre no toque; no computador, ao passar o mouse e no foco do teclado). Tira a foto do capítulo na hora, sem perguntar, e mostra "Foto tirada do capítulo. **Desfazer**" por 6 s. Ela vai para as guardadas.
- Tocar na foto abre o menu atual, reorganizado em grupos: **Destaque** (grande, pequena 1, pequena 2), **Ordem** (antes, depois, começo do álbum, fim do álbum) e **Mais** (mudar de capítulo, tirar do capítulo).

**Em cada foto guardada**
- Tocar abre: "Colocar em…" (escolhe o capítulo) e "Apagar".
- Foto enviada: "Apagar" pede confirmação ("Não dá para desfazer") e usa `apagarFoto`, com a regra atual de não estar no álbum publicado.
- Foto original: "Apagar" a coloca em `ocultas`. Entra como mudança a publicar e pode ser desfeita.

**Várias de uma vez**
- Botão "Selecionar" no álbum e nas guardadas. As fotos passam a marcar e desmarcar, e uma barra mostra "N selecionadas" com as ações: no álbum, "Mudar de capítulo" e "Tirar"; nas guardadas, "Colocar em…" e "Apagar".
- "Apagar" com fotos enviadas e originais juntas: uma confirmação só, dizendo quantas serão apagadas para sempre. Se alguma falhar, manter essa na tela e avisar quantas falharam.
- "Cancelar" ou trocar de tela limpa a seleção.

"Desfazer" volta só aquela ação e não pode apagar mudanças feitas depois; se houve outra mudança, o aviso some.

### 5. Código
- Dividir `AlbumEditor.tsx` em componentes dentro de `src/app/painel/` (navegação, destaques, grade, guardadas, menu, barra de salvar). O estado fica em um lugar só.
- Preservar o que já funciona: conflito entre aparelhos, aviso ao sair com mudanças, progresso e nova tentativa de envio, foco preso no `<dialog>`, `requirePainel()` em toda action.
- Sem dependências novas.
- Atualizar `.agents/rules/projeto.md` (chave `ocultas` e visual próprio do painel).

---

## Critérios de Aceitação

- [x] Um álbum salvo no formato antigo (sem `ocultas`) abre no painel e no site sem erro e sem mudar nada.
- [x] A lixeira tira a foto com um toque, e "Desfazer" a devolve para a mesma posição.
- [x] Original apagada some do painel e do site depois de publicar, continua sumida após recarregar e volta com "Restaurar".
- [x] Foto enviada pode ser apagada para sempre, e nunca enquanto estiver no álbum publicado.
- [x] Seleção múltipla funciona para mudar de capítulo, tirar, colocar e apagar.
- [x] Capítulos + guardadas + ocultas é sempre igual ao total de fotos, exceto após apagar uma enviada (testar com ações aleatórias, em script fora do repositório).
- [x] Trocar destaques, enviar, publicar, descartar, conflito em duas abas e sair continuam funcionando.
- [x] Painel claro e legível com o site no tema escuro; site público idêntico ao de antes nos dois temas.
- [x] Em 390×844 e 1280×800: sem overflow, botões de toque com pelo menos 44 px, tudo acessível por teclado, 0 erros no console.
- [x] `tsc`, `lint` e `build` com exit code `0`; `/` continua estática (`○`).

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit; "tsc=$LASTEXITCODE"
npm run lint; "lint=$LASTEXITCODE"
npm run build; "build=$LASTEXITCODE"
```
- Testar em modo local com `npm run dev` (sem `BLOB_READ_WRITE_TOKEN`). Se a porta 3000 já estiver em uso, é o servidor do Pedro: usar esse mesmo e não encerrar.
- **Não testar no site publicado nem com o Blob real:** as fotos do Pedro estão lá.
- Ver a tela no navegador nos dois tamanhos antes de aprovar. No fim, apagar só os arquivos de teste criados em `.album-local/` e `public/album-local/`.

---

## Pendências do Pedro (o Executor não faz)

- [ ] Autorizar commit e push, que já publicam o painel novo.
- [ ] Organizar as fotos dos capítulos. Pode começar já no painel atual: nada se perde com a troca.

---

## Relatório do Executor

- **Status final:** `aprovado` (22/12/2026).
- **Feito:** chave `ocultas` e funções para várias fotos em `src/lib/`; painel refeito e dividido em componentes em `src/app/painel/`, com o estado só em `AlbumEditor.tsx`; `layout.tsx` próprio com as cores; `projeto.md` atualizado. Sem dependências novas.
- **Não alterados:** site público (`src/components`, `src/data`, `globals.css`, `page.tsx`), autenticação, `album-store.ts`, `actions.ts`, `upload.ts` e a rota de envio.

**Comandos executados**
- `npx tsc --noEmit` = 0; `eslint` = 0; `npm run build` = 0, com `/` estática (`○`). Senha fora de `.next/static` e do repositório.

**Evidências: lógica** (script fora do repositório, 36 testes)
- Álbum sem `ocultas` é válido e gera os mesmos capítulos. `ocultas` recusa foto enviada, repetida ou desconhecida. O limite de 300 conta só os capítulos.
- 5.000 ações aleatórias: capítulos + guardadas + ocultas é sempre igual ao total.

**Evidências: formato antigo em produção**
- Build com um álbum antigo já salvo no Blob **emulado**: o site usou a ordem salva, sem erro. No painel, o mesmo formato abriu sem mudança pendente.

**Evidências: navegador (Chrome headless, `dev` do Pedro na porta 3000, modo local)**
- Lixeira com um toque; "Desfazer" devolve à mesma posição, dura 6 s e some após outra mudança.
- Original apagada: some do painel e do site, continua sumida após recarregar e volta com "Restaurar".
- Enviada: apagar fica bloqueado enquanto está publicada e funciona depois.
- Seleção múltipla: mudar de capítulo, tirar, colocar e apagar. Mistura de enviada, original e bloqueada: uma confirmação, com cada quantidade.
- Destaques, envio com falha e nova tentativa, publicar, descartar, conflito em duas abas e sair: ok. Action sem cookie recusada.
- Site no tema escuro: painel claro, com contraste de pelo menos 4,5:1 nos textos da tela do capítulo.
- 390×844, 1024×768 e 1280×800 sem overflow. Celular: botões com 44 px ou mais. Destaques no computador: até 408 px.
- Teclado: Enter abre o menu, o foco fica preso, Esc fecha e devolve o foco. 0 erros no console.
- Não testado em celular físico, no Safari nem com o Blob real.

**Decisões de detalhe**
1. "Desfazer" também aparece ao mudar de capítulo, colocar, restaurar e descartar.
2. Reenvio de foto que falhou vai para o capítulo de origem, mesmo com outra tela aberta.
3. Apagar só originais não pede confirmação, porque dá para desfazer. Em uma mistura com enviadas, elas voltam por "Restaurar".

**Risco para o Construtor**
- **Voltar para a versão anterior do site deixa de ser simples.** Depois do primeiro salvamento no painel novo, o álbum passa a ter `ocultas`, e o código do Passo 10 recusa esse formato. Se for preciso voltar, será necessário também remover a chave do último álbum salvo.
- Seguem abertos os riscos do Passo 10 sobre tentativas de senha (login fora do escopo deste passo).

- **Erros / Pendências do Executor:** nenhum. Arquivos de teste removidos e site local de volta ao álbum inicial. Sem commit, push ou deploy.

---

# FILA — Passo 12: Novos Bonequinhos do Pedro (Pedro, Luíza & Bento) + Interação Refeita

> **O Executor NÃO deve executar esta seção.** O Pedro adiou os bonequinhos em 21/12/2026. Ela só vale quando o Construtor a promover para o topo, com `Status: pronto-para-executar`.

### Resolver antes de promover (auditoria de 21/12/2026)

1. **Caminhada (decidido em 22/12/2026):** os quadros atuais não formam um ciclo, então o Pedro vai gerar desenhos novos: `pedro-walk.jpg` e `luiza-walk.jpg` em `public/avatars/v2-raw/`, com 4 quadros cada (contato, passagem, contato oposto, passagem), todos andando para a esquerda. Os `walk-*` das folhas `*-body.jpg` deixam de ser usados. Se não ficarem bons: `walk-1` com balanço de boneco de papel.
2. **As imagens não olham todas para a esquerda.** `bonk`, `propose` e o `walk-3` do Pedro olham para a direita. O manifesto precisa do lado original de cada sprite.
3. **`couple-hands` não é o casal em pé de mãos dadas.** É o Pedro ajoelhado com a aliança e a Luíza dando a mão. A cena do pedido deve usar a figura assim.
4. **Recorte:** a remoção a partir das bordas não alcança áreas brancas fechadas (entre braço e corpo, por exemplo). Elas apareceriam no tema escuro.
5. **Lugar na página:** o Pedro não tem preferência (22/12/2026). O Construtor definiu uma **cena própria depois de "Nossos planos"**, e não fixos no rodapé, para não cobrir a carta e as fotos. A seção 2 abaixo ainda descreve a versão fixa e precisa ser reescrita.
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

### Relatório do Executor (Passo 12)
*(A preencher pelo Executor.)*
