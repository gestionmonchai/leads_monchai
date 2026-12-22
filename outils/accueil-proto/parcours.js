'use strict';
(() => {
  const M = globalThis.MonChai ??= {};
  const option = (id, label, short, icon, description = '') => ({id, label, short, icon, description});
  M.questions = [
    {
      id: 'besoins', title: 'Qu’est-ce qui vous amène aujourd’hui ?', hint: 'Choisissez les sujets qui comptent pour votre domaine.', multiple: true, options: [
        option('parcelles', 'Suivre mes parcelles et mes interventions', 'Vigne & parcelles', 'vigne', 'Parcelles, interventions et carnet de vigne.'),
        option('cave', 'Simplifier mon travail en cave', 'Travail en cave', 'cave', 'Cuverie, vinification et suivi des lots.'),
        option('stocks', 'Maîtriser mes stocks', 'Suivi des stocks', 'stocks', 'Bouteilles, vrac et inventaires.'),
        option('facturation', 'Gérer mes ventes et ma facturation', 'Ventes & factures', 'ventes', 'Devis, commandes et facturation.'),
        option('vendanges', 'Gérer mes vendanges', 'Vendanges', 'raisin', 'Apports, pesées et réception des raisins.'),
        option('drm', 'Simplifier mes déclarations douanières', 'DRM & douanes', 'registre', 'Mouvements de cave et déclarations.'),
        option('couts', 'Connaître mes coûts de revient', 'Coûts de revient', 'couts', 'Charges, cuvées et coût par bouteille.'),
        option('migration', 'Remplacer mon logiciel actuel', 'Changer de logiciel', 'migration', 'Fichiers à reprendre et prise en main.'),
        option('centraliser', 'Centraliser toute mon exploitation', 'Tout le domaine', 'domaine', 'Relier la vigne, la cave et les ventes.'),
        option('decouvrir', 'Je souhaite simplement découvrir Mon Chai', 'Découvrir Mon Chai', 'carte', 'Parcourir librement la carte du logiciel.')
      ]
    },
    {
      id: 'outils', title: 'Comment travaillez-vous actuellement ?', hint: 'Choisissez ce qui décrit le mieux votre organisation.', options: [
        option('papier', 'Principalement sur papier', 'Papier', 'registre'), option('excel', 'Avec Excel ou des tableurs', 'Excel ou tableurs', 'tableau'),
        option('plusieurs', 'Avec plusieurs logiciels différents', 'Plusieurs logiciels', 'domaine'), option('specialise', 'Avec un logiciel viticole spécialisé', 'Logiciel viticole', 'cave'),
        option('demarrage', 'Je démarre mon activité', 'Démarrage', 'vigne')]
    },
    {
      id: 'difficultes', title: 'Quelle est votre principale difficulté ?', hint: 'Plusieurs réponses sont possibles.', multiple: true, options: [
        option('temps', 'Je passe trop de temps sur l’administratif', 'Temps administratif', 'registre'), option('ressaisie', 'Je dois saisir plusieurs fois les mêmes informations', 'Doubles saisies', 'migration'),
        option('erreurs', 'J’ai peur de faire des erreurs', 'Risque d’erreur', 'controle'), option('visibilite', 'Je manque de visibilité sur mon activité', 'Visibilité', 'tableau'),
        option('budget', 'Mes logiciels me coûtent trop cher', 'Budget', 'couts'), option('complexite', 'Mes outils sont trop complexes', 'Simplicité', 'carte'),
        option('mobilite', 'Je souhaite travailler directement depuis le terrain', 'Mobilité', 'mobile')]
    },
    {
      id: 'surface', title: 'Quelle est la taille de votre exploitation ?', hint: 'Ce repère permet de nuancer les exemples.', options: [
        option('moins5', 'Moins de 5 hectares', 'Moins de 5 ha', 'vigne'), option('de5a10', 'De 5 à 10 hectares', '5 à 10 ha', 'vigne'),
        option('de10a20', 'De 10 à 20 hectares', '10 à 20 ha', 'vigne'), option('de20a50', 'De 20 à 50 hectares', '20 à 50 ha', 'vigne'),
        option('plus50', 'Plus de 50 hectares', 'Plus de 50 ha', 'vigne'), option('installation', 'Je suis en cours d’installation', 'En installation', 'domaine')]
    },
    {
      id: 'objectif', title: 'Que souhaitez-vous faire aujourd’hui ?', hint: 'Nous adapterons la suite de votre visite.', options: [
        option('comprendre', 'Comprendre le fonctionnement du logiciel', 'Comprendre le logiciel', 'carte'), option('verifier', 'Vérifier une fonctionnalité précise', 'Vérifier une fonction', 'controle'),
        option('tarifs', 'Comparer les tarifs', 'Comparer les tarifs', 'couts'), option('changer', 'Évaluer un changement de logiciel', 'Évaluer un changement', 'migration'),
        option('essai', 'Tester gratuitement', 'Essai gratuit', 'carte'), option('conseil', 'Échanger avec un conseiller', 'Échanger avec l’équipe', 'equipe')]
    }
  ];
  M.profiles = [
    {id: 'drm-excel', label: 'Petit domaine sur Excel · DRM', answers: {besoins: ['drm'], outils: ['excel'], difficultes: ['erreurs'], surface: ['moins5'], objectif: ['verifier']}},
    {id: 'changement', label: 'Logiciel spécialisé devenu trop cher', answers: {besoins: ['migration'], outils: ['specialise'], difficultes: ['budget'], objectif: ['changer']}},
    {id: 'chai-mobile', label: 'Maître de chai sur le terrain', answers: {besoins: ['cave'], difficultes: ['mobilite'], objectif: ['verifier']}},
    {id: 'installation', label: 'Installation · tout le domaine', answers: {besoins: ['centraliser'], outils: ['demarrage'], surface: ['installation'], objectif: ['comprendre']}},
    {id: 'commercial', label: 'Domaine tourné vers les ventes', answers: {besoins: ['facturation'], difficultes: ['temps'], objectif: ['verifier']}},
    {id: 'economique', label: 'Coût de revient des cuvées', answers: {besoins: ['couts'], difficultes: ['visibilite'], objectif: ['comprendre']}},
    {id: 'prix', label: 'Visite consacrée aux tarifs', answers: {objectif: ['tarifs']}}
  ];
  M.weights = {
    parcelles: {parcellaire: 100, phyto: 73, vendanges: 39, mobile: 32}, cave: {cuverie: 100, tracabilite: 72, registre: 65, mobile: 30, conditionnement: 28},
    stocks: {stocks: 100, conditionnement: 68, tracabilite: 54, drm: 38}, facturation: {facturation: 100, electronique: 85, clients: 70, stocks: 55, comptabilite: 45},
    vendanges: {vendanges: 100, cuverie: 63, parcellaire: 55, tracabilite: 45}, drm: {drm: 100, registre: 80, stocks: 65, tracabilite: 50, cuverie: 30, assistant: 15},
    couts: {couts: 100, tableaux: 70, stocks: 43, comptabilite: 33}, migration: {reprise: 100, accompagnement: 90, tarifs: 70, tableaux: 45},
    centraliser: {tableaux: 100, parcellaire: 62, cuverie: 58, stocks: 53, facturation: 48}, decouvrir: {parcellaire: 2, cuverie: 2, facturation: 2},
    papier: {mobile: 15, accompagnement: 14, parcellaire: 7}, excel: {reprise: 14, tableaux: 12, stocks: 8}, plusieurs: {tableaux: 17, reprise: 14, stocks: 8},
    specialise: {reprise: 16, accompagnement: 10, tarifs: 7}, demarrage: {accompagnement: 16, tableaux: 9, parcellaire: 7},
    temps: {assistant: 35, drm: 24, facturation: 16}, ressaisie: {tableaux: 36, mobile: 32, reprise: 22}, erreurs: {registre: 32, tracabilite: 28, drm: 18},
    visibilite: {tableaux: 42, couts: 20, stocks: 18}, budget: {tarifs: 52, couts: 15}, complexite: {accompagnement: 40, assistant: 35},
    mobilite: {mobile: 100, cuverie: 38, parcellaire: 35},
    moins5: {mobile: 3, tarifs: 2}, de5a10: {parcellaire: 3, stocks: 2}, de10a20: {cuverie: 3, stocks: 2}, de20a50: {tableaux: 4, parcellaire: 3},
    plus50: {tracabilite: 4, tableaux: 3}, installation: {accompagnement: 5, parcellaire: 3},
    comprendre: {tableaux: 15, accompagnement: 12}, verifier: {assistant: 14}, tarifs: {tarifs: 160}, changer: {reprise: 70, accompagnement: 35},
    essai: {accompagnement: 20, mobile: 7}, conseil: {accompagnement: 42, reprise: 7}
  };
  M.primary = {parcelles: 'parcellaire', cave: 'cuverie', stocks: 'stocks', facturation: 'facturation', vendanges: 'vendanges', drm: 'drm', couts: 'couts', migration: 'reprise', centraliser: 'tableaux'};
  M.synergies = [
    {id: 'douane-stock', keys: ['drm', 'stocks'], label: 'DRM et mouvements de stock', scores: {drm: 85, stocks: 45, registre: 30}},
    {id: 'chai-terrain', keys: ['cave', 'mobilite'], label: 'Opérations de cave sur le terrain', scores: {mobile: 68, cuverie: 30, registre: 15}},
    {id: 'vente-reprise', keys: ['facturation', 'migration'], label: 'Reprise du fichier commercial', scores: {reprise: 52, clients: 48, facturation: 32}},
    {id: 'tableur-ressaisie', keys: ['excel', 'ressaisie'], label: 'Centralisation des tableurs', scores: {tableaux: 46, reprise: 24, stocks: 15}},
    {id: 'cout-indicateurs', keys: ['couts', 'visibilite'], label: 'Indicateurs de coût de revient', scores: {couts: 42, tableaux: 40}}
  ];
})();
