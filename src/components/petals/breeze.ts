/** Quem está pedindo para a brisa parar, ou para passar metade das pétalas. */
export type Request = "stop" | "half";

const requests = new Set<{ kind: Request }>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Pede e devolve como desfazer. Serve direto em um `useEffect`. */
export function askBreeze(kind: Request): () => void {
  const request = { kind };
  requests.add(request);
  notify();
  return () => {
    requests.delete(request);
    notify();
  };
}

export const breezeIs = (kind: Request) =>
  [...requests].some((request) => request.kind === kind);

export function subscribeBreeze(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
