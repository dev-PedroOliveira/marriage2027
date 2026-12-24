# HANDOFF — Construtor ↔ Executor

Status: aprovado

> **Passo 29: cartas com cara de papel, "Virada do ano" à meia-noite e mais pétalas.** O Passo 28 (cartas em 3D) foi auditado e aceito: é a base, e o que não está aqui não muda.

---

## Contexto & Objetivo

O Pedro aprovou as cartas em 3D e pediu três coisas:
1. O verso não pode parecer um plano chapado: textura de papel, amassado leve e sinal de que há uma carta dentro. Depois pediu o amassado também na frente.
2. A carta grande e a "Virada do ano" pareciam a mesma. A grande é para antes da meia-noite; a "Virada do ano" passa a abrir só em 1º de janeiro.
3. Mais pétalas passando, no site todo, sem pesar no visual.

**A referência é o protótipo:** `.agents/prototipo-varal/varal.html` e as capturas da mesma pasta (`verso-*.png`, `carta-grande-*.png`, `computador.png`, `notebook.png`, `celular.png`). Ele é fixo a partir de agora. O link "teste" e a carta grande de mentira existem só nele.

---

## Especificação

### 1. Papel dos dois lados

- Copiar `.agents/prototipo-varal/relevo.webp` para `public/convite/`. Vermelho e verde são a inclinação do papel; azul é a silhueta da carta de dentro. **Não calcular o relevo no navegador**: leva 2,5 s.
- O relevo entra na luz do shader, não pintado na textura, para o amassado mudar enquanto a carta gira. Força, volume do verso e espelhamento por carta (cada uma com um amassado) estão no protótipo.
- A carta de dentro aparece difusa. Contorno nítido vira moldura, e isso já foi recusado. Sem o traço claro que havia na borda do verso.
- Textos nítidos, com contraste de pelo menos 4,5:1 também nas partes sombreadas.
- Na versão em CSS (sem WebGL2), frente e verso usam um papel parecido, em imagem.
- **A frente usa o mesmo relevo, mais leve** (0,46, contra 0,62 no verso), para não brigar com a dobra. O lacre fica liso: é cera. Os títulos continuam nítidos.

### 2. As cartas

- `virada-2027` passa a abrir em `2027-01-01T00:00:00-03:00`. Mensagem, id e as outras três datas não mudam.
- No verso dela: `Abre em 1º de janeiro` (com "1º"; `formatDay` pode devolver "1 de janeiro").
- As quatro com a cor cheia, sem a versão apagada das fechadas. A que já pode abrir mostra `Já pode abrir` na frente, embaixo do lacre, e `Abrir a carta` no verso. Depois de lida, sai o aviso da frente e o verso diz `Ler de novo`.
- Quem estiver com a página aberta na virada vê a carta liberar sem recarregar.
- Frase da seção: `Quatro cartas guardadas para os nossos dias. Vire cada uma para ver quando abre.`
- A carta grande cresce: envelope com largura `min(100%, 38rem, 84svh)`. O texto, o jeito de abrir e a carta aberta não mudam.

### 3. Pétalas

- Uma brisa contínua, da capa ao rodapé: 9 no celular e até 20 no computador, com tamanhos, velocidades e transparência diferentes. Ao passar de uma parte para outra, uma rajada curta. Valores no protótipo.
- Um único `canvas` 2D fixo, no lugar de `Petals.tsx`. Acima do fundo das seções e abaixo de fotos, textos, cartas e personagens: `z-index` 1, e o conteúdo com 2 ou mais, inclusive em `finale/`. Nunca recebe toque.
- **Sombra das cartas sempre atrás da carta.** Criar um contexto de empilhamento no botão põe a sombra na frente e deixa tudo cinza (já aconteceu duas vezes).
- Acompanham de leve a rolagem. Na capa, passam pelo céu, sem cobrir o nome, a contagem nem as fotos das flores.
- Param com a aba escondida, com foto ampliada ou carta aberta. Durante o pedido, metade. Não existem com movimento reduzido nem na tela da senha.

### O que não fazer

- Não mudar os planos, a foto, o fio, o giro das cartas, os capítulos, as cenas, a parede de fotos nem o painel. Nenhum enfeite além do que está aqui.
- Sem biblioteca nova. O nome é **Luiza**, sem acento.
- Sem `commit`, sem `push`. **Nunca testar com o Blob real.** Não encerrar o servidor do Pedro na porta 3000. Não mexer em `.album-local/` nem em `public/album-local/`.

---

## Critérios de Aceitação

Uma rodada bem feita no fim, sem medição de quadros por segundo.

