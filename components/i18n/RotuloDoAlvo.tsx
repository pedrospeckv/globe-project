import type { Alvo } from "@/lib/conteudo/ligacoes";
import { variantes, type Traducoes } from "@/lib/conteudo/traducoes";
import { em3 } from "./em3";
import { NomeDoPais } from "./NomeDoPais";

/**
 * O rótulo de um alvo `[[...]]` no idioma do leitor, para página de servidor.
 * País pela tabela de nomes, período pela tradução `p:`; o resto sai como veio.
 */
export function RotuloDoAlvo({ alvo, traducoes }: { alvo: Alvo; traducoes: Traducoes }) {
  if (alvo.tipo === "pais") return <NomeDoPais pt={alvo.rotulo} />;
  if (alvo.tipo === "periodo") return em3(variantes(traducoes, `p:${alvo.id}`, { rotulo: alvo.rotulo }), (x) => x.rotulo);
  return <>{alvo.rotulo}</>;
}
