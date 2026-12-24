import Image from "next/image";
import type { FotoDaFlor } from "@/components/capa/fotos";

/** Da cor das flores, enquanto a foto não chega. */
const FUNDO = "#8aaade";

interface FlowerCropProps {
  photo: FotoDaFlor;
  /** Largura aproximada do círculo na tela, em px: define a nitidez. */
  width: number;
}

/** A foto recortada no círculo, igual à flor do site. Preenche o elemento pai, que é quadrado. */
export function FlowerCrop({ photo, width }: FlowerCropProps) {
  const { x, y, raio } = photo.foco;
  // Em % do círculo: o raio dele vale `raio` da largura da foto
  const w = 50 / raio;
  const h = (w * photo.height) / photo.width;
  return (
    <span
      className="absolute inset-0 overflow-hidden rounded-full"
      style={{ backgroundColor: FUNDO }}
    >
      <Image
        src={photo.src}
        alt=""
        width={photo.width}
        height={photo.height}
        sizes={`${Math.ceil((width * w) / 100)}px`}
        draggable={false}
        className="absolute max-w-none"
        style={{
          width: `${w}%`,
          height: `${h}%`,
          left: `${50 - x * w}%`,
          top: `${50 - y * h}%`,
        }}
      />
    </span>
  );
}