- [x] `tsc`, `lint` e `build` com 0. Em produção local, `/` e `/painel` 200, sem erro no console.
- [x] Frente e verso lado a lado com o protótipo em 1905×928, 1366×641 e 390×700, parado e no meio do giro. Conferir também 360×640. Versão sem WebGL2.
- [x] Datas simuladas: 24/12/2026 (as quatro fechadas), 31/12 às 23h59 passando para 1º/01 com a página aberta, 14/04, 09/07 e 09/08/2027.
- [x] Carta grande: envelope inteiro na janela nos quatro tamanhos; abrir e ler.
- [x] Pétalas na capa, em cada capítulo, na carta, no varal e nos planos: sempre atrás do conteúdo, sem atrapalhar toque, arraste e rolagem. Pausas e movimento reduzido.
- [x] Sem rolagem lateral. Paredes, personagens e cartas continuam aparecendo depois de descer e subir a página.
- [x] Capturas em `.agents/prova-convite/` com o prefixo `papel-`.

---

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit; $LASTEXITCODE
npm run lint; $LASTEXITCODE
npm run build; $LASTEXITCODE
```

---

## Relatório do Executor

**Entregue em 24/12/2026**, já com o amassado na frente (versão das 01:12 deste arquivo). Sem `commit` nem `push`. O servidor da porta 3000 não foi tocado, e nada foi testado com o Blob real.

**Arquivos**
- Cartas: `shaders.ts`, `renderer.ts`, `faces.ts`, `engine.ts` e `text.ts` em `src/components/finale/card/`; `LetterLine.tsx` e `line.module.css`.
- Imagens novas em `public/convite/`: `relevo.webp` (cópia do protótipo), `envelope-papel.webp` e `verso-papel.webp` (versão em CSS), geradas por `scripts/convite/papel.mjs` com a mesma conta de luz do shader.
- Datas: `couple.ts` (só a data da `virada-2027`) e `formatDay` em `letters.ts` (garante o "1º").
- Pétalas: `src/components/petals/` (`Petals.tsx`, `flight.ts`, `breeze.ts` e o CSS), no lugar de `Petals.tsx` e `Petals.module.css`, apagados. `breeze.ts` é por onde a foto ampliada, a folha da carta e o pedido mandam parar ou reduzir.
- Só empilhamento ou esse aviso: `capa.module.css`, `StorySection`, `Lightbox.tsx`, `LetterSheet.tsx`, `plans.module.css`, `finale.module.css` e `page.tsx`. `LetterSection.module.css`: largura do envelope.

**Diferenças em relação ao protótipo**
- O `z-index` 2 fica no conjunto das cartas, nunca no botão: a sombra continua atrás de cada carta, e as pétalas passam atrás das duas.
- A seção da carta grande manteve a renda e os espaços de hoje; só o envelope cresceu.
- As pétalas saem por um lado e voltam pelo outro também nos saltos do menu.
- Na versão em CSS, as quatro cartas têm o mesmo amassado, e ele não muda com o giro.

**Resultado de cada critério** (Chrome, com toque simulado)
1. `tsc`, `lint` e `build` 0. `/` e `/painel` 200, e nenhum erro no console de `/`.
2. Posições a no máximo 1 px do protótipo nos quatro tamanhos. Frente e verso comparados parados e no meio do giro (densidade 2). Sem WebGL2, as cartas aparecem com papel e viram.
3. Datas: todas certas, inclusive 31/12 passando para 1º/01 com a página aberta.
4. Envelope grande inteiro na janela nos quatro tamanhos (altura até 603 de 641 px no notebook). Abre e se lê.
5. Pétalas: 9 no celular, 14 em 1366 e 20 em 1905; atrás do conteúdo em todas as partes, sem receber toque. Param com aba escondida, foto ampliada e folha da carta; metade no pedido; rajada na troca de parte; nenhuma na tela da senha nem com movimento reduzido.
6. Rolagem lateral 0. Paredes, personagens e cartas aparecem depois de descer e subir. No máximo 5 contextos WebGL vivos.
7. 28 capturas `papel-` (sete por tamanho).

**Contraste** (fundo mais escuro atrás das letras, carta parada, em 1366 e 390): verso 5,4 ou mais, frente 5,0 ou mais, com uma exceção. No celular, a dobra desenhada do envelope cruza o "s" final de "9 anos / de nós dois" e ali cai para 3,6. É a dobra, não o amassado; o protótipo tem o mesmo cruzamento.

**Para o Construtor decidir**
- "Carta aberta" foi entendida como a folha das cartas do varal. Com a carta grande aberta, as pétalas continuam passando atrás do papel: ela não fecha, e pararia tudo até o fim da visita.

**Não testado:** iPhone, Safari e Firefox. FPS não foi medido, como combinado.

---

# FILA

Vazia.
