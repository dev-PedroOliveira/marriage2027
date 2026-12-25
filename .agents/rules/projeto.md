# Regras do Projeto — noiva2026

## Contexto
Projeto surpresa de Ano Novo / Virada para 2027 dedicado à **Luiza Araújo Baptista** (25, Medicina UERJ), criado por **Pedro** (23) — juntos há **8 anos** (completam **9 anos em 14/04/2027**), com seu cachorrinho **Bento**, rumo ao casamento em **09/08/2027**.
- **É um presente do Pedro para a Luiza, que conta a história dos dois. Não é convite de casamento.**
- **Tema do casamento: azul bebê.** Vale para qualquer proposta de visual.
- **Referência estética:** delicado e camponês, com detalhes e sem vazio. Capa: campo em aquarela com ciprestes e lavanda azul (`scripts/convite/paisagem.mjs`), com oito hortênsias que se abrem em fotos. Seções alternam papel claro e azul bebê; carta em envelope. Cores em `src/app/globals.css`. Só modo claro. Referências do Pedro mostram qualidade, nunca layout para copiar.
- **Diferencial interativo:** **Pedro**, **Luiza** e **Bento** articulados, que entram conforme a história avança e moram na cena do pedido, sem acompanhar a rolagem. Só o Pedro é arremessável; no Bento só se coça as costas; na Luiza ninguém mexe.

## Estado Atual & Stack
- **Status do repositório:** Passos 8 a 23 aceitos e publicados (visual novo, com a capa do campo). Passo 20: acertos no iPhone, foto nova do lugar e "Nossos planos" editáveis em `/painel` (chave `planos` do álbum salvo, `src/lib/plans.ts`); no site, marcar, remover e adicionar vale só no aparelho (`src/lib/local-plans.ts`). Passo 23: cada capítulo mostra todas as fotos em uma parede curva em WebGL próprio (`src/components/gallery/`), com no máximo 3 paredes vivas por vez; não há mais "Abrir o álbum", e as três primeiras fotos são as maiores. As oito fotos da capa são escolhidas em `/painel` e ficam na chave `capa` do álbum salvo (`src/lib/cover.ts`). Voltar o site a uma versão anterior ao Passo 19 exige tirar essa chave do álbum, e a anterior ao Passo 20, também a `planos`. O nome é "Luiza", com Z e sem acento. Site publicado em 22/12/2026 em `https://lupemarriage.vercel.app` (projeto `lupemarriage` na Vercel); push na `main` publica. Sem senha no servidor para o site, a pedido do Pedro. O único vídeo é o curta do final (`public/media/curta-nossa-historia.mp4`, decisão dele em 25/12/2026); o resto são fotos. Capítulos (22/12/2026): começo, crescer juntos, Bento, pedido, medicina e "Nossos dias 14"; o do lugar saiu (`RETIRED_CHAPTERS`) e as fotos dele ficam em "Guardadas". No computador, capítulo e cena precisam caber juntos na tela. O Pedro usa iPhone: no Safari, a janela útil é perto de 390×700, não 390×844; testar o celular nessa medida. Pendente com o Pedro: texto real do capítulo do pedido (até duas linhas no celular, senão a cena não cabe na tela).
- **Sistema Operacional / Shell:** Windows 10 (build 19045) com **Windows PowerShell 5.1**.
- **Runtimes detectados:** Node.js `v26.15.0`, npm `11.21.3` (Python não instalado).
- **Stack definida:**
  - **Framework:** Next.js (App Router) + React + TypeScript (`strict: true`)
  - **Estilização:** Tailwind CSS v4 (`@tailwindcss/postcss`) + CSS custom properties para Dark/Light
  - **Animações / Ícones:** `framer-motion` + `lucide-react`
  - **Fontes:** `Cormorant Garamond` (títulos, carta, contador), `Plus Jakarta Sans` (UI/corpo) via `next/font/google`
- **Pastas principais:**
  - `src/app/` — App Router (`layout.tsx`, `page.tsx`, `globals.css`)
  - `src/app/painel/` — Painel de fotos do Pedro (login, editor e actions); envio de foto em `src/app/api/painel/foto/route.ts`
  - `src/lib/` — Álbum (`album.ts`, `album-edit.ts`), armazenamento (`album-store.ts`) e sessão do painel (`painel-auth.ts`)
  - `src/components/` — Componentes de UI e seções
  - `src/components/personagens/` — Pedro, Luiza e Bento: esqueleto WebGL (`rig.ts`, licença MIT no topo), palcos, roteiros, quedas e tempo parado no palco
  - `src/data/` — Conteúdo estruturado e tipado (`couple.ts`)
  - `public/media/` — Fotos, vídeos e áudio do casal (substituíveis sem mexer em layout)
  - `public/personagens/` — Texturas dos personagens (geradas, não editar à mão)
  - `assets/personagens/` — Folhas de desenho de origem, fora de `public/` para não serem publicadas
  - `scripts/personagens/` — `atlas.mjs` (Pedro e Luiza, com `measures.ts`) e `bento.mjs`, que geram as texturas

