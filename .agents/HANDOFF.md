# HANDOFF — Construtor ↔ Executor

Status: aprovado

> **Passo 30: flores nítidas na capa, parede em ritmo constante e imagem ao compartilhar o link.** O Passo 29 (papel, "Virada do ano" e pétalas) foi auditado, aceito e publicado no commit `6bd58a6`.

---

## Contexto & Objetivo

O Pedro abriu o site publicado no iPhone e viu três coisas:
1. As fotos das flores da capa estão borradas, e uma flor ficou sem foto, só com um círculo azul.
2. As fotos dos capítulos aceleram quando ele rola a página. Quer o contrário: "constante, passando de um lado para o outro de uma forma lenta, mas harmônica".
3. No WhatsApp, o link aparece sem imagem.

**Causas já reproduzidas** no site publicado (`.agents/referencias/celular/`: `flores-iphone.png` é o print dele; `flores-defeito.png` mostra normal, a 30 quadros e com uma foto que falhou; `repetir-defeito.mjs` é o roteiro, com os argumentos `pasta nome 390 700 porta url normal|30|falha`):
- **Borrão:** o iPhone dele estava no Modo Pouca Energia, que limita a página a 30 quadros por segundo. Em `capa/cena.ts`, `laco()` conta todo quadro acima de 24 ms como lento e baixa `nitidez` sem parar: 2 → 1,4 → 1 ponto por pixel, em uma tela que tem 3.
- **Flor vazia:** a foto que falha ao baixar nunca é pedida de novo. Além disso, quando o `ImageBitmap` fica pronto, a flor já guardada em `parada` não é refeita.
- **Parede:** `onScroll()` em `gallery/engine.ts` chama `wall.scroll()`, que soma a rolagem à velocidade.

---

## Especificação

### 1. Nitidez da capa (`src/components/capa/cena.ts`)

- Densidade de partida: até 3 em tela com menos de 600 px de largura; até 2 nas outras.
- Um limite de 30 quadros por segundo **não é lentidão**. Só baixar quando o intervalo **mediano** de 90 quadros passar de 45 ms, contando apenas depois da entrada (`avisou`) e sem os primeiros quadros após uma pausa.
- Baixa uma vez só, e nunca para menos de 2 no celular nem de 1,5 no computador (ou a densidade do aparelho, se for menor).

### 2. Fotos das flores (`cena.ts`, `hortensia.ts`)

- Uma foto só vale como pronta depois de decodificada. Quando ela fica pronta, a `parada` **daquela flor** é refeita.
- Falhou ao baixar: tentar de novo após cerca de 1, 3 e 8 segundos, e também quando a conexão ou a página voltar. Uma foto nova pelo painel continua funcionando.
- **Nunca mostrar o círculo azul vazio.** Tocou antes de a foto chegar: a flor continua fechada, respirando de leve, e abre sozinha assim que a foto fica pronta. Se todas as tentativas falharem, ela segue fechada, e um novo toque tenta outra vez.
- A contagem ("3 de 8") e a florada final só contam flores abertas de verdade. O nome acessível do botão acompanha.
- **A foto preenche o círculo inteiro.** Hoje, com o enquadramento no máximo, ela acaba antes da borda e aparecem lados retos com azul no canto (ver o print). Por baixo dela, desenhar a mesma foto ampliada até cobrir o círculo. O enquadramento escolhido no painel não muda.
- Vale também para o movimento reduzido e para a versão sem canvas.

### 3. Parede dos capítulos (`src/components/gallery/`)

- Tirar o efeito da rolagem: `wall.scroll()`, `onScroll()` e `scrollY`. A velocidade de hoje (`DRIFT`, `SWING`) é a que ele aprovou: não mexer.
- Encostar o dedo para rolar também não pode mudar o ritmo: tirar o `wall.hover()` do `pointerdown` de toque. O toque já usa `pressed` e não depende dele. No computador, o mouse em cima continua deixando mais devagar.
- Continuam: arrastar de lado com inércia, setas, e quase parar durante o pedido.
- Em `textures.ts`, uma foto que falhou tenta de novo, no mesmo ritmo do item 2, em vez de ficar em `failed` para sempre.

### 4. Imagem ao compartilhar

1. Copiar `.agents/prototipo-previa/opcao-1.jpg` (1200×630, 170 KB) para `src/app/opengraph-image.jpg`, sem recomprimir. Simulação da conversa: `.agents/prototipo-previa/previa.html`.
2. Criar `src/app/opengraph-image.alt.txt`: `Para Luiza: Pedro e Luiza sorrindo dentro de uma coroa de hortênsias, em um campo florido em aquarela`.
3. Em `src/app/layout.tsx`, no `metadata`: `metadataBase: new URL("https://lupemarriage.vercel.app")`; `openGraph` com o título e a descrição de hoje, `type: "website"`, `locale: "pt_BR"` e `url: "/"`, sem `images` (o arquivo cuida disso); `twitter: { card: "summary_large_image" }`. Título e descrição em constantes.

Ler antes: `node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/opengraph-image.md`.

## Não fazer

- Não mudar tamanho, lugar nem desenho das flores, a entrada da capa, as pétalas ou a velocidade da parede.
- Não mudar título, descrição nem `robots`. Não gerar a imagem por código nem criar `twitter-image`.
- Não testar com o Blob real. Sem `commit` nem `push`.

