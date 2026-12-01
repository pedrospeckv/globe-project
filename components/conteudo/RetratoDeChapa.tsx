"use client";

import { useIdioma } from "@/lib/i18n/idioma";

/**
 * O retrato de uma chapa. Componente de cliente só porque `alt` é atributo: o
 * texto alternativo não aceita o `<L>` das páginas de servidor, e aqui passam só
 * o endereço e as três versões do texto.
 */
export function RetratoDeChapa({
  src,
  alt,
  className,
}: {
  src: string;
  alt: { pt: string; en: string; es: string };
  className?: string;
}) {
  const [idioma] = useIdioma();
  return <img src={src} alt={alt[idioma]} loading="lazy" className={className} />;
}
