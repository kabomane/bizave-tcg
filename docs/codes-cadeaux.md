# Codes cadeaux hors ligne

## Legenda Completa — annonce 13

Le code `KQRG-6S3W-JGF2-8U49` donne un booster Legenda Completa, une fois par sauvegarde. Il expire 24 h après sa génération, le 29 novembre 2026 à 22 h 07 UTC. Le booster rejoint la réserve et garantit cinq cartes légendaires.

## Hunger Games — annonce 12

Le code public `9WVA-5G7Q-H3UG-PCHA` donne **un booster Hunger Games**, une seule fois par sauvegarde. Il expire le **30 novembre 2026 à 00 h dans le fuseau du joueur**. Les boosters événement rejoignent la même réserve que les achats et leur titre apparaît dans la confirmation.

## Bonus de la semaine

Le titre du carrousel affiche le stock du bonus sélectionné, quota de la semaine et crédits cadeaux compris. Le reroll renouvelle les sélections journalière et hebdomadaire.

Chaque code de bonus ajoute des rerolls gratuits ou des cartes fragments mystère au compteur correspondant dans **Boutique → Bonus de la semaine**. Les codes sont utilisables une fois par sauvegarde. Les crédits restent disponibles jusqu’à leur utilisation, y compris après le renouvellement hebdomadaire.

La note de mise à jour 9 publie `Z5YW-2G99-6JR8-CEEH`, un code existant donnant deux Memory Frame, utilisable une fois par sauvegarde jusqu’au 1er janvier 2027 à 00 h, heure locale. Aucun nouveau code n’est généré pour cette publication.

Le lot du 8 novembre 2026 contient deux codes de deux rerolls et deux codes de deux cartes mystère. Il expire le 1er janvier 2027 à 00 h, heure locale. Un code de reroll est publié dans la note de mise à jour 8. Les trois autres sont dans les lots privés.

## Promos PR-001 et PR-002

Les codes de **Bizave TCG bêta (PR-001)** et de **Merry Wifemas (PR-002)** donnent chacun un exemplaire au format **Classique**, finition **Alternative**. La carte et le registre sont écrits dans la même transaction. La page de passage en 1.5.0 affiche le code PR-001 aux joueurs qui ont une sauvegarde bêta sur leur appareil. Ce code expire le 2 décembre 2026 à 00 h, heure locale.

## Lot découverte du 5 novembre 2026

Dix codes ont été ajoutés : deux donnant chacun **2 Memory Frame**, deux donnant chacun **2 Anima Isekai**, deux donnant chacun **2 epico stellari**, deux donnant chacun **2 rarity only**, et deux donnant chacun **200 fragments**. Ils expirent le **1er janvier 2027 à 00 h, heure locale**. La liste de distribution reste privée dans `.local/gift-codes/landing-2026-11-05.md`. Chaque code reste utilisable une seule fois par sauvegarde. Les codes ne sont pas affichés sur la landing.

Dans **Options**, la section **Code cadeau** suit **Collection** et précède **Don des cartes**. Un code contient 16 caractères aléatoires, présentés en quatre groupes. La saisie accepte uniquement les lettres ASCII minuscules et majuscules, les chiffres et le tiret du milieu (-). Tous les autres caractères sont retirés à la saisie et au collage avant d’appliquer la limite de 16 caractères utiles et 19 caractères affichés (les trois séparateurs compris). Le texte sous le champ affiche l’aide au départ, puis la récompense ou l’erreur à la même place ; modifier la saisie réaffiche l’aide. Les codes expirent par défaut 24 h après leur génération. Une date explicite peut remplacer cette durée. Les anciens codes sans expiration ont été retirés du catalogue actif.

Le catalogue public `src/data/gift-codes.json` contient les empreintes SHA-256, les récompenses, l’horodatage `issuedAt` et l’échéance `expiresAt`. Cette échéance est un horodatage pour un instant fixe ou une date ISO sans fuseau pour une heure locale. L’empreinte porte sur le domaine `BizaveTCG/GiftCode/v1\n` suivi du code canonique, sans séparateurs et en majuscules. L’alphabet de 32 caractères exclut I, O, 0 et 1 ; les 16 symboles sont tirés uniformément par le générateur cryptographique de Node, soit 80 bits d’entropie. Il n’y a ni clé secrète dans le navigateur, ni serveur applicatif, ni signature à transporter dans chaque code.

Les anciens lots suivants sont désormais invalides (historique) :

- 20 codes donnant chacun 10 boosters **Memory Frame** ;
- 20 codes donnant chacun 10 boosters **Anima Isekai** ;
- 10 codes donnant chacun **500 fragments**.

