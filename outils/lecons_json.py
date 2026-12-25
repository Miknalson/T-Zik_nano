"""Exporte les leçons des notifications (anglais-notifs/lecons.py) pour l'appli Speak Up.

Lancé par le workflow de publication avant de copier anglais-a2/ : l'appli montre donc
toujours les mêmes leçons que les notifications.
  python outils/lecons_json.py   →  anglais-a2/lecons.json
"""
import json
import os
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(RACINE, "anglais-notifs"))
import lecons  # noqa: E402
from envoyer import DEPART  # noqa: E402


def lecon(x):
    en, fr, contexte, exemples, piege = x
    return {"en": en, "fr": fr, "ctx": contexte, "ex": exemples, "tip": piege}


donnees = {
    "depart": DEPART.isoformat(),
    "matin": [lecon(x) for x in lecons.MATIN],
    "midi": [lecon(x) for x in lecons.MIDI],
    "soir": [{"lieu": l, "lignes": r, "cle": c, "tip": t} for l, r, c, t in lecons.SOIR],
    "mots": [{"regle": r, "expl": e, "paires": p, "tip": t} for r, e, p, t in lecons.MOTS_TRANSPARENTS],
    "get": [lecon(x) for x in lecons.GET],
}
sortie = os.path.join(RACINE, "anglais-a2", "lecons.json")
with open(sortie, "w", encoding="utf-8") as f:
    json.dump(donnees, f, ensure_ascii=False, separators=(",", ":"))
print(f"{sortie} : {sum(len(v) for v in donnees.values() if isinstance(v, list))} leçons")
