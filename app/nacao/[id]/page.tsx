import path from "node:path";
import Link from "next/link";
import { ListaDeFontes } from "@/components/design/ListaDeFontes";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { notFound } from "next/navigation";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { ParagrafoDeLeitura, Prosa } from "@/components/conteudo/Prosa";
import { ROTULO_COMPETENCIA } from "@/lib/conteudo/nacao";
import { imagensDe } from "@/lib/conteudo/episodio";
import { carregarTraducoes, variantes } from "@/lib/conteudo/traducoes";
import { em3 } from "@/components/i18n/em3";
import { L } from "@/components/i18n/L";
import { NomeDoPais } from "@/components/i18n/NomeDoPais";
import { nomeDoPais } from "@/lib/i18n/paises";
import { Data } from "@/components/i18n/Data";

const RAIZ = path.join(process.cwd(), "conteudo");

/** A competência da casa legislativa, nos três idiomas (o português é `ROTULO_COMPETENCIA`). */
const COMPETENCIA_EM = {
  primaria: { en: "with primary legislative competence", es: "con competencia legislativa primaria" },
  delegada: { en: "with delegated powers only", es: "con poderes solo delegados" },
  nenhuma: { en: "with no legislative competence of its own", es: "sin competencia legislativa propia" },
} as const;

export async function generateStaticParams() {
  const acervo = await carregarAcervo(RAIZ);
  return acervo.nacoes.map((n) => ({ id: n.id }));
}

/**
 * A nação por dentro.
 *
 * A página é curta de propósito, e a ordem dela é o argumento: nome, o
 * instrumento que a reconhece, a casa que ela tem, e só então a porta para o
 * episódio onde a história está contada. Não é ficha de país encurtada — é o
 * inverso, uma entrada que existe para responder "por que esta está aqui" antes
 * de contar qualquer coisa.
 *
 * Por isso o reconhecimento vem ANTES da prosa e em destaque, e não no rodapé
 * junto das fontes. Num atlas que recusa Catalunha e Tibete, quem entra deve a
 * quem lê a exibição imediata do critério pelo qual entrou.
 */
