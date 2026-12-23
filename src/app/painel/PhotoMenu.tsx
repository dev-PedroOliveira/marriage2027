"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpToLine,
  Crop,
  FolderInput,
  ImageMinus,
  Images,
  Star,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { Album } from "@/lib/album";
import { movePhoto, movePhotoTo, swapInto } from "@/lib/album-edit";
import { moveFlower, setFlower, type Cover } from "@/lib/cover";
import { SLOTS } from "./Highlights";
import { Sheet } from "./Sheet";
import { PLAIN, SECONDARY } from "./ui";

interface ItemProps {
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}

function Item({ icon: Icon, onClick, disabled, danger, children }: ItemProps) {
  return (
    <li>
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`${PLAIN} w-full justify-start text-left ${danger ? "text-red-700" : ""}`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {children}
      </button>
    </li>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-3 border-t border-neutral-200 pt-3">
      <h2 className="px-4 pb-1 text-sm text-neutral-600">{title}</h2>
      <ul className="grid grid-cols-2">{children}</ul>
    </section>
  );
}

interface MenuShellProps {
  title?: string;
  src: string;
  alt: string;
  onClose: () => void;
  children: ReactNode;
}

function MenuShell({
  title,
  src,
  alt,
  onClose,
  children,
}: MenuShellProps) {
  return (
    <Sheet title={title ?? "Opções da foto"} onClose={onClose}>
      {title && <h2 className="mb-3 font-semibold">{title}</h2>}
      <div className="relative h-40">
        <Image src={src} alt={alt} fill sizes="24rem" className="object-contain" />
      </div>
      {children}
      <button
        type="button"
        onClick={onClose}
        className={`${SECONDARY} mt-3 w-full`}
      >
        Fechar
      </button>
    </Sheet>
  );
}

interface ChapterPhotoMenuProps {
  src: string;
  alt: string;
  album: Album;
  chapterId: string;
  onEdit: (album: Album) => void;
  onChangeChapter: () => void;
  onRemove: () => void;
  onClose: () => void;
}

export function ChapterPhotoMenu({
  src,
  alt,
  album,
  chapterId,
  onEdit,
  onChangeChapter,
  onRemove,
  onClose,
}: ChapterPhotoMenuProps) {
  const position = album[chapterId].indexOf(src);
  const last = album[chapterId].length - 1;
  const firstAfter = SLOTS.length;

  return (
    <MenuShell src={src} alt={alt} onClose={onClose}>
      {last > 0 && (
        <>
          <Group title="Destaque">
            {SLOTS.map(
              (label, slot) =>
                slot !== position &&
                slot <= last && (
                  <Item
                    key={label}
                    icon={Star}
                    onClick={() => onEdit(swapInto(album, chapterId, src, slot))}
                  >
                    {label}
                  </Item>
                ),
            )}
          </Group>
          <Group title="Ordem">
            {position > 0 && (
              <Item
                icon={ArrowLeft}
                onClick={() => onEdit(movePhoto(album, chapterId, src, -1))}
              >
                Antes
              </Item>
            )}
            {position < last && (
              <Item
                icon={ArrowRight}
                onClick={() => onEdit(movePhoto(album, chapterId, src, 1))}
              >
                Depois
              </Item>
            )}
            {last >= firstAfter && position !== firstAfter && (
              <Item
                icon={ArrowUpToLine}
                onClick={() =>
                  onEdit(movePhotoTo(album, chapterId, src, firstAfter))
                }
              >
                Logo após os destaques
              </Item>
            )}
            {last >= firstAfter && position !== last && (
              <Item
                icon={ArrowDownToLine}
                onClick={() => onEdit(movePhotoTo(album, chapterId, src, last))}
              >
                Por último
              </Item>
            )}
          </Group>
        </>
      )}
      <Group title="Mais">
        <Item icon={FolderInput} onClick={onChangeChapter}>
          Mudar de capítulo
        </Item>
        <Item icon={ImageMinus} onClick={onRemove}>
          Tirar do capítulo
        </Item>
      </Group>
    </MenuShell>
  );
}

interface FlowerMenuProps {
  title: string;
  src: string;
  alt: string;
  cover: Cover;
  slot: number;
  /** undefined: esta foto não pode ser enquadrada. */
  onFrame?: () => void;
  onSwap: () => void;
  onEdit: (cover: Cover, text?: string) => void;
  onClose: () => void;
}

export function FlowerMenu({
  title,
  src,
  alt,
  cover,
  slot,
  onFrame,
  onSwap,
  onEdit,
  onClose,
}: FlowerMenuProps) {
  const chosen = cover[slot] !== null;
  /** Trocar duas provisórias de lugar não muda nada. */
  const canMove = (delta: -1 | 1) =>
    Boolean(cover[slot + delta] || (chosen && slot + delta in cover));

  return (
    <MenuShell title={title} src={src} alt={alt} onClose={onClose}>
      {!chosen && (
        <p className="mt-3 text-sm text-neutral-600">
          Foto provisória. Ela fica aqui até você escolher uma.
        </p>
      )}
      <ul className="mt-3 grid grid-cols-2 border-t border-neutral-200 pt-3">
        <Item icon={Images} onClick={onSwap}>
          Trocar foto
        </Item>
        {onFrame && (
          <Item icon={Crop} onClick={onFrame}>
            Enquadrar
          </Item>
        )}
        {canMove(-1) && (
          <Item
            icon={ArrowLeft}
            onClick={() => onEdit(moveFlower(cover, slot, -1))}
          >
            Antes
          </Item>
        )}
        {canMove(1) && (
          <Item
            icon={ArrowRight}
            onClick={() => onEdit(moveFlower(cover, slot, 1))}
          >
            Depois
          </Item>
        )}
        {chosen && (
          <Item
            icon={ImageMinus}
            onClick={() =>
              onEdit(setFlower(cover, slot, null), "Foto tirada da capa.")
            }
          >
            Tirar da capa
          </Item>
        )}
      </ul>
    </MenuShell>
  );
}

interface StoredPhotoMenuProps {
  src: string;
  alt: string;
  /** Por que a foto ainda não pode ser apagada, ou null se pode. */
  blockedReason: string | null;
  onPlace: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function StoredPhotoMenu({
  src,
  alt,
  blockedReason,
  onPlace,
  onDelete,
  onClose,
}: StoredPhotoMenuProps) {
  return (
    <MenuShell src={src} alt={alt} onClose={onClose}>
      <ul className="mt-3 border-t border-neutral-200 pt-3">
        <Item icon={FolderInput} onClick={onPlace}>
          Colocar em…
        </Item>
        <Item
          icon={Trash2}
          onClick={onDelete}
          disabled={blockedReason !== null}
          danger
        >
          Apagar
        </Item>
      </ul>
      {blockedReason && (
        <p className="px-4 text-sm text-neutral-600">{blockedReason}</p>
      )}
    </MenuShell>
  );
}