Le lot historique du 29 octobre ajoutait **10 codes donnant chacun 2 boosters epico stellari**, soit **60 codes** au total. Ces codes sont également invalides. Leur liste de distribution reste dans les fichiers privés locaux ; ces anciens lots ont été retirés du catalogue public.

Les boosters cadeaux rejoignent `boosterStock`, la même réserve que les paquets achetés. Ils ne consomment aucun fragment, n’augmentent pas les crédits gratuits et ne modifient pas leur recharge. Aucun achat fictif n’est ajouté à `boosterPurchases`. Les taux d’ouverture restent ceux du booster. Memory Frame consomme ses crédits gratuits avant sa réserve achetée, comme auparavant.

## Génération locale

```sh
npm run gifts:generate -- --booster phantom-blood --quantity 10 --count 20
npm run gifts:generate -- --booster anima-isekai --quantity 10 --count 20
npm run gifts:generate -- --fragments 500 --count 10
npm run gifts:generate -- --booster epico-stellari --quantity 2 --count 10
npm run gifts:generate -- --booster phantom-blood --quantity 2 --fragments 100 --count 10
npm run gifts:generate -- --booster rarity-only --quantity 5 --count 10
npm run gifts:generate -- --boosters phantom-blood,anima-isekai,epico-stellari,rarity-only --quantity 1 --count 5
npm run gifts:generate -- --promo-card bizave-tcg-beta --count 1 --expires-at "2026-12-02T00:00:00"
npm run gifts:generate -- --weekly-bonus reroll --quantity 2 --count 2
npm run gifts:generate -- --weekly-bonus fragments --quantity 2 --count 2
```

Chaque commande **ajoute un nouveau lot** au catalogue existant. Ne pas la relancer pour simplement consulter les codes déjà créés. Le générateur écrit d’abord leur liste en clair dans `.local/gift-codes/<lot>.json`, puis ajoute les seules empreintes au catalogue public. Les fichiers privés sont ignorés par Git et restent hors de `public/` et du build. Les conserver ailleurs dans un emplacement privé : ils ne sont pas sauvegardés sur GitHub. La liste Markdown locale du premier lot regroupe les 50 codes pour leur distribution.

Pour rendre un nouveau lot utilisable, publier le build contenant son catalogue. Les codes ne peuvent pas définir eux-mêmes leurs récompenses : le jeu les trouve uniquement par correspondance d’empreinte. La clé d’identité et les signatures des échanges sont indépendantes de ce mécanisme.

## Utilisation et sauvegarde

Un code est utilisable une fois **par sauvegarde**, et peut donc être distribué à plusieurs joueurs. `usedGiftCodes` garde uniquement `codeHash` et `redeemedAt`. L’ajout de la récompense et de cette ligne est atomique ; deux onglets ne peuvent pas doubler un cadeau. Une erreur de stockage annule les deux opérations. Une source déjà transférée ne peut plus réclamer de cadeau.

Le schéma IndexedDB 6 ajoute le registre sans toucher à la collection, aux stocks, au solde ou à la recharge. Le fichier `.btcg` inclut le registre et l’import réunit les historiques des deux appareils. Les fichiers du schéma 5 restent importables et ne suppriment pas les codes déjà utilisés par le destinataire. La suppression du compte efface ce registre avec toutes les autres données.

Le registre est local : il ne garantit ni usage unique mondial ni résistance à la copie ou à l’altération des données du jeu. Une nouvelle partie peut réutiliser les codes. Ces limites sont celles d’un jeu sans backend ; le catalogue empêche la fabrication de nouveaux codes acceptés par le client officiel, sans rendre le client lui-même inviolable.

## Lot du 1er novembre 2026

Cinq codes donnent chacun un exemplaire de Memory Frame, Anima Isekai, epico stellari et rarity only. Les quatre crédits et le registre sont écrits dans une seule transaction ; un échec annule tout. Le premier code est diffusé volontairement dans la note de mise à jour 4 ; les cinq codes sont conservés dans le lot privé local. Les codes restent utilisables une seule fois par sauvegarde. Le format boosters est compatible avec les cadeaux existants et ne nécessite aucun changement du schéma de sauvegarde.

## Expiration

Sans option, les nouveaux codes expirent 24 h après leur génération. Une date ISO sans fuseau fixe l’échéance à l’heure locale du joueur.

```sh
npm run gifts:generate -- --fragments 100 --count 1 --expires-at "2026-12-01T22:00:00"
```

Ajouter un décalage ISO ou `Z` fixe un instant commun à tous les joueurs. La liste privée et le catalogue public enregistrent la même échéance. La réception vérifie cette échéance avant tout crédit. Les registres des cadeaux déjà utilisés restent conservés.
