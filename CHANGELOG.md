# Historique des versions

## bizave-tcg.v1.6.4 — 30 novembre 2026

- Neige du 1er au 31 décembre et feux d’artifice du 1er au 3 janvier inclus, en heure locale. Les effets respectent le réglage de réduction des animations.

### Optimisations du 1er décembre 2026

- Vignettes WebP 450 × 600 dans la Collection, les collections partagées, les récapitulatifs et l’Atelier. Les 474 vignettes pèsent 75,6 % de moins que les illustrations pleine résolution.
- Lecture des cartes séparée de l’état du joueur, recherche et filtres précalculés, observateurs mutualisés et pastilles holo en pause hors écran ou sous la visionneuse.
- Neige animée en CSS. Le moteur saisonnier utilise le canvas pour les feux d’artifice.

## bizave-tcg.v1.6.3 — 28 novembre 2026

- Annonce **13** avec un code cadeau pour un booster Legenda Completa.
- Renouvellement des boutiques à minuit local et fermeture des ventes deux minutes avant. Bonus de 20 à 90 fragments par jour et de 200 à 900 par semaine.
- Options et collections d’amis dans IndexedDB. Barre de navigation compacte au défilement sur mobile et achats répétés pendant l’animation « Ajouté ».

## Annonce 12 — Hunger Games, 17 novembre 2026

Lots du jour pendant l’événement : **34,65 % Memory Frame, 34,65 % Anima Isekai, 8 % rarity only, 2 % epico stellari, 0,4 % legenda completa et 20,3 % Hunger Games**. Catégories 693/104/203, événement exclusivement Hunger Games. Quantités et remises conservées. Taux habituels archivés dans `docs/taux-boutique-par-defaut.md`.

- Version applicative **1.6.2** conservée ; compteur d’annonce **12**.
- Booster Hunger Games visible en boutique à 30 fragments : une carte parmi six modèles permanents, disponibles dans les six variantes habituelles. Séparateur avec point centré et date du 30 novembre à 00 h. Nouvel An reste désactivé.
- Note exacte fournie pour l’événement, sans en-tête, avec deux retours à la ligne avant le code `9WVA-5G7Q-H3UG-PCHA`.
- Cadeau : un Hunger Games par sauvegarde, expiration le **30 novembre 2026 à 00 h, heure de Paris**. Réception et confirmation étendues aux boosters événement. Aucun changement du schéma Dexie 13.

## bizave-tcg.v1.6.2 — 15 novembre 2026

- Mise à jour fantôme : version applicative **1.6.2**, compteur d’annonce **11** et note inchangés.
- Comparaison des collections amies par variantes exactes : Toutes les cartes → En commun → Manquantes chez moi. Bouton à gauche des favoris, sans infobulle, combiné avec recherche, filtres, favoris, tri et piles ; chaque ouverture repart sur Toutes les cartes.
- Flèche de retour en haut à côté de la croix dans la collection amie, visible du début du défilement jusqu’au retour au sommet. Position de la croix conservée, y compris en mode gaucher.
- Second clic sur **Atelier** ou **Amis** : même retour en haut que **Collection**, sur mobile et ordinateur, avec respect du mouvement réduit.
- Mémoire invalide : bouton Oublier conservé dans la même rangée et avec le même style, Voir la collection désactivé, erreur à la place du bloc pointillé. Suppression du message « Collection mémorisée sur cet appareil. » après réception ou remplacement.
- Aucun changement du schéma Dexie **13** ni réinitialisation de partie.

[Note de version](docs/releases/bizave-tcg.v1.6.2.md) · [Partage de collection](docs/partage-collection.md) · [Validation](VALIDATION.md)

## bizave-tcg.v1.6.1 — 14 novembre 2026

