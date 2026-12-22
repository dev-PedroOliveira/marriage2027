# HANDOFF (FILA) — Passo 9: Novos Bonequinhos do Pedro (Pedro, Luiza & Bento) + Interação Refeita

> Rascunho na fila. O Construtor copia este conteúdo para `.agents/HANDOFF.md` depois de auditar o Passo 8. **O Executor não deve rodar este arquivo direto.**

Status: na-fila

---

## Contexto & Objetivo

O Pedro **desenhou/gerou e aprovou ele mesmo** um conjunto novo de personagens (estilo caricatura 2D, jaqueta marrom no Pedro, jaleco na Luiza, e o **Bento**). Esses sprites **substituem por completo** os bonequinhos antigos. O Pedro também reprovou a interação anterior ("muito ruim"). Os motivos técnicos foram:
- Cada pose era redimensionada para a mesma altura, então o personagem "mudava de tamanho" quando trocava de pose.
- Eram poses estáticas deslizando pela tela, sem ciclo de caminhada.
- A física de colisão com `[data-ledge]` era instável com o scroll.

Neste passo vamos:
1. Recortar os 8 sheets novos em sprites PNG transparentes com **escala consistente por personagem**, gerando um manifesto tipado automaticamente.
2. Reescrever a camada de personagens do zero (`src/components/mascots/`). O "chão" fica fixo na base da viewport, com **caminhada animada**, comportamento autônomo, arremesso do Pedro, resgate da Dra. Luiza, Bento seguindo os dois e a cena do pedido com o sprite do casal de mãos dadas.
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
| `proposal.jpg` | pedro-propose (ajoelhado com aliança), luiza-moved (emocionada, mãos no rosto), couple-hands (os dois de mãos dadas, figura única) | 3 |

---

## Especificação / Arquivos

### 1. Script de recorte por componentes conectados (`scripts/slice-characters.mjs`)
Substitui `scripts/slice-mascots.mjs` (apagar o antigo). Usa o `sharp` já instalado.

**Algoritmo (obrigatório):**
1. Carregar cada sheet como RGBA cru.
2. **Remover o fundo com flood-fill BFS a partir de todas as bordas**, marcando como transparentes só os pixels quase brancos conectados ao fundo externo (`r,g,b >= 235`). **Nunca** remover branco globalmente: o jaleco, os olhos, os dentes e os tênis brancos precisam ficar opacos. Aplicar uma suavização de 1px na borda (pixels claros, `>= 215`, adjacentes ao fundo recebem alpha parcial) para não sobrar halo.
3. **Rotular componentes conectados** dos pixels opacos (`alpha > 20`, vizinhança 8).
4. Tratar os componentes pequenos conforme o `mode` do sheet:
   - `mode: "merge"` (todos, menos faces): componentes com área `< 12%` da mediana dos componentes grandes são **fundidos ao componente grande mais próximo** se a distância entre bounding boxes for `<= 90px`; caso contrário, descartados. Isso preserva as estrelinhas do `bonk`, a espiral do `ko`, as linhas de latido do Bento e a maleta da Luiza.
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

### 2. Nova camada de personagens (`src/components/mascots/CoupleMascots.tsx` + `src/components/mascots/brain.ts`)
- `"use client"`. Overlay `fixed inset-0 z-30 pointer-events-none overflow-hidden`. Só os sprites e controles recebem `pointer-events-auto`.
- **Renderização:** `<img>` absoluto (`// eslint-disable-next-line @next/next/no-img-element`) posicionado com `transform: translate3d(x, y, 0) scaleX(dir)` e `transform-origin: bottom center`. **Tamanho na tela = `w,h` do manifesto × `displayScale`**, em que `displayScale = alturaAlvo / BASE_HEIGHT.human`. A altura-alvo humana é `124px` em telas `>= 640px` e `88px` no mobile; o Bento usa o mesmo `displayScale`, então ele já sai proporcional. **Nunca** forçar a mesma altura para poses diferentes.
- **Âncora:** o ponto `(x, floorY)` é o **centro inferior** do sprite. Com `floorY = innerHeight - 14px` (respeitar `env(safe-area-inset-bottom)` no iOS).
- **Loop único** de `requestAnimationFrame` (`dt` limitado a `0.033`). O estado vive em `useRef` (máquina de estados em `brain.ts`), e o React só re-renderiza quando muda o sprite, o balão ou a posição. A posição vai direto no `style.transform` via ref, **sem `setState` por frame**.
- **Pré-carregar** todos os sprites do manifesto antes de mostrar os personagens (fade-in de 300ms quando tudo carregar).
- **Ciclo de caminhada:** `walk-1 → walk-2 → walk-3 → walk-2` a **9 fps** enquanto anda (velocidade de `70px/s`; correndo a `190px/s` e 13 fps). Bento: `walk-1 ↔ walk-2` a 8 fps (andando) e `run-1 ↔ run-2` a 12 fps (correndo). Virar com `scaleX(-1)` conforme a direção. **Os sheets desenham os personagens andando para a ESQUERDA**, então ajuste o sinal: `dir = 1` quando vão para a esquerda.

