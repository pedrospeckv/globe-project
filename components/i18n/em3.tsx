import type { ReactNode } from "react";
import type { Variantes } from "@/lib/conteudo/traducoes";
import { PorIdioma } from "./PorIdioma";

/**
 * `em3(v, (x) => <h1>{x.rotulo}</h1>)`: monta o mesmo trecho nos três idiomas.
 *
 * Fica fora de `PorIdioma` porque aquele é de cliente, e uma função exportada
 * de um módulo de cliente não pode ser chamada por componente de servidor.
 */
export function em3<T>(v: Variantes<T>, desenhar: (x: T, idioma: "pt" | "en" | "es") => ReactNode): ReactNode {
  return <PorIdioma pt={desenhar(v.pt, "pt")} en={desenhar(v.en, "en")} es={desenhar(v.es, "es")} />;
}
