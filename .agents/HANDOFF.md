# HANDOFF — Construtor ↔ Executor

Status: aprovado

> **Depois do Passo 13, feito direto pelo Construtor (22/12/2026):** capítulos reordenados e "Nossos dias 14" no lugar do capítulo do lugar; fotos em bloco menor, para capítulo e cena caberem na tela; panorâmica do lugar em "2027, o nosso ano" (`WeddingPlace.tsx`). `tsc`, `lint` e `build` com 0, sem segunda conferência do Executor. O visual ainda **não** é definitivo: o Pedro está avaliando.

> **Passo 13 aceito pelo Construtor em 22/12/2026** e publicado junto com o 12. Na mesma entrega: nome corrigido para "Luiza" (sem acento) em tudo, e o site abre na capa depois da senha (`PrivacyGate.tsx`).
>
> **Passo 13: os personagens moram na cena do pedido.** O Passo 12 foi auditado e aceito em 22/12/2026 (`tsc`, `lint` e `build` com 0; código revisado). O Pedro usou e não gostou de os personagens acompanharem a rolagem, nem de ver dois Bentos. Todo push na `main` publica em `https://lupemarriage.vercel.app`.

---

## Contexto & Objetivo

O site é para descer lendo e vendo fotos grandes. Personagens caindo na frente competem com isso. Mudança:

1. Depois do sim, os três **ficam no palco 2**. Nada acompanha a rolagem.
2. **Existe um Bento só.** O do palco 1 vai embora quando o pedido começa e não volta mais naquela visita.

É uma simplificação: a maior parte do trabalho é **remover** código de `src/components/personagens/`. Roteiro do pedido, quedas, socorros, coçadinha, falas, poses e tamanhos **não mudam**.

---

## Especificação

### 1. Fim do acompanhamento

- Remover tudo que segue a rolagem: `followPage`, a base da tela como piso (`floors.screen`), a entrada do Bento pelo lado ao rolar, `bentoFloor` e o que ficar sem uso. O chão é só a linha do palco 2.
- Ao rolar, os personagens saem da tela junto com o palco, como uma foto. Na volta, estão no mesmo lugar, do jeito que ficaram.
- Remover `data-piso` de `LetterSection`, `Year2027Section` e do capítulo `o-nosso-lugar`. Renomear `page-life.ts` e comentários que ainda falem em vida na página.
- Limite de baixo ao arrastar o Pedro: a linha do palco.

### 2. Tempo parado, só no palco

- Mesmos tempos e falas: 20 s aprontam, 30 s "E aí, tá aí?", 34 s "Oi? Tá aí?", 40 s sentam lado a lado e dormem; qualquer movimento acorda.
- O tempo só conta com o palco 2 visível. Fora da tela, zera.
- **Onde podem subir:** só no título e nas fotos do capítulo `nosso-pedido`, que ficam **acima** do palco (hoje `floors.ts` aceita só pisos abaixo da linha). Condições: o alvo cabe inteiro na tela, com a pessoa em pé, e está a no máximo 520 px da linha. Se nada servir, passeiam, dançam e acenam no palco.
- Quem subiu volta ao palco: ao acordar, ao dormir (dormem na linha) ou quando o palco sai da tela. O loop só continua fora da tela até todos voltarem à linha; depois para.
- O Pedro arremessado continua batendo nas fotos desse capítulo e pode cair em cima delas, com o socorro lá.

### 3. Um Bento só

- Palco 1: entra correndo **uma vez** por visita e fica para ser coçado, como hoje.
- Quando o pedido começa, ele deixa o palco 1 **para sempre**: se estiver visível, sai correndo pela direita; se não, some direto. Subir a página, esconder ou redimensionar não o traz de volta.
- No lugar dele, no palco 1, um texto discreto e centralizado, com as fontes e cores do site: **"O Bento saiu correndo. Ele está lá no pedido."** O palco mantém a altura, para a página não pular.
- O Bento do palco 2 só entra no fim do pedido, depois de o primeiro ter saído. Em nenhum momento há dois na página, visíveis ou não.
- Quem pular direto para o pedido pelo menu e depois subir encontra o texto.
- `prefers-reduced-motion`: Bento sentado só no palco 1; no palco 2, só Pedro e Luiza.

### 4. Botão de esconder

Remover `BotaoPersonagens.tsx`, `preference.ts` e o que depender deles. Os personagens não cobrem mais a leitura.

### 5. O que não fazer

- Não mexer no álbum, no painel, no texto do capítulo nem no resto do visual.
- Não testar no site publicado nem com o Blob real. Sem `commit` e sem `push`.
- Não apagar `.agents/prototipo-personagens/`; nele, o acompanhamento da rolagem deixou de valer.

---

## Critérios de Aceitação