**Comportamento autônomo (quando ninguém está interagindo):**
- **Pedro e Luiza:** a cada `3.5–7s` sorteiam uma ação: andar até um X aleatório (dentro de `[60, innerWidth-60]`), `wave`, `think` (2.5s), `sit` (4–6s) ou "ir até o outro" (andam até ficar a `~70px` de distância e trocam um balão curto).
- **Bento:** segue quem estiver mais longe do centro, a `~55px` de distância. Se a distância passar de `220px`, corre; se for menor, anda. Parado, alterna entre `sit` e `bark` (o `bark` dura 0.8s e mostra o balão "Au au! 🐾" com 30% de chance).
- Com `prefers-reduced-motion`, **não há** comportamento autônomo nem caminhada: os três ficam parados em `idle`/`sit` e só reagem a cliques (trocando sprite e balão).

**Interações:**
1. **Arrastar e arremessar o Pedro** (Pointer Events + `setPointerCapture`, `touch-action: none` só no Pedro):
   - Arrastando: sprite `air` e balão com rosto `surprised` ("Ei, me põe no chão!").
   - Ao soltar: física com gravidade `1800 px/s²` e velocidade de arremesso limitada a `±1400 px/s`. Teto em `y = 80` (abaixo da Navbar).
   - **Batida na parede lateral** com `|vx| > 450`: mostrar o sprite `bonk` encostado na parede por `350ms` e depois continuar caindo (`vx *= -0.25`).
   - **Pouso:** com `vy > 900`, sprite `ko` + balão (rosto `sleeping`) "Tô vendo estrelas..."; com `vy` entre `350` e `900`, sprite `hurt-sit` + balão (rosto `surprised`) "Socorro, Dra. Luiza!"; com `vy < 350`, volta direto para `idle`.
2. **Resgate da Dra. Luiza** (sempre que o Pedro entrar em `ko` ou `hurt-sit`):
   - Balão (rosto `surprised`) "Ai meu Deus, o que você tá fazendo?! Deixa eu cuidar dele…" e sprite `worried` por 0.7s.
   - Corre até ficar a `~60px` do Pedro, usando o ciclo de caminhada a 13 fps.
   - Faz `crouch` por 1.2s e depois `bandage` por 2.4s, com balão (rosto `thinking`) rotativo:
     - "Diagnóstico: teimoso e apaixonado. Alta liberada!"
     - "Prescrição: 1 beijo e menos voo livre até 09.08.2027."
     - "Batimentos acelerados… normal, olhando pra mim."
   - O Pedro vai para `hurt-scratch` por 1.2s e depois `idle`, com balão (rosto `smile`) "Obrigado, Dra. Luiza 💙".
   - **Bento** corre junto até o Pedro e fica em `bark` durante o resgate.
3. **Tentar mexer na Luiza** (pointerdown): ela **não sai do lugar**. Faz `jump` por 0.5s (com shake horizontal de 6px), depois `think` por 2s, com balão (rosto `surprised` e depois `wink`) rotativo:
   - "Ei! A médica aqui sou eu."
   - "Sem amassar o jaleco da UERJ."
   - "Em mim ninguém mexe — tenta jogar o Pedro 😉"