- Mise à jour silencieuse : version applicative 1.6.1, compteur d’annonce 11 et note inchangés.
- Encodage extérieur Base62 commun aux codes amis `FR3.`, cartes `TR3.`, fragments `TF2.` et collections `CL2.` ; clés, signatures, identités et contacts enregistrés conservés. Les anciens codes ne sont plus reçus.
- Tous les fichiers de cartes, fragments, collections et sauvegardes utilisent `.btcg` et `application/octet-stream` ; correction du suffixe `.btcg.json` des collections.
- Un second clic sur **Collection**, depuis cette page, remonte en haut sans réinitialiser les filtres ni ajouter d’entrée à l’historique. Menus mobile et bureau, mouvement réduit respecté.
- Aucun changement du schéma Dexie 13 et aucune réinitialisation de partie.

[Note de version](docs/releases/bizave-tcg.v1.6.1.md) · [Format Base62](docs/codes-base62.md) · [Validation](VALIDATION.md)

## bizave-tcg.v1.6.0 — 14 novembre 2026

- Fiches amis en plein écran, partage et réception d’une collection depuis la fiche du contact.
- Instantané signé CL1. ou fichier .btcg ; mode binaire automatiquement choisi selon la taille. Consultation sans mutation de l’inventaire.
- Collection en mémoire facultative, désactivée par défaut : un code par ami dans localStorage. Aucun changement du schéma Dexie 13 et aucune réinitialisation.
- Affichage des collections amies indépendant, mémorisé pour tous les contacts ; mêmes composants de grille, règles de piles, tri et carrousel que la collection personnelle. Aucune date ou identité d’exemplaire inventée.
- Filtres Événement et Promotionnel. Boutique : points blancs pour les variantes possédées, dorés pour les manquantes, un point pour une offre seule.
- Méthode d’envoi commune aux cartes, fragments et collections ; téléchargement manuel, confirmations harmonisées et croix alignées.
- Compteur d’annonce 11. Note affichée :

```text
ajouts des fiches amis, vous aurez désormais la possibilité de partager votre collection à vos amis via un code ou un fichier .btcg
```

[Partage de collection](docs/partage-collection.md) · [Validation](VALIDATION.md)


## bizave-tcg.v1.5.2 — 14 novembre 2026

- 77 nouvelles cartes illustrées Anima Isekai : 220 modèles. Catalogue permanent de 454 modèles ; anciens numéros et illustrations conservés.
- Accès rapide Boutique dans le menu sur la page Boosters, puis retour au lien Boosters sur les autres pages, sur mobile et PC.
- Préparation de Hunger Games et Nouvel An : six cartes permanentes chacun, boosters à 30 fragments et une carte, modèle et animation de Noël. Événements désactivés, cartes exclues des boosters et vitrines courants.
- Taux des événements : commune 90 %, légendaire 10 %, finitions et illustrations habituelles. Noël conserve ses cartes temporaires.
- Déclaration HTML des thèmes clair et sombre via `color-scheme`. Landing et documentation actualisées.
- Version **1.5.2**, annonce **10**, note fournie et code de deux Anima Isekai.

[Note de version 1.5.2](docs/releases/bizave-tcg.v1.5.2.md).

## bizave-tcg.v1.5.1 — 12 novembre 2026

- Trois rubriques : Aujourd’hui, Cette semaine et Permanents, selon la maquette fournie.
- Lot journalier personnel de 5 à 10 boosters identiques, remise de 5 à 20 %, et 0 à 3 cartes aux taux standards.
- Legenda completa, exclusif au quotidien : 1 600 fragments avant remise, cinq légendaires garanties.
- Renouvellement à minuit Europe/Paris, stock quotidien séparé et reprise des ouvertures engagées.
- Migration Dexie 13 sans remise à zéro des parties 1.5.0 ; import/export compatibles. Archive du code précédent dans `archive/boutique-2026-11-12`.

- 30 nouvelles cartes Memory Frame (220 modèles), 365 modèles dans le catalogue, anciens modèles et illustrations conservés.
- Bonus en carrousel avec stock cadeaux, gain temporaire sur le bouton et taux de drop en plein écran.
- Version 1.5.1, compteur d’annonce 9 et landing actualisée.

