export const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

export const pick = <T>(options: readonly T[]): T =>
  options[Math.floor(Math.random() * options.length)];

export function append<K extends keyof HTMLElementTagNameMap>(
  parent: Element,
  tag: K,
  className: string,
  html = "",
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.innerHTML = html;
  parent.append(element);
  return element;
}

/** Enfeite que o leitor de tela deve ignorar. */
export function appendHidden<K extends keyof HTMLElementTagNameMap>(
  parent: Element,
  tag: K,
  className: string,
  html = "",
): HTMLElementTagNameMap[K] {
  const element = append(parent, tag, className, html);
  element.setAttribute("aria-hidden", "true");
  return element;
}

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
