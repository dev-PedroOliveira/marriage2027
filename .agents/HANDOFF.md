# HANDOFF — Construtor ↔ Executor

Status: aprovado

---

## Contexto & Objetivo

**Passo 7 de 8 — Otimização das 75 Mídias (`HEIC` → `WebP`) + Galeria de Memórias (`#memorias`) + Tela Privada de Entrada (`09082027`)**

Os 75 arquivos originais do casal já foram extraídos em `public/media/nos/Nós/` (`47 .HEIC`, `23 .jpg`, `1 .PNG`, `4 .mp4`). Como navegadores desktop não renderizam `.HEIC` e arquivos crus são pesados demais para deploy/mobile, neste passo vamos:
1. Criar e rodar um script Node (`scripts/process-nos-media.mjs`) que converte todas as imagens (incluindo os 47 `.HEIC`) em `.webp` otimizados com rotação EXIF correta em `public/media/galeria/` (nomes 100% ASCII), copia os vídeos leves (`<= 12 MB`), gera o manifesto tipado `src/data/gallery.ts` e remove a pasta pesada `public/media/nos/`.
2. Criar a seção **Galeria de Memórias (`#memorias`)** com layout masonry editorial, filtros (`Tudo`, `Fotos`, `Vídeos`), carregamento progressivo (`Ver mais`) e lightbox com navegação por teclado/setas.
3. Criar a **Tela Privada de Entrada (`PrivacyGate.tsx`)** na paleta Branco + Azul Bebê desbloqueada pela data do casamento (`09082027`), persistida em `localStorage`.

---

## Especificação / Arquivos

### 1. Pipeline de Otimização de Mídia (`scripts/process-nos-media.mjs`)
- Instalar `heic-convert` como devDependency: `npm install -D heic-convert` (`sharp` já está instalado).
- Criar `scripts/process-nos-media.mjs` (ESM Node):
  - Varre recursivamente `public/media/nos/` (compatível com a subpasta acentuada `Nós/`).
  - Cria `public/media/galeria/`.
  - **Para cada imagem (`.heic`, `.jpg`, `.jpeg`, `.png`, case-insensitive):**
    - Se `.heic`: converte primeiro com `heic-convert` (`format: "JPEG"`, `quality: 0.92`) para `Buffer`.
    - Passa pelo `sharp(buffer).rotate()` (aplica rotação EXIF corretamente!) `.resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 })`.
    - Salva como `public/media/galeria/foto-001.webp`, `foto-002.webp`, ... e captura `width` e `height` finais do metadata de saída.
    - Se algum arquivo individual falhar na decodificação, logar aviso sem abortar o lote inteiro.
  - **Para cada vídeo (`.mp4`, case-insensitive):**
    - Se tamanho `<= 12 MB`: copia para `public/media/galeria/video-01.mp4`, `video-02.mp4`, ...
    - Se tamanho `> 12 MB` (ex.: o arquivo de ~51 MB): **não** copiar para `public/media/galeria/` (evita estourar deploy/banda) e registrar o nome/tamanho ignorado no console para o relatório.
  - **Gerar `src/data/gallery.ts`** automaticamente com:
    - `export interface GalleryMediaItem { id: string; type: "image" | "video"; src: string; width: number; height: number; alt: string; }`
    - `export const GALLERY_ITEMS: GalleryMediaItem[] = [ ... ]` (intercalando os vídeos leves no meio dos primeiros ~20 itens para aparecerem em destaque!).
  - Ao concluir com sucesso (pelo menos 60 imagens convertidas), **remover `public/media/nos/`** para manter `public/` limpo e leve.

### 2. Seção Galeria de Memórias (`src/components/GallerySection.tsx`)
- `"use client"`
- `<section id="memorias" className="scroll-mt-20 py-20 sm:py-28 px-4 sm:px-6">`
- Cabeçalho centralizado com `data-ledge="gallery-header"`:
  - Badge mono: `NOSSOS REGISTROS · {GALLERY_ITEMS.length} MEMÓRIAS`
  - Título `font-serif text-4xl sm:text-5xl`: `Galeria de Memórias`
  - Filtros em pills centralizados: `Tudo`, `Fotos`, `Vídeos` (com contadores).
