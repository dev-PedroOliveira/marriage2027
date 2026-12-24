# HANDOFF — Construtor ↔ Executor

Status: aprovado

> **Passo 31: os textos do Pedro.** O Passo 30 (flores nítidas, parede em ritmo constante e imagem do link) foi auditado, aceito e publicado no commit `aa0e0e3`.

---

## Contexto & Objetivo

O Pedro achou os textos dos capítulos e da carta genéricos e ditou os novos. O Construtor deixou a redação final abaixo. **Copiar palavra por palavra**: não melhorar, não encurtar, não trocar pontuação e não acrescentar travessão.

Havia também um erro de fato: em Medicina, a Luiza **passou no vestibular e entrou** na UERJ. Ela ainda não se formou nem dá plantão.

**Nada muda no visual**, nas fotos, na ordem dos capítulos, nas cenas nem no painel.

---

## Especificação

### 1. Capítulos (`src/data/couple.ts`)

Não mudar nenhum `id`: é por ele que o painel guarda as fotos.

| `id` | `era` | `title` |
|---|---|---|
| `onde-tudo-comecou` | Desde 14 de abril de 2018 | Onde tudo começou, o início da nossa história |
| `oito-anos-juntos` | *(não muda)* | *(não muda)* |
| `nossa-familia` | *(sai)* | *(não muda)* |
| `nosso-pedido` | *(não muda)* | *(não muda)* |
| `dra-luiza-uerj` | *(não muda)* | Ver você realizar o seu sonho |
| `nossos-dias-14` | *(sai)* | *(não muda)* |

`description` de cada um:

**`onde-tudo-comecou`**
```text
Alguns dos nossos primeiros momentos juntos. A gente era muito novo e não tinha noção do quanto ainda ia ser feliz. Esse é o primeiro capítulo da nossa história. Obrigado por tudo, meu amor.
```

**`oito-anos-juntos`**: não muda. O Pedro gostou como está.

**`nossa-familia`**
```text
Os cochilos de domingo depois do culto, a rotina de se ver só no fim de semana e, agora, as seis idas à rua para o Bentão fazer xixi. Ele chegou para deixar a nossa vida mais bonita, e é com ele que vamos construir o nosso futuro. Te amo, meu amor.
```

**`nosso-pedido`** (tirar o comentário de texto provisório)
```text
Depois de seis anos juntos, só faltava uma pergunta.
```

**`dra-luiza-uerj`**
```text
Foram noites acordadas, madrugadas estudando e dias difíceis até passar no vestibular. Você nunca desistiu, porque sempre soube o que queria. E você conquistou, meu amor! Viver isso ao seu lado foi uma das maiores realizações da minha vida. Eu te amo.
```

**`nossos-dias-14`**
```text
Desde 2018, 14 de abril é o nosso dia. Já são oito anos juntos, e aqui está um pouquinho de cada dia 14, do primeiro ao mais recente.
```

### 2. Linha pequena acima do título

`era` passa a ser opcional. Sem ela, `StorySection.tsx` não cria o parágrafo nem deixa espaço vazio. O pedido continua com ela, porque "Rever o pedido" mora ali.

O campo `subtitle` não aparece em lugar nenhum: confirmar com uma busca e remover do tipo e dos dados.

### 3. Legendas das fotos de Medicina (`couple.ts`)

Aparecem com a foto ampliada:
- `luiza-jaleco-uerj.jpg`: `Futura Dra. Luiza, com brilho nos olhos.`
- `luiza-uerj-campus.jpg`: `A UERJ, onde o seu sonho começou a virar realidade.`
- `casal-jaleco-uerj.jpg`: não muda.

### 4. Carta grande (`NEW_YEAR_LETTER`)

Título, data, assinatura e áudio não mudam. Os `paragraphs` passam a ser estes quatro:

```text
Amor, antes de o ano virar, eu queria parar um pouco o tempo para dizer o quanto sou grato por cada um desses oito anos ao seu lado. Já são quase nove, e eu tenho certeza no meu coração de que a melhor escolha que eu poderia ter feito foi crescer junto com você.
```
```text
Eu me tornei um homem, você se tornou uma mulher, e a gente viu os nossos sonhos se realizarem. Quando você terminou a escola, eu estava lá. Quando eu terminei, você estava. Na primeira habilitação de cada um, também estávamos juntos. A nossa história é tão linda, e eu sou muito grato por tudo o que construímos juntos, como um casal.
```
```text
Eu tenho um orgulho imenso da mulher que você se tornou e da médica que você vai se tornar.
```
```text
Esse é o nosso último Réveillon como noivos. Em 09.08.2027, vamos concretizar aquilo que já estava escrito, aquilo que para Deus já aconteceu, no lugar que escolhemos e com as pessoas que escolhemos. Vai ser o fim de um ciclo e o começo da nossa vida de casados. Obrigado por ser o meu lugar favorito no mundo, meu amor.
```