[Note de version 1.5.1](docs/releases/bizave-tcg.v1.5.1.md).

## bizave-tcg.v1.5.0 — 11 novembre 2026

- Passage de la bêta à une nouvelle partie après confirmation, avec le code de compensation PR-001 affiché avant la réinitialisation.
- Sachets en relief et boîte acrylique de Merry Xmas, faces animées à plat en boutique. Merry Xmas coûte 30 fragments.
- Nouvelle illustration de Bizave TCG bêta. Les codes PR-001 et PR-002 donnent chacun une carte Classique, finition Alternative.
- Nettoyage du code et des styles, compteurs isolés et observation des mises à jour activée à la demande.
- Version 1.5.0 sur le jeu et la landing. Compteur de mise à jour 8.

## bizave-tcg.v1.4.5 — 8 novembre 2026

- 22 nouvelles cartes dans Memory Frame (190 cartes) et promo Bizave TCG bêta (PR-001) disponible en six variantes par code cadeau.
- Le reroll de la boutique renouvelle le stock de lucky boost. Les exemplaires déjà achetés gardent leur pool et s’ouvrent dans l’ordre d’achat.
- Codes cadeaux pour ajouter des rerolls gratuits ou des cartes fragments mystère. Notification 8 avec un code donnant deux rerolls gratuits.

[Note de version 1.4.5](docs/releases/bizave-tcg.v1.4.5.md)

## Ajout de cartes — 5 novembre 2026 (version 1.4.2 inchangée)

- Memory Frame : Claude BIZAVE et ChatGPT BIZAVE (légendaires), Salvatore et le buisson (épique), La crotte du buisson (rare), Matthieu correspondant (peu commune), avec les images et descriptions du carnet.
- Numéros 305 à 309 ajoutés en fin d’ordre ; catalogue de 309 cartes, Memory Frame 166, epico stellari 55, rarity only 53.
- Version 1.4.2, notification 6 et note existante conservées.

## bizave-tcg.v1.4.2 — 4 novembre 2026

- Vue plein écran des fragments reçus, carte inclinable, arrivée animée et nouveau solde animé.
- Boutique et Terminé / Mes fragments selon la page d’origine.
- Fermeture à droite par défaut ; option Droitier / Gaucher locale et actions supérieures de l’aperçu placées à l’opposé de la croix.
- Alignement des chiffres du solde et mise à jour de la documentation courante.
- Notification 6 et note existante conservées.

Note : [Version 1.4.2](docs/releases/bizave-tcg.v1.4.2.md).

## bizave-tcg.v1.4.1 — 3 novembre 2026

- Page Fragments depuis le compteur : envoi signé TF1, montant précis, confirmation par clic et réception commune avec Amis.
- Amis sans onglets : codes de cartes envoyés, fiches de contact limitées au renommage et au retrait.
- Sélecteur d’amis partagé avec le don de carte, confirmations de copie dans les boutons et conservation locale des codes pendant 24 h.
- Schéma Dexie 10 et sauvegardes compatibles avec les envois de fragments et les anciens envois de cartes.

Note : [Version 1.4.1](docs/releases/bizave-tcg.v1.4.1.md).

## bizave-tcg.v1.4.0 — 2 novembre 2026

