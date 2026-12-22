# HANDOFF — Construtor ↔ Executor

Status: pronto-para-executar

> **Passo 19: "Capa" no painel.** O Passo 18 foi conferido (relatório, capturas, `tsc`, `lint` e `build` com 0) e aprovado pelo Pedro em 22/12/2026: "ficou bom agora". **Antes de começar, rode `git status`:** se os Passos 17 e 18 ainda estiverem sem commit, siga assim mesmo e não os desfaça.

---

## Contexto & Objetivo

A capa tem oito flores, cada uma com uma foto. Hoje elas são provisórias, fixas em `src/components/capa/fotos.ts`. O Pedro quer escolher as oito pelo `/painel`, no telefone ou no computador: "vai adicionar no admin uma parte lá capa, e aí eu vou escolher as fotos que eu quero na capa".

---

## Especificação

### 1. Dados

- O JSON salvo ganha a chave reservada `capa`: lista de oito posições, cada uma `null` ou `{ src, foco: { x, y, raio } }`. O `foco` tem o mesmo sentido de `FotoDaFlor`: centro em fração da largura e da altura, raio em fração da **largura**.
- **Compatibilidade, o ponto mais importante:** há um álbum real publicado, sem essa chave. Ele continua válido, com os capítulos idênticos e a capa toda em `null`. Teste isso primeiro.
- `Album` hoje é `Record<string, string[]>`, e várias funções fazem `Object.values(album).flat()`. A capa não pode entrar nessas contas por acidente: prefira um tipo separado para ela e junte os dois só ao ler e ao salvar.
- `validateAlbum` no servidor: exatamente oito posições; `src` original ou enviada válida; sem repetir dentro da capa; números finitos e círculo inteiro dentro da foto, com pequena tolerância. Fora disso, recusa.
- **A mesma foto pode estar na capa e em um capítulo.** Entre capítulos, a regra de não repetir continua.
- A capa não conta no limite `MAX_PHOTOS`.
- Uma função pura monta as oito `FotoDaFlor` para a página: posição `null`, ou foto que não existe mais, recebe uma provisória que ainda não esteja na capa. **Nunca uma flor sem foto, nunca duas iguais.** `page.tsx` passa o resultado para `<Capa fotos>`.
- Salvar renova a página como hoje (`updateTag("album")`). Um botão só publica capítulos e capa.

### 2. Proteção das fotos

- `deletePhoto` e `save` passam a considerar também as fotos da capa: enviada em uso na capa **publicada** não pode ser apagada, e foto que sumiu impede salvar.
- Foto só da capa aparece em **Guardadas** com a marca `Na capa`. Na capa em edição ou publicada, `Apagar` fica bloqueado, com o motivo em uma frase. Vale também para as originais (ocultar) e para a seleção múltipla.
- Tirar uma foto de um capítulo não a tira da capa, e vice-versa.

### 3. Tela "Capa"

Mesmo visual do painel atual, reaproveitando `Sheet`, `PhotoTile`, `UploadStatus`, avisos e botões.

- Item **Capa** no menu, antes dos capítulos, com a contagem `3 de 8`. É a primeira tela ao abrir.
- Título `Capa`, com a frase: `As oito fotos que se abrem nas flores.`
- Oito círculos numerados, de `Flor 1` a `Flor 8`, já com o enquadramento real. Duas colunas no celular, quatro no computador. Posição sem escolha mostra a provisória, com a marca `Provisória`.
- Tocar em um círculo abre as opções:
  - **Trocar foto:** escolher entre as que já estão no painel, separadas por capítulo e Guardadas, ou **Enviar foto nova**. As que já estão na capa aparecem desabilitadas. A foto enviada entra direto na flor e fica também em Guardadas.
  - **Enquadrar:** círculo grande; arrastar move a foto, e uma barra de zoom aproxima. Funciona com dedo, mouse e teclado. A foto nunca deixa espaço vazio no círculo. Botões `Usar` e `Cancelar`.
  - **Antes** e **Depois:** trocam de lugar com a flor vizinha.
  - **Tirar da capa:** volta a provisória.
- Depois de escolher ou enviar, abrir direto o enquadramento. Início: círculo o maior possível, centro um pouco acima do meio.
- `Desfazer`, `Descartar` e o aviso de mudanças não publicadas valem também para a capa.
- Na flor, o recorte tem que ser igual ao que ele viu no painel. Rever o `sizes` da capa para foto enviada, em pé ou deitada, não ficar borrada, inclusive com zoom.

### 4. Pequenas pendências

- `src/components/GallerySection.tsx` e `INITIAL_MEMORIES`: apagar, se nada usar.

### O que não fazer

- Não mudar o visual nem o movimento do site. Não mudar o funcionamento dos capítulos no painel.
- Sem biblioteca nova. O nome é **Luiza**, sem acento.
- Sem `commit`, sem `push`. **Nunca testar com o Blob real nem no site publicado.** Não encerrar o servidor do Pedro na porta 3000.
- Se já existirem `.album-local/` ou `public/album-local/`, não apagar nem alterar: são do Pedro. Testar em uma cópia do projeto fora da pasta dele.
- Não escrever a senha do painel em arquivo versionado nem no relatório.

---

## Critérios de Aceitação

- [ ] `tsc`, `lint` e `build` com 0. Em produção local, `/` e `/painel` 200.
- [ ] Álbum no formato publicado hoje, com ordem trocada, fotos enviadas e ocultas: abre com as mesmas fotos e a mesma ordem, e a capa mostra as provisórias. Salvar sem mexer na capa não muda os capítulos.
- [ ] Capa com 0, 3 e 8 escolhidas: oito flores com foto, sem repetir. Escolher uma foto que também é provisória não a duplica.
- [ ] Escolher do site, enviar nova, enquadrar, trocar a ordem e tirar funcionam com mouse, toque simulado e teclado, em 1366×641 e 390×844.
- [ ] Recorte na flor igual ao do painel, com foto em pé, deitada e com zoom. Comparar capturas.
- [ ] Mesma foto na capa e em um capítulo: aceita, e sair de um não afeta o outro.
- [ ] Foto em uso na capa não é apagada: testar pela tela e chamando a ação direto.
- [ ] Servidor recusa: 7 ou 9 posições, foto repetida na capa, endereço de fora, foco inválido.
- [ ] Capítulos, Guardadas, seleção múltipla e conflito entre dois aparelhos continuam como antes.
- [ ] Quadros por segundo da capa no nível do Passo 18 com oito fotos enviadas. Console sem erros.

## Comandos de Validação (PowerShell 5.1)

```powershell
npx tsc --noEmit
npm run lint
npm run build
npx next start -p 3100   # encerrar depois
git status --short
```

Capturas em `.agents/prova-convite/`, prefixo `painel-capa-`, em 1366×641 e 390×844: tela, escolha, enquadramento e a flor correspondente no site.

---

## Relatório do Executor

*(preencher: arquivos, decisões, resultado de cada critério e o que não foi testado)*

---

# FILA

Vazia.
