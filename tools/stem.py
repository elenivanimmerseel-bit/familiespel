"""Knipt één lange opname in losse zinnen, voor het speurspel of voor stem/tekst.js.

  python tools/stem.py opname.m4a kasteel/tekst.js uitmap [--model map]
  python tools/stem.py opname.m4a stem/tekst.js stem --voor ""

De opname is: zin, stilte, zin, stilte, in de volgorde van het tekstbestand. Een zin die opnieuw
gelezen is, mag erin blijven: de laatste goede versie telt. Een spraakherkenner luistert mee en
legt elk stukje bij de juiste zin, dus een korte of lange stilte op de verkeerde plek is geen ramp.
Schrijft ka-<code>.mp3 (--voor kiest een ander begin) en verslag.txt. Zinnen met een lage score staan bovenaan het verslag.

Nodig: ffmpeg, `pip install sherpa-onnx numpy`, en het model sherpa-onnx-whisper-small van
https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models
"""
import argparse, difflib, os, re, subprocess
import numpy as np

HZ = 16000


def zinnen(pad):
    tekst = open(pad, encoding='utf-8').read()
    paren = re.findall(r"""^\s+(\w+): (?:'(.*)'|"(.*)"),$""", tekst, re.M)
    return [(k, (a or b).replace('\\u00a0', ' ').replace("\\'", "'")) for k, a, b in paren]


def lees(pad):
    uit = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', pad, '-ac', '1', '-ar', str(HZ), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(uit, np.float32)


