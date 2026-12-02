"use client";

import type { ReactNode } from "react";
import { useIdioma } from "@/lib/i18n/idioma";

/**
 * Escolhe, no cliente, qual das versões já renderizadas no servidor mostrar.
 *
 * As páginas de conteúdo são estáticas e o idioma é do leitor (guardado no
 * navegador), então o servidor entrega as três e a escolha acontece aqui. O
 * HTML inicial sai em português — o idioma do original, e o que um buscador
 * indexa — e troca na hidratação, como o tema.
 */
export function PorIdioma({ pt, en, es }: { pt: ReactNode; en?: ReactNode; es?: ReactNode }) {
  const [idioma] = useIdioma();
  const escolhido = idioma === "en" ? en : idioma === "es" ? es : pt;
  return <>{escolhido ?? pt}</>;
}
