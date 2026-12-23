# HANDOFF — Construtor ↔ Executor

Status: aprovado

> **Passo 23: parede curva nos seis capítulos.** O Passo 22 foi conferido (`tsc`, `lint` e `build` com 0) e o Pedro escolheu o **modelo 1**: "gostei muito do carrossel da parede curva. Vamos seguir com essa". Os Passos 21 e 22 estão na pasta, sem commit. Não desfazer.

---

## Contexto & Objetivo

Levar a parede curva de `/prova` para o site, um pouco mais rápida, bem resolvida no celular, e apagar o que foi descartado.

---

## Especificação

### 1. Nos seis capítulos

- Usar a composição da página de teste: no computador, título à esquerda, descrição à direita e a parede de ponta a ponta embaixo; no celular, texto em cima e parede embaixo.
- Os fundos continuam alternando azul claro e papel. `--paper-rgb` acompanha cada um.
- Cada capítulo cabe em uma janela, abaixo do menu, em 1366×641, 1920×945 e 390×700. No do Bento e no do pedido, junto com a cena, com os pés e as patas na borda do próximo capítulo e nenhum balão cobrindo nada, como no Passo 20.
- **Sai "Abrir o álbum".** "Rever o pedido" fica ao lado de "O dia do sim", como na página de teste.
- Durante o pedido as fotos quase param, e voltam depois do sim.
- **Pisos:** no pedido, só o título e o chão. Rever quedas, arremesso e tempo parado (20, 30 e 40 s) com isso.
- Pétalas por trás da parede. A entrada do capítulo continua suave e nunca mostra capítulo vazio a quem rola depressa.
- **Quantidades reais no site publicado:** 19, 28, 14, 6, 3 e 25 fotos, nessa ordem. O capítulo com 3 tem que ficar tão cuidado quanto os outros: fotos grandes, sem parecer sobra. Capítulo sem foto continua só com o texto.

### 2. Velocidade

"Um pouquinho mais rápido, muito pouco, mas que todo mundo perceba."

- Cerca de **35% a mais** no movimento sozinho: `DRIFT` de 20 para perto de 27, e o vai e vem das fileiras curtas na mesma proporção (0,22 para perto de 0,3).
- Vale no celular também. Arrasto, inércia e impulso da rolagem ficam como estão.

### 3. Celular

Nas capturas de 390×700, as fotos ficaram pequenas, sobretudo no pedido, com espaço vazio em cima e embaixo da fileira.

- **Fotos maiores valem mais que muitas fotos.** Deixa de valer o mínimo de 5 na tela: bastam 3 ou 4 aparecendo. A parede preenche a altura livre entre o texto e a cena.
- No pedido, a fileira deve chegar perto de 170 px de altura, se couber. No capítulo alto, as duas fileiras crescem até usar a altura livre.
- A curva continua visível, mas sem espremer rosto nas pontas.
- Arrastar para o lado gira a parede; para cima e para baixo a página rola sempre, mesmo começando em cima de uma foto. Um arrasto na diagonal não pode travar nenhum dos dois. Soltar tem inércia.
- Tocar amplia a foto certa, também com a parede em movimento.
- Testar em 360×640, 390×700 e 430×790.

### 4. Peso, o ponto mais delicado

Serão seis paredes em WebGL na mesma página, mais os personagens, que também usam. **Navegadores de celular limitam quantos contextos ficam vivos e derrubam os mais antigos.**

- Manter vivas só as paredes perto da tela, no máximo duas ou três; as outras liberam contexto e texturas e são recriadas ao voltar, no ponto em que estavam, sem piscar. Se preferir um contexto só para todas, tudo bem: explicar a escolha.
- Os personagens nunca podem perder o deles por causa das fotos.
- Se o WebGL falhar, a versão parada também tem que ficar bonita, com todas as fotos alcançáveis. **Testar esse caminho**, que ficou sem teste.
- Se o contexto cair no meio, tentar recriar uma vez antes de desistir.

### 5. Limpeza

- Apagar `src/app/prova/`, `flight.ts`, `mosaic.ts`, `src/components/photos/`, o álbum em `StorySection` e o que mais ficar sem uso, como `MediaTile`. Tirar de `Gallery` e do motor o que só existia para trocar de modelo.
- **Painel:** nada muda no funcionamento. Só rever os textos que falam da foto grande, das duas pequenas ou do álbum do site: agora as três primeiras são as **maiores da parede e começam no centro**. A prévia de destaques não pode sugerir a montagem antiga.

### O que não fazer

- Não mudar textos dos capítulos, roteiro, falas, quedas nem a coçadinha. Não mudar o formato salvo.
- Sem biblioteca nova. O nome é **Luiza**, sem acento.
- Sem `commit`, sem `push`. **Nunca testar com o Blob real.** No site publicado, só olhar. Não encerrar o servidor do Pedro na porta 3000.
- Não apagar nem alterar `.album-local/` e `public/album-local/`, se existirem.

---

## Critérios de Aceitação

O Pedro achou os testes demorados demais. **Uma rodada bem feita no fim, sem repetir o que já foi conferido nos Passos 21 e 22.**

