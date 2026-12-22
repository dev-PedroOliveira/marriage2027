import type { Mood } from "./rig";

export type Point = [number, number];
/** Três pontos de um membro: ombro, cotovelo e punho, ou quadril, joelho e tornozelo. */
export type Bend = [Point, Point, Point];
/** x, y, largura e altura. */
export type Box = [number, number, number, number];
export type CharacterName = "pedro" | "luiza";

interface Limb {
  bend: Bend;
  half: number;
  range: Point;
}

type Part =
  | "torso"
  | "pelvis"
  | "arm"
  | "leg"
  | "handN"
  | "handF"
  | "shoe"
  | `h_${Mood | "blink"}`;

/** Medidas da textura de um personagem e do encaixe das suas peças. */
export interface CharacterConfig {
  size: Point;
  k: number;
  rect: Record<Part, Box> & { back?: Box };
  torso: Box;
  arm: Limb;
  leg: Limb;
  handN: Point;
  handF: Point;
  shoe: Point;
  pelvis: Point;
  shoulders: [Point, Point];
  shade: Point;
  bones: Point;
  sole: number;
  toe: number;
  head: [number, number, number];
  mouth: Box;
}

export const TEXTURES = {
  pedro: "/personagens/pedro.webp",
  luiza: "/personagens/luiza.webp",
  bento: "/personagens/bento.webp",
} as const;