// Next 16: params é Promise e precisa de await.
export default async function NacaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const acervo = await carregarAcervo(RAIZ);
  const alvos = indexarAlvos(acervo);

  const nacao = acervo.nacoes.find((n) => n.id === id);
  if (!nacao) notFound();
  const traducoes = await carregarTraducoes(RAIZ);
  const vn = variantes(traducoes, `n:${nacao.id}`, nacao);

  const anfitriao = acervo.paises.find((p) => p.iso === nacao.anfitriao);
  const episodios = acervo.episodios.filter((e) =>
    nacao.episodios.includes(e.id)
  );
  const periodos = (anfitriao?.periodos ?? []).filter((p) =>
    nacao.periodos.includes(p.id)
  );
  const fontes = acervo.fontes.filter((f) =>
    [...nacao.fontes, ...nacao.reconhecimento.fontes].includes(f.id)
  );

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo
        largura="max-w-4xl"
        voltar={anfitriao ? { href: `/pais/${anfitriao.iso}`, rotulo: anfitriao.nome } : undefined}
      />
      <div className="mx-auto max-w-4xl px-6 py-12 md:px-10 md:py-20">
        <header className="mb-14 md:mb-20">
          <p className="font-mono text-sm tracking-wider text-amber-500">
            <L pt="NAÇÃO" en="NATION" es="NACIÓN" />
            {anfitriao && (
              <>
                {" · "}
                <NomeDoPais pt={anfitriao.nome} caixaAlta />
              </>
            )}
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
            {em3(vn, (n) => n.nome)}
          </h1>
          {nacao.outrosNomes.length > 0 && (
            <p className="mt-5 font-serif text-2xl italic leading-snug text-zinc-400 [text-wrap:balance]">
              {nacao.outrosNomes.join(" · ")}
            </p>
          )}
        </header>

        <article className="mb-16 md:mb-24">
          {em3(vn, (n) => (
            <ParagrafoDeLeitura texto={n.abertura} alvos={alvos} capitular />
          ))}
        </article>

        {/*
          O critério, em destaque e não em nota de rodapé. Ver o cabeçalho.
        */}
        <section className="mb-16 md:mb-24">
          <div className="mb-10 border-b border-zinc-800 pb-4">
            <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
              <L pt="Por que está no atlas" en="Why it is in the atlas" es="Por qué está en el atlas" />
            </h2>
            <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
              {nacao.reconhecimento.instrumento.toUpperCase()} · <Data v={nacao.reconhecimento.data} />
            </p>
          </div>
          <div className="max-w-3xl border-l-2 border-amber-500/60 pl-6 text-lg text-zinc-300">
            {em3(vn, (n) => (
              <Prosa texto={n.reconhecimento.textoMdx} alvos={alvos} />
            ))}
          </div>
        </section>

        {nacao.legislatura && (
          <section className="mb-16 md:mb-24">
            <h2 className="border-t border-zinc-800 pt-8 font-serif text-2xl tracking-tight text-zinc-200 md:text-3xl">
              {em3(vn, (n) => n.legislatura?.nome)}
            </h2>
            <p className="mt-2 font-mono text-xs tracking-widest text-amber-500/80">
              <L pt="DESDE" en="SINCE" es="DESDE" /> <Data v={nacao.legislatura.desde} /> ·{" "}
              <L
                pt={ROTULO_COMPETENCIA[nacao.legislatura.competencia].toUpperCase()}
                en={COMPETENCIA_EM[nacao.legislatura.competencia].en.toUpperCase()}
                es={COMPETENCIA_EM[nacao.legislatura.competencia].es.toUpperCase()}
              />
            </p>
            {nacao.legislatura.nota && (
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-500">
                {em3(vn, (n) => n.legislatura?.nota)}
              </p>
            )}
          </section>
        )}

        {episodios.length > 0 && (
          <section className="mb-16 md:mb-24">
            <div className="mb-10 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                <L pt="A história" en="The history" es="La historia" />
              </h2>
            </div>
            <ul className="space-y-3">
              {episodios.map((e) => (
                <li key={e.id}>
                  <Link href={`/episodio/${e.id}`} className="group block rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40">
                    <p className="font-serif text-2xl tracking-tight text-zinc-200 transition-colors group-hover:text-amber-500">
                      {em3(variantes(traducoes, `ep:${e.id}`, e), (ep) => ep.titulo)}
                    </p>
                    <p className="mt-1 font-mono text-xs tracking-widest text-zinc-600">
                      <Data v={e.inicio} />–{e.fim ? <Data v={e.fim} /> : ""}
                      {" · "}
                      {e.blocos.length} <L pt="MOMENTOS" en="MOMENTS" es="MOMENTOS" /> · {imagensDe(e)}{" "}
                      <L pt="IMAGENS" en="IMAGES" es="IMÁGENES" />
                    </p>
                    {e.subtitulo && (
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
                        {em3(variantes(traducoes, `ep:${e.id}`, e), (ep) => ep.subtitulo)}
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {periodos.length > 0 && anfitriao && (
          <section className="mb-16 md:mb-24">
            <h2 className="border-t border-zinc-800 pt-8 font-serif text-2xl tracking-tight text-zinc-200 md:text-3xl">
              <L
                pt={`Nos períodos de ${anfitriao.nome}`}
                en={`In the periods of ${nomeDoPais(anfitriao.nome, "en")}`}
                es={`En los períodos de ${nomeDoPais(anfitriao.nome, "es")}`}
              />
            </h2>
            <ul className="mt-6 space-y-3">
              {periodos.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/pais/${anfitriao.iso}/${p.id}`}
                    className="group flex flex-wrap items-baseline gap-x-4"
                  >
                    <span className="w-32 shrink-0 font-mono text-xs text-amber-500">
                      <Data v={p.inicio} />–{p.fim ? <Data v={p.fim} /> : ""}
                    </span>
                    <span className="text-zinc-300 transition-colors group-hover:text-amber-500">
                      {em3(variantes(traducoes, `p:${p.id}`, p), (pp) => pp.rotulo)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ListaDeFontes fontes={fontes} />

        {/*
          A ressalva cartográfica. Ela pertence a esta página e não à do país
          porque é aqui que o leitor pode estranhar a ausência: a nação tem
          verbete, tem parlamento e tem alfinete, e mesmo assim não tem contorno
          no globo. Dizer por quê é mais honesto que deixar parecer descuido.
        */}
        <p className="mt-16 max-w-3xl text-xs leading-relaxed text-zinc-600">
          <L
            pt={`No globo, ${nacao.nome} aparece como marcador e não como contorno. A base cartográfica que o atlas empacota desenha ${anfitriao?.nome ?? "o país"} como uma feição só, e traçar a fronteira à mão seria inventar a linha — num projeto cujo assunto é justamente a fronteira, o marcador é a afirmação honesta disponível.`}
            en={`On the globe, ${vn.en.nome} appears as a marker and not as an outline. The cartographic base the atlas ships draws ${anfitriao?.nome ?? "the country"} as a single feature, and tracing the border by hand would be inventing the line — in a project whose subject is precisely the border, the marker is the honest statement available.`}
            es={`En el globo, ${vn.es.nome} aparece como marcador y no como contorno. La base cartográfica que el atlas empaqueta dibuja ${anfitriao?.nome ?? "el país"} como una sola entidad, y trazar la frontera a mano sería inventar la línea — en un proyecto cuyo tema es justamente la frontera, el marcador es la afirmación honesta disponible.`}
          />
        </p>
      </div>
    </main>
  );
}
