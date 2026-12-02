"use client";

import { useIdioma } from "@/lib/i18n/idioma";

const CAPA = {
  pt: (titulo: string) => `Capa de ${titulo}`,
  en: (titulo: string) => `Cover of ${titulo}`,
  es: (titulo: string) => `Cubierta de ${titulo}`,
};

/**
 * A capa do livro na estante, e só ela.
 *
 * Componente de cliente separado porque `alt` é atributo: texto alternativo não
 * aceita o `<L>` das páginas de servidor, que devolve elemento. Se a estante
 * inteira virasse componente de cliente para resolver isso, o `corpo` de cada
 * anotação atravessaria a fronteira servidor→cliente junto — dezenas de
 * quilobytes por país só para escrever uma legenda de imagem. Aqui passam o
 * endereço e o título nos três idiomas.
 *
 * `<img>` e não `next/image` pelo motivo de sempre neste repositório:
 * `next.config.ts` não declara `remotePatterns` para books.google.com.
 */
export function CapaDoLivro({ capa, titulo }: { capa: string; titulo: { pt: string; en: string; es: string } }) {
  const [idioma] = useIdioma();
  return (
    <img
      src={capa}
      alt={CAPA[idioma](titulo[idioma])}
      loading="lazy"
      className="h-full w-full object-cover"
    />
  );
}
