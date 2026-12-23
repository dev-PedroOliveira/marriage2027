import Image from "next/image";
import styles from "./WeddingPlace.module.css";

/** O lugar do casamento, como paisagem de abertura do "2027, o nosso ano". */
export function WeddingPlace() {
  return (
    <div>
      <div className={styles.band}>
        <Image
          src="/media/local-casamento.webp"
          alt="O jardim do nosso casamento: o sol entre as árvores altas, a montanha ao fundo e a estufa de vidro no gramado"
          fill
          // Em pé no celular, a foto fica bem mais larga que a tela
          sizes="(max-width: 767px) 205vw, 100vw"
          className={styles.photo}
        />
      </div>
      <p className="px-5 text-center font-serif text-xl text-text-secondary italic sm:text-2xl">
        É aqui que a gente vai dizer sim.
      </p>
    </div>
  );
}
