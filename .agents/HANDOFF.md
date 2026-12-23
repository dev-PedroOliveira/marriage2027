# HANDOFF — Construtor ↔ Executor

Status: aprovado

> **Passo 20: acertos no celular, foto do lugar e planos editáveis.** O Passo 19 foi aprovado e publicado (commit `eea7d28`).

---

## Contexto & Objetivo

O Pedro abriu o site publicado em um iPhone e achou sobreposições, a foto panorâmica ruim e planos que não dá para remover. Os prints estão em `.agents/referencias/celular/` (ignorada pelo Git): `capa`, `bento`, `pedido`, `lugar` e `planos`. **Abra os cinco antes de começar.**

**Por que passou nos testes:** foram feitos em 390×844, que é a tela inteira do aparelho. No Safari sobra bem menos: pelos prints, `100svh` é perto de **700 px**, e a barra flutuante cobre mais ou menos de 714 a 763 px (medidas a partir do topo da página). **Neste passo, a janela principal de teste é 390×700.**

---

## Especificação

### 1. Capa

**Decisão do Pedro: sai a frase "Oito anos plantados. O resto a gente colhe junto."**, em todas as telas. Ele achou a capa com informação demais e quer os blocos reposicionados.

No print, com as oito flores abertas: a faixa branca da frase encosta na contagem e cobre a flor do meio; a perna do "z" de Luiza corta o verso (celular); a seta cobre a flor de baixo; as coroas se tocam.

- **Nada encosta em nada:** pelo menos 6 px entre título, verso, contagem, cápsula, coroas (com as pétalas desenhadas, que passam um pouco do valor `coroa`) e a borda da tela.
- **Seta:** sai no celular. Ali o gesto de rolar é natural, e o espaço faz falta. No computador e no tablet continua.
- **Sem frase final, em todas as telas:** apagar o texto, os estilos de `data-fim` e o que só existia por causa dela, como a faixa `frase` em `lugares.ts`. Não pôr outra frase no lugar. Ao abrir a oitava flor, a cápsula some com suavidade, e o campo floresce com as pétalas ao vento, como hoje. Para o leitor de tela, anunciar só `8 de 8`.
- **Reposicionar os blocos, no celular e no computador:** o espaço que a frase guardava vai para as flores e para o respiro entre título, verso e contagem. "Toque nas flores" e "3 de 8" ficam em uma cápsula pequena, de uma linha. Nada muda de lugar quando ela some, e não pode sobrar um buraco ali.
- **Verso:** descer o suficiente para a perna do "z" passar livre.
- **Fotos:** não ficam menores que hoje em 390×700 (medir antes de mexer). Sem a seta, as fileiras podem descer e se encaixar melhor.
- **Janela baixa demais** (por exemplo 375×553): a cena cresce para baixo. Nunca sobrepor nem encolher as fotos abaixo de um tamanho em que se veja o rosto.
- Vale também para a versão sem canvas (`falhou`), que usa os mesmos lugares.
- Computador e tablet: mesma regra de não encostar. As flores do meio, que ficavam mais baixas por causa da frase, podem subir.

### 2. Cenas do Bento e do pedido

No print, o balão "O quê?" cobre "Abrir o álbum", e há um vazio grande embaixo dos pés. O do Bento mostra a cena caindo atrás da barra do Safari.

- **O chão é o começo do próximo capítulo** (pedido do Pedro, nas duas cenas, no celular e no computador). Os pés e as patas pisam exatamente na borda onde a cor da próxima seção começa. Nada embaixo deles: sem linha azul, sem respiro, sem legenda. Sai o recuo de `GROUND` e o `padding-bottom` da seção. O próximo capítulo mantém o próprio respiro no alto, para as fotos não encostarem nos pés. Conferir também quedas, Pedro deitado, sentados, dormindo, ajoelhado e a frase "O Bento saiu correndo…", que fica no lugar do palco.
- **Ordem do capítulo:** fotos, texto, link do álbum, cena. O link continua antes da cena, como hoje.
- **A legenda de baixo sai.** No lugar dela:
  - `Rever o pedido` vai para a mesma linha de "Abrir o álbum", do lado direito. Aparece no fim do pedido, com o lugar já guardado. Se não couber em 390 px, encurtar no celular para "Abrir o álbum" e o número de fotos. Sem fotos no álbum, fica sozinho.
  - Um aviso pequeno em cima do Pedro, no mesmo estilo de "Coça as costas do Bento": `Puxe o Pedro`. Aparece quando o pedido termina e some depois da primeira vez que ele é puxado. Não aparece junto com um balão dele.
