"""Peças comuns do pacote de reescrita das anotações (ver README.md desta pasta)."""
import builtins, functools, sys
# Windows: o padrão de open() é cp1252 e o console não é UTF-8; os dados do atlas são UTF-8.
open = functools.partial(builtins.open, encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
import json, os, re, unicodedata

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
PRIVADO = os.path.join(REPO, "conteudo", "privado")
NOTAS_PRIVADAS = os.path.join(PRIVADO, "notas")
BASE = os.path.join(PRIVADO, "reescrita")          # tudo isto fica fora do git
LOTES = os.path.join(BASE, "lotes")                # entrada: um arquivo por trecho de nota
SAIDA = os.path.join(BASE, "saida")                # o que os agentes escrevem
PRONTAS = os.path.join(BASE, "prontas")            # notas inteiras, montadas, para você revisar
ORIGINAIS = os.path.join(PRIVADO, "originais")     # backup das notas antes de publicar a versão nova

LIGACAO = re.compile(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]")
NUMERO = re.compile(r"\d[\d.,]*\d|\d")


def paragrafos(texto):
    return [p for p in re.split(r"\n\s*\n", texto.strip()) if p.strip()]


def palavras(texto):
    return len(texto.split())


def numeros_longos(texto):
    """Números de 3+ dígitos (anos, quantidades), sem separador de milhar: é o que não pode se perder."""
    achados = set()
    for m in re.findall(r"\d[\d.,\s]*\d", LIGACAO.sub(" ", texto)):
        limpo = re.sub(r"[.,\s]", "", m)
        if len(limpo) >= 3: achados.add(limpo)
    return achados


def normaliza(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9 ]", " ", s)


def frases(texto):
    limpo = LIGACAO.sub(lambda m: m.group(0).split("|")[-1].strip("[]"), texto).replace("*", "")
    partes = re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", limpo))
    return [" ".join(normaliza(p).split()) for p in partes if len(p.split()) >= 6]


def unidades_de(nota_id, partes):
    return [f"{nota_id}@{k}" for k in range(1, partes + 1)]


def ler(caminho):
    with open(caminho) as f:
        return json.load(f)


def gravar(caminho, dados):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, "w") as f:
        json.dump(dados, f, ensure_ascii=False, indent=1)
        f.write("\n")
