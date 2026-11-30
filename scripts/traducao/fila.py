"""Lista o que falta traduzir: pares (lote, idioma) sem arquivo ou que não passam em validar.py."""
import glob, os, subprocess, sys
pasta = sys.argv[1]
validar = os.path.join(os.path.dirname(os.path.abspath(__file__)), "validar.py")
fila = []
for lote in sorted(glob.glob(os.path.join(pasta, "lote-*.json"))):
    num = os.path.basename(lote)[5:8]
    for lang in ("en", "es"):
        f = os.path.join(pasta, f"traducao-{num}-{lang}.json")
        if os.path.exists(f) and subprocess.run([sys.executable, validar, pasta, num, lang], capture_output=True).returncode == 0:
            continue
        fila.append(f"{num}-{lang}")
print(" ".join(fila)); print(len(fila), "pares pendentes", file=sys.stderr)
