import type { Metadata } from "next";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";

/**
 * A porta de entrada do projeto aberto. O mapa é a página inicial e diz o que
 * o atlas é; esta página diz o que ele é como projeto — de onde vem, o que
 * assume, sob que licença, e como alguém ajuda. Sem ela, o site é um beco sem
 * saída: quem gosta do que vê não tem para onde ir.
 *
 * Os números não são literais aqui de propósito: são os que o README e
 * `docs/cobertura.md` já auditam, e duplicar contagem à mão é criar um segundo
 * lugar para desatualizar. Esta página aponta, não mede.
 */
export const metadata: Metadata = {
  title: "Sobre",
  description:
    "O que é este atlas, de onde vêm as fronteiras, o que ele assume de " +
    "limitação, sob que licença vive e como contribuir.",
};

const LIMITACOES = [
  {
    titulo: "A fronteira mostrada é a da última fatia anterior à data",
    texto:
      "As 54 fatias de fronteira vêm de datas reais, mas não de todas as datas. " +
      "Um aviso graduado na tela diz de quanto é a defasagem — em 1650, o vão " +
      "mediano entre fatias é de 70 anos.",
  },
  {
    titulo: "A base reaproveita nomes modernos para predecessores",
    texto:
      "\"Gana\" em 800 é o Império do Gana, em território que não é o do Gana de " +
      "hoje. E território sem nome não quer dizer território sem Estado: quer " +
      "dizer que a fonte não o atribui.",
  },
  {
    titulo: "A geometria dos países acesos é a moderna",
    texto:
      "Desenhar a fronteira interalemã de 1961 exigiria geometria histórica " +
      "própria para cada dossiê; onde ela falta, o mapa hachura e admite.",
  },
];

export default function SobrePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo largura="max-w-2xl" voltar={{ href: "/", rotulo: "globo" }} />
      <div className="mx-auto max-w-2xl space-y-14 px-6 py-12 md:py-20">
        <header>
          <p className="font-mono text-sm tracking-wider text-amber-500">
            OPEN SOURCE · MIT (CÓDIGO) · CC BY-SA 4.0 (TEXTO E GEOMETRIA)
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">Sobre este atlas</h1>
        </header>

        <section className="space-y-3">
          <p className="text-lg leading-relaxed text-zinc-300 [text-wrap:pretty]">
            Um atlas histórico e geopolítico navegável, feito para{" "}
            <strong className="font-semibold text-zinc-100">estudar</strong>: um
            mapa que mostra as fronteiras de qualquer data entre 123.000 a.C. e
            hoje, e dossiês que contam o que estava acontecendo dentro delas.
            Não é obra acadêmica e não é produto — é uma ferramenta de estudo,
            aberta, mantida por quem quiser ajudar a escrevê-la.
          </p>
          <p className="text-lg leading-relaxed text-zinc-300 [text-wrap:pretty]">
            A unidade de conteúdo é{" "}
            <strong className="font-semibold text-zinc-100">país × período</strong>
            : &quot;França 1420&quot; e &quot;França 2026&quot; são o mesmo tipo de objeto, e é por
            isso que geopolítica atual não é um módulo separado — é o último
            período da linha do tempo. A regra que resume o projeto:{" "}
            <strong className="font-semibold text-zinc-100">
              toda afirmação precisa de fonte, e nenhuma URL pode ser inventada
            </strong>{" "}
            — o build recusa conteúdo sem ela, e o CI cobra de novo em cada PR.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="border-b border-zinc-800 pb-3 font-serif text-3xl tracking-tight text-zinc-50">
            O que ele NÃO faz, e assume
          </h2>
          <p className="leading-relaxed text-zinc-400 [text-wrap:pretty]">
            Esconder limitação num atlas é pior que tê-la. As três limitações
            estão declaradas também na própria tela:
          </p>
          <ol className="space-y-3">
            {LIMITACOES.map((l, i) => (
              <li
                key={l.titulo}
                className="grid grid-cols-[2rem_1fr] gap-x-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
              >
                <span className="row-span-2 font-serif text-3xl leading-none text-amber-500">{i + 1}</span>
                <p className="font-serif text-xl leading-snug text-zinc-50 [text-wrap:balance]">
                  {l.titulo}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
                  {l.texto}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="border-b border-zinc-800 pb-3 font-serif text-3xl tracking-tight text-zinc-50">De onde vem</h2>
          <p className="leading-relaxed text-zinc-400 [text-wrap:pretty]">
            As fronteiras históricas vêm do{" "}
            <a
              href="https://github.com/aourednik/historical-basemaps"
              className="text-zinc-100 underline decoration-amber-500/50 underline-offset-4 transition-colors hover:text-amber-500"
            >
              historical-basemaps
            </a>
            , de A. Ourednik, sob CC BY-SA 4.0. A fatia moderna vem do{" "}
            <a
              href="https://www.naturalearthdata.com/"
              className="text-zinc-100 underline decoration-amber-500/50 underline-offset-4 transition-colors hover:text-amber-500"
            >
              Natural Earth
            </a>{" "}
            (domínio público). Duas datas — 1938 e 1945 — são corrigidas contra a
            base, com o que foi mudado e por quê registrado na auditoria de
            anacronismos do repositório.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="border-b border-zinc-800 pb-3 font-serif text-3xl tracking-tight text-zinc-50">Contribuir</h2>
          <p className="text-lg leading-relaxed text-zinc-300 [text-wrap:pretty]">
            Sim, por favor. O mapa cobre quase todos os países; o que sobrou é
            justo o que um projeto aberto faz melhor — casos disputados, períodos
            pós-2018, correção de erro de fato com fonte. Cada afirmação precisa
            de fonte, e quem escreve conta o que não conseguiu achar: este atlas
            não tem vergonha de buraco, tem de invenção.
          </p>
          <p className="leading-relaxed text-zinc-400 [text-wrap:pretty]">
            O guia completo, com a regra da fonte e o passo a passo de um país
            novo, está no{" "}
            <a
              href="https://github.com/pedrospeckv/globe-project/blob/master/CONTRIBUTING.md"
              className="text-zinc-100 underline decoration-amber-500/50 underline-offset-4 transition-colors hover:text-amber-500"
            >
              CONTRIBUTING do repositório
            </a>
            . Erro de fato que você encontrou?{" "}
            <a
              href="https://github.com/pedrospeckv/globe-project/issues/new?template=erro-de-fato.yml"
              className="text-zinc-100 underline decoration-amber-500/50 underline-offset-4 transition-colors hover:text-amber-500"
            >
              Abra uma issue
            </a>{" "}
            com a fonte que o corrige.
          </p>
        </section>
      </div>
    </main>
  );
}
