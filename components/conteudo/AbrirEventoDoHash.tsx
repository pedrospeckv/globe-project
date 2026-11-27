"use client";

import { useEffect } from "react";

/**
 * Quem chega por `#evento` (das conexões, do mapa) encontra o evento aberto. Na
 * margem ele mora num `<details>` fechado, às vezes dentro de outro ("+ N
 * acontecimentos"), e o navegador rola até ele sem abrir nenhum dos dois.
 */
export function AbrirEventoDoHash() {
  useEffect(() => {
    const abrir = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      let el = id ? document.getElementById(id)?.querySelector("details") ?? null : null;
      const alvo = el;
      while (el) {
        if (el instanceof HTMLDetailsElement) el.open = true;
        el = el.parentElement?.closest("details") ?? null;
      }
      alvo?.scrollIntoView({ block: "center" });
    };
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, []);
  return null;
}
