"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AreaDaChave } from "./AreaDaChave";
import { Resposta, type TurnoDoTutor } from "./Resposta";
import {
  CONFIG_INICIAL,
  MODELOS_ANTHROPIC,
  apagarConfig,
  gravarConfig,
  hostDe,
  lerConfig,
  mascarar,
  type ConfigDoTutor,
} from "@/lib/tutor/chave";
import { sugestoesPara, type ContextoDoPeriodo } from "@/lib/tutor/contexto";
import { descreverErroAsync, responder, type MensagemDoTutor } from "@/lib/tutor/provedores";

let proximoId = 0;
const novoId = () => `t${++proximoId}`;

/**
 * O tutor do período: um botão no canto e um painel lateral.
 *
 * A anatomia segue a dos bons chats de produto (raciocínio que dobra, fontes
 * numeradas, parar, refazer, copiar), mas a linguagem é a do dossiê: serifa nos
 * títulos, âmbar nas citações, e a fonte citada sempre uma fonte do próprio
 * período. Fechar o painel não apaga a conversa; recarregar a página apaga.
 */
export function Tutor({ contexto }: { contexto: ContextoDoPeriodo }) {
  const [aberto, setAberto] = useState(false);
  const [config, setConfig] = useState<ConfigDoTutor | null>(null);
  const [editandoChave, setEditandoChave] = useState(false);
  const [turnos, setTurnos] = useState<TurnoDoTutor[]>([]);
  const [rascunho, setRascunho] = useState("");
  const [aviso, setAviso] = useState("");
  const controle = useRef<AbortController | null>(null);
  const fio = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLTextAreaElement>(null);
  const colado = useRef(true);
  const transmitindo = turnos.some((t) => t.estado === "transmitindo");

  function abrir() {
    const salva = lerConfig();
    setConfig(salva);
    setEditandoChave(!salva);
    setAberto(true);
  }

  const parar = useCallback(() => controle.current?.abort(), []);

  /*
   * `#tutor` na URL abre o painel na chegada. É o que o botão "Perguntar" do
   * cartão do mapa usa, e o que torna o tutor de um período compartilhável.
   */
  useEffect(() => {
    const verHash = () => {
      if (window.location.hash === "#tutor") abrir();
    };
    const t = setTimeout(verHash, 0);
    window.addEventListener("hashchange", verHash);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", verHash);
    };
  }, []);

  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (controle.current && !controle.current.signal.aborted) controle.current.abort();
      else setAberto(false);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberto]);

  useEffect(() => {
    if (aberto && !editandoChave) caixa.current?.focus();
  }, [aberto, editandoChave]);

  /* Segue o texto que chega, a menos que a pessoa tenha subido para reler. */
  useEffect(() => {
    const el = fio.current;
    if (el && colado.current) el.scrollTop = el.scrollHeight;
  }, [turnos]);

  useEffect(() => () => controle.current?.abort(), []);

  async function perguntar(pergunta: string, historico: TurnoDoTutor[]) {
    if (!config || !pergunta.trim()) return;
    const pedido: TurnoDoTutor = { id: novoId(), papel: "user", texto: pergunta.trim(), estado: "ok" };
    const modelo =
      config.provedor === "anthropic"
        ? (MODELOS_ANTHROPIC.find((m) => m.id === config.modelo)?.nome ?? config.modelo)
        : config.modelo;
    const resposta: TurnoDoTutor = { id: novoId(), papel: "assistant", texto: "", estado: "transmitindo", modelo };
    const base = [...historico, pedido];
    setTurnos([...base, resposta]);
    setRascunho("");
    if (caixa.current) caixa.current.style.height = "";
    colado.current = true;
    setAviso("O tutor está respondendo.");

    const mensagens: MensagemDoTutor[] = base
      .filter((t) => t.estado === "ok" && t.texto)
      .map((t) => ({ papel: t.papel, texto: t.texto, bruto: t.bruto }));
    const ctrl = new AbortController();
    controle.current = ctrl;

    /* Os deltas chegam dezenas por segundo; a tela atualiza no máximo uma vez por quadro. */
    let texto = "";
    let raciocinio = "";
    let inicioRaciocinio = 0;
    let pensou: number | undefined;
    let quadro = 0;
    const atualizar = (fim?: Partial<TurnoDoTutor>) => {
      cancelAnimationFrame(quadro);
      const aplicar = () =>
        setTurnos((ts) =>
          ts.map((t) => (t.id === resposta.id ? { ...t, texto, raciocinio: raciocinio || undefined, pensou, ...fim } : t))
        );
      if (fim) aplicar();
      else quadro = requestAnimationFrame(aplicar);
    };

    try {
      let recusou = false;
      for await (const ev of responder(config, contexto, mensagens, ctrl.signal)) {
        if (ev.tipo === "raciocinio") {
          if (!inicioRaciocinio) inicioRaciocinio = performance.now();
          raciocinio += ev.delta;
        } else if (ev.tipo === "texto") {
          if (inicioRaciocinio && pensou === undefined)
            pensou = Math.max(1, Math.round((performance.now() - inicioRaciocinio) / 1000));
          texto += ev.delta;
        } else if (ev.tipo === "recusa") recusou = true;
        else if (ev.tipo === "fim") {
          atualizar({ estado: recusou ? "recusa" : "ok", bruto: ev.bruto });
          setAviso("Resposta pronta.");
          continue;
        }
        atualizar();
      }
    } catch (e) {
      const interrompido = ctrl.signal.aborted;
      atualizar(interrompido ? { estado: "interrompido" } : { estado: "erro", erro: await descreverErroAsync(e) });
      setAviso(interrompido ? "Resposta interrompida." : "A resposta falhou.");
    } finally {
      if (controle.current === ctrl) controle.current = null;
    }
  }

  function refazer(id: string) {
    const i = turnos.findIndex((t) => t.id === id);
    const pergunta = turnos[i - 1];
    if (i < 1 || pergunta?.papel !== "user") return;
    void perguntar(pergunta.texto, turnos.slice(0, i - 1));
  }

  function salvarChave(c: ConfigDoTutor) {
    gravarConfig(c);
    setConfig(c);
    setEditandoChave(false);
  }

  function apagarChave() {
    apagarConfig();
    setConfig(null);
    setEditandoChave(true);
  }

  const sugestoes = sugestoesPara(contexto);

  return (
    <>
      {!aberto && (
        <button
          type="button"
          onClick={abrir}
          aria-label="Perguntar sobre este período"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-40 flex items-center gap-2 rounded-full border border-amber-500/40 bg-zinc-900/95 py-2.5 pl-3 pr-4 text-sm text-zinc-100 shadow-lg shadow-black/30 backdrop-blur transition-colors hover:border-amber-500"
        >
          <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-amber-500 font-serif text-sm text-zinc-950">
            ?
          </span>
          <span className="sm:hidden">Perguntar</span>
          <span className="hidden sm:inline">Perguntar sobre este período</span>
        </button>
      )}

      {aberto && (
        <section
          role="dialog"
          aria-label={`Tutor: ${contexto.rotulo}`}
          className="tutor-painel fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/50 sm:w-[28rem]"
        >
          <header className="flex items-start gap-3 border-b border-zinc-800 px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] tracking-widest text-amber-500">TUTOR</p>
              <h2 className="truncate font-serif text-xl text-zinc-100">{contexto.rotulo}</h2>
              <p className="font-mono text-[11px] text-zinc-500">
                {contexto.pais} · {contexto.intervalo}
              </p>
            </div>
            {config && !editandoChave && (
              <button
                type="button"
                onClick={() => setEditandoChave(true)}
                title={`Chave ${mascarar(config.chave)} em ${hostDe(config)}`}
                className="mt-1 rounded-full border border-zinc-700 px-2.5 py-1 font-mono text-[11px] text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
              >
                <span className="hidden sm:inline">
                  {config.provedor === "anthropic" ? "Anthropic" : hostDe(config)} ·{" "}
                </span>
                chave
              </button>
            )}
            <button
              type="button"
              onClick={() => setAberto(false)}
              aria-label="Fechar o tutor"
              className="mt-1 grid h-8 w-8 place-items-center rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              ×
            </button>
          </header>

          {editandoChave ? (
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <AreaDaChave
                inicial={config ?? CONFIG_INICIAL}
                temSalva={!!config}
                onSalvar={salvarChave}
                onApagar={apagarChave}
                onCancelar={config ? () => setEditandoChave(false) : undefined}
              />
            </div>
          ) : (
            <>
              <div
                ref={fio}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  colado.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
                }}
                className="flex-1 space-y-6 overflow-y-auto px-5 py-5"
              >
                {turnos.length === 0 ? (
                  <div>
                    <p className="font-serif text-2xl leading-tight text-zinc-100">
                      O que você quer entender sobre este período?
                    </p>
                    <p className="mt-2 text-sm text-zinc-400">
                      As respostas partem do dossiê e citam as {contexto.fontes.length} fontes dele pelo número.
                      O que vier de fora do dossiê é dito como tal.
                    </p>
                    <div className="mt-5 space-y-2">
                      {sugestoes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => void perguntar(s, [])}
                          className="block w-full rounded-lg border border-zinc-800 px-3 py-2.5 text-left text-sm text-zinc-300 transition-colors hover:border-amber-500/40 hover:text-zinc-100"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  turnos.map((t) =>
                    t.papel === "user" ? (
                      <p
                        key={t.id}
                        className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-zinc-800/70 px-3.5 py-2 text-[15px] text-zinc-100"
                      >
                        {t.texto}
                      </p>
                    ) : (
                      <Resposta
                        key={t.id}
                        turno={t}
                        fontes={contexto.fontes}
                        onRefazer={transmitindo ? undefined : () => refazer(t.id)}
                      />
                    )
                  )
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!transmitindo) void perguntar(rascunho, turnos);
                }}
                className="border-t border-zinc-800 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
              >
                <div className="flex items-end gap-2 rounded-xl border border-zinc-700 bg-zinc-900 p-2 focus-within:border-amber-500/60">
                  <label htmlFor="tutor-pergunta" className="sr-only">
                    Sua pergunta
                  </label>
                  <textarea
                    id="tutor-pergunta"
                    ref={caixa}
                    rows={1}
                    value={rascunho}
                    onChange={(e) => {
                      setRascunho(e.target.value);
                      e.target.style.height = "auto";
                      e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        if (!transmitindo) void perguntar(rascunho, turnos);
                      }
                    }}
                    placeholder="Sua pergunta…"
                    className="max-h-40 min-h-[2.25rem] flex-1 resize-none bg-transparent px-1.5 py-1.5 text-base text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                  />
                  {transmitindo ? (
                    <button
                      type="button"
                      onClick={parar}
                      aria-label="Parar a resposta"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-zinc-700 text-zinc-100 hover:bg-zinc-600"
                    >
                      <span className="block h-3 w-3 rounded-sm bg-current" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!rascunho.trim()}
                      aria-label="Enviar pergunta"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-500 text-zinc-950 transition-opacity disabled:opacity-30"
                    >
                      ↑
                    </button>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-zinc-600">
                  {/* Atalho de teclado não diz nada a quem usa tela de toque. */}
                  <span className="hidden sm:inline">Enter envia · Shift+Enter quebra a linha · Esc interrompe</span>
                  <span className="sm:hidden" />
                  {turnos.length > 0 && !transmitindo && (
                    <button type="button" onClick={() => setTurnos([])} className="hover:text-zinc-300">
                      nova conversa
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
          <p role="status" aria-live="polite" className="sr-only">
            {aviso}
          </p>
        </section>
      )}
    </>
  );
}
