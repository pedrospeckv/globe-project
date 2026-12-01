import type { Metadata } from "next";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { L } from "@/components/i18n/L";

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
    pt: {
      titulo: "A fronteira mostrada é a da última fatia anterior à data",
      texto:
        "As 54 fatias de fronteira vêm de datas reais, mas não de todas as datas. " +
        "Um aviso graduado na tela diz de quanto é a defasagem — em 1650, o vão " +
        "mediano entre fatias é de 70 anos.",
    },
    en: {
      titulo: "The boundary shown is from the last slice before the selected date",
      texto:
        "The 54 boundary slices come from real dates, but not from every date. " +
        "A graded notice on screen shows the gap — in 1650, the median interval " +
        "between slices is 70 years.",
    },
    es: {
      titulo: "La frontera mostrada es la de la última capa anterior a la fecha",
      texto:
        "Las 54 capas de fronteras corresponden a fechas reales, pero no a todas. " +
        "Un aviso graduado en pantalla indica el desfase: en 1650, el intervalo " +
        "mediano entre capas es de 70 años.",
    },
  },
  {
    pt: {
      titulo: "A base reaproveita nomes modernos para predecessores",
      texto:
        "\"Gana\" em 800 é o Império do Gana, em território que não é o do Gana de " +
        "hoje. E território sem nome não quer dizer território sem Estado: quer " +
        "dizer que a fonte não o atribui.",
    },
    en: {
      titulo: "The dataset reuses modern names for predecessors",
      texto:
        "\"Ghana\" in 800 means the Ghana Empire, in territory that is not today's " +
        "Ghana. And unnamed territory does not mean territory without a state: it " +
        "means the source does not assign it.",
    },
    es: {
      titulo: "La base reutiliza nombres modernos para sus predecesores",
      texto:
        "\"Ghana\" en 800 es el Imperio de Ghana, en un territorio que no es el del " +
        "Ghana actual. Y un territorio sin nombre no significa que carezca de Estado: " +
        "significa que la fuente no se lo atribuye.",
    },
  },
  {
    pt: {
      titulo: "A geometria dos países acesos é a moderna",
      texto:
        "Desenhar a fronteira interalemã de 1961 exigiria geometria histórica " +
        "própria para cada dossiê; onde ela falta, o mapa hachura e admite.",
    },
    en: {
      titulo: "The geometry of highlighted countries is modern",
      texto:
        "Drawing the 1961 inter-German border would require historical geometry " +
        "for each dossier; where it is missing, the map uses hatching and says so.",
    },
    es: {
      titulo: "La geometría de los países resaltados es moderna",
      texto:
        "Dibujar la frontera interalemana de 1961 exigiría una geometría histórica " +
        "propia para cada dossier; donde falta, el mapa usa un tramado y lo reconoce.",
    },
  },
];