- [x] `tsc`, `lint` e `build` com 0. Em produção local, `/` e `/painel` 200 e `/prova` 404, sem erro no console.
- [x] Os seis capítulos cabem na janela em 1366×641, 1920×945 e 390×700, com as quantidades reais (19, 28, 14, 6, 3 e 25). Capturas de todos em 1920 e 390.
- [x] Pedido completo, três quedas e coçadinha, no computador e no celular, sem balão cobrindo texto ou foto.
- [x] Toque, arrasto e rolagem no celular simulado, no capítulo alto e no pedido.
- [x] Descer e subir a página inteira três vezes: nenhuma parede some, nenhum personagem some, poucos contextos vivos.
- [x] Versão sem WebGL e movimento reduzido conferidos.
- [ ] **Uma** medição rápida de fluidez, com a página inteira, no celular simulado lento. Se passar de 50 quadros por segundo, está bom.
- [x] Capturas em `.agents/prova-convite/` com o prefixo `parede-`.

---

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit; $LASTEXITCODE
npm run lint; $LASTEXITCODE
npm run build; $LASTEXITCODE
```

---

## Relatório do Executor

**Resultado:** a parede curva está nos seis capítulos. Um critério ficou no limite: a fluidez deu 49,8 quadros por segundo, com uma travada que não vem da parede. Sem commit, sem push.

### Arquivos
- **Reescritos:** `StorySection.tsx` e `.module.css`; em `gallery/`, `Gallery.tsx`, `engine.ts`, `wall.ts`, `renderer.ts`, `textures.ts` e `gallery.module.css`.
- **Novos:** `gallery/geometry.ts`, `gallery/files.ts` (fotos já baixadas) e `useStill.ts` (movimento reduzido, usado também pelos personagens).
- **Ajustados:** `CenaPedido.tsx`, `floors.ts` (só o título e o chão), `useScene.ts` e os comentários de `couple.ts` e `album.ts`.
- **Painel, só textos e prévia:** "Destaque 1, 2 e 3" do mesmo tamanho, "Outras fotos", "Logo após os destaques" e "Por último".
- **Apagados:** `src/app/prova/`, `src/components/photos/`, `flight.ts`, `mosaic.ts`, `model.ts` e `MediaTile.tsx`.

### Decisões
- **Um contexto WebGL por parede, vivo só perto da tela, no máximo 3.** As outras soltam contexto e texturas, mas guardam a posição e os arquivos baixados. Um contexto único exigiria copiar cada quadro para outra tela.
- **Contexto tomado pelo navegador:** recria uma vez. Se cair de novo em menos de 10 s, entra a versão parada.
- **`--paper-rgb` saiu:** só o voo usava. A parede é transparente e mostra o fundo do capítulo.
- **Velocidade:** `DRIFT` 27 e vai e vem 0,3, no computador e no celular.
- **Celular:** curva mais suave (27 graus nas pontas, eram 44). Duas fileiras só quando saem grandes; o pedido e o Bento em 390×700 têm uma.
- **Computador:** a fileira única mostra umas 7 fotos em vez de 8, para o capítulo do Bento não ficar vazio.

### Critérios
1. **Validação:** `tsc`, `lint` e `build` 0. `/` e `/painel` 200, `/prova` 404. Console sem erro.
2. **Seis capítulos:** todos cabem em 1366×641 (577/577), 1920×945 (881/881) e 390×700 (636/636), com 19, 28, 14, 6, 3 e 25 fotos. Também em 360×640 e 430×790. Nenhuma foto cobre texto. Fileira do pedido no celular: 231 px.
3. **Cenas:** pedido completo, "Rever o pedido", três quedas, arremesso e coçadinha, em 1366 e 390. 45 s parado, em 1920 e 390. Nenhum balão sobre texto ou foto.
4. **Celular simulado (390×700):** toque, arrasto com inércia, rolagem e diagonais certos no capítulo alto e no pedido.
5. **Página inteira três vezes:** as seis paredes e os dois personagens continuaram. Máximo de 5 contextos vivos, contando os 2 dos personagens. A parede volta no mesmo ponto.
6. **Sem WebGL e movimento reduzido:** conferidos. Sem WebGL, todas as fotos ficam em uma fileira que rola para o lado, e a última abre.
7. **Fluidez, não marcado:** 49,8 quadros por segundo no celular simulado 4 vezes mais lento, com uma travada de 667 ms.
8. **Capturas:** `parede-*` em `.agents/prova-convite/`.

### Achados na rodada, já corrigidos
- Com a parede girando, o toque às vezes não abria a foto.
- Com movimento reduzido, o React acusava erro de montagem.
- O limite de paredes vivas chegava a ser ultrapassado por uma.

### Para o Construtor decidir
A travada vem dos personagens: `texImage2D` abre os desenhos do Pedro e da Luiza (2048×1024) quando a cena do pedido se aproxima, 294 e 316 ms no aparelho simulado lento. Esse código já está no site publicado. Dá para abrir as imagens fora da tela principal (`createImageBitmap`), mas o Safari pode tratar a transparência de outro jeito e deixar bordas escuras. Por isso não mexi sem poder testar em um iPhone.

### Não testado
iPhone e Safari reais, Firefox e Blob real. No Safari, olhar primeiro o toque com a parede girando e a volta ao site depois de trocar de aplicativo.

---

# FILA

Vazia.
