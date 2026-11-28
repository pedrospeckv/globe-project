import ReactMarkdown from "react-markdown";
import { resolverLigacoes, type Alvos } from "@/lib/conteudo/ligacoes";

/**
 * Texto de contexto em markdown.
 *
 * A §6 do spec: a prosa vem POR CIMA das alegações estruturadas, nunca no
 * lugar delas. Aqui ela existe só para dar contexto ao que os campos já
 * afirmam com fonte.
 *
 * Com `alvos`, as ligações `[[id]]` viram links. Sem `alvos`, o texto sai
 * como está — o que só acontece onde não há acervo à mão, e nunca deixa
 * link quebrado na tela porque a integridade já quebrou o build antes.
 */
export function Prosa({ texto, alvos }: { texto?: string; alvos?: Alvos }) {
  if (!texto) return null;
  const pronto = alvos ? resolverLigacoes(texto, alvos) : texto;
  return (
    <div className="mt-3 space-y-3 text-sm leading-relaxed text-zinc-300 [text-wrap:pretty] [&_a]:text-zinc-100 [&_a]:underline [&_a]:decoration-amber-500/50 [&_a]:underline-offset-4 [&_a:hover]:text-amber-500 [&_em]:italic [&_strong]:font-semibold [&_strong]:text-zinc-100">
      <ReactMarkdown>{pronto}</ReactMarkdown>
    </div>
  );
}

/**
 * Um parágrafo da prosa do período, em corpo de livro: serifa grande, coluna
 * de ~65 caracteres e a frase de abertura em versalete em vez de negrito.
 * O negrito em sans é o que fazia o dossiê parecer nota de caderno.
 */
export function ParagrafoDeLeitura({
  texto,
  alvos,
  capitular = false,
}: {
  texto: string;
  alvos?: Alvos;
  capitular?: boolean;
}) {
  const pronto = alvos ? resolverLigacoes(texto, alvos) : texto;
  return (
    <div
      className={`max-w-[40rem] font-serif text-[1.3rem] leading-[1.62] text-zinc-200 [text-wrap:pretty] [&_a]:underline [&_a]:decoration-amber-500/50 [&_a]:underline-offset-4 [&_a:hover]:text-amber-500 [&_em]:italic [&_p]:mb-5 [&_strong]:font-semibold [&_strong]:tracking-wide [&_strong]:text-zinc-100 [&_strong]:[font-variant:small-caps] ${
        capitular
          ? "[&>p:first-child]:first-letter:float-left [&>p:first-child]:first-letter:pr-2.5 [&>p:first-child]:first-letter:pt-2 [&>p:first-child]:first-letter:text-[4.6rem] [&>p:first-child]:first-letter:leading-[0.8] [&>p:first-child]:first-letter:text-amber-500"
          : ""
      }`}
    >
      <ReactMarkdown>{pronto}</ReactMarkdown>
    </div>
  );
}