### 5. Frase do varal (`LetterLine.tsx`)

```text
Quatro cartas guardadas para os nossos dias. Vire cada uma e, quando chegar a data, é só abrir.
```

As quatro mensagens, os motivos e as datas das cartas do varal **não mudam** neste passo.

---

## Limites

- Só textos, `era` opcional e a remoção de `subtitle`. Nenhuma mudança de CSS, a não ser que uma medida abaixo falhe; nesse caso, relatar antes de mexer.
- Nome: **Luiza**, sem acento.
- Sem commit nem push.

## Referência de medidas

O Construtor testou os textos dos capítulos no site publicado, com as fotos dele. A altura de cada capítulo não muda; a parede cede o espaço. Em 390×700, a parede ficou com 406 px (começo), 300 px (Bento) e 360 px (Medicina), com fotos grandes e a cena do Bento inteira. O título do primeiro capítulo ocupa duas linhas no celular.

## Critérios de Aceitação

1. Os textos do site são idênticos aos deste arquivo (comparar por script, não de olho).
2. Em 390×700, 1366×641 e 1905×928: cada capítulo cabe em uma tela, nada se sobrepõe e não há rolagem lateral.
3. Bento e Nossos dias 14 sem a linha pequena e sem vão no lugar dela. "Rever o pedido" continua funcionando.
4. Carta grande aberta em 390×700 e 1366×641: quatro parágrafos, sem corte.
5. Busca no `src` sem "plantões", "Nosso lar", "Todo 14 de abril" nem `subtitle` de capítulo.
6. Fotos e ordem do painel iguais: os `id` não mudaram.
7. `tsc`, `lint` e `build` passam, sem erro no console.

Passo pequeno: uma captura por tela basta, sem medir desempenho.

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

**Entregue em 24/12/2026.** Sem `commit` nem `push`. O servidor da porta 3000 não foi tocado, e nada foi testado com o Blob real.

**Arquivos:** `src/data/couple.ts` (textos, `era` opcional, sem `subtitle`), `src/components/StorySection.tsx` (sem `era`, sem parágrafo) e `src/components/finale/LetterLine.tsx` (frase do varal). Nenhum CSS mudou. Os textos foram copiados deste arquivo por script.

**Resultado de cada critério** (Chrome, cópia do projeto em produção local, com um álbum no formato do publicado)
1. Descrições, títulos, os quatro parágrafos, as legendas e a frase do varal: o que aparece na página foi comparado com este arquivo por script, e está idêntico.
2. Nos três tamanhos, cada capítulo tem exatamente a altura da janela abaixo do menu, sem sobreposição nem rolagem lateral. Parede em 390×700: 406 px (começo), 300 (Bento), 268 (pedido) e 360 (Medicina), iguais às medidas de referência.
3. Bento e Nossos dias 14 sem a linha pequena, com vão de 0 px no lugar dela. "Rever o pedido" recomeça a cena sem sair do lugar (390×700). A cena do Bento funciona em 390 e 1366, e nenhum balão cobre texto ou foto.
4. Carta aberta com quatro parágrafos e sem corte nos três tamanhos.
5. Busca no `src` sem "plantões", "Nosso lar", "Todo 14 de abril" nem `subtitle`.
6. Nenhum `id` mudou; o álbum de teste abriu com as fotos nos mesmos capítulos. `/painel` responde 200, mas as telas de dentro não foram abertas.
7. `tsc`, `lint` e `build` 0. Nenhum erro no console.

Capturas: `textos-390.jpg`, `textos-1366.jpg` e `textos-1905.jpg` em `.agents/prova-convite/`.

**Para o Construtor decidir:** as mensagens das cartas do varal e uma fala da cena do pedido ("Melhor médica...") não estavam neste passo e continuam como antes. A fala trata a Luiza como já médica, o que este passo corrigiu no capítulo e na carta.

**Não testado:** iPhone, Safari e Firefox.

---

# FILA

**Aguardando o Pedro decidir, não executar:** editar pelo painel as mensagens das cartas do varal. Ele quer escrever a da "Virada do ano" depois.
