'use strict';
(() => {
  const M = globalThis.MonChai;
  const edition = (title, accent, subtitle, action, target, photo, close, question, answer) =>
    ({title, accent, subtitle, action, target, photo, close, question, answer});
  M.editions = {
    generale: edition('Un seul logiciel pour gérer votre', 'domaine viticole.',
      'De la vigne à la vente, découvrez ce que Mon Chai peut simplifier dans votre quotidien.', 'Choisir mes priorités', 'priorites', 0, 'Et si l’on parcourait votre domaine ensemble ?',
      'Que couvre Mon Chai au quotidien ?', 'Le parcellaire, la cave, les stocks et les ventes se suivent dans le même logiciel. Vous pouvez commencer par le métier qui vous occupe aujourd’hui.'),
    drm: edition('Préparez votre DRM au fil de', 'vos opérations.', 'Centralisez vos mouvements de cave, vos stocks et vos ventes pour simplifier vos déclarations.', 'Découvrir la gestion de la DRM', 'drm', 3, 'Parcourons un mois de mouvements ensemble.',
      'Que puis-je relire avant ma DRM ?', 'Consultez les mouvements du registre, rapprochez-les des stocks puis contrôlez les soldes du brouillon de la période.'),
    vente: edition('Du premier devis à la dernière', 'bouteille livrée.', 'Retrouvez vos clients, vos commandes, vos factures et vos stocks dans un seul environnement.', 'Découvrir la gestion commerciale', 'facturation', 0, 'Parcourons une vente de votre domaine.',
      'Comment retrouver les pièces d’une vente ?', 'Depuis le dossier commercial, vous pouvez suivre le devis, la commande et la facture, avec le client et les produits concernés.'),
    cave: edition('Gardez le fil', 'de chaque cuvée.', 'Retrouvez vos opérations de vinification, vos analyses et l’historique de vos lots.', 'Explorer la cuverie', 'cuverie', 2, 'Faites le tour de votre chai avec nous.',
      'Comment retrouver l’histoire d’une cuvée ?', 'Le plan de cave, la fiche du contenant et les opérations sur les lots vous permettent de remonter le parcours du vin.'),
    migration: edition('Changez de logiciel en conservant', 'vos données.', 'Découvrez comment organiser la reprise de vos informations et votre prise en main de Mon Chai.', 'Comprendre la migration', 'reprise', 3, 'Échangeons sur les fichiers de votre domaine.',
      'Par quel fichier commencer la reprise ?', 'Un premier fichier clients, parcelles ou catalogue permet de vérifier ses colonnes avec l’équipe et de contrôler ensemble le résultat importé.'),
    economie: edition('Combien vous coûte réellement', 'une bouteille ?', 'Rapprochez vos données de production et vos données commerciales pour mieux comprendre votre activité.', 'Découvrir les coûts de revient', 'couts', 3, 'Examinons le coût d’une de vos cuvées.',
      'Puis-je raisonner à l’échelle de la bouteille ?', 'Le calcul rapproche les postes de charges affectés à la cuvée et la quantité produite. Le détail des postes aide à interpréter le résultat.'),
    vigne: edition('Du premier rang au dernier,', 'suivez vos parcelles.', 'Retrouvez vos cépages, vos surfaces et le journal des interventions parcelle par parcelle.', 'Explorer le parcellaire', 'parcellaire', 1, 'Parcourons votre carnet de vigne.',
      'Où retrouver les travaux d’une parcelle ?', 'Sa fiche regroupe ses caractéristiques et les interventions enregistrées. Le registre phytosanitaire complète la lecture des passages.'),
    vendanges: edition('Suivez votre récolte,', 'de la vigne à la cuve.', 'Reliez les parcelles d’origine, les apports et les contenants à la réception des raisins.', 'Suivre une réception', 'vendanges', 1, 'Préparons une réception de vendange.',
      'Comment suivre la destination d’un apport ?', 'La réception relie l’origine du raisin au contenant qui le reçoit. Vous retrouvez ensuite le lot en cuverie.'),
    stocks: edition('Retrouvez le disponible de', 'chaque cuvée.', 'Consultez vos lots, les emplacements et les réservations pour préparer vos prochaines livraisons.', 'Explorer les stocks', 'stocks', 2, 'Retrouvons ensemble une cuvée en stock.',
      'Comment lire le disponible d’un lot ?', 'Le stock présent et les quantités déjà affectées aux commandes se lisent ensemble pour savoir ce qui reste à proposer.'),
    ensemble: edition('Tout votre domaine dans', 'un même carnet.', 'Parcelles, lots et ventes se répondent. Commencez par un dossier et retrouvez les informations qui lui sont liées.', 'Parcourir le tableau de bord', 'tableaux', 1, 'Traçons ensemble votre parcours dans Mon Chai.',
      'Peut-on démarrer avec un seul métier ?', 'Oui. Vous pouvez commencer par les parcelles ou la cave, puis parcourir les autres métiers du domaine au rythme de votre prise en main.'),
    prix: edition('Un abonnement pour', 'tout le domaine.', '59 € HT par mois ou 590 € HT par an, pour deux utilisateurs inclus. Découvrez les conditions et les 30 jours d’essai.', 'Comparer les tarifs', 'tarifs', 3, 'Envie d’essayer sur votre domaine ?',
      'Que comprend l’abonnement ?', 'Toutes les fonctionnalités, les mises à jour et l’assistance sont incluses. Le tarif couvre jusqu’à deux utilisateurs.'),
    terrain: edition('Du pied de vigne', 'au pied de cuve.', 'Préparez vos opérations avec Mon Chai Notes sur Android. Dictez, relisez la fiche, puis validez son envoi.', 'Découvrir la saisie mobile', 'mobile', 1, 'Voyons comment saisir une opération sur le terrain.',
      'Comment se passe une saisie vocale ?', 'Mon Chai Notes prépare une fiche à partir de la voix ou du clavier. Vous vérifiez les champs avant de l’envoyer vers votre compte.'),
    stockDrm: edition('Des mouvements de stock', 'jusqu’à votre DRM.', 'Reliez les sorties de vin aux soldes du mois. Retrouvez le registre et le brouillon de déclaration dans le même parcours.', 'Suivre un mouvement jusqu’à la DRM', 'drm', 3, 'Suivons ensemble un mouvement jusqu’à la DRM.',
      'Comment rapprocher une sortie de la DRM ?', 'Partez de la sortie du lot dans le registre. Relisez ensuite le total de la catégorie correspondante dans le brouillon du mois.'),
    chaiMobile: edition('Votre carnet de cave,', 'au pied de la cuve.', 'Dictez un transfert avec Mon Chai Notes sur Android, puis vérifiez les contenants et le volume avant validation.', 'Parcourir une saisie vocale', 'mobile', 2, 'Essayons une saisie de cave sur téléphone.',
      'Puis-je relire une opération dictée ?', 'Oui. La fiche de transfert présente les cuves et le volume. La relecture précède l’envoi à votre compte.'),
    venteMigration: edition('Reprenez vos clients,', 'retrouvez vos ventes.', 'Préparez votre fichier clients et votre catalogue de cuvées pour démarrer la gestion commerciale dans Mon Chai.', 'Explorer la reprise commerciale', 'reprise', 0, 'Faisons le point sur vos données commerciales.',
      'Quels fichiers préparer pour le caveau ?', 'Le fichier clients et le catalogue des produits constituent un premier périmètre à reprendre et à vérifier ensemble.'),
    tableurs: edition('Vos carnets et tableurs,', 'enfin réunis.', 'Retrouvez les dossiers du domaine dans un même logiciel et préparez la reprise de vos fichiers existants.', 'Explorer la vue du domaine', 'tableaux', 3, 'Partons de l’un de vos tableurs.',
      'Comment commencer avec mes tableurs ?', 'Repérez un jeu homogène de données, par exemple les clients ou les parcelles. L’équipe peut vous aider à vérifier ses colonnes avant import.'),
    marge: edition('Du coût d’une cuvée', 'au prix d’une bouteille.', 'Lisez les postes de production et de conditionnement, puis retrouvez les indicateurs du domaine.', 'Décomposer le coût d’une cuvée', 'couts', 3, 'Prenons une bouteille de votre domaine comme exemple.',
      'Quels postes observer en premier ?', 'Le détail des charges de production et de conditionnement donne un premier repère. Le tableau de bord permet de replacer la cuvée dans son contexte.')
  };
  M.themes = {parcellaire: 'vigne', phyto: 'vigne', vendanges: 'vendanges', cuverie: 'cave', tracabilite: 'cave', registre: 'drm', conditionnement: 'stocks', stocks: 'stocks', drm: 'drm', facturation: 'vente', electronique: 'vente', clients: 'vente', comptabilite: 'vente', couts: 'economie', tableaux: 'ensemble', assistant: 'ensemble', mobile: 'terrain', reprise: 'migration', accompagnement: 'ensemble', tarifs: 'prix'};
  M.combinations = [
    {answers: ['drm', 'stocks'], edition: 'stockDrm', focus: 'drm', example: 'Suivez la sortie de 6 hL au registre, puis retrouvez son effet sur le solde de clôture du mois.'},
    {answers: ['cave', 'mobilite'], edition: 'chaiMobile', focus: 'cuverie', example: 'Au pied de la cuve 04, dictez le transfert de 5 hL vers la 07 puis relisez la fiche sur le téléphone.'},
    {answers: ['facturation', 'migration'], edition: 'venteMigration', focus: 'reprise', example: 'Reprenez la fiche du caviste Les Terrasses et rapprochez la cuvée du Clos de votre ancien catalogue.'},
    {answers: ['couts', 'visibilite'], edition: 'marge', focus: 'couts', example: 'Sur la bouteille du Clos, isolez les 0,85 € de conditionnement, puis relisez le coût unitaire total.'},
    {answers: ['excel', 'ressaisie'], edition: 'tableurs', focus: 'tableaux', example: 'Rapprochez le fichier des commandes et celui des disponibilités avant de préparer les cartons du Clos.'}
  ];
})();