- Grid masonry responsivo (`columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4 space-y-3 sm:space-y-4`):
  - **Paginação progressiva:** exibe inicialmente **16 itens**; botão centralizado `Carregar mais memórias (restam X)` adiciona +16 a cada clique (e reinicia para 16 ao trocar o filtro).
  - Fotos: `<img>` ou `next/image` com `loading="lazy"`, `rounded-2xl border border-[var(--border)]`, `break-inside-avoid`, hover suave `scale-[1.02]`.
  - Vídeos: `<video src={item.src} muted loop playsInline autoPlay preload="metadata" className="w-full h-auto block" />` com badge discreto `Vídeo` no canto.
- **Lightbox completo ao clicar em qualquer item:**
  - Overlay escuro translúcido com foto em alta ou `<video src={item.src} controls autoPlay loop playsInline />`.
  - Botões `Anterior` / `Próxima` (`ChevronLeft` / `ChevronRight`), indicador `index + 1 / filtered.length`, suporte a teclas `ArrowLeft`, `ArrowRight` e `Escape`.

### 3. Tela Privada de Entrada (`src/components/PrivacyGate.tsx`)
- `"use client"`
- Envolve o conteúdo da página (ou renderiza um overlay `fixed inset-0 z-50` em Branco + Azul Bebê) até ser desbloqueada.
- **Hidratação segura:** usar `useSyncExternalStore` lendo `localStorage["noiva2026-unlocked-v1"] === "true"` (no SSR/snapshot inicial evitar flash quebrado).
- Visual minimalista e elegante (paleta do casamento):
  - Monograma `L&P`, título serifado *"Um presente para Luíza"*, subtítulo curto *"Digite a data do nosso sim para entrar"*.
  - Input limpo (`inputMode="numeric"`, `placeholder="09.08.2027"`), aceita `09082027` removendo qualquer caractere não numérico (`value.replace(/\D/g, "") === "09082027"`).
  - Desbloqueia automaticamente ao completar `09082027` (ou ao clicar em `Entrar`), salvando `"true"` em `localStorage["noiva2026-unlocked-v1"]` com animação suave de saída.
  - Em caso de data incorreta ao submeter, exibe feedback simpático: *"Dica: o nosso grande dia em agosto de 2027 💙"*.

### 4. Integração em `src/app/page.tsx` e `src/components/Navbar.tsx`
- **`src/components/Navbar.tsx`**: incluir `Memórias` (`#memorias`) nos links: `Início`, `Nossa História`, `Memórias`, `Carta`, `2027`.
- **`src/app/page.tsx`**:
  - Inserir `<GallerySection />` entre `<StorySection />` e `<LetterSection />`.
  - Adicionar `<PrivacyGate />` para proteger a abertura inicial.

### 5. Comandos de Validação (PowerShell 5.1)
Rodar nesta ordem, verificando `$LASTEXITCODE`:
```powershell
node scripts/process-nos-media.mjs
npx tsc --noEmit
npm run lint
npm run build
```
Iniciar `npm run dev`, abrir `http://localhost:3000` no navegador e validar:
1. **PrivacyGate:** aparece na primeira visita, rejeita data errada com dica simpática, desbloqueia ao digitar `09082027` e permanece desbloqueada após reload.
2. **Galeria (`#memorias`):** exibe 16 itens iniciais, todas as imagens `.webp` visíveis carregam sem 404 (`naturalWidth > 0`), filtros `Fotos`/`Vídeos`/`Tudo` funcionam, `Carregar mais memórias` expande a lista, e lightbox abre/navega/fecha via clique e `Escape`.
3. **Desktop (`1280×800`) e Mobile (`390×844`):** zero overflow horizontal, **0 erros no console** e **0 erros 404**. Encerrar o servidor ao final.

---

## Critérios de Aceitação

- [x] `scripts/process-nos-media.mjs` converte as imagens (incluindo os `.HEIC`) para `.webp` em `public/media/galeria/`, copia os vídeos leves (`<= 12 MB`), gera `src/data/gallery.ts` e remove `public/media/nos/`.
- [x] `GallerySection.tsx` renderiza a galeria masonry em `#memorias` com filtros, paginação progressiva (+16) e lightbox com navegação por setas/teclado.
- [x] `PrivacyGate.tsx` protege a entrada com `09082027` (aceitando com ou sem pontos/barras) e persiste o desbloqueio em `localStorage`.
- [x] `Navbar.tsx` contém os 5 links (`Início`, `Nossa História`, `Memórias`, `Carta`, `2027`).
- [x] `npx tsc --noEmit`, `npm run lint` e `npm run build` passam com exit code `0`.
- [x] Validação visual no navegador (Desktop + Mobile) com 0 erros no console e zero overflow horizontal.

