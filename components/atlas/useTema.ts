"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export type Tema = "claro" | "escuro";

const CHAVE = "atlas-tema";
const EVENTO = "atlas-tema";

/**
 * Escolha guardada, ou a do sistema. Por `useSyncExternalStore` e não estado +
 * efeito: assim o servidor renderiza escuro (o tema de sempre) e o cliente
 * passa ao certo na hidratação, sem `setState` dentro de efeito.
 */
function ler(): Tema {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo === "claro" || salvo === "escuro") return salvo;
  } catch {
    /* armazenamento bloqueado: cai no sistema */
  }
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "claro" : "escuro";
}

function assinar(avisar: () => void) {
  const mq = window.matchMedia?.("(prefers-color-scheme: light)");
  mq?.addEventListener("change", avisar);
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    mq?.removeEventListener("change", avisar);
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

export function useTema(): [Tema, (t: Tema) => void] {
  const tema = useSyncExternalStore(assinar, ler, () => "escuro" as Tema);

  /* O atributo vai no <html> para o CSS de `globals.css` remapear as cores. */
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);

  const escolher = useCallback((t: Tema) => {
    try {
      localStorage.setItem(CHAVE, t);
    } catch {
      /* sem armazenamento a escolha não persiste e vale o tema do sistema */
    }
    window.dispatchEvent(new Event(EVENTO));
  }, []);

  return [tema, escolher];
}
