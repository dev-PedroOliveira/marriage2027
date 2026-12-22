import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { sair } from "./actions";
import { SaveButtons, type SaveButtonsProps } from "./SaveButtons";
import { PLAIN } from "./ui";

interface TopBarProps extends SaveButtonsProps {
  uploading: boolean;
}

export function TopBar({ uploading, ...save }: TopBarProps) {
  const link = `${PLAIN} px-2 sm:px-3`;
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-neutral-200 bg-white px-4 lg:h-16 lg:gap-3">
      <h1 className="mr-auto font-semibold lg:mr-0 lg:text-lg">
        Fotos do site
      </h1>
      <p
        role="status"
        className="mr-auto hidden items-center gap-2 text-sm text-neutral-600 lg:flex"
      >
        <span
          className={`h-2 w-2 rounded-full ${save.dirty ? "bg-amber-500" : "bg-green-600"}`}
        />
        {save.dirty ? "Mudanças não publicadas" : "Tudo publicado"}
      </p>
      <div className="hidden gap-2 lg:flex">
        <SaveButtons {...save} />
      </div>
      <Link href="/" target="_blank" className={link}>
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
        Ver o site
      </Link>
      <form
        action={sair}
        onSubmit={(event) => {
          if (
            (save.dirty || uploading) &&
            !window.confirm("Sair sem publicar as mudanças?")
          ) {
            event.preventDefault();
          }
        }}
      >
        <button type="submit" className={link}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sair
        </button>
      </form>
    </header>
  );
}
