#!/usr/bin/env python3
"""Baixa miniaturas candidatas de capa do Wikimedia Commons para as obras sem imagem.

    $env:PYTHONUTF8 = "1"
    python scripts/baixar-capas.py            # as 8 obras
    python scripts/baixar-capas.py hrv-1501-judita   # só uma

Saída em `.tmp-capas/<id>/NN.jpg` + `.tmp-capas/candidatas.json` (licença, autor e
página de origem de cada arquivo, copiados da API). O script NÃO edita o acervo:
quem decide qual candidata é a edição certa é o olho, depois.
"""
import json, re, sys, time, urllib.parse, urllib.request, urllib.error
from pathlib import Path

API = "https://commons.wikimedia.org/w/api.php"
UA = "atlas-capas/1.0 (script local; pesquisa de capas de dominio publico)"
SAIDA = Path(".tmp-capas")
LARGURA = 400
ESPERA = 2.0  # segundos entre chamadas: o Commons responde 429 a quem corre

OBRAS = {
    "hrv-1501-judita": ["Marulić Judita 1521", "Judita Marulić Venezia", "Judita Marko Marulić"],
    "ecu-1825-canto-a-bolivar": ["Olmedo La victoria de Junín", "Canto a Bolívar Olmedo", "Olmedo Junín 1825"],
    "jpn-720-nihon-shoki": ["Nihon Shoki", "Nihonshoki manuscript", "日本書紀"],
    "lso-1925-chaka": ["Mofolo Chaka", "Thomas Mofolo Chaka 1925", "Chaka Mofolo Sesuto"],
    "lux-1829-schrek-parnassus": ["Schrack Lëtzebuerger Parnassus", "Anton Meyer Parnassus 1829", "Luxembourg Parnassus Meyer"],
    "mne-1847-gorski-vijenac": ["Gorski vijenac", "Njegoš Gorski vijenac 1847", "Горски вијенац"],
    "png-1910-contos-de-fadas-da-papua": ["Annie Ker Papuan Fairy Tales", "Papuan Fairy Tales 1910"],
    "prt-1517-auto-da-barca-do-inferno": ["Auto da Barca do Inferno", "Gil Vicente Barca do Inferno", "Gil Vicente Compilaçam 1562"],
}

def chamar(params: dict) -> dict:
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json"})
    return json.loads(baixar(url))

def baixar(url: str) -> bytes:
    for tentativa in range(5):
        time.sleep(ESPERA)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or tentativa == 4:
                raise
            espera = int(e.headers.get("Retry-After") or 10 * (tentativa + 1))
            print(f"    429, aguardo {espera}s", flush=True)
            time.sleep(espera)
    raise RuntimeError("inalcançável")

def limpo(html: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()

def buscar(consulta: str) -> list[dict]:
    dados = chamar({
        "action": "query", "generator": "search", "gsrnamespace": 6, "gsrlimit": 8,
        "gsrsearch": consulta, "prop": "imageinfo",
        "iiprop": "url|extmetadata|mime|size", "iiurlwidth": LARGURA,
    })
    achados = []
    for p in (dados.get("query", {}).get("pages", {}) or {}).values():
        info = (p.get("imageinfo") or [None])[0]
        if not info or not info.get("thumburl"):
            continue
        m = info.get("extmetadata", {})
        achados.append({
            "arquivo": p["title"],
            "thumburl": info["thumburl"],
            "origem": info["descriptionurl"],
            "licenca": limpo(m.get("LicenseShortName", {}).get("value", "")),
            "autor": limpo(m.get("Artist", {}).get("value", "")),
            "descricao": limpo(m.get("ImageDescription", {}).get("value", ""))[:200],
            "data": limpo(m.get("DateTimeOriginal", {}).get("value", "")),
            "largura": info.get("width"), "altura": info.get("height"),
        })
    return achados

def main() -> None:
    ids = sys.argv[1:] or list(OBRAS)
    SAIDA.mkdir(exist_ok=True)
    tudo = {}
    for oid in ids:
        print(oid, flush=True)
        vistos: dict[str, dict] = {}
        for q in OBRAS[oid]:
            try:
                for c in buscar(q):
                    vistos.setdefault(c["arquivo"], c)
            except Exception as e:  # uma busca ruim não derruba as outras
                print(f"    falhou '{q}': {e}")
        pasta = SAIDA / oid
        pasta.mkdir(exist_ok=True)
        lista = list(vistos.values())[:10]
        for i, c in enumerate(lista, 1):
            ext = Path(urllib.parse.urlparse(c["thumburl"]).path).suffix or ".jpg"
            destino = pasta / f"{i:02d}{ext}"
            try:
                destino.write_bytes(baixar(c["thumburl"]))
                c["local"] = str(destino).replace("\\", "/")
            except Exception as e:
                c["local"] = None
                print(f"    miniatura {i} falhou: {e}")
        tudo[oid] = lista
        print(f"    {len(lista)} candidatas", flush=True)
    (SAIDA / "candidatas.json").write_text(json.dumps(tudo, ensure_ascii=False, indent=2), encoding="utf-8")
    print("pronto: .tmp-capas/candidatas.json")

if __name__ == "__main__":
    main()
