import { useEffect, useRef, useState } from "react";

/** Marca a primeira vez que o elemento chega à janela, já com `margin` descontada dela. */
export function useArrival<T extends HTMLElement>(margin: string) {
  const ref = useRef<T>(null);
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setArrived(true);
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [margin]);

  return { ref, arrived };
}