- Partage : attendre le décodage des images avant le dessin Canvas pour éviter une illustration absente au premier export à froid, en pile comme sur une carte seule.
- Aperçu : skeleton neutre animé pendant le chargement, puis fondu sans changement de dimensions. Les cartes chargées restent visibles lors des swipes et des retours. Navigation mobile plus opaque (94 %) et flou réduit à 8 px.
- Titres des Classiques : centrage vertical corrigé dans les exports Carte/Story des trois finitions ; dorure rendue dans un calque limité au bandeau, second titre masqué retiré du composant.
- Story exporté en PNG avec les mêmes halos et le thème actif, actualisé aussi en mode système. Réserve des boosters regroupée dans le compteur ; invitation à toucher retirée. Faces et légendes de Collection alignées, fragments toujours à droite.
- Ajustements : halos de rareté diffus et décentrés sur le fond du thème dans D et les révélations ; orbes corrigés en mode sombre ; options en rubriques dépliantes avec en-tête option TCG et ID joueur.
- Eli veilleuse de nuit et Nana Office Lady : deux rares illustrées ajoutées à Memory Frame (161 modèles), catalogue total 304, rarity only 52. IDs et numéros existants conservés.
- Aperçu D : pile et détail fusionnés, carrousel natif responsive, points de finition, favoris, dons et feuille de recyclage.
- Partage Canvas prégénéré, Story ou carte transparente, feuille native et téléchargement de secours.
- Options 4/2 actions et format de partage ; navigation flottante, ouverture et récapitulatif harmonisés. Libellé Donner retenu par le propriétaire.
- Version 1.4.0, notification 5 et nouveau code cadeau donnant un paquet Memory Frame. Publication Firebase Hosting.

## bizave-tcg.v1.3.2 — 1er novembre 2026

- Thomas BIZAVE ajouté à Memory Frame (159 cartes) ; 84 cartes ajoutées à Anima Isekai (143 cartes).
- Arashi Shinichi renommé Matthieu Izumi avec ID et numéro conservés.
- 85 nouvelles illustrations WebP ; Thomas Sōryūin et Nana Boyd (Dumbbell), absents du ZIP, ont été fournis séparément.
- Catalogue de 302 modèles, tous illustrés. epico stellari contient désormais 52 modèles ; rarity only, 50. Les numéros, illustrations, raretés et descriptions des cartes existantes sont conservés.
- Inversion des mentions A1 et A2 sur Dorian motard et Thomas motard ; titre du sachet rarity only sur deux lignes.
- Typographie des cartes : Fraunces 700 et 500 italique, Barlow Condensed 500, polices locales.
- Piles conservées pendant l’aperçu : retour sans reconstruction des images, défilement restauré et libération à la fermeture directe.
- Détection automatique des publications et actualisation protégée au retour dans l’onglet ; cache des pages et manifeste adapté.
- Cinq cadeaux donnant chacun les quatre boosters, crédités atomiquement. Notification 4 avec la note du propriétaire et un code annoncé.
- Essais de partage de carte abandonnés : aucun bouton, exporteur ou dépendance conservé.

Note de publication : [bizave-tcg.v1.3.2](docs/releases/bizave-tcg.v1.3.2.md).

## bizave-tcg.v1.3.1 — 31 octobre 2026

- Nouvelle illustration de Soirée film #3 et retrait des scores des deux cartes Bizarre Aventure.
- Illustrations fixes à 100 %, inclinaison et reflets conservés. Full Art : titre compact en bas, pictogrammes remontés, encarts clairs à 65 %, flou à 2 px, liserés à 2 px et typographie des Classiques.
- Options compactes avec sélecteur personnalisé ; couverture des piles au choix, mémorisée localement.
- Retrait d’un favori : aperçu conservé, filtre actualisé à la fermeture et suppression de la réouverture involontaire.
- Dix cadeaux combinant chacun deux boosters Memory Frame et 100 fragments. Mise à jour 3 et note fournie par le propriétaire.
- Laboratoire `/test` conservé uniquement en local, exclu de Git et de Firebase.

Note de publication : [bizave-tcg.v1.3.1](docs/releases/bizave-tcg.v1.3.1.md).

## bizave-tcg.v1.3.0 — 29 octobre 2026

