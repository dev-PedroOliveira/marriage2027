# HANDOFF — Construtor ↔ Executor

Status: aprovado

---

# Passo 38 — A paisagem nova da capa

## Contexto & Objetivo

O Pedro escolheu uma paisagem nova para a capa do site ("Para Luiza"): colinas com ciprestes e lavanda, em aquarela. A lavanda original é roxa; ele aprovou a versão **azul**, para combinar com as hortênsias e com a cor do casamento (25/12).

**O Passo 37 (o curta no fim do site) foi auditado e aceito.** A capa e a abertura do curta foram refeitas com a paisagem nova, com os mesmos nomes de arquivo. O código do curta não muda.

## Material (já está no lugar, não gerar de novo)

| Arquivo | O que mudou |
|---|---|
| `assets/convite/paisagem-ciprestes.jpg` | A pintura original que o Pedro mandou |
| `scripts/convite/paisagem.mjs` | Novo: pinta a lavanda de azul, clareia atrás do texto e no chão das flores e grava a paisagem |
| `public/convite/paisagem.webp` | A paisagem nova: 2672×1530, 493 KB |
| `public/media/curta-nossa-historia.webp` | A capa do curta com a paisagem nova: 1920×1080. O título "A nossa história, até aqui" vai de 21% a 48% da altura |
| `public/media/curta-nossa-historia.mp4` | O curta com a abertura nova; mesma duração, mesma música |

## Especificação / Arquivos

### 1. Alterar `src/components/capa/capa.module.css`

No celular e no tablet em pé cabe só um pedaço da pintura, e no centro não há cipreste. Deslocar a imagem para ele aparecer:

- Em `.paisagem`, trocar `50% 100%` por `var(--lado) 100%`, com `--lado: 72%` como padrão.
- No `@media (min-width: 600px)` que já existe: `--lado: 50%` só quando a janela for deitada. Usar `@media (min-width: 600px) and (min-aspect-ratio: 4 / 3)`, em um bloco próprio.
- `.paisagem::after` herda o fundo (`background: inherit`): conferir que ele acompanha o deslocamento, sem emenda.
- `background: #cfe3f2` da `.cena` continua: é a cor enquanto a imagem carrega.

### 2. Alterar `scripts/convite/recortar.mjs`

Tirar só o bloco que grava `paisagem` (o `save` que lê `paisagem.png`), porque ele apagaria a paisagem nova. No comentário do topo, dizer que a paisagem é de `paisagem.mjs`. Não rodar o script. **Não apagar** `assets/convite/paisagem.png`.

### 3. Mais nada

Título, frase, contagem, hortênsias, flores do campo, pétalas e a dissolvência do pé do campo ficam como estão.

## Critérios de Aceitação

- [x] A capa mostra a paisagem nova em 1920×950, 1366×650, 768×1024 e 390×700.
- [x] Em 390×700 e em 768×1024 aparece pelo menos um cipreste inteiro, à direita.
- [x] A frase, a contagem e "Toque nas flores" se leem bem nos quatro tamanhos.
- [x] Não há falha branca nas bordas, nem com o movimento do mouse levando a paisagem para os lados.
- [x] No pé da capa não aparece emenda nem repetição visível da lavanda, e a passagem para o primeiro capítulo continua suave.
- [x] As oito hortênsias abrem as fotos, e a oitava faz a ventania, como antes.
- [x] O curta mostra a capa nova, toca do começo ao fim, e a capa some sem salto: o vídeo abre com a mesma paisagem.
- [x] Nenhum erro no console, e nada mais mudou no site.

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit
npm run lint
npm run build
```

- Antes do `build`, conferir se há servidor aberto em `3000`, `3100` ou `3101`. Se não for seu, perguntar ao Pedro.
- **Limpar o cache de imagens antes de testar** (`.next/cache/images`): a capa do curta manteve o nome, e o servidor pode mostrar a antiga.
- Capturas em modo de produção nos quatro tamanhos: capa parada, capa com três flores abertas, o pé da capa com o começo do primeiro capítulo e a seção do curta.

## Git

- Não fazer commit nem push sem o Pedro pedir.
- `assets/video-historia/` e `assets/musica/` ficam fora do Git (`.gitignore`).

---

## Relatório do Executor

**Passo 38 entregue em 25/12/2026.** Sem commit, push nem deploy.

### O que foi feito
- **`src/components/capa/capa.module.css`**: a paisagem usa `--lado`, com um valor para cada formato de janela.
- **`scripts/convite/recortar.mjs`**: saiu o bloco que gravava a paisagem, e o comentário do topo aponta para `paisagem.mjs`. O script não foi rodado, e `assets/convite/paisagem.png` continua no lugar.

### Diferença da especificação
**No celular (até 599 px), `--lado` é 78%, e não 72%.** Com 72%, em 390×700, o cipreste da direita ficava atrás de uma hortênsia e o menor atrás de outra, e o critério pede um inteiro. Com 78%, dois ciprestes caem nos vãos entre as flores da primeira fileira. Conferido em 390×700, 360×640, 430×740 e 390×844. No tablet em pé continua 72% e, na janela deitada, 50%, como pedido.

### Comandos
| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | 0 |
| `npm run lint` | 0 erros |
| `npm run build` | 0 |

Não havia servidor aberto. O cache `.next/cache/images` foi apagado antes dos testes. O servidor de teste (porta 3101) já foi encerrado.

### Validação no Chrome, em modo de produção
| Critério | Resultado |
|---|---|
| Paisagem nova | Nos quatro tamanhos pedidos e em 844×390 |
| Ciprestes | 390×700: dois inteiros, entre as flores. 768×1024: dois inteiros, à direita |
| Leitura | Contraste medido sobre a pintura, no trecho mais escuro atrás de cada texto: de 5,3 para cima. Exceção: "Toque nas flores" em 390×700 dá 4,3, por causa da ponta do cipreste na borda da pastilha, fora das letras |
| Bordas | A pintura passa da cena em pelo menos 8 px de cada lado, com o mouse nos dois cantos |
| Pé da capa | Sem emenda. Sem as flores, dá para notar de leve a lavanda repetida no canto esquerdo em 1920 px; com as flores, não aparece |
| Flores | As oito abrem, a oitava faz a ventania, e tocar de novo abre a foto grande |
| Curta | Capa nova nos quatro tamanhos. Tocou do começo ao fim em velocidade 4x, sem travar nem pular. A capa some para o papel claro, e a mesma paisagem aparece em seguida |
| Console | Limpo em todos os testes |

### Não testado
- iPhone, Safari e Firefox.
- As outras seções não foram repetidas, porque nenhum código delas mudou.

### Observações
- Com uma flor da primeira fileira aberta no celular, a foto cobre parte de um cipreste. É esperado: a coroa aberta é maior que o vão.
- A imagem do link no WhatsApp (`src/app/opengraph-image.jpg`) foi refeita pelo Construtor com a paisagem nova. O Pedro autorizou publicar os Passos 37 e 38 em 25/12/2026.

### Capturas
Em `.agents/prova-convite/`: `paisagem-*` (capa, três flores, ventania e pé) e `curta-*` (atualizadas com a capa nova).

---

# FILA

**Aguardando o Pedro:**
- A mensagem da carta "Virada do ano", até 30/12.
- O teste do curta no iPhone dele, depois de publicado: tocar em "Assistir", virar o celular, fechar no meio e continuar, e ver até o fim.
