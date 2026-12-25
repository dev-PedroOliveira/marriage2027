import { COUPLE } from "@/data/couple";
import type { Plan } from "@/lib/plans";
import styles from "./finale.module.css";
import { LetterLine } from "./LetterLine";
import { Plans } from "./Plans";
import { ShortFilm } from "./ShortFilm";

/** O final do site: as cartas no varal, os planos com a foto do lugar, o curta e a assinatura. */
export function Finale({ plans }: { plans: Plan[] }) {
  return (
    <div className={styles.finale}>
      <LetterLine />
      <Plans plans={plans} />
      <ShortFilm />
      <footer className={styles.footer}>
        Feito por {COUPLE.groom.name} para {COUPLE.bride.name}, com amor.
      </footer>
    </div>
  );
}
