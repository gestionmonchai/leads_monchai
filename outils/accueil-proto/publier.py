"""Construit la page autonome après la génération de la navigation du site.

L'entrée publique est accueil-proto.html. Les fichiers que la page charge
partagent un répertoire versionné. Le prototype garde ses propres ancres et
sa mesure locale. Les autres pages suivent le circuit habituel de la vitrine.
"""
import hashlib
import re
import subprocess
from pathlib import Path
from urllib.parse import urlsplit


SOURCE = Path(__file__).resolve().parent
SITE = SOURCE.parents[1]
PAGES = {"accueil-proto.html": "accueil-proto.html",
         "protoaccueil.html": "protoaccueil/index.html"}


def contenu(path):
    if path.suffix in {".js", ".css", ".txt"}:
        return path.read_text(encoding="utf-8").encode("utf-8")
    return path.read_bytes()


def publier():
    subprocess.run(["node", "--test", "tests/moteur.test.cjs"], cwd=SOURCE, check=True)
    fichiers = sorted([*SOURCE.glob("*.js"), *SOURCE.glob("*.css"),
                       *(p for p in (SOURCE / "assets").rglob("*") if p.is_file())])
    ressources = {p.relative_to(SOURCE).as_posix(): contenu(p) for p in fichiers}
    empreinte = hashlib.sha256()
    for nom, donnees in ressources.items():
        empreinte.update(nom.encode("utf-8") + b"\0" + hashlib.sha256(donnees).digest())
    prefixe = f"/assets/accueil-proto/{empreinte.hexdigest()[:12]}/"

    def reference_html(match):
        attribut, adresse = match.groups()
        url = urlsplit(adresse)
        if url.scheme or url.netloc or not url.path or url.path == "/protoaccueil":
            return match.group()
        if url.path not in ressources:
            raise ValueError(f"Ressource locale inconnue : {adresse}")
        return f'{attribut}="{prefixe}{adresse}"'

    for nom, donnees in ressources.items():
        if nom.endswith(".js"):
            # Les photos et captures créées par JS sont résolues depuis le
            # document. Les url() du CSS sont déjà relatives à la feuille.
            texte = donnees.decode("utf-8")
            for guillemet in ('"', "'", chr(96)):
                texte = texte.replace(guillemet + "assets/", guillemet + prefixe + "assets/")
            donnees = texte.encode("utf-8")
        cible = SITE / prefixe.lstrip("/") / nom
        cible.parent.mkdir(parents=True, exist_ok=True)
        cible.write_bytes(donnees)
    for source, destination in PAGES.items():
        html = (SOURCE / source).read_text(encoding="utf-8")
        html = re.sub(r'\b(src|href)="([^"]+)"', reference_html, html)
        cible = SITE / destination
        cible.parent.mkdir(parents=True, exist_ok=True)
        cible.write_bytes(html.encode("utf-8"))
        print(f"{destination} · {len(ressources)} ressources dans {prefixe}")


if __name__ == "__main__":
    publier()
