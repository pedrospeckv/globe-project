"""
Confere uma reescrita contra o original, sem entender o assunto.

O que se checa é o que quebra o site ou desmente o texto, não a qualidade da prosa:
- campos certos (`corpo`; `titulo` só no primeiro trecho; `alertas`/`omitidos` opcionais);
- as mesmas ligações `[[alvo]]`, nem mais nem menos (alvo trocado é link quebrado);
- todo número de 3+ dígitos do original (ano, quantidade) continua lá, salvo os listados em `omitidos`;
- nenhuma marca de voz pessoal ("eu", "minha", "esta nota"…) e nenhuma construção que a Prosa não estiliza
  (título `#`, lista, tabela, citação `>`);
- é reescrita de verdade: no máximo 35% das frases iguais às do original;
- tamanho dentro de 0,55x a 1,5x do original, e parágrafos suficientes.

Uso: python3 scripts/reescrita/validar.py <unidade> [<unidade> …]   |   --todas
Imprime os problemas, um por linha; sai com 1 se houver algum. Os `alertas` do agente saem como "AVISO".
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _comum import *

PESSOAL = re.compile(r"\b(eu|meu|minha|meus|minhas|comigo|d?este caderno|d?esta nota|d?esta anotação|nesta nota|nesta anotação|Pedro)\b", re.I)
ESTRUTURA = re.compile(r"^(\s*#{1,6}\s|\s*\||\s*[-*+]\s|\s*\d+[.)]\s|\s*>|\s*-{3,}\s*$)", re.M)


def problemas(unidade):
    lote = os.path.join(LOTES, f"{unidade}.json")
    saida = os.path.join(SAIDA, f"{unidade}.json")
    if not os.path.exists(lote): return [f"{unidade}: não existe no lote"]
    if not os.path.exists(saida): return [f"{unidade}: sem arquivo de saída"]
    orig = ler(lote)
    try:
        novo = ler(saida)
    except Exception as e:
        return [f"{unidade}: JSON inválido ({e})"]
    if not isinstance(novo, dict): return [f"{unidade}: a saída tem de ser UM objeto {{corpo, titulo?, alertas?}}, não lista"]
    erros = []
    extra = set(novo) - {"corpo", "titulo", "alertas", "omitidos"}
    if extra: erros.append(f"{unidade}: campos que não existem: {sorted(extra)}")
    corpo = novo.get("corpo")
    if not isinstance(corpo, str) or not corpo.strip(): return erros + [f"{unidade}: `corpo` vazio ou ausente"]
    if orig["parte"] == 1:
        t = novo.get("titulo")
        if not isinstance(t, str) or not t.strip() or len(t) > 90: erros.append(f"{unidade}: o primeiro trecho precisa de `titulo` (até 90 caracteres)")
    elif "titulo" in novo:
        erros.append(f"{unidade}: só o primeiro trecho leva `titulo`")

    if LIGACAO.findall(corpo) != [] or orig["ligacoes_que_devem_ficar"]:
        a, b = set(orig["ligacoes_que_devem_ficar"]), set(LIGACAO.findall(corpo))
        if a - b: erros.append(f"{unidade}: ligações [[ ]] que sumiram: {sorted(a - b)}")
        if b - a: erros.append(f"{unidade}: ligações [[ ]] que não existiam: {sorted(b - a)}")
    if corpo.count("[[") != corpo.count("]]"): erros.append(f"{unidade}: [[ ]] mal fechado")

    omitidos = {re.sub(r"[.,\s]", "", str(x)) for x in novo.get("omitidos", [])}
    presentes = numeros_longos(corpo)
    falta = [n for n in orig["numeros_que_devem_ficar"] if n not in presentes and n not in omitidos]
    if falta: erros.append(f"{unidade}: números do original que sumiram (mantenha ou liste em `omitidos`): {falta[:8]}")

    m = PESSOAL.findall(corpo)
    if m: erros.append(f"{unidade}: voz pessoal / referência à própria nota: {sorted({x.lower() for x in m})}")
    if ESTRUTURA.search(corpo): erros.append(f"{unidade}: usa título, lista, tabela ou citação em bloco (só parágrafos, **negrito**, *itálico* e [[ligações]])")
    if corpo.lstrip().startswith("---") or corpo.lstrip().startswith("title:"): erros.append(f"{unidade}: cabeçalho YAML")

    fo, fn = frases(orig["corpo"]), frases(corpo)
    if len(fo) >= 6:
        iguais = sum(1 for f in fn if f in set(fo))
        if fn and iguais / len(fn) > 0.35:
            erros.append(f"{unidade}: {iguais} de {len(fn)} frases são iguais às do original ({iguais*100//len(fn)}%): reescreva, não copie")
    r = palavras(corpo) / max(1, palavras(orig["corpo"]))
    if not 0.55 <= r <= 1.5: erros.append(f"{unidade}: tamanho x{r:.2f} do original (precisa ficar entre 0,55 e 1,5)")
    po = len(paragrafos(orig["corpo"]))
    if po >= 3 and len(paragrafos(corpo)) < max(3, po // 2): erros.append(f"{unidade}: parágrafos demais fundidos ({len(paragrafos(corpo))} para {po} do original)")
    return erros


def avisos(unidade):
    saida = os.path.join(SAIDA, f"{unidade}.json")
    try:
        return [f"AVISO {unidade}: {a}" for a in ler(saida).get("alertas", [])]
    except Exception:
        return []


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args: sys.exit(__doc__)
    if args == ["--todas"]:
        args = sorted(f[:-5] for f in os.listdir(LOTES) if f.endswith(".json") and os.path.exists(os.path.join(SAIDA, f)))
    todos = []
    for u in args:
        todos += problemas(u)
    print("\n".join(todos))
    for u in args:
        for a in avisos(u): print(a)
    sys.exit(1 if todos else 0)
