"""Envoie la leçon d'anglais du créneau (6 h, 12 h ou 18 h, heure de Paris) par ntfy.

GitHub ne connaît que l'heure UTC : le workflow est programmé deux fois par créneau
(heure d'hiver et heure d'été). Ce script garde seulement le passage qui tombe
réellement à 6 h, 12 h ou 18 h à Paris, d'après l'horaire PRÉVU (github.event.schedule),
pas l'heure réelle : un passage en retard ne crée donc pas de doublon.

Usage :
  python envoyer.py --cron "0 5 * * *"     # passage programmé
  python envoyer.py --creneau soir          # envoi manuel d'un créneau
  python envoyer.py --creneau matin --apercu  # affiche sans envoyer
"""
import argparse
import datetime as dt
import json
import os
import sys
import urllib.request
from zoneinfo import ZoneInfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lecons import GET, MATIN, MIDI, MOTS_TRANSPARENTS, SOIR  # noqa: E402

PARIS = ZoneInfo("Europe/Paris")
APPLI = "https://miknalson.github.io/T-Zik_nano/anglais/"
CRENEAUX = {6: "matin", 12: "midi", 18: "soir"}
DEPART = dt.date(2026, 12, 26)  # premier jour de la rotation : leçon n° 1


def creneau_du_cron(cron, maintenant=None):
    """Créneau prévu par l'expression cron (minute heure * * *), ou None si hors créneau à Paris."""
    minute, heure = (int(x) for x in cron.split()[:2])
    maintenant = maintenant or dt.datetime.now(dt.timezone.utc)
    prevu = maintenant.replace(hour=heure, minute=minute, second=0, microsecond=0)
    # Un passage programmé peut démarrer en retard, jamais en avance : s'il semble « dans le futur »,
    # c'est qu'on a passé minuit UTC entre l'horaire prévu et le démarrage.
    if prevu > maintenant + dt.timedelta(minutes=5):
        prevu -= dt.timedelta(days=1)
    local = prevu.astimezone(PARIS)
    # Les crons sont réglés quelques minutes avant l'heure pile (GitHub démarre souvent en retard).
    local_arrondi = (local + dt.timedelta(minutes=30)).replace(minute=0)
    return CRENEAUX.get(local_arrondi.hour), local.date()


def numero(jour, taille):
    return (jour - DEPART).days % taille


def numero_alterne(jour, taille):
    """Les jours impairs de la rotation : n° de la leçon dans la liste « en plus »."""
    return ((jour - DEPART).days // 2) % taille


def jour_en_plus(jour):
    return (jour - DEPART).days % 2 == 1


def lecon(titre, liste, defi):
    en, fr, contexte, exemples, piege = liste
    corps = [f"🇫🇷 {fr}", "", f"📍 Quand l'utiliser : {contexte}", "", "💬 Exemples :"]
    corps += [f"• {a}\n   → {b}" for a, b in exemples]
    corps += ["", f"⚠️ À savoir : {piege}", "", defi]
    return titre + en, corps


def message(creneau, jour):
    if creneau == "matin" and jour_en_plus(jour):
        regle, explication, paires, piege = MOTS_TRANSPARENTS[numero_alterne(jour, len(MOTS_TRANSPARENTS))]
        titre = f"🔁 Mots transparents : {regle}"
        corps = [explication, ""]
        corps += [f"• {fr} → {en}" for fr, en in paires]
        defi = ("🔎 Défi : repère un autre faux ami aujourd'hui." if "Faux amis" in regle
                else "🔎 Défi : trouve 2 autres mots qui suivent cette règle aujourd'hui.")
        corps += ["", f"⚠️ À savoir : {piege}", "", defi]
    elif creneau == "matin":
        titre, corps = lecon("☀️ Expression du matin : ", MATIN[numero_alterne(jour, len(MATIN))],
                             "🗣️ Dis la 1re phrase 3 fois à voix haute, lentement.")
    elif creneau == "midi" and jour_en_plus(jour):
        titre, corps = lecon("🔑 Les sens de GET : ", GET[numero_alterne(jour, len(GET))],
                             "✍️ Défi : fais une phrase sur TA journée avec ce « get ».")
    elif creneau == "midi":
        titre, corps = lecon("🍽️ Verbe du midi : ", MIDI[numero_alterne(jour, len(MIDI))],
                             "✍️ Défi : écris une phrase sur TA journée avec ce verbe.")
    else:
        lieu, repliques, cle, astuce = SOIR[numero(jour, len(SOIR))]
        titre = f"🌙 Scène du soir : {lieu}"
        corps = ["Lis lentement, une réplique à la fois :", ""]
        corps += [f"{qui} : {phrase}" for qui, phrase in repliques]
        corps += ["", f"🔑 À retenir : {cle}", f"💡 Astuce : {astuce}", "",
                  "🎭 Rejoue la scène à voix haute en faisant les deux rôles."]
    return {"title": titre, "message": "\n".join(corps), "tags": ["gb"], "priority": 3,
            "click": APPLI}


def envoyer(sujet, contenu):
    corps = json.dumps({"topic": sujet, **contenu}).encode("utf-8")
    requete = urllib.request.Request("https://ntfy.sh/", data=corps,
                                     headers={"Content-Type": "application/json"})
    urllib.request.urlopen(requete, timeout=20).read()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--cron", default="")
    p.add_argument("--creneau", choices=["matin", "midi", "soir"])
    p.add_argument("--apercu", action="store_true", help="affiche le message sans l'envoyer")
    a = p.parse_args()

    if a.creneau:
        creneau, jour = a.creneau, dt.datetime.now(PARIS).date()
    elif a.cron:
        creneau, jour = creneau_du_cron(a.cron)
        if not creneau:
            print(f"Passage {a.cron!r} hors créneau à Paris (changement d'heure) : rien à envoyer.")
            return
    else:
        sys.exit("Indique --cron ou --creneau.")

    contenu = message(creneau, jour)
    print(contenu["title"], "\n", contenu["message"], sep="")
    if a.apercu:
        return
    sujet = os.environ.get("NTFY_TOPIC", "").strip()
    if not sujet:
        sys.exit("NTFY_TOPIC n'est pas défini : notification non envoyée.")
    envoyer(sujet, contenu)
    print("Notification envoyée.")


if __name__ == "__main__":
    main()
