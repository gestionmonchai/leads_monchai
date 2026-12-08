# Reprise de l’autodiagnostic : organisation, utilité et partage volontaire

## AD-02 : partir du fonctionnement réel du domaine

- Problème utilisateur : la première version ordonne les réponses du meilleur au
  moins bon, restitue des conseils génériques et montre peu le bénéfice concret
  de Mon Chai. Denis demande le 08/12/2026 une expérience plus soignée et utile,
  qui prenne en compte la taille de l'équipe, la saisie et les difficultés vécues.
- Règle métier : huit questions maximum, réponses contextuelles et non notées,
  cas final adapté à la priorité, bilan déterministe et sans identité obligatoire.
  Le partage avec Mon Chai est facultatif, explicitement choisi puis relu dans
  le formulaire de contact existant, avant tout envoi.
- Priorité / risque : P1 pour l'expérience d'acquisition ; éviter les promesses
  non démontrées et toute transmission silencieuse des réponses.

### Préconisation UX/UI

- Point d'entrée : invitation différée et URL `/autodiagnostic.html`, hors des
  parcours sensibles. Aucun changement de l'inscription ni du métier ERP.
- Hiérarchie : promesse concrète et exemple, une question par écran, synthèse du
  fonctionnement déclaré, points d'appui, jusqu'à trois chantiers, mise en situation
  Mon Chai, premières actions et bilan à conserver. Partager reste secondaire.
- États : préparation, réponse vide/invalide, sélection et retour, changements
  d'activité invalidant une priorité devenue hors périmètre, données non concernées,
  absence de difficulté, résultat, configuration invalide/réessayer, désactivation,
  aperçu de partage/annulation, transfert temporaire impossible ou expiré.
- Feedback : progression des réponses validées, sélection sans saut automatique,
  focus sur la question et sur les erreurs, réponses sources dans le bilan,
  retour après modification, confirmation locale et suppression du transfert.
- Données affichées : nombre de personnes déclaré, activités, circuit de saisie,
  supports, rythme et difficultés. Aucun classement sectoriel ni score global ;
  chaque constat et bénéfice est relié aux réponses et aux fonctions vérifiées.
- Responsive : marges réelles de 16–32 px, cartes confortables et grille de bilan
  sur desktop, empilement sur mobile ; invitation sans fond bloquant, fermeture
  toujours visible même en faible hauteur. Photos existantes, relief et respiration.
- Accessibilité : radios/checkboxes/labels natifs, focus, cibles de 44 px, progression
  nommée, dialogue de partage et retour du focus, réduction des animations,
  alternative sans JavaScript. Préfixe `mc-diagnostic-`, sans collision EasyList.
- Cohérence : palette crème/bordeaux/cuivre, Inter et Playfair locales, header et
  footer partagés, photos de la vitrine. Aucun framework ni dépendance ajoutés.
- Confidentialité : calcul en mémoire. Aucun détail de réponse dans les événements.
  Choisir de partager autorise seulement une copie temporaire de texte dans
  `sessionStorage` (transfert valable 15 minutes), transférée une seule fois dans le message
  de contact puis effacée au préremplissage ; expiration contrôlée à la lecture, à la reprise de page et par un minuteur de purge. Envoi uniquement par le bouton du formulaire existant.
  Stockage bloqué : copie manuelle proposée ; lecture du bilan toujours possible.

### Critères d'acceptation UX/UI

1. Deux visiteurs ayant des équipes, circuits et difficultés différents reçoivent
   des synthèses, exemples et priorités différents, avec des réponses sources.
2. Aucun outil, papier ou effectif ne crée seul un problème. Un profil satisfait
   et sans difficulté reçoit des actions de préservation, pas un besoin inventé.
3. Le cas final ne traite que la priorité choisie ; les autres sujets ne sont
   pas présentés comme évalués. Non concerné reste neutre.
4. Les réponses n'apparaissent ni dans une URL ni dans la mesure d'audience.
   Sans action Partager, aucune réponse n'est persistée/transmise. Après choix,
   l'utilisateur relit un texte modifiable ; aucun mail réel envoyé par la recette.
5. Vérifier 320/390/768/1440 px, faible hauteur, clavier, filtres publicitaires,
   stockage bloqué, retour et invalidation des réponses dépendantes ; captures.
6. La durée cible de deux minutes reste à mesurer avec des personnes ; aucune
   économie chiffrée ou durée humaine mesurée n'est inventée.