- **Nenhum balão nem aviso cobre texto, link ou foto** durante o pedido e as falas no chão, contando dois balões empilhados e falas de duas linhas. Dar altura ao palco conforme a maior fala, em vez de deixar o balão sair por cima. Exceção: quando alguém está em cima do título ou das fotos, como hoje.
- **Capítulo e cena na mesma tela em 390×700:** do alto das fotos até o chão, tudo cabe entre o menu e o fim da janela, com o álbum fechado. Para caber, nesta ordem e só nesses dois capítulos no celular: diminuir os respiros, depois `--h`, sem passar de 200 px para baixo. Continua valendo no computador em 1366×641 e 1920×945.

### 3. Foto do lugar

- **Sai a panorâmica**, com a animação que desliza. Apagar `public/media/local-casamento-panorama.webp` se nada mais usar.
- **Entra `assets/convite/lugar.png`** (1600×984): é a foto que o Pedro mandou agora. Gerar `public/media/local-casamento.webp`, cortando uns 8 px do alto, onde há restos pretos da montagem do celular.
- **Celular:** faixa em pé, perto de 4:5, mostrando as árvores altas com o sol, a montanha e a estufa de vidro. Ponto de partida: `object-position` horizontal perto de 58%.
- **Computador:** largura toda, com altura limitada para caber na janela (perto de 85%). Prioridade no corte: gramado, estufa e o sol entre as árvores.
- As bordas de cima e de baixo continuam se dissolvendo no azul da carta e no papel, sem linha.
- Parada, sem animação. Texto alternativo novo, porque a Luiza não aparece nesta foto. A frase "É aqui que a gente vai dizer sim." fica.

### 4. Nossos planos

O pedido: "não consigo remover um plano que já está aqui e adicionar a quantidade que eu quiser". Hoje a lista fica só no `localStorage`, então o que ele muda no telefone dele **não aparece para a Luiza**. Por isso são duas partes.

**No painel (vale para todo mundo):**
- Item **Planos** no menu, depois dos capítulos. Mesmo visual e mesmos componentes do painel.
- Adicionar, editar o texto, remover e mudar a ordem. Limites só de segurança: 100 planos, 140 caracteres cada.
- `Desfazer`, `Descartar`, aviso de mudanças e `Salvar e publicar` valem também para os planos. Um botão só publica tudo.
- Chave reservada `planos` no arquivo salvo: lista de `{ id, title }`, no mesmo esquema de `capa` em `src/lib/cover.ts` (tipo separado, juntar só ao ler e salvar).
- **Compatibilidade, o mais importante:** o arquivo publicado hoje não tem essa chave e continua válido, com capítulos e capa idênticos e os cinco planos de `INITIAL_YEAR_GOALS`. Lista vazia salva é escolha dele, diferente de chave ausente. Na leitura, problema nos planos não derruba o site; ao salvar, dado inválido é recusado.
- Trocar a chave do `unstable_cache` em `page.tsx`, porque o formato muda. `Year2027Section` passa a receber os planos por `props`.

**No site (vale só naquele aparelho):**
- Cada plano ganha um botão discreto de remover, com área de toque de 44 px e nome acessível. Sempre visível no celular. Separado do botão de marcar, sem um dentro do outro.
- Depois de remover, aparece `Desfazer` por alguns segundos. O foco do teclado não se perde.
- Adicionar quantos quiser, como já é. Lista vazia mostra `Escrevam aqui o primeiro plano.` no lugar de "0 de 0".
- Guardar em uma chave nova só as **diferenças** em relação à lista publicada: marcados, removidos e adicionados. Assim, o que ele publicar depois aparece mesmo para quem já mexeu na lista.
- Migrar `noiva2026-goals-v1` sem perder marcações nem planos adicionados. Dado estranho no `localStorage` não pode quebrar a página.

