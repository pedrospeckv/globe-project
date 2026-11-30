/**
 * Transforma `[2]` da resposta em link para a fonte 2 do dossiê.
 *
 * Só números que EXISTEM na lista viram link. Um `[9]` num dossiê de 4 fontes é
 * citação inventada pelo modelo, e transformá-la em link daria a ela a aparência
 * de fonte conferida — fica como texto, e a interface a marca como sem fonte.
 * Também ignora o que está dentro de código e `[texto](link)` de markdown.
 */
export function marcarCitacoes(texto: string, totalDeFontes: number): string {
  const partes = texto.split(/(```[\s\S]*?```|`[^`]*`)/);
  return partes
    .map((p, i) =>
      i % 2 === 1
        ? p
        : p.replace(/\[(\d{1,3}(?:\s*,\s*\d{1,3})*)\](?!\()/g, (todo, lista: string) =>
            lista
              .split(/\s*,\s*/)
              .map((s) => {
                const n = Number(s);
                return n >= 1 && n <= totalDeFontes ? `[${n}](#fonte-${n})` : `[${n}](#sem-fonte)`;
              })
              .join("")
          )
    )
    .join("");
}

/** Os números citados numa resposta, sem repetição, na ordem em que aparecem. */
export function fontesCitadas(texto: string, totalDeFontes: number): number[] {
  const vistos = new Set<number>();
  for (const m of texto.matchAll(/\[(\d{1,3}(?:\s*,\s*\d{1,3})*)\](?!\()/g)) {
    for (const s of m[1].split(/\s*,\s*/)) {
      const n = Number(s);
      if (n >= 1 && n <= totalDeFontes) vistos.add(n);
    }
  }
  return [...vistos];
}
