"use client";

import { rotuloDeData } from "@/lib/conteudo/tempo";
import { useIdioma } from "@/lib/i18n/idioma";

/**
 * Uma data histórica no idioma do leitor ("221 a.C.", "221 BC", "221 a. C.").
 * Para as páginas de servidor, que não podem usar o hook de idioma.
 */
export function Data({ v }: { v: string }) {
  const [idioma] = useIdioma();
  return <>{rotuloDeData(v, idioma)}</>;
}