- Recharge du stock gratuit portée à un booster toutes les 15 minutes ; cadrage des illustrations aligné en haut via le paramètre existant, en Classique et Full Art.
- Dix nouveaux codes cadeaux donnant chacun deux boosters epico stellari ; seuls leurs empreintes et récompenses sont publiés.
- Anima Isekai accessible au stock gratuit commun ; ajout de quatre cartes Chainsaw Man et de 40 illustrations WebP, pour 59 cartes illustrées dans le booster et 185 modèles au total.
- epico stellari en boutique à 700 fragments : cinq cartes, 91 % épiques et 9 % légendaires, pool dynamique de 42 modèles actuels. Trois profils de taux configurables par booster ; panneaux adaptés au paquet sélectionné, sans changer les taux par défaut.
- Favoris par variante dans Collection ; filtre étoile, transfert de sauvegarde et suppression du favori à la perte du dernier exemplaire. Favoris protégés dans l’Atelier.
- Atelier : trois filtres partagés avec Collection, choix Classique / Full Art et mode Toutes vos cartes pour recycler en lot les dernières copies non favorites.
- Réception : vue détaillée de la carte et confirmation de réussite. Libellé Mate et compteurs de boosters harmonisés.
- Page dédiée de mise à jour, vérifiée uniquement au chargement, confirmation dans localStorage.updated et interrupteur de test dans les options de développement.
- Stockage allégé : suppression des ouvertures terminées et du journal détaillé des recyclages ; les nouveaux tirages jamais échangés sont entièrement supprimés au recyclage. Les cartes ayant circulé gardent seulement leur identifiant bloqué.
- Issue #1 : base canonique unique bizave-tcg, migration vérifiée depuis bizave-tcg-v2, table version et patch temporaire isolé. Schéma 9, imports des schémas 5 à 8 conservés.
- Suppression de roadmap.md et documentation actualisée.

Note de publication : [bizave-tcg.v1.3.0](docs/releases/bizave-tcg.v1.3.0.md). Les sections suivantes sont historiques.

## Ajustements de l’interface — 28 octobre 2026

- Fiche d’une carte : boutons Envoyer et Recycler encadrés, de même hauteur, alignés sur une ligne et répartis à parts égales. Le libellé et les fragments restent sur une ligne sur téléphone.
- Confirmation du recyclage : Annuler sur un tiers de la largeur et Recycler sur deux tiers, sur une même ligne.
- Codes cadeaux : aide, récompense et erreur dans le même texte sous le champ ; limite de 16 caractères utiles avec trois tirets facultatifs. Les espaces sont ignorés au clavier et retirés au collage avant d’appliquer la limite.

## Codes cadeaux — 28 octobre 2026

- Section Code cadeau dans les options, sous Envoi des cartes ; saisie insensible à la casse, aux espaces et aux tirets.
- Catalogue hors ligne de 50 codes sans expiration : 20 cadeaux de 10 Memory Frame, 20 de 10 Anima Isekai et 10 de 500 fragments. Seules les empreintes sont publiées ; les codes restent dans les fichiers d’administration locaux.
- Boosters ajoutés à la réserve achetée sans coût en fragments ni modification de la recharge gratuite.
- Récompense et consommation du code atomiques, y compris entre onglets. Registre transféré et fusionné avec les sauvegardes ; migration IndexedDB vers le schéma 6 sans perte et import du schéma 5 conservé.

## Rendu holographique — 28 octobre 2026

- Rendu des miniatures distinct de la carte agrandie : texture irisée et pailletée partagée, cadre nacré et un seul reflet animé par translation.
- Irisation conservée sans animation ; retrait des filtres, masques et contrôleurs d'inclinaison des miniatures holo. Le détail garde ses effets complets et sa limite de 20°.
- Reflets limités aux cartes visibles et suspendus derrière les dialogues ; affichage différé des piles rattaché à leur propre zone de défilement.
- Tests de collection sur écran haute densité avec 111 cartes et parcours de piles holo. Validation sur l'iPhone concerné encore nécessaire.

## Mise à jour des boosters — 28 octobre 2026

