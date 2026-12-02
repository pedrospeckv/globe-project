"use client";

import { useIdioma } from "@/lib/i18n/idioma";

/**
 * Texto fixo de página de servidor, nos três idiomas, lado a lado:
 * `<L pt="Literatura" en="Literature" es="Literatura" />`.
 *
 * Existe porque as páginas de dossiê são componentes de servidor e não podem
 * usar o hook de idioma. O servidor renderiza o português (que é o que um
 * buscador indexa) e o cliente troca na hidratação, como em `PorIdioma`. Só
 * serve para TEXTO: atributo (`aria-label`, `title`) não aceita componente.
 */
export function L({ pt, en, es }: { pt: string; en: string; es: string }) {
  const [idioma] = useIdioma();
  return <>{idioma === "en" ? en : idioma === "es" ? es : pt}</>;
}
