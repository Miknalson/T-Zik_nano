"""Convertit outils/livres/<id>.txt en anglais-a2/livres/<id>.json (Bibliothèque de Speak Up).

Format d'un .txt : en-tête « clé: valeur » (titre, auteur, jour, min, type, niveau, intro, source),
puis « --- », puis des phrases :
  EN: phrase anglaise
  FR: sa traduction
  G: expression anglaise = son sens ici ; autre = autre sens
Une ligne « ## » commence un nouveau paragraphe. Le sens donné dans G doit si possible
apparaître tel quel dans FR : l'appli le surligne alors dans la traduction.
Après la ligne « ##QUIZ » viennent les questions de fin de lecture :
  Q: question | bonne réponse | mauvaise | mauvaise | explication en français
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'outils' / 'livres', ROOT / 'anglais-a2' / 'livres'


def convertir(path):
    head, body = path.read_text(encoding='utf-8').split('\n---\n', 1)
    d = {}
    for line in head.strip().splitlines():
        k, v = line.split(':', 1)
        d[k.strip()] = v.strip()
    for k in ('jour', 'min'):
        d[k] = int(d[k])
    d['id'] = path.stem
    paras, cur, s, alertes, quiz = [], [], None, [], []
    for line in body.splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith('Q:'):
            q, bonne, *faux, why = (x.strip() for x in line[2:].split('|'))
            quiz.append({'q': q, 'a': bonne, 'c': [bonne, *faux], 'why': why})
        elif line == '##QUIZ':
            continue
        elif line == '##':
            if cur:
                paras.append(cur)
            cur = []
        elif line.startswith('EN:'):
            s = {'en': line[3:].strip(), 'fr': '', 'g': []}
            cur.append(s)
        elif line.startswith('FR:'):
            s['fr'] = line[3:].strip()
        elif line.startswith('G:'):
            for part in line[2:].split(';'):
                if '=' in part:
                    a, b = (x.strip() for x in part.split('=', 1))
                    if a.lower() not in s['en'].lower():
                        alertes.append(f'{path.name}: « {a} » absent de : {s["en"]}')
                    s['g'].append([a, b])
        else:
            raise ValueError(f'{path.name}: ligne inattendue : {line}')
    if cur:
        paras.append(cur)
    d['paras'] = paras
    d['quiz'] = quiz
    if len(quiz) < 3:
        alertes.append(f'{path.name}: seulement {len(quiz)} questions')
    mots = sum(len(x['en'].split()) for p in paras for x in p)
    return d, mots, alertes


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ok = True
    for path in sorted(SRC.glob('*.txt')):
        d, mots, alertes = convertir(path)
        (OUT / f'{path.stem}.json').write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        print(f'{path.stem}: {mots} mots')
        for a in alertes:
            ok = False
            print('  ⚠️', a)
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