---

## Relatório do Executor

- **Status final:** aprovado
- **Resumo do que foi feito:**
  - Instalado `heic-convert` como devDependency e criado `scripts/process-nos-media.mjs` com varredura recursiva de `public/media/nos/`, detecção de magic bytes JPEG/PNG (fallback automático para `sharp` nos 18 arquivos que tinham extensão `.HEIC` mas conteúdo JPEG/PNG), conversão HEIC → JPEG → WebP (`quality: 80`, max `1600px`, `.rotate()` para EXIF), cópia dos vídeos leves (`<= 12 MB`), geração automática de `src/data/gallery.ts` e remoção de `public/media/nos/`.
  - Resultado do processamento das 75 mídias: **71/71 imagens convertidas para `.webp` (100% sucesso)** + **3 vídeos leves copiados** (`IMG_1132.MP4` 3.79 MB, `IMG_3667.MP4` 4.54 MB, `IMG_3755.MP4` 4.09 MB) = **74 itens** em `src/data/gallery.ts`. **1 vídeo pesado ignorado (> 12 MB):** `5c5c41dc-c0d6-49af-9da4-5e3a442575f7.mp4` (`50.03 MB`).
  - Implementado `src/components/GallerySection.tsx` (`#memorias`) com `data-ledge="gallery-header"`, filtros `Tudo` (74) / `Fotos` (71) / `Vídeos` (3), grid masonry responsivo (`columns-2 sm:columns-3 lg:columns-4`), paginação progressiva (+16 itens) e lightbox com suporte a foto/vídeo, botões `Anterior`/`Próxima`, contador `N / total` e teclado (`ArrowLeft`, `ArrowRight`, `Escape`).
  - Implementado `src/components/PrivacyGate.tsx` na paleta Branco + Azul Bebê com hidratação segura (`useSyncExternalStore`), desbloqueio automático ao digitar `09082027` (ignorando pontos/barras), persistência em `localStorage["noiva2026-unlocked-v1"]` e dica amigável para data incorreta.
  - Atualizados `src/components/Navbar.tsx` (5 links: `Início`, `Nossa História`, `Memórias`, `Carta`, `2027`) e `src/app/page.tsx` (`<PrivacyGate />` e `<GallerySection />` entre `<StorySection />` e `<LetterSection />`).
- **Comandos executados:**
  - `npm install -D heic-convert` → exit code `0` (0 vulnerabilidades).
  - `node scripts/process-nos-media.mjs` → exit code `0` (71 fotos WebP + 3 vídeos leves; `public/media/nos/` removida).
  - `npx tsc --noEmit` → exit code `0`.
  - `npm run lint` → exit code `0`.
  - `npm run build` → exit code `0`.
  - `npm run dev` → validado em `http://localhost:3000` e encerrado ao final (porta 3000 liberada).
- **Evidências:**
  - **PrivacyGate:** apareceu na primeira visita, rejeitou `"12345678"` exibindo `"Dica: o nosso grande dia em agosto de 2027 💙"`, desbloqueou automaticamente ao digitar `"09082027"` e permaneceu desbloqueada após reload.
  - **Navbar (`1280×800`):** 5 links confirmados (`Início`, `Nossa História`, `Memórias`, `Carta`, `2027`).
  - **Galeria (`#memorias`):** exibiu 16 itens iniciais (`NOSSOS REGISTROS · 74 MEMÓRIAS`), `Carregar mais memórias` expandiu para 32 (`restam 42`), filtros `Vídeos` (3), `Fotos` (16 iniciais, `restam 55`) e `Tudo` funcionaram corretamente; lightbox abriu (`1 / 74`), navegou por botão e setas (`2 / 74`) e fechou via `Escape`.
  - **Mobile (`390×844`):** zero overflow horizontal e masonry em 2 colunas sem clipping/sobreposição.
  - **Console & Rede:** 0 erros no console, 0 warnings de hidratação e 0 erros 404 em 221 requisições inspecionadas.
- **Erros / Pendências:** Nenhum.