def stukjes(golf, stil=0.6, min_duur=0.18):
    """Waar wordt er gesproken? Geeft [begin, einde] in seconden, geknipt op elke stilte vanaf `stil`."""
    n = HZ // 50
    db = 20 * np.log10(np.sqrt(np.mean(golf[:len(golf) // n * n].reshape(-1, n) ** 2, axis=1)) + 1e-6)
    grens = max(np.percentile(db, 15) + 10, np.percentile(db, 95) - 35)  # tussen de ruis en de stem
    spreekt, uit = db > grens, []
    for i in np.flatnonzero(spreekt):
        t = i / 50
        if uit and t - uit[-1][1] < stil:
            uit[-1][1] = t + 0.02
        else:
            uit.append([t, t + 0.02])
    return [s for s in uit if s[1] - s[0] >= min_duur]


def herkenner(model):
    import sherpa_onnx
    f = {n: os.path.join(model, next(x for x in sorted(os.listdir(model)) if x.endswith(e))) for n, e in
         [('encoder', 'encoder.int8.onnx'), ('decoder', 'decoder.int8.onnx'), ('tokens', 'tokens.txt')]}
    r = sherpa_onnx.OfflineRecognizer.from_whisper(**f, language='nl', task='transcribe', num_threads=os.cpu_count())

    def hoor(golf):
        s = r.create_stream()
        s.accept_waveform(HZ, np.concatenate([np.zeros(HZ // 4, np.float32), golf, np.zeros(HZ // 2, np.float32)]))
        r.decode_stream(s)
        return s.result.text
    return hoor


def kaal(t):
    t = re.sub(r'\*[^*]*\*|\[[^\]]*\]', '', t)  # *Muziek* of [geluid]: geen woorden, dus geritsel
    return re.sub(r'[^a-z0-9]', '', t.lower().replace('é', 'e').replace('ë', 'e').replace('ï', 'i'))


def leg(gehoord, lijst, gaten, max_run=6):
    """Verdeelt de stukjes over de zinnen, in volgorde. Geeft per zin [(van, tot, score), ...].
    gaten[i] is de stilte na stukje i: over een lange stilte heen hoort het zelden bij elkaar."""
    n, m = len(gehoord), len(lijst)
    leeg = [not kaal(t) for t in gehoord]
    doel = [kaal(z) for _, z in lijst]
    score = {}
    for i in range(n):
        for r in range(1, min(max_run, n - i) + 1):
            if leeg[i] or leeg[i + r - 1]:  # geen geritsel aan het begin of het einde van een zin
                continue
            t = kaal(''.join(gehoord[i:i + r]))
            for j in range(m):
                s = difflib.SequenceMatcher(None, t, doel[j], autojunk=False).ratio() if t else 0
                s -= 0.15 * sum(g > 2.2 for g in gaten[i:i + r - 1])
                if s > 0.3:
                    score[i, r, j] = s
    # best[i][j]: beste totaal met de eerste i stukjes op, en zin j als laatst gelezen zin (0 = nog geen)
    best = np.full((n + 1, m + 1), -1e9)
    van = {}
    best[0, 0] = 0
    for i in range(n):
        for j in range(m + 1):
            if best[i, j] < -1e8:
                continue
            over = best[i, j] - (0 if leeg[i] else 0.05)  # een kuch of een halve zin: overslaan
            if over > best[i + 1, j]:
                best[i + 1, j], van[i + 1, j] = over, (i, j, None)
            for r in range(1, min(max_run, n - i) + 1):
                for k in range(max(j, 1), m + 1):
                    s = score.get((i, r, k - 1))
                    if s is None:
                        continue
                    waarde = best[i, j] + (s if k > j else s * 0.05) - 0.3 * max(0, k - j - 1)
                    if waarde > best[i + r, k]:
                        best[i + r, k], van[i + r, k] = waarde, (i, j, (i, i + r, s))
    uit = [[] for _ in lijst]
    i, j = n, int(np.argmax(best[n]))
    while (i, j) in van:
        pi, pj, wat = van[i, j]
        if wat:
            uit[j - 1].insert(0, wat)
        i, j = pi, pj
    return uit


def main():
    p = argparse.ArgumentParser()
    p.add_argument('opname'); p.add_argument('tekst'); p.add_argument('uit')
    p.add_argument('--model', default='sherpa-onnx-whisper-small')
    p.add_argument('--enkel', nargs='+', help='codes van de zinnen in deze opname, als het er maar een paar zijn')
    p.add_argument('--voor', default='ka-', help='begin van de bestandsnaam')
    a = p.parse_args()
    lijst, golf = [z for z in zinnen(a.tekst) if not a.enkel or z[0] in a.enkel], lees(a.opname)
    delen = stukjes(golf)
    hoor = herkenner(a.model)
    gehoord = [hoor(golf[max(0, int((b - 0.1) * HZ)):int((e + 0.15) * HZ)]) for b, e in delen]
    gaten = [q[0] - p[1] for p, q in zip(delen, delen[1:])]
    os.makedirs(a.uit, exist_ok=True)
    verslag = []
    for (code, zin), keuzes in zip(lijst, leg(gehoord, lijst, gaten)):
        if not keuzes:
            verslag.append((0, code, zin, 'NIET GEVONDEN', 0, 0, 0))
            continue
        top = max(k[2] for k in keuzes)
        v, t, s = [k for k in keuzes if k[2] >= top - 0.12][-1]
        b, e = max(0, delen[v][0] - 0.08), delen[t - 1][1] + 0.2
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{b:.3f}', '-t', f'{e - b:.3f}', '-i', a.opname, '-ac', '1', '-ar', '44100',
                        '-af', f'loudnorm=I=-17:TP=-1.5:LRA=11,afade=t=in:d=0.04,afade=t=out:st={e - b - 0.12:.3f}:d=0.12', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(a.uit, f'{a.voor}{code}.mp3')], check=True)
        verslag.append((s, code, zin, ' '.join(gehoord[v:t]).strip(), b, e, len(keuzes)))
    with open(os.path.join(a.uit, 'verslag.txt'), 'w', encoding='utf-8') as f:
        for s, code, zin, hoorde, b, e, keer in sorted(verslag):
            f.write(f'{s:.2f}  {code:10} {b:6.1f}-{e:6.1f}s  {keer}x  {zin}\n{"":22}gehoord: {hoorde}\n')
        f.write('\nAlles wat gehoord is, in volgorde:\n')
        for (b, e), t in zip(delen, gehoord):
            f.write(f'{b:6.1f}-{e:6.1f}  {t}\n')
    print(sum(1 for r in verslag if r[0] >= 0.75), 'van', len(lijst), 'zinnen zeker. Zie verslag.txt')


if __name__ == '__main__':
    main()
