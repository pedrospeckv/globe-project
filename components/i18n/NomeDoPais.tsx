"use client";

import { nomeDoPais } from "@/lib/i18n/paises";
import { useIdioma } from "@/lib/i18n/idioma";

/**
 * O nome de um país do acervo no idioma do leitor: `<NomeDoPais pt={pais.nome} />`.
 * Para as páginas de servidor, que têm o nome em português e não podem usar o hook.
 * `caixaAlta` existe porque `.toUpperCase()` no servidor fixaria o português.
 */
export function NomeDoPais({ pt, caixaAlta = false }: { pt: string; caixaAlta?: boolean }) {
  const [idioma] = useIdioma();
  const nome = nomeDoPais(pt, idioma);
  return <>{caixaAlta ? nome.toUpperCase() : nome}</>;
}
