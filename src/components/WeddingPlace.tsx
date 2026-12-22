import Image from "next/image";
import styles from "./WeddingPlace.module.css";

/** O lugar do casamento, como paisagem de abertura do "2027, o nosso ano". */
export function WeddingPlace() {
  return (
    <div>
      <div className={styles.band}>
        <Image
          src="/media/local-casamento-panorama.webp"
          alt="Luiza de costas, olhando o jardim onde vai ser o casamento"
          fill
          sizes="max(100vw, 1440px)"
          className={styles.photo}
        />
      </div>
      <p className="px-5 text-center font-serif text-xl text-text-secondary italic sm:text-2xl">
        É aqui que a gente vai dizer sim.
      </p>
    </div>
  );
}