4. **Clicar no Bento:** `bark` + balão "Au au!" e depois uma corridinha de ida e volta (`run`) de `~160px`.
5. **Cena do pedido** (botão `Pedido`, com ícone `Heart`; ou duplo clique no Pedro):
   - Pedro e Luiza andam até ficar a `90px` de distância, no centro da tela.
   - Pedro passa para `propose` + balão (rosto `smile`) "Casa comigo dia 09.08.2027?"; Luiza passa para `moved`.
   - Depois de 2.2s, **os dois sprites são trocados pelo único `couple/hands.png`**, centralizado entre eles, com balão (rosto `wink` da Luiza) "Mil vezes sim!! 💙" e 5 corações azul bebê subindo (Framer Motion) por 3.5s.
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

### 3. Faces no PrivacyGate (toque extra)
- Em `src/components/PrivacyGate.tsx`, acima do título, mostrar lado a lado os rostos `faces.pedro.smile` e `faces.luiza.smile` (64px cada, levemente sobrepostos, com borda `2px` de `var(--bg-elevated)` e `rounded-full`).

### 4. Limpeza do legado
- Apagar `src/components/MascotPlayground.tsx` e `scripts/slice-mascots.mjs`.
- Apagar de `public/avatars/` os `pedro-*.png`, os `luiza-*.png`, `pedro-sheet-raw.jpg` e `luiza-sheet-raw.jpg` (antigos).
- **Manter** `public/avatars/v2-raw/` (fonte dos sprites, para conseguir regerar).
- Em `src/app/page.tsx`, renderizar `<CoupleMascots />` no lugar do antigo.

### 5. Comandos de Validação (PowerShell 5.1)
```powershell
node scripts/slice-characters.mjs
npx tsc --noEmit
npm run lint
npm run build
```
Iniciar `npm run dev`, abrir `http://localhost:3000` (desbloquear com `09082027`) e validar:
1. `_preview.png` gerado: todos os sprites recortados sem fundo branco, jaleco opaco, sem letras dos rótulos nos rostos, estrelinhas do `bonk` presentes e maleta junto da Luiza no `bandage`.
2. **Tamanho estável:** trocar de pose não muda a escala do personagem (comparar a altura em `idle` com a altura em `walk` e `think`: diferença de no máximo 6%).
3. Pedro, Luiza e Bento andam com ciclo de caminhada visível, viram na direção certa e o Bento segue os dois.
4. Arremessar o Pedro contra a parede mostra o `bonk`; um pouso forte leva ao `ko` e dispara o resgate completo (`worried` → corrida → `crouch` → `bandage`), com o Bento junto.
5. Clicar na Luiza: ela não se move e mostra a reação com balão. Clicar no Bento: ele late e dá a corridinha.
6. `Pedido`: `propose` + `moved` → `couple/hands.png` + corações.
7. Balões com avatar de rosto, nunca cortados. `Esconder`/`Mostrar` persiste após reload.
8. Desktop (`1280×800`) e Mobile (`390×844`): zero overflow, **0 erros no console, 0 erros 404**. Encerrar o servidor ao final.

---

## Critérios de Aceitação
- [ ] `scripts/slice-characters.mjs` gera os 54 PNGs (14 do Pedro, 12 da Luiza, 6 do Bento, 1 do casal, 12 rostos) com transparência correta, escala consistente por sheet e `sprite-manifest.ts` automático; falha com código 1 se a contagem não bater.
- [ ] `CoupleMascots.tsx` com caminhada animada, comportamento autônomo, arremesso (`air`/`bonk`/`ko`/`hurt-sit`), resgate da Luiza (`worried`/`crouch`/`bandage`), Bento seguindo/latindo e cena do pedido com `couple/hands.png`.
- [ ] Balões com avatar de rosto; `prefers-reduced-motion` respeitado; toggle persistido.
- [ ] Legado removido (`MascotPlayground.tsx`, `slice-mascots.mjs`, PNGs antigos).
- [ ] `tsc`, `lint` e `build` com exit code `0`; validação visual Desktop + Mobile com 0 erros no console e 0 erros 404.

---

## Relatório do Executor
*(A preencher pelo Executor.)*