- [x] Do capítulo `o-nosso-lugar` ao rodapé, nenhum personagem aparece, inclusive com rolagem rápida e depois de 45 s parado ali.
- [x] Descer ao rodapé e voltar: os três estão no palco 2, sem queda e sem nova entrada.
- [x] Nunca há dois Bentos. Testar: rolagem normal; o menu direto para baixo e depois subir; os dois palcos na mesma tela (capítulo do pedido sem fotos); "Rever o pedido".
- [x] Depois do pedido, o palco 1 mostra só o texto, sem mudar a altura da página.
- [x] 20, 30 e 40 s no palco 2, com e sem fotos no capítulo; quem subiu volta.
- [x] Pedido, três quedas com socorro e coçadinha nos dois palcos continuam iguais.
- [x] Com o palco fora da tela e todos na linha, 0 quadros por segundo.
- [x] Claro e escuro, 1280×800 e 390×844 com toque emulado: sem rolagem lateral, 0 erros no console, 0 erros 404. Movimento reduzido com um Bento só.
- [x] Sem código morto. `tsc`, `lint` e `build` com código 0; `/` continua estática.

---

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit; "tsc=$LASTEXITCODE"
npm run lint; "lint=$LASTEXITCODE"
npm run build; "build=$LASTEXITCODE"
npm run dev
```

Não encerrar servidores que o Executor não tenha iniciado. Atualizar `.agents/rules/projeto.md` se ele descrever o comportamento removido.

---

## Pendências do Pedro (o Executor não faz)

- Contar como foi o pedido, para trocar o texto provisório.
- Colocar as fotos do pedido pelo painel, depois de publicado.
- Testar em um telefone de verdade.
- Autorizar `commit` e `push` dos Passos 12 e 13.

---

## Relatório do Executor

**Status: `aprovado`** (22/12/2026). Sem commit, push ou deploy. Nada testado no site publicado nem com o Blob real.

### Arquivos (em `src/components/personagens/`, salvo indicação)

- **Removidos:** `BotaoPersonagens.tsx`, `preference.ts`.
- **Renomeado e reduzido:** `page-life.ts` → `stage-life.ts`.
- **Novo:** `bento-place.ts`, que guarda onde está o Bento (palco 1, saindo ou fora).
- **Simplificados:** `floors.ts` (só a linha e os pisos acima dela), `flight.ts`, `drag.ts`, `stage.ts`, `actor.ts`, `bento.ts`, `cast.ts`, `scene.ts`, `proposal.ts`, `rescue.ts`, `cena-bento.ts`, `cena-pedido.ts`, `useScene.ts`, `CenaBento.tsx`, `CenaPedido.tsx` e o CSS.
- **`src/components/`:** `StorySection.tsx` marca `data-piso` só em `nosso-pedido`; `LetterSection.tsx` e `Year2027Section.tsx` voltaram ao que está no Git.
- `.agents/rules/projeto.md` atualizado.

### Decisões

1. **Quem desce ao acordar:** só quem subiu por conta própria (depois dos 20 s). O Pedro solto pela pessoa em cima do título ou de uma foto fica lá até dormir ou o palco sair da tela; senão, desceria no primeiro movimento do mouse.
2. **Socorro em andamento** quando o palco sai da tela termina antes de todos voltarem à linha e o loop parar.
3. O elemento do Bento do palco 2 só entra na página quando ele é chamado, no fim do pedido.

### Resultado dos critérios (Chrome)

| Critério | Resultado |
|---|---|
| Ninguém abaixo do palco 2 | Rolagem rápida até o fim e 45 s parado no rodapé: 0 aparições. Entre o capítulo `o-nosso-lugar` e o rodapé, os personagens não têm mais código que os leve |
| Descer e voltar | Mesmas posições, sem fala nem entrada nova |
| Um Bento só | Contado a cada 30 ms: no máximo 1, na rolagem normal, pelo menu e depois subindo, com os dois palcos na tela, ao redimensionar e em "Rever o pedido" |
| Texto no palco 1 | Aparece quando ele sai; altura da página igual antes e depois |
| Tempo parado | Sem fotos: subiram no título a partir de 23,2 s; falas aos 30,0 s e 34,0 s; dormem depois dos 40 s, na linha e lado a lado. Com 3 fotos, em 390×844: subiram na foto e voltaram |
| Quem subiu volta | Ao dormir, ao mexer e ao sair da tela |
| Pedido, quedas e coçadinha | Mesmos tempos e falas do Passo 12; 2ª e 3ª quedas também em cima do título; quica na lateral da foto; clicar na foto abre o `Lightbox` e pausa |
| Fora da tela | 0 quadros por segundo |
| Temas, tamanhos e movimento reduzido | Claro e escuro, 1280×800 e 390×844: sem rolagem lateral, 0 erros, 0 404. Reduzido: 1 Bento, 0 quadros |
| `tsc`, `lint`, `build` | 0, 0, 0; `/` estática; busca por exportações e classes sem uso vazia |

Rolagem, Bento único, movimento reduzido e quedas no palco foram repetidos no build de produção. O teste com fotos usou um álbum local, já apagado.

### Para o Construtor

- **Com fotos no capítulo, eles quase não vão subir.** Com 5 fotos, ninguém subiu nem em 1280×800 nem em 390×844: as fotos ficam a mais de 520 px da linha ou não cabem inteiras na tela. É o que a especificação prevê (passeiam e dançam), mas convém saber antes de o Pedro publicar as fotos.

### Não testado

- Telefone de verdade, Safari e Firefox; fluidez e bateria em celular fraco.
- Socorro em cima de uma foto deste capítulo (só em cima do título).