## Roadmap em Passos Atômicos (para execução segura e enxuta)
1. **Passo 1:** Fundação Next.js + Design System Dark/Light + estrutura `src/data/couple.ts` + página base.
2. **Passo 2:** Navbar fixa + Hero cinematográfico com contagem regressiva ao vivo (`09.08.2027`) e marcadores `data-ledge`.
3. **Passo 3:** Ato I ("Ela" — Editorial Luiza) + Ato II (Galeria de Memórias com suporte a foto e vídeo).
4. **Passo 4:** Ato III (Carta da Virada + Player Waveform estilo ElevenLabs) + Ato IV (Timeline & Cápsulas de 2027 + Metas).
5. **Passo 5:** Arte 2D dos bonequinhos (Pedro & Dra. Luiza) a partir das fotos reais.
6. **Passo 6:** Engine de física 2D + interações (Pedro arremessável, Luiza intocável cuidando dele, balões de fala, cena do pedido).
7. **Passo 7:** Mídia real (fotos, vídeos, carta, áudio) + tela de entrada privada (`09082027`).
8. **Passo 8:** QA final (Mobile + Desktop), otimização de performance e deploy na Vercel.

## Arquivos-Chave
- `.agents/HANDOFF.md` — Contrato de passagem de tarefas e relatórios entre Aba 1 (Construtor) e Aba 2 (Executor).
- `.agents/rules/projeto.md` — Regras e contexto permanente do projeto (este arquivo).
- `.agents/skills/construtor/SKILL.md` — Procedimento do Agente Construtor (Aba 1).
- `.agents/skills/executor/SKILL.md` — Procedimento do Agente Executor (Aba 2).

## Regras Técnicas Críticas
1. **PowerShell 5.1:** Não usar `&&` ou `||` em comandos de terminal; usar `;` e verificar `$LASTEXITCODE` ou `$?`. Preferir cmdlets PowerShell em vez de flags POSIX (`rm -rf`, `grep`, `head`, `tail`).
2. **Manutenção de contexto:** Sempre que a stack, dependências, scripts ou pastas principais mudarem, atualizar este arquivo para mantê-lo fiel à realidade do repositório.
3. **Privacidade:** Site com `robots: { index: false, follow: false }` (`noindex`). Não expor tokens, senhas ou dados sensíveis em arquivos versionados ou logs.

4. **Senha:** é só um toque carinhoso na abertura (`PrivacyGate`, no navegador). O Pedro não quer proteção no servidor; não reintroduzir.
5. **Painel de fotos (`/painel`):** o Pedro escolhe destaques, ordem e fotos de cada capítulo, sem commit nem deploy. Toda action e rota do painel começa com `requirePainel()`. Nenhum link para ele no site.
6. **Armazenamento do álbum:** Vercel Blob público, sem banco. Cada salvamento cria `album/{timestamp}.json` (ficam os 20 mais recentes) e a leitura pega o maior; fotos enviadas ficam em `fotos/`. Nunca sobrescrever arquivos. `/` é estática e lê o álbum pelo cache de tag `album`, renovado por `updateTag` ao salvar. Sem nada salvo, vale o conteúdo de `couple.ts`; depois do primeiro salvamento, mudar as fotos em `couple.ts` não altera a ordem publicada, e remover de lá uma foto em uso invalida o álbum salvo.
7. **Modo local:** em `npm run dev` sem `BLOB_READ_WRITE_TOKEN`, o painel grava em `.album-local/` e `public/album-local/` (ignorados pelo Git). Em produção sem o token, o painel abre só para leitura.
8. **Variáveis de ambiente (só no servidor):** `PAINEL_SENHA` (data em `DDMMAAAA`) e `BLOB_READ_WRITE_TOKEN` (criada pela Vercel ao conectar o Blob). Modelo em `.env.example`; valores só no `.env.local` e na Vercel. Trocar a senha encerra as sessões do painel.

9. **Fotos originais "apagadas" no painel:** ficam na chave reservada `ocultas` do álbum salvo, porque os arquivos de `public/media` não podem ser excluídos pelo painel. Álbuns antigos não têm essa chave e devem continuar válidos (`validateAlbum` a completa). Só fotos originais entram nela; ela não conta no limite de 300.
10. **Personagens:** aparecem depois dos capítulos `nossa-familia` (palco do Bento) e `nosso-pedido` (palco do pedido); os `id` desses capítulos não podem mudar. Depois do pedido, ficam no palco 2: nada acompanha a rolagem. Só o título do capítulo `nosso-pedido` (`data-piso`) e o chão servem de piso. O Bento é um só (`bento-place.ts`): sai do palco 1 quando o pedido começa e um texto fica no lugar. Ficam em `z-30`, abaixo da `Navbar`. Um capítulo novo em `couple.ts` não invalida o álbum salvo: ele entra vazio.
11. **Visual do painel:** `/painel` não segue a estética do site. É neutro (cinza, branco, azul de destaque, vermelho só para apagar), sempre claro, só com `Plus Jakarta Sans`. As cores ficam em `src/app/painel/`, sem mexer nas variáveis de `globals.css`.

## Comandos Obrigatórios de Validação
Executar em toda entrega (sintaxe PowerShell 5.1):
- **Typecheck:** `npx tsc --noEmit`
- **Lint:** `npm run lint`
- **Build:** `npm run build`
- **Validação Visual / E2E:** Obrigatória no navegador (`http://localhost:3000`) sempre que houver mudança de UI, testando desktop e mobile.

## Padrão de Git
- Repositório conectado a `https://github.com/dev-PedroOliveira/marriage2027.git` (branch `main`).
- Commits atômicos, claros e descritivos (Conventional Commits em PT-BR).
- **Regra absoluta:** Nunca executar `git commit` ou `git push` sem autorização explícita do usuário.

## Comunicação
- Responder sempre em **PT-BR**.
- Ser **direto, conciso e crítico**: não concordar por educação; apontar riscos, inconsistências ou alternativas melhores com honestidade técnica.
