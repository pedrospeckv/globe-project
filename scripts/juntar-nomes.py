"""
Junta as traduções dos nomes de entidade em lib/i18n/nomes/{pt,en,es}.json.

Entrada: os lotes traducao-N.json, {nome_da_base: {en, pt, es}}.
Saída: por idioma, só o que difere do nome da base (a chave), para o arquivo
ficar pequeno e o nome original valer sempre que não houver tradução.

Proteções, porque a tradução foi feita em lote e sem olhar o mapa:
- grafia com minúscula inicial é de propósito (ortografias salish,
  "eSwatini"): uma "tradução" que só põe maiúscula é descartada;
- espaço sobrando nas pontas sai.

Uso: python3 scripts/juntar-nomes.py [pasta]   (padrão: scripts/dados, que guarda
     traducao-nomes.json, a tabela inteira dos 3.045 nomes)
"""
import json, sys, glob, os, unicodedata

nfc = lambda t: unicodedata.normalize("NFC", t)

pasta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "dados")
saida = {"pt": {}, "en": {}, "es": {}}
total = 0
for arq in sorted(glob.glob(os.path.join(pasta, "traducao-*.json"))):
    for chave, t in json.load(open(arq, encoding="utf-8")).items():
        total += 1
        for idioma in ("pt", "en", "es"):
            v = (t.get(idioma) or "").strip()
            if not v or v == chave:
                continue
            if nfc(v) == nfc(chave):
                continue
            if chave[:1].islower() and (nfc(v).lower() == nfc(chave).lower() or nfc(v)[1:] == nfc(chave)[1:]):
                continue
            saida[idioma][chave] = v
destino = os.path.join(os.path.dirname(__file__), "..", "lib", "i18n", "nomes")
for idioma, tabela in saida.items():
    with open(os.path.join(destino, f"{idioma}.json"), "w", encoding="utf-8") as f:
        json.dump(dict(sorted(tabela.items())), f, ensure_ascii=False, indent=0)
    print(idioma, len(tabela))
print("nomes lidos", total)