---

## Critérios de Aceitação

Uma rodada no fim, em produção local.

- [x] `tsc`, `lint` e `build` com 0. `/` e `/painel` 200, sem erro no console.
- [x] 390×700 com densidade 3: a capa parte de 3 pontos e continua em 3 depois de 20 s com a página limitada a 30 quadros. Com quadros de 60 ms, baixa uma vez e para em 2.
- [x] Uma foto que falha na primeira vez: a flor fica fechada e abre sozinha quando a foto chega. Uma que demora 3 s: igual. Uma que falha sempre: segue fechada, sem círculo azul, e o toque tenta de novo.
- [x] As oito abertas, com fotos deitadas, em pé e bem compridas (741×1600) no enquadramento máximo: sem lado reto nem azul aparecendo. Conferir em 390×700, 360×640, 1366×641 e 1905×928.
- [x] Parede: a distância percorrida em 4 s é a mesma parada, rolando para baixo, rolando para cima e rolando com o dedo em cima dela (diferença de até 5%). Arrastar, tocar e setas continuam.
- [x] HTML de `/` com `og:title`, `og:description`, `og:url`, `og:image` absoluto em `https://lupemarriage.vercel.app`, largura 1200, altura 630, `og:image:alt` e `twitter:card`. O caminho da imagem responde 200, `image/jpeg`, com os mesmos bytes do arquivo.
- [x] Capturas em `.agents/prova-convite/` com o prefixo `nitidez-`: capa aberta nos quatro tamanhos, com densidade 3 nos dois de celular.

---

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit
npm run lint
npm run build
node node_modules/next/dist/bin/next start -p 3100
```

Encerrar só o servidor da porta 3100 que você abriu. Não tocar no da 3000.

---

## Relatório do Executor

**Entregue em 24/12/2026.** Sem `commit` nem `push`. O servidor da porta 3000 não foi reiniciado, e nada foi testado com o Blob real.

**Arquivos**
- `src/lib/retry.ts` (novo): as novas tentativas, após 1, 3 e 8 s e quando a conexão ou a página volta. Usado pela capa e pela parede.
- `src/components/capa/chegada.ts` (novo): acompanha cada foto até ela estar decodificada.
- `cena.ts`, `hortensia.ts`, `Capa.tsx` e `capa.module.css`: nitidez, flor que espera a foto, foto ampliada por baixo e versão sem canvas.
- `gallery/engine.ts`, `wall.ts` e `textures.ts`: sem efeito da rolagem nem do dedo encostado; foto que falhou tenta de novo.
- `src/app/layout.tsx`, `opengraph-image.jpg` (cópia da `opcao-1.jpg`) e `opengraph-image.alt.txt`.
- `painel/FlowerCrop.tsx`: só recebeu a constante do fundo azul, que a capa deixou de usar. O painel não mudou.

**Decisões**
- Se as tentativas acabam, a flor tocada para de respirar, mas ainda abre sozinha se a conexão voltar e a foto chegar.
- Sem canvas, a flor à espera aparece como a hortênsia dos planos (`PlanFlower`). Antes, a foto que falhava deixava um círculo vazio também ali.
- Depois de uma pausa, os 12 primeiros quadros ficam fora da conta da nitidez.

**Resultado de cada critério** (Chrome, cópia do projeto em produção local, com um álbum de teste)
1. `tsc`, `lint` e `build` 0. `/` e `/painel` 200, sem erro no console. A prévia na porta 3000 também abre as oito.
2. 390×700, densidade 3: a 30 quadros, ficou em 3 por 20 s. Com quadros de 60 ms, baixou uma vez para 2 e ficou. Em 1366×641 com densidade 2, baixou para 1,5.
3. Foto que falha, que demora 3 s depois do toque e que falha sempre: flor fechada, sem círculo azul, contagem parada; abre sozinha quando a foto chega, ou depois de um novo toque. Também com a volta da conexão (evento `online` simulado), com movimento reduzido e sem canvas.
4. As oito no enquadramento máximo (deitadas, em pé, 900×1600 e 741×1600), nos quatro tamanhos: nenhum lado reto nem azul.
5. Parede, distância em 4 s: em 390×700, 59,5 px parada, 59,5 descendo, 59,7 subindo e 59,5 com o dedo em cima, nos dois sentidos. Em 1366×641, 106,9 px nos três casos na fileira que dá a volta. A outra fileira ali é curta e vai e volta, então a distância depende do ponto do balanço; o relógio dela andou os mesmos 4,00 s. Arraste com inércia, setas, toque e mouse em cima (30% do ritmo) continuam. Uma foto que falhou duas vezes voltou sozinha.
6. Todas as tags no HTML, com `og:image` absoluto, 1200×630 e texto alternativo. A imagem responde 200, `image/jpeg`, com os mesmos bytes.
7. Quatro capturas `nitidez-`, as de celular com densidade 3. Usam as fotos extremas do teste, não as escolhidas pelo Pedro.

**Não testado:** iPhone, Safari e Firefox; Modo Pouca Energia de verdade; a prévia no WhatsApp, que só existe depois de publicar. FPS e memória não foram medidos com a capa em densidade 3 em um telefone real.

---

# FILA

Vazia.