### 5. Faixa do relógio no iPhone

No print, a área do relógio fica creme, em cima do menu azul. Deixar da mesma cor do menu: `themeColor` no `viewport` do site, `Navbar` com fundo sólido e o fundo de `html`/`body` no azul do menu, com o papel no `main` e no rodapé. O `/painel` não muda de cor. Não dá para confirmar sem um iPhone: registrar como não testado.

### O que não fazer

- Não mudar roteiro, falas, quedas nem a coçadinha, fora o aviso `Puxe o Pedro`. Não mudar textos dos capítulos.
- Sem biblioteca nova. O nome é **Luiza**, sem acento.
- Sem `commit`, sem `push`. **Nunca testar com o Blob real nem no site publicado.** Não encerrar o servidor do Pedro na porta 3000.
- Não apagar nem alterar `.album-local/` e `public/album-local/`, se existirem: são do Pedro. Testar o painel em uma cópia fora da pasta dele.
- Não escrever a senha do painel em arquivo versionado nem no relatório.

---

## Critérios de Aceitação

- [x] `tsc`, `lint` e `build` com 0. Em produção local, `/` e `/painel` 200.
- [x] A frase final não aparece em nenhuma tela nem no código. Capa com nenhuma, três e oito flores abertas em 360×640, 390×700, 390×797, 430×790, 820×1180, 1366×641 e 1920×945: nenhuma sobreposição, medida por retângulos e círculos, e conferida nas capturas. Fotos em 390×700 iguais ou maiores que antes.
- [x] Pedido completo, três quedas e coçadinha em 390×700 e 1366×641: em nenhum quadro com os personagens no chão um balão cobre texto, link ou foto.
- [x] Capítulos do Bento e do pedido cabem com a cena em 390×700, 1366×641 e 1920×945. Pés e patas na borda do próximo capítulo, com diferença de até 1 px, e nada embaixo deles. Com o álbum aberto e ao mudar a largura da janela, continua certo.
- [x] Foto nova sem restos pretos e sem linha nas emendas, em 390, 1366 e 1920 de largura.
- [x] Álbum no formato publicado hoje (com `capa`, sem `planos`): mesmas fotos, mesma ordem, mesma capa e os cinco planos.
- [x] Painel: adicionar, editar, remover, reordenar, esvaziar, salvar e recarregar. O site mostra a lista nova.
- [x] Site: marcar, remover, desfazer, adicionar e recarregar. Migração da chave antiga. Plano publicado depois aparece para quem já tinha mexido.
- [x] Sem rolagem lateral e sem erro no console. Movimento reduzido continua funcionando.
- [x] Capturas em `.agents/prova-convite/` com o prefixo `celular-`.

