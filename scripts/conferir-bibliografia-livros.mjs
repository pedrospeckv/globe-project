/**
 * Confere se cada livro de conteudo/fontes/fontes.json tem registro
 * bibliográfico no Open Library (e, se não achar, no Google Books).
 * Não edita o acervo. Grava relatório em docs/relatorios/.
 *
 * Uso: node scripts/conferir-bibliografia-livros.mjs [--limit N] [--ids a,b]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FONTES = join(ROOT, "conteudo", "fontes", "fontes.json");
const OUT_DIR = join(ROOT, "docs", "relatorios");
const OUT_JSON = join(OUT_DIR, "bibliografia-livros-2026-11-25.json");
const OUT_MD = join(OUT_DIR, "bibliografia-livros-2026-11-25.md");
const UA = "GlobeProject/bibliografia (existencia bibliografica; sem gravar no acervo)";
const PAUSA_MS = 1100;

const STOP = new Set(
  "the a an of and or de da do das dos del la le les el los las di y e o os as um uma und der die das van von voor du des au aux un une".split(
    " ",
  ),
);

function args() {
  const out = { limit: Infinity, ids: null };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--limit") out.limit = Number(argv[++i]);
    else if (argv[i] === "--ids") out.ids = new Set(argv[++i].split(","));
  }
  return out;
}

function fold(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(s) {
  return fold(s)
    .split(" ")
    .filter((t) => t.length > 2 && !STOP.has(t));
}

function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  const union = A.size + B.size - inter;
  return union ? inter / union : 0;
}

function sobrenome(autor) {
  const t = tokens(autor).filter(
    (x) => !["atribuido", "atribuida", "discipulos", "discipulo"].includes(x),
  );
  return t.at(-1) ?? "";
}

function anoDe(data) {
  if (!data) return null;
  const m = /^(-?\d+)/.exec(String(data));
  return m ? Number(m[1]) : null;
}

function tituloPrincipal(titulo) {
  return String(titulo).split(":")[0].split("—")[0].trim();
}

function lixo(titulo) {
  const t = fold(titulo);
  return (
    t.startsWith("summary ") ||
    t.includes("summary of") ||
    t.includes("study guide") ||
    t.includes("sparknotes") ||
    t.includes("cliffsnotes") ||
    t.includes("cliff notes")
  );
}

function notaTitulo(acervo, candidato) {
  const main = fold(tituloPrincipal(acervo));
  const full = fold(acervo);
  const c = fold(candidato);
  if (!c || lixo(candidato)) return 0;
  if (full === c || main === c) return 1;
  if (main.length >= 4 && (c.startsWith(main + " ") || c.startsWith(main))) {
    if (main.length >= 8 || main === c) return 0.92;
  }
  if (full.length >= 12 && (c.includes(full) || full.includes(c))) return 0.88;
  if (main.length >= 12 && (c.includes(main) || main.includes(c))) return 0.84;
  const jac = jaccard(tokens(acervo), tokens(candidato));
  const genericos = new Set(
    "history historia histoire geschichte empire imperio world mundo ancient antigo introduction handbook companion volume edition edicao reader sourcebook documentary".split(
      " ",
    ),
  );
  const raro = tokens(acervo).some(
    (t) => t.length >= 8 && !genericos.has(t) && tokens(candidato).includes(t),
  );
  return raro ? Math.max(jac, 0.62) : jac;
}

function chavesAutor(autor) {
  return tokens(autor).filter(
    (x) => !["atribuido", "atribuida", "discipulos", "discipulo"].includes(x),
  );
}

function mesmaPessoa(chave, nomeToken) {
  if (chave === nomeToken) return true;
  if (chave.length < 5 || nomeToken.length < 5) return false;
  let i = 0;
  while (i < chave.length && i < nomeToken.length && chave[i] === nomeToken[i]) i++;
  return i >= 5 && Math.abs(chave.length - nomeToken.length) <= 3;
}

function autorBate(autor, nomes) {
  const chaves = chavesAutor(autor).filter((sn) => sn.length >= 3);
  if (chaves.length === 0) return false;
  return (nomes ?? []).some((n) => {
    const partes = tokens(n);
    if (partes.length === 0) return false;
    const sobrenomeCatalogo = partes.at(-1);
    return chaves.some(
      (sn) =>
        mesmaPessoa(sn, sobrenomeCatalogo) ||
        (partes.length === 1 && mesmaPessoa(sn, partes[0])),
    );
  });
}

function titulosBusca(titulo) {
  const bruto = String(titulo);
  const principal = tituloPrincipal(bruto)
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const parens = [...bruto.matchAll(/\(([^)]+)\)/g)].map((m) => m[1].trim());
  return [...new Set([principal, ...parens].filter((t) => fold(t).length >= 3))];
}

function escolher(livro, docs, origem) {
  const ano = anoDe(livro.data);
  const ranque = docs
    .map((doc) => {
      const titulo = doc.titulo ?? doc.title ?? "";
      const autores = doc.autores ?? doc.author_name ?? doc.authors ?? [];
      const nota = notaTitulo(livro.titulo, titulo);
      const autorOk = livro.autor ? autorBate(livro.autor, autores) : false;
      return { doc, titulo, autores, nota, autorOk, origem };
    })
    .filter((r) => r.nota > 0)
    .sort((a, b) => {
      const porAutor = Number(b.autorOk) - Number(a.autorOk);
      if (porAutor) return porAutor;
      if (Math.abs(b.nota - a.nota) > 0.001) return b.nota - a.nota;
      if (ano == null) return 0;
      const distancia = (doc) =>
        Math.abs((doc.first_publish_year ?? doc.publishedDate ?? 9999) - ano);
      return distancia(a.doc) - distancia(b.doc);
    });

  if (ranque.length === 0) return { status: "nao-encontrado", candidatos: [] };

  const melhor = ranque[0];
  const segundo = ranque[1];
  const curto = fold(tituloPrincipal(livro.titulo)).length < 8;
  const limiarConf = curto ? 1 : 0.72;
  const limiarProv = curto ? 1 : 0.5;
  const mesmoObra =
    segundo &&
    (fold(melhor.titulo).includes(fold(segundo.titulo)) ||
      fold(segundo.titulo).includes(fold(melhor.titulo)));

  const empate =
    segundo &&
    !mesmoObra &&
    melhor.autorOk &&
    segundo.autorOk &&
    melhor.nota >= limiarConf &&
    segundo.nota >= limiarConf &&
    melhor.nota - segundo.nota < 0.08 &&
    fold(melhor.titulo) !== fold(segundo.titulo);

  let status = "nao-encontrado";
  if (empate) status = "ambiguo";
  else if (!livro.autor && melhor.nota >= limiarConf) status = "revisar";
  else if (melhor.nota >= limiarConf && melhor.autorOk) status = "confirmado";
  else if (melhor.nota >= 0.85 && livro.autor && !melhor.autorOk) status = "revisar";
  else if (melhor.nota >= limiarProv && melhor.autorOk) status = "provavel";

  const anoCat = Number(
    melhor.doc.first_publish_year ??
      String(melhor.doc.publishedDate ?? "").slice(0, 4) ??
      "",
  );
  const notas = [];
  if (!livro.autor) notas.push("acervo sem autor");
  if (ano == null) notas.push("acervo sem ano");
  if (Number.isFinite(anoCat) && ano != null && ano >= 1500 && Math.abs(ano - anoCat) > 5) {
    notas.push(`ano do acervo ${ano} difere da primeira edição catalogada ${anoCat}`);
  }
  if (ano != null && ano < 1500) {
    notas.push("obra antiga: a URL identifica a obra, não uma edição citada");
  }
  if (status === "revisar") notas.push("título próximo, autor do catálogo não bate");
  if (status === "ambiguo") notas.push("dois registros parecidos; não aplicar");
  if (status === "provavel") notas.push("correspondência parcial de título; revisar antes de aplicar");
  const editoras = editorasDe(melhor.doc);
  if (editoras.some((e) => /createspace|lulu|independently published|kindle direct/i.test(e))) {
    notas.push("edição achada é de publicação independente; confirma a obra, não uma edição de referência");
  }

  return {
    status,
    anoCatalogo: Number.isFinite(anoCat) ? anoCat : null,
    notas,
    escolhido: status === "nao-encontrado" ? null : melhor,
    candidatos: ranque.slice(0, 3).map(resumoCandidato),
  };
}

function resumoCandidato(r) {
  const editoras = editorasDe(r.doc);
  const ia = iaDe(r.doc);
  return {
    titulo: r.titulo,
    autores: r.autores,
    nota: Math.round(r.nota * 100) / 100,
    autorBate: r.autorOk,
    ano: r.doc.first_publish_year ?? r.doc.publishedDate ?? null,
    editoras: editoras.slice(0, 8),
    url: urlDe(r),
    urlArchive: ia ? `https://archive.org/details/${ia}` : null,
    origem: r.origem,
  };
}

function editorasDe(doc) {
  const p = doc.publisher ?? doc.editoras ?? [];
  const lista = Array.isArray(p) ? p : p ? [p] : [];
  return [...new Set(lista.map((x) => String(x).trim()).filter(Boolean))];
}

function iaDe(doc) {
  const ia = doc.ia;
  if (Array.isArray(ia) && ia.length) return ia[0];
  return null;
}

function urlDe(r) {
  if (r.origem === "internetarchive") {
    const ia = iaDe(r.doc);
    return ia ? `https://archive.org/details/${ia}` : null;
  }
  if (r.origem === "openlibrary" && r.doc.key) {
    return `https://openlibrary.org${r.doc.key}`;
  }
  return null;
}

async function pausa(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function buscar(url, tentativa = 0) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if ((res.status === 429 || res.status >= 500) && tentativa < 4) {
    await pausa(2000 * (tentativa + 1));
    return buscar(url, tentativa + 1);
  }
  if (!res.ok) {
    const texto = await res.text();
    throw new Error(`${res.status} ${url} ${texto.slice(0, 180)}`);
  }
  return res.json();
}

const CAMPOS_OL = "key,title,author_name,first_publish_year,publisher,ia,isbn,edition_count";
const ORDEM_STATUS = ["confirmado", "provavel", "ambiguo", "revisar", "nao-encontrado"];

async function consultaOpenLibrary(titulo, autor) {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("title", titulo);
  if (autor) url.searchParams.set("author", autor);
  url.searchParams.set("limit", "5");
  url.searchParams.set("fields", CAMPOS_OL);
  const json = await buscar(url);
  return (json.docs ?? []).map((doc) => ({ ...doc, titulo: doc.title, autores: doc.author_name }));
}

async function openLibrary(livro) {
  const titulos = titulosBusca(livro.titulo);
  const autores = chavesAutor(livro.autor ?? "");
  const pares = [];
  const autorPrimario = autores.at(-1) ?? "";
  for (const titulo of titulos) pares.push([titulo, autorPrimario]);
  for (const autor of autores.slice(0, -1).reverse()) pares.push([titulos[0], autor]);
  if (pares.length === 0) pares.push([livro.titulo, ""]);

  let melhorDocs = [];
  let melhorStatus = "nao-encontrado";
  for (let i = 0; i < pares.length; i++) {
    if (i > 0) await pausa(PAUSA_MS);
    const docs = await consultaOpenLibrary(pares[i][0], pares[i][1]);
    const achado = escolher(livro, docs, "openlibrary");
    if (ORDEM_STATUS.indexOf(achado.status) < ORDEM_STATUS.indexOf(melhorStatus)) {
      melhorDocs = docs;
      melhorStatus = achado.status;
    }
    if (melhorStatus === "confirmado") break;
  }
  return melhorDocs;
}

async function internetArchive(livro) {
  const titulo = titulosBusca(livro.titulo)[0] ?? livro.titulo;
  const autores = chavesAutor(livro.autor ?? "");
  const autor = autores.at(-1) || autores[0] || "";
  const q = autor ? `title:(${titulo}) AND creator:(${autor})` : `title:(${titulo})`;
  const url = new URL("https://archive.org/advancedsearch.php");
  url.searchParams.set("q", q);
  for (const fl of ["identifier", "title", "creator", "year", "publisher"]) {
    url.searchParams.append("fl[]", fl);
  }
  url.searchParams.set("output", "json");
  url.searchParams.set("rows", "5");
  const json = await buscar(url);
  return (json.response?.docs ?? []).map((doc) => {
    const tituloDoc = Array.isArray(doc.title) ? doc.title[0] : doc.title;
    const criadores = (Array.isArray(doc.creator) ? doc.creator : [doc.creator]).filter(Boolean);
    const editoras = (Array.isArray(doc.publisher) ? doc.publisher : [doc.publisher]).filter(Boolean);
    const ano = Number(String(doc.year ?? "").slice(0, 4));
    return {
      titulo: tituloDoc,
      title: tituloDoc,
      autores: criadores,
      author_name: criadores,
      first_publish_year: Number.isFinite(ano) && ano > 0 ? ano : null,
      publisher: editoras,
      ia: doc.identifier ? [doc.identifier] : [],
    };
  });
}

function registro(livro, achado, origemConsulta) {
  const escolhido = achado.escolhido ? resumoCandidato(achado.escolhido) : null;
  const aplicar = achado.status === "confirmado" && Boolean(escolhido?.url);
  return ajustar({
    id: livro.id,
    titulo: livro.titulo,
    autor: livro.autor ?? null,
    data: livro.data ?? null,
    publicacao: livro.publicacao ?? null,
    status: achado.status,
    aplicar,
    origem: escolhido?.origem ?? origemConsulta,
    anoCatalogo: achado.anoCatalogo,
    editoras: escolhido?.editoras ?? [],
    url: aplicar ? escolhido.url : (escolhido?.url ?? null),
    urlArchive: escolhido?.urlArchive ?? null,
    notas: achado.notas,
    candidatos: achado.candidatos,
  });
}

function ajustar(r) {
  const notas = [...(r.notas ?? [])];
  const candidato = r.candidatos?.[0];
  if (r.status === "revisar" && r.autor && candidato && candidato.nota >= 0.92) {
    const partes = (candidato.autores ?? []).flatMap((nome) => tokens(nome));
    const chaves = chavesAutor(r.autor).filter((s) => s.length >= 5);
    if (chaves.some((chave) => partes.some((parte) => mesmaPessoa(chave, parte)))) {
      r.status = "confirmado";
      r.aplicar = Boolean(r.url);
      r.notas = notas.filter((n) => !n.includes("não bate"));
      r.notas.push("sobrenome confere; o catálogo traz o nome invertido ou com títulos");
      return r;
    }
  }
  if (r.status !== "confirmado" || !candidato) return r;
  const cat = fold(candidato.titulo);
  const acervo = fold(r.titulo);
  const temSubtitulo = String(r.titulo).includes(":") || String(r.titulo).includes("—");
  const principal = fold(tituloPrincipal(r.titulo));
  const ano = anoDe(r.data);
  if (
    temSubtitulo &&
    cat === principal &&
    tokens(principal).length < 3 &&
    ano != null &&
    r.anoCatalogo != null &&
    Math.abs(ano - r.anoCatalogo) > 5
  ) {
    r.status = "revisar";
    r.aplicar = false;
    notas.push("catálogo só tem o título curto e o ano diverge; não aplicar automaticamente");
    r.notas = notas;
    return r;
  }
  if (/\b(ii|iii|iv|volume|vol)\b/.test(cat) && !/\b(ii|iii|iv|volume|vol)\b/.test(acervo)) {
    r.status = "revisar";
    r.aplicar = false;
    notas.push("o registro achado é um volume, não a obra inteira");
    r.notas = notas;
  }
  return r;
}

function carregarParcial() {
  try {
    const atual = JSON.parse(readFileSync(OUT_JSON, "utf8"));
    const mapa = new Map();
    for (const item of atual.resultados ?? []) mapa.set(item.id, item);
    return mapa;
  } catch {
    return new Map();
  }
}

function gravarJson(resultados, extra) {
  mkdirSync(OUT_DIR, { recursive: true });
  const corpo = {
    geradoEm: new Date().toISOString(),
    fonte: "conteudo/fontes/fontes.json",
    metodo:
      "Open Library search.json por título e nome do autor. Título entre parênteses e os outros nomes do autor entram se a primeira busca não confirma. Internet Archive só quando o Open Library não devolve candidato aproveitável. URL sugerida é a ficha da obra no Open Library, ou o item do Internet Archive.",
    limite:
      "Confere existência de um registro bibliográfico. Não confere edição citada, nem se a fonte sustenta a frase do acervo. Não altera fontes.json.",
    ...extra,
    resultados,
  };
  writeFileSync(OUT_JSON, JSON.stringify(corpo, null, 2));
}

function linha(celulas) {
  return `| ${celulas.map((c) => String(c ?? "—").replace(/\|/g, "/").replace(/\n/g, " ")).join(" | ")} |`;
}

function gravarMd(resultados, meta) {
  const grupos = {
    confirmado: [],
    provavel: [],
    revisar: [],
    ambiguo: [],
    "nao-encontrado": [],
    "ja-tinha-url": [],
  };
  for (const r of resultados) (grupos[r.status] ?? grupos.revisar).push(r);

  const sec = (titulo, lista, colunas, pega) => {
    if (lista.length === 0) return `## ${titulo}\n\nNenhum.\n`;
    const head = linha(colunas);
    const sep = linha(colunas.map(() => "---"));
    const rows = lista.map((r) => linha(pega(r))).join("\n");
    return `## ${titulo} (${lista.length})\n\n${head}\n${sep}\n${rows}\n`;
  };

  const md = `# Bibliografia dos livros — conferência de existência

Gerado em ${new Date().toISOString().slice(0, 10)}. Pesquisa só de catálogo. O arquivo \`conteudo/fontes/fontes.json\` não foi editado.

Este relatório responde três perguntas por livro: o registro existe, com que autor e ano o catálogo o conhece, e qual URL estável aponta para a ficha. Editora entra quando o catálogo a devolve. Onde o acervo já tinha \`publicacao\`, ela permanece na coluna do acervo para comparação.

## O que isto não faz

- Não verifica se a edição citada é a do acervo.
- Não verifica se o livro sustenta a frase guardada em \`citacao\`.
- Não preenche URL em \`fontes.json\`. \`aplicar: true\` no JSON marca só o que este script considerou confirmado.

## Método

1. Cada item com \`tipo: "livro"\` e sem \`url\` foi buscado no Open Library pelo título (parte antes dos dois-pontos) e pelo sobrenome do autor.
2. A correspondência exige o sobrenome no registro e título igual, contido ou com sobreposição alta de palavras. Resumos e guias de estudo foram descartados.
3. Obra anterior a 1500 aceita a ficha da obra, com nota de que a URL não é uma edição específica.
4. Ano do acervo que diverge mais de 5 anos da primeira edição catalogada (em obras de 1500 em diante) fica anotado, sem derrubar sozinho uma confirmação de título e autor.
5. Sem candidato aproveitável no Open Library, a mesma busca foi ao Internet Archive.
6. URL sugerida: ficha da obra no Open Library (\`https://openlibrary.org/works/...\`). Quando o melhor registro vem do Internet Archive, a URL é \`https://archive.org/details/...\`. Identificador de scan achado pelo Open Library fica em separado.
7. Título curto com subtítulo no acervo e ano divergente, e registro que é só um volume, ficam em revisar. Nome invertido no catálogo (\`Sobrenome, Nome\`) ainda confirma se o sobrenome aparece.

## Números

| status | quantidade |
| --- | --- |
| livros no acervo | ${meta.totalLivros} |
| já tinham URL | ${grupos["ja-tinha-url"].length} |
| confirmado | ${grupos.confirmado.length} |
| provável | ${grupos.provavel.length} |
| revisar | ${grupos.revisar.length} |
| ambíguo | ${grupos.ambiguo.length} |
| não encontrado | ${grupos["nao-encontrado"].length} |
| com URL de Internet Archive entre os consultados | ${resultados.filter((r) => r.urlArchive).length} |

${sec(
  "Não encontrados",
  grupos["nao-encontrado"],
  ["id", "autor", "ano", "título"],
  (r) => [r.id, r.autor, r.data, r.titulo],
)}
${sec(
  "Revisar",
  grupos.revisar,
  ["id", "autor no acervo", "título no acervo", "candidato", "url"],
  (r) => [r.id, r.autor, r.titulo, r.candidatos[0]?.titulo, r.url],
)}
${sec(
  "Ambíguos",
  grupos.ambiguo,
  ["id", "título no acervo", "candidato 1", "candidato 2"],
  (r) => [r.id, r.titulo, r.candidatos[0]?.titulo, r.candidatos[1]?.titulo],
)}
${sec(
  "Prováveis",
  grupos.provavel,
  ["id", "autor", "ano acervo", "ano catálogo", "editoras", "url"],
  (r) => [r.id, r.autor, r.data, r.anoCatalogo, (r.editoras ?? []).slice(0, 3).join("; "), r.url],
)}
${sec(
  "Confirmados",
  grupos.confirmado,
  ["id", "autor", "ano acervo", "ano catálogo", "editoras", "url", "notas"],
  (r) => [
    r.id,
    r.autor,
    r.data,
    r.anoCatalogo,
    (r.editoras ?? []).slice(0, 3).join("; "),
    r.url,
    (r.notas ?? []).join("; "),
  ],
)}
${sec(
  "Já tinham URL",
  grupos["ja-tinha-url"],
  ["id", "título", "url"],
  (r) => [r.id, r.titulo, r.url],
)}
`;
  writeFileSync(OUT_MD, md);
}

async function main() {
  if (process.argv.includes("--reclassificar")) {
    const atual = JSON.parse(readFileSync(OUT_JSON, "utf8"));
    const resultados = (atual.resultados ?? []).map((item) => ajustar({ ...item }));
    gravarJson(resultados, {
      completo: true,
      totalLivros: atual.totalLivros ?? resultados.length,
      jaTinhamUrl: resultados.filter((r) => r.status === "ja-tinha-url").length,
    });
    gravarMd(resultados, { totalLivros: atual.totalLivros ?? resultados.length });
    const contagem = {};
    for (const r of resultados) contagem[r.status] = (contagem[r.status] ?? 0) + 1;
    process.stdout.write(`${JSON.stringify(contagem)}\n${OUT_MD}\n`);
    return;
  }
  const opcoes = args();
  const fontes = JSON.parse(readFileSync(FONTES, "utf8"));
  const livros = fontes.filter((f) => f.tipo === "livro");
  const fila = livros.filter((livro) => {
    if (opcoes.ids && !opcoes.ids.has(livro.id)) return false;
    return true;
  });
  const alvo = fila.slice(0, opcoes.limit);
  const parciais = carregarParcial();
  const saida = [];

  for (const livro of livros) {
    if (livro.url && parciais.has(livro.id) === false && (!opcoes.ids || opcoes.ids.has(livro.id))) {
      saida.push({
        id: livro.id,
        titulo: livro.titulo,
        autor: livro.autor ?? null,
        data: livro.data ?? null,
        publicacao: livro.publicacao ?? null,
        status: "ja-tinha-url",
        aplicar: false,
        origem: "acervo",
        anoCatalogo: null,
        editoras: livro.publicacao ? [livro.publicacao] : [],
        url: livro.url,
        urlArchive: null,
        notas: [],
        candidatos: [],
      });
    }
  }

  let feitos = 0;
  for (const livro of alvo) {
    if (livro.url) continue;
    if (parciais.has(livro.id)) {
      saida.push(parciais.get(livro.id));
      continue;
    }
    feitos++;
    process.stdout.write(`[${feitos}] ${livro.id}\n`);
    let docs = [];
    let origem = "openlibrary";
    try {
      docs = await openLibrary(livro);
    } catch (erro) {
      process.stderr.write(`OL falhou ${livro.id}: ${erro.message}\n`);
    }
    let achado = escolher(livro, docs, "openlibrary");
    if (achado.status === "nao-encontrado" || achado.status === "revisar") {
      await pausa(PAUSA_MS);
      try {
        const idocs = await internetArchive(livro);
        const iachado = escolher(livro, idocs, "internetarchive");
        if (ORDEM_STATUS.indexOf(iachado.status) < ORDEM_STATUS.indexOf(achado.status)) {
          achado = iachado;
          origem = "internetarchive";
        }
      } catch (erro) {
        process.stderr.write(`Internet Archive falhou ${livro.id}: ${erro.message}\n`);
      }
    }
    const item = registro(livro, achado, origem);
    saida.push(item);
    parciais.set(livro.id, item);
    gravarJson([...parciais.values()], {
      completo: false,
      consultadosNestaExecucao: feitos,
    });
    await pausa(PAUSA_MS);
  }

  const resultados = [...parciais.values()].sort((a, b) => a.id.localeCompare(b.id));
  const comUrl = resultados.filter((r) => r.status === "ja-tinha-url");
  for (const item of saida.filter((r) => r.status === "ja-tinha-url")) {
    if (!resultados.some((r) => r.id === item.id)) resultados.push(item);
  }
  resultados.sort((a, b) => a.id.localeCompare(b.id));
  gravarJson(resultados, {
    completo: resultados.filter((r) => r.status !== "ja-tinha-url").length >= livros.filter((l) => !l.url).length,
    totalLivros: livros.length,
    jaTinhamUrl: comUrl.length,
  });
  gravarMd(resultados, { totalLivros: livros.length });
  const contagem = {};
  for (const r of resultados) contagem[r.status] = (contagem[r.status] ?? 0) + 1;
  process.stdout.write(`${JSON.stringify(contagem)}\n${OUT_MD}\n`);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
