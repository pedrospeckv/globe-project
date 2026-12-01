"use client";

import Link from "next/link";
import { rotuloDeData } from "@/lib/conteudo/tempo";
import { useIdioma } from "@/lib/i18n/idioma";
import { nomeDoPais } from "@/lib/i18n/paises";

export interface TrechoDaFaixa {
  id: string;
  href: string;
  /** Duração em anos: é a largura do trecho. */
  anos: number;
  inicio: string;
  fim?: string;
  rotulo: { pt: string; en: string; es: string };
}

const PERIODOS_DE = { pt: "Períodos de", en: "Periods of", es: "Períodos de" } as const;
const ATE = { pt: "a", en: "to", es: "a" } as const;

/**
 * A faixa de períodos do país, uma barra proporcional ao tempo de cada um.
 * É de cliente porque `aria-label` e `title` são atributos: não aceitam o
 * componente de idioma que as páginas de servidor usam no texto.
 */
export function FaixaDePeriodos({
  pais,
  trechos,
  atual,
  className,
  classeDoTrecho,
  classeDoAtual,
}: {
  /** Nome do país em português; a faixa escreve o do idioma. */
  pais: string;
  trechos: TrechoDaFaixa[];
  /** Id do período em destaque, na página de período. */
  atual?: string;
  className: string;
  /** Classes de cada trecho; texto e não função, porque a página de servidor não passa função a cliente. */
  classeDoTrecho: string;
  /** Classes do trecho em destaque (`atual`); sem isso, ele usa as dos outros. */
  classeDoAtual?: string;
}) {
  const [idioma] = useIdioma();
  return (
    <div aria-label={`${PERIODOS_DE[idioma]} ${nomeDoPais(pais, idioma)}`} className={className}>
      {trechos.map((t) => {
        const rotulo = t.rotulo[idioma];
        const intervalo = `${rotuloDeData(t.inicio, idioma)}${t.fim ? ` ${ATE[idioma]} ${rotuloDeData(t.fim, idioma)}` : ""}`;
        return (
          <Link
            key={t.id}
            href={t.href}
            title={`${rotulo} · ${intervalo}`}
            aria-label={rotulo}
            style={{ flexGrow: t.anos }}
            className={t.id === atual && classeDoAtual ? classeDoAtual : classeDoTrecho}
          />
        );
      })}
    </div>
  );
}