export default function SobrePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo largura="max-w-2xl" voltar={{ href: "/", rotulo: "globo" }} />
      <div className="mx-auto max-w-2xl space-y-14 px-6 py-12 md:py-20">
        <header>
          <p className="font-mono text-sm tracking-wider text-amber-500">
            <L
              pt="OPEN SOURCE · MIT (CÓDIGO) · CC BY-SA 4.0 (TEXTO E GEOMETRIA)"
              en="OPEN SOURCE · MIT (CODE) · CC BY-SA 4.0 (TEXT AND GEOMETRY)"
              es="CÓDIGO ABIERTO · MIT (CÓDIGO) · CC BY-SA 4.0 (TEXTO Y GEOMETRÍA)"
            />
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
            <L pt="Sobre este atlas" en="About this atlas" es="Sobre este atlas" />
          </h1>
        </header>

        <section className="space-y-3">
          <p className="text-lg leading-relaxed text-zinc-300 [text-wrap:pretty]">
            <L
              pt="Um atlas histórico e geopolítico navegável, feito para"
              en="A navigable historical and geopolitical atlas, made for"
              es="Un atlas histórico y geopolítico navegable, hecho para"
            />{" "}
            <strong className="font-semibold text-zinc-100">
              <L pt="estudar" en="study" es="estudiar" />
            </strong>
            <L
              pt=": um mapa que mostra as fronteiras de qualquer data entre 123.000 a.C. e hoje, e dossiês que contam o que estava acontecendo dentro delas. Não é obra acadêmica e não é produto — é uma ferramenta de estudo, aberta, mantida por quem quiser ajudar a escrevê-la."
              en=": a map showing the borders on any date between 123,000 BC and today, with dossiers that tell what was happening within them. It is not academic work and it is not a product — it is an open study tool, maintained by anyone who wants to help write it."
              es=": un mapa que muestra las fronteras en cualquier fecha entre 123.000 a. C. y hoy, y dossiers que cuentan lo que ocurría dentro de ellas. No es una obra académica ni un producto: es una herramienta de estudio abierta, mantenida por quienes quieran ayudar a escribirla."
            />
          </p>
          <p className="text-lg leading-relaxed text-zinc-300 [text-wrap:pretty]">
            <L pt="A unidade de conteúdo é" en="The unit of content is" es="La unidad de contenido es" />{" "}
            <strong className="font-semibold text-zinc-100">
              <L pt="país × período" en="country × period" es="país × período" />
            </strong>
            <L
              pt={': "França 1420" e "França 2026" são o mesmo tipo de objeto, e é por isso que geopolítica atual não é um módulo separado — é o último período da linha do tempo. A regra que resume o projeto:'}
              en={': "France 1420" and "France 2026" are the same kind of object, which is why current geopolitics is not a separate module — it is the last period in the timeline. The rule that sums up the project:'}
              es={': "Francia 1420" y "Francia 2026" son el mismo tipo de objeto, por eso la geopolítica actual no es un módulo aparte: es el último período de la línea de tiempo. La regla que resume el proyecto:'}
            />{" "}
            <strong className="font-semibold text-zinc-100">
              <L
                pt="toda afirmação precisa de fonte, e nenhuma URL pode ser inventada"
                en="every claim needs a source, and no URL may be made up"
                es="toda afirmación necesita una fuente, y no se puede inventar ninguna URL"
              />
            </strong>{" "}
            <L
              pt="— o build recusa conteúdo sem ela, e o CI cobra de novo em cada PR."
              en="— the build rejects content without one, and CI checks again on every PR."
              es="— el build rechaza el contenido que no la tiene, y CI vuelve a comprobarlo en cada PR."
            />
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="border-b border-zinc-800 pb-3 font-serif text-3xl tracking-tight text-zinc-50">
            <L pt="O que ele NÃO faz, e assume" en="What it does NOT do, and acknowledges" es="Lo que NO hace y reconoce" />
          </h2>
          <p className="leading-relaxed text-zinc-400 [text-wrap:pretty]">
            <L
              pt="Esconder limitação num atlas é pior que tê-la. As três limitações estão declaradas também na própria tela:"
              en="Hiding a limitation in an atlas is worse than having one. The three limitations are also stated on the map itself:"
              es="Ocultar una limitación en un atlas es peor que tenerla. Las tres limitaciones también se declaran en la propia pantalla:"
            />
          </p>
          <ol className="space-y-3">
            {LIMITACOES.map((l, i) => (
              <li
                key={l.pt.titulo}
                className="grid grid-cols-[2rem_1fr] gap-x-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
              >
                <span className="row-span-2 font-serif text-3xl leading-none text-amber-500">{i + 1}</span>
                <p className="font-serif text-xl leading-snug text-zinc-50 [text-wrap:balance]">
                  <L pt={l.pt.titulo} en={l.en.titulo} es={l.es.titulo} />
                </p>
                <p className="mt-1 text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
                  <L pt={l.pt.texto} en={l.en.texto} es={l.es.texto} />
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="border-b border-zinc-800 pb-3 font-serif text-3xl tracking-tight text-zinc-50">
            <L pt="De onde vem" en="Where it comes from" es="De dónde viene" />
          </h2>
          <p className="leading-relaxed text-zinc-400 [text-wrap:pretty]">
            <L pt="As fronteiras históricas vêm do" en="The historical borders come from" es="Las fronteras históricas provienen de" />{" "}
            <a
              href="https://github.com/aourednik/historical-basemaps"
              className="text-zinc-100 underline decoration-amber-500/50 underline-offset-4 transition-colors hover:text-amber-500"
            >
              historical-basemaps
            </a>
            <L pt=", de A. Ourednik, sob CC BY-SA 4.0. A fatia moderna vem do" en=", by A. Ourednik, under CC BY-SA 4.0. The modern slice comes from" es=", de A. Ourednik, bajo CC BY-SA 4.0. La capa moderna proviene de" />{" "}
            <a
              href="https://www.naturalearthdata.com/"
              className="text-zinc-100 underline decoration-amber-500/50 underline-offset-4 transition-colors hover:text-amber-500"
            >
              Natural Earth
            </a>{" "}
            <L
              pt="(domínio público). Duas datas — 1938 e 1945 — são corrigidas contra a base, com o que foi mudado e por quê registrado na auditoria de anacronismos do repositório."
              en="(public domain). Two dates — 1938 and 1945 — are corrected against the dataset, with what changed and why recorded in the repository's anachronism audit."
              es="(dominio público). Dos fechas — 1938 y 1945 — se corrigen frente a la base, y la auditoría de anacronismos del repositorio registra qué cambió y por qué."
            />
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="border-b border-zinc-800 pb-3 font-serif text-3xl tracking-tight text-zinc-50">
            <L pt="Contribuir" en="Contribute" es="Contribuir" />
          </h2>
          <p className="text-lg leading-relaxed text-zinc-300 [text-wrap:pretty]">
            <L
              pt="Sim, por favor. O mapa cobre quase todos os países; o que sobrou é justo o que um projeto aberto faz melhor — casos disputados, períodos pós-2018, correção de erro de fato com fonte. Cada afirmação precisa de fonte, e quem escreve conta o que não conseguiu achar: este atlas não tem vergonha de buraco, tem de invenção."
              en="Yes, please. The map covers almost every country; what remains is exactly what an open project does best — disputed cases, post-2018 periods, correcting factual errors with sources. Every claim needs a source, and contributors say what they could not find: this atlas is not ashamed of gaps, but of inventions."
              es="Sí, por favor. El mapa cubre casi todos los países; lo que falta es justo lo que un proyecto abierto hace mejor: casos disputados, períodos posteriores a 2018, corrección de errores de hecho con fuentes. Cada afirmación necesita una fuente, y quien escribe cuenta lo que no pudo encontrar: este atlas no se avergüenza de los vacíos, sino de las invenciones."
            />
          </p>
          <p className="leading-relaxed text-zinc-400 [text-wrap:pretty]">
            <L pt="O guia completo, com a regra da fonte e o passo a passo de um país novo, está no" en="The full guide, with the sourcing rule and steps for adding a new country, is in the" es="La guía completa, con la regla de las fuentes y los pasos para añadir un país nuevo, está en" />{" "}

            <a
              href="https://github.com/pedrospeckv/globe-project/blob/master/CONTRIBUTING.md"
              className="text-zinc-100 underline decoration-amber-500/50 underline-offset-4 transition-colors hover:text-amber-500"
            >
              <L pt="CONTRIBUTING do repositório" en="the repository's CONTRIBUTING guide" es="CONTRIBUTING del repositorio" />
            </a>
            <L pt=". Erro de fato que você encontrou?" en=". Found a factual error?" es=". ¿Encontraste un error de hecho?" />{" "}
            <a
              href="https://github.com/pedrospeckv/globe-project/issues/new?template=erro-de-fato.yml"
              className="text-zinc-100 underline decoration-amber-500/50 underline-offset-4 transition-colors hover:text-amber-500"
            >
              <L pt="Abra uma issue" en="Open an issue" es="Abre una incidencia" />
            </a>{" "}
            <L pt="com a fonte que o corrige."
              en="with the source that corrects it."
              es="con la fuente que lo corrige."
            />
          </p>
        </section>
      </div>
    </main>
  );
}