## Réutilisation vérifiée et périmètre des bénéfices

La vitrine est statique et publiée par GitHub Pages. Le contact utilise déjà
EmailJS, son consentement, son honeypot, son délai et ses limites ; le nouveau
parcours ne les remplace pas et ne soumet rien automatiquement. Message existant
limité à 2 000 caractères : la synthèse de partage restera sous cette limite.

Les pages `vigne-vendanges.html`, `cave-vinification.html`, `stocks-tracabilite.html`,
`ventes-clients.html`, `drm-conformite.html` et
`cout-de-revient-bouteille-vin.html` fournissent les correspondances concrètes.
La comptabilité analytique ne vaut pas un coût complet automatique, la préparation
DRM ne garantit pas la conformité, et aucune interconnexion universelle ou relance
commerciale automatique n'est promise. Les droits et l'organisation des saisies
restent à définir avec l'équipe ; le logiciel ne décide pas qui doit travailler.

Le moteur existant est remplacé par cette restitution contextuelle : pas de
second moteur conservé. Configuration, règles, cas métier et textes restent
séparés de l'interface. Les anciennes règles sont conservées dans Git uniquement.


## Maintenance et qualification

Configuration : `assets/data/autodiagnostic.json`. Les identifiants de réponse
sont validés par le moteur unique `autodiagnostic-engine.js`. Le rendu DOM
utilise du texte, sans interpréter les précisions libres comme du HTML.
Le contact conserve son gestionnaire, ses validations et son honeypot existants.

Exécuter `node --test outils/test-autodiagnostic.cjs`, puis
`python outils/autodiagnostic/recette.py --sortie <dossier-temporaire>`.
La recette utilise Chrome installé, bloque les requêtes externes et remplace
EmailJS par un témoin local : aucun envoi réel. Elle vérifie quatre largeurs,
les filtres publicitaires, la navigation, le compte rendu sur site et le partage.
La qualification générale du site et la recette sont rejouées sur le commit figé.

Livraison limitée à la vitrine statique, sans migration ni base de données.
Base de retour : `e8b34a6b543fe018037a28d74118e77c9391bc70`.
Avant publication : sauvegarde ZIP de cette base vérifiée par CRC, branche
distante inchangée, qualification et recette vertes. Publication atomique Pages.
Retour arrière : commit de rétablissement de l’arbre de cette base, puis Pages,
sans réécriture forcée. Arrêt si un contrôle échoue ou si main a évolué.

Deux unités d’assistant sont préparées sur la référence ERP courante, dans un
commit séparé. Leur intégration et le réentraînement dense restent à effectuer
au gel de la prochaine livraison ERP ; aucun ERP n’est déployé dans ce lot.


## AD-03 : compte rendu sur le site

- Problème utilisateur : Denis demande le 08/12/2026 de retirer le téléchargement
  TXT et de proposer simplement le compte rendu sur le site.
- Règle : le résultat complet se lit directement après les huit réponses.
  Le partage reste facultatif. Aucun fichier généré ni copie textuelle parallèle.
- Priorité : P2 ; correction de la présentation du résultat.

### Préconisation UX/UI

- Point d’entrée : Découvrir mon bilan à la dernière question.
- Hiérarchie : compte rendu personnalisé, fonctionnement, pistes, exemple Mon Chai,
  premiers pas et huit réponses consultables ; partage secondaire.
- États : résultat complet ou sans difficulté, modification puis recalcul ; erreurs
  et reprise du questionnaire inchangées. Aucun état de téléchargement.
- Feedback : focus sur le titre du compte rendu ; accordéon natif des réponses.
- Données : contexte, sources, conseils, bénéfices et limites déjà calculés.
- Responsive : lecture dans les composants existants à 320/390/768/1440 px.
- Accessibilité : titres, focus et accordéon clavier existants conservés.
- Cohérence : réutiliser les sections du bilan ; aucun nouveau composant.

### Critères d’acceptation UX/UI

1. Après huit réponses, le compte rendu complet est lisible sur la page.
2. Aucun bouton ni fichier TXT ; conseils, limites et huit réponses accessibles.
3. Modification, profil sans difficulté, stockage bloqué et partage fonctionnent.
4. Recette aux quatre largeurs et qualification sur le commit figé.

Base de cette correction et retour arrière :
`b410b6c8ccfcb4b9c2c8aaa4d4b83fa3de7b6127` ; aucune migration.