- Phantom Blood devient **Memory Frame** : 16 nouvelles cartes illustrées, soit 126 modèles. L’identifiant technique reste stable pour les stocks et ouvertures existants.
- Nouveau booster **Anima Isekai**, exclusif à la boutique à **50 fragments**, avec 55 cartes et cinq cartes par ouverture.
- Boutique en carrousel partagé avec Vos boosters, dimensions des sachets conservées et bouton d’achat fixe adapté à la sélection. Achat verrouillé pendant le déplacement, avec flèche tournante jusqu’à la stabilisation du paquet et de son offre.
- 35 nouvelles illustrations WebP redimensionnées depuis les PNG originaux ; 36 cartes Anima Isekai avec illustration provisoire. Les 110 anciens modèles et leurs illustrations sont conservés.
- Noms, raretés et descriptions repris des deux carnets ; pools distincts, numéros existants et taux de tirage inchangés. Carnets et manifeste d’import archivés, documentation actualisée.

## bizave-tcg.v1.2.5 — 27 octobre 2026

- Échanges signés FR2/TR2 avec une seule paire de clés transférable ; retrait du chiffrement des cartes.
- Migration de sauvegarde complète par `.btcg`, avec maintien de l’identité et des amis, verrouillage de la source, téléchargement persistant et contrôles atomiques des imports.
- Suppression du compte avec nouveaux ID joueur/appareil, nouvelle clé et remise à zéro complète.
- Options plus discrètes, fenêtres adaptées au mobile, actions alignées en 1/3–2/3 et confirmations insensibles à la casse.
- Retrait du bouton Phantom Blood dans la collection vide et retouche de la description de Les Blancs.
- Documentation et roadmap actualisées ; le transfert est livré, la PWA et le hors ligne restent prévus.
- Rupture avant sortie officielle : nouvelle base locale `bizave-tcg-v2`, sans reprise des anciennes parties de test, des contacts FR1/TR1 ni des anciens fichiers de sauvegarde.

Note de publication complète : [bizave-tcg.v1.2.5](docs/releases/bizave-tcg.v1.2.5.md). Les sections ci-dessous décrivent les états historiques du projet.

## Optimisation du 27 octobre 2026

- 63 illustrations converties en WebP 900 × 1200 qualité 85, URLs versionnées par contenu ; originaux conservés localement, hors Git et publication.
- Préchargement des ouvertures, horloge partagée isolée, échéance de recharge et lectures IndexedDB ciblées ; collection mémoïsée.
- Pages secondaires chargées à la demande, chiffrement séparé du bundle principal et analyse Tailwind limitée au code applicatif.
- Assets orphelins, anciens carnets, code et dépendances inutilisés retirés ; copie et durées factorisées ; CSS consolidé sans changement de rendu.
- Garde-fous assets/conversion et parcours d’échanges actuels automatisés.

## Révision du 26 octobre 2026

- Catalogue Phantom Blood actualisé : six retraits, six nouvelles cartes, noms et descriptions du carnet à jour.
- 49 illustrations ajoutées depuis la V1, sans remplacement des illustrations conservées ; 63 cartes actives illustrées. Fichiers de Soirée Discord #1 supprimés.
- Filtre par booster prêt pour les futures éditions et tri Nom, Ordre, Date, Valeur, avec valeur de recyclage et couverture des piles adaptée.
- Interface allégée : libellé « Par carte & format », retrait du lien Collection dans l’atelier vide, libellés du récapitulatif masqués en conservant leur espace.
- Roadmap PWA/hors ligne et déplacement de sauvegarde sans backend documentée ; ces fonctionnalités restent à concevoir et ne sont pas implémentées.

## 1.0.0 — V1 de Bizave TCG

Première version du projet. Le premier booster **Phantom Blood** est prêt, avec ses **110 cartes** et les formats Classique et Full Art.

- Ouverture des boosters, collection avec recherche, filtres, tri et piles.
- Atelier de recyclage et boutique : Phantom Blood à 70 fragments l’unité.
- Crédits gratuits communs, recharge et réserve des boosters achetés.
- Amis et transferts de cartes signés et chiffrés, par code ou fichier .btcg.
- Thèmes clair, sombre et système ; interface adaptée au mobile et au PC.
- Sauvegarde locale dans le navigateur.

**Illustrations en cours :** de nombreuses cartes restent à illustrer et affichent des placeholders. Cette V1 constitue la base fonctionnelle du jeu ; le travail d’illustration continue.