---

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit; $LASTEXITCODE
npm run lint; $LASTEXITCODE
npm run build; $LASTEXITCODE
```

---

## Relatório do Executor

**Situação:** implementado e validado no computador. Sem commit, sem push. Não testado em iPhone, Safari, Firefox nem com o Blob real.

### Arquivos
- **Capa:** `capa/{lugares,cena}.ts`, `capa/Capa.tsx`, `capa/capa.module.css`.
- **Cenas:** `StorySection.tsx` e `.module.css`; `personagens/{stage,bubble,actor,bento,drag,cena-pedido,rig}.ts`, `CenaBento.tsx`, `CenaPedido.tsx`, `personagens.module.css`; novo `personagens/invite.ts`.
- **Lugar:** `WeddingPlace.tsx` e `.module.css`, novo `public/media/local-casamento.webp` (1600×976, 310 KB), novo `scripts/convite/foto-do-lugar.mjs`. Panorâmica apagada.
- **Planos:** novos `src/lib/plans.ts` (lista publicada), `src/lib/local-plans.ts` (diferenças do aparelho), `PlanList.tsx`, `painel/PlansEditor.tsx`; alterados `cover.ts`, `page.tsx`, `Year2027Section.tsx`, `couple.ts` (`YearGoal` só com `id` e `title`), `painel/{AlbumEditor,ChapterNav}.tsx`.
- **Relógio do iPhone:** `page.tsx` (`themeColor` só na página do site), `Navbar.tsx`, `globals.css`, `painel/layout.tsx` (mantém o cinza).

### Decisões
- **Capa no celular:** a largura define o tamanho das fotos, e o CSS garante a altura das três fileiras. Em janela baixa a cena cresce (375×553 vira 657 px).
- **Capa no tablet e no computador:** as flores partem do zigue-zague de antes e são afastadas até nada encostar em texto, seta, vizinha ou borda. O balanço do vento fica limitado à folga de cada flor.
- **Altura dos palcos:** medida com dois balões empilhados: 222 px (celular) e 244 px (computador) no pedido; 116 e 132 px no Bento. O balão da Luiza sobe conforme a altura real do balão do Pedro, e ninguém no chão fala acima do palco. Balões mais largos, para quase todas as falas caberem em uma linha.
- **Poses ajustadas ao chão novo:** Pedro deitado afundava 7 px; sentados e dormindo flutuavam 2,5 px no computador; as patas do Bento passavam 4 px.
- **`Rever o pedido`** com o álbum aberto rola até a cena, que fica longe do botão.
- **Foto do lugar no computador:** 90% da altura da janela, e não 85%, para o sol aparecer no monitor do Pedro. Em 1366×641 o sol fica fora do corte; aparecem gramado, estufa e a luz entre as árvores.
- **Remover plano no site:** `Desfazer` fica no lugar do plano por 7 segundos e recebe o foco.

### Diâmetro da coroa (px)
| Janela | Antes | Depois |
|---|---|---|
| 360×640 | 91 | 103 |
| 390×700 | 109 | 113 |
| 390×797 | 122 | 113 |
| 430×790 | 134 | 125 |
| 820×1180 | 156 | 160 |
| 1366×641 | 161 | 161 |
| 1920×945 | 224 | 224 |

Em 390×797 e 430×790 diminuiu porque, no tamanho anterior, as coroas vizinhas se tocavam.

### Resultado
- `tsc`, `lint` e `build` com 0. Em produção local, `/` e `/painel` 200, sem erro no console.
- **Capa:** menor distância medida de 6,5 px, contando as pétalas, nas sete janelas pedidas e em outras oito. Tinta do "z" ao verso: 13 px ou mais. A versão sem canvas também respeita as distâncias (390 e 1366). Fluidez: 54 a 60 quadros por segundo no celular simulado lento e 58 a 60 no computador.
- **Balões:** conferidos a cada quadro no pedido com protestos, nas três quedas e na coçadinha, em 390×700 e 1366×641: nenhum cobriu texto, link ou foto com eles no chão. No pedido, também em 1920×945.
- **Altura do capítulo com a cena** (disponível, depois do menu): em 390×700, 629 e 635 de 636 px (Bento e pedido); em 1366×641, 574 de 577 nos dois; em 1920×945, cabem.
- **Pés e patas:** até 1 px da borda em pé, ajoelhado, dançando, machucado, deitado, sentado e dormindo. Com álbum aberto e mudança de largura, o chão continua na borda.
- **Planos:** 37 verificações de dados e o roteiro completo no painel e no site, com mouse e com toque. Álbum com `capa` e sem `planos`: capítulos e capa idênticos e os cinco planos. Regressão do painel de fotos passou.
- **Movimento reduzido:** capa florida, cápsula some, personagens parados no chão novo.

### Atenção
- Depois de salvar pelo painel novo, voltar o site a uma versão anterior exige tirar também a chave `planos` do arquivo salvo.
- No celular, as fotos do pedido ficam com 200 px de altura (o mínimo permitido) para tudo caber em 390×700. Se o texto definitivo tiver mais de duas linhas, a cena passa do fim da janela.
- Na segunda queda, no celular, o balão do Bento ainda encosta por instantes no "Ai, ai, ai…" do Pedro. Já acontecia antes e não cobre texto da página.
- Em `.agents/rules/projeto.md`, a frase sobre 390×700 ficou emendada em "texto e fotos reais…". Não alterei.

### Não testado
iPhone e Safari (inclusive a cor da faixa do relógio), Firefox, Blob real.

---

# FILA

Vazia.
