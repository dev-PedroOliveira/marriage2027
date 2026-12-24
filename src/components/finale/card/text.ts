/** O que está escrito em uma carta. */
export interface CardText {
  title: [string, string];
  purpose: [string, string];
  /** "Abre em 14 de abril", ou o que o toque no verso faz. */
  status: string;
  /** Já pode ser aberta. */
  free: boolean;
  /** Aviso na frente de que já dá para abrir; some depois de lida. */
  notice: boolean;
}

/** Altura da carta para cada unidade de largura, como na imagem do envelope. */
export const RATIO = 472 / 666;
