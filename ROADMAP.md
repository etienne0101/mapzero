# Roadmap de Plop Town

Plop Town est un jeu contemplatif et généreux : on ajoute de la matière, pas des règles. Pas de jauges, de menus ou de systèmes en plus, rien qui alourdisse le jeu.

Ce fichier est généré. Pour le changer, modifier `web/roadmap.json` puis lancer `npm run roadmap` dans `web/`. La même liste s'affiche aux joueurs dans les pages À propos (`/about/` et `/fr/about/`). Chaque passage d'amélioration pioche dans « À faire » (priorité P1 d'abord, ce qu'Etienne demande avant le reste), regroupe les idées proches et déplace ce qui est livré dans « Fait » avec la date et le commit.

## En cours

Rien pour l'instant.

## À faire

### Globe

- **P1** Sur le globe, les villes deviennent de petits disques : leur nom s’affiche dans une bulle au survol ou au toucher. *Demandé par Etienne le 18/12/2026.*
  Sur le globe, les noms des villes se lisent mal. Les remplacer par de petits disques ; au survol (au toucher sur mobile), une petite bulle montre le nom.

### Couleurs et matières

- **P2** Plus de couleurs aussi sur les façades ligures, les bardeaux des Maritimes et les volets grecs. *Proposé par Claude le 18/12/2026.*
  Même traitement pour les styles où la réalité est colorée mais le jeu uniforme : façades ligures (ocres, roses, jaunes), bardeaux des Maritimes, volets de la chaux grecque. À faire après les maisons nordiques, avec le même mécanisme.

### Vie et détails

- **P2** Sous la pluie, les passants s'abritent sous les arcades et les porches. *Proposé par Claude le 18/12/2026.*
  Idée citée dans AGENTS.md : sous la pluie, des passants se mettent à l'abri sous les arcades, porches et auvents. Détail visible seulement, aucune jauge.
- **P3** De l'eau qui coule dans les fontaines et des passants qui s'y arrêtent. *Proposé par Claude le 18/12/2026.*
  Les fontaines de places (8809edc) sont immobiles : un léger filet d'eau animé (respecter le mouvement réduit) et, de temps en temps, un passant qui s'y arrête.

### Styles régionaux

- **P3** L'atelier proposera des styles voisins mieux choisis en Scandinavie, en Europe de l'Est, en Grèce, en Grande-Bretagne et dans les Andes. *Proposé par Claude le 18/12/2026.*
  Les styles nordique, madriers de l'Est, danubien, grec, géorgien, chaume et andin n'ont pas d'entrée dans `variants` (styles.js) : l'atelier propose alors « Pierre et bois » et un style lointain. Leur donner deux voisins cohérents.
- **P3** Quelques toits de gazon sur les maisons de Norvège et des Féroé. *Proposé par Claude le 19/12/2026.*
  En Norvège et aux Féroé, quelques maisons à toit de gazon (torvtak) parmi les toits sombres : simple teinte verte sur le toit, pas de nouvelle géométrie.

### Fluidité

- **P3** Une ville toujours fluide sur les téléphones modestes. *Proposé par Claude le 18/12/2026.*
  Mesurer l'ouverture et la fluidité sur un téléphone modeste (scripts/benchmark.mjs, budgets.mjs) après les ajouts récents, et alléger le détail lointain si besoin.

## Fait

| Date | Changement | Commit |
|---|---|---|
| 19/12/2026 | Des maisons nordiques de plusieurs couleurs : rouge de Falun surtout, ocre, blanc, gris-bleu et vert sapin. | e1eda80 |
| 18/12/2026 | De petites fontaines en pierre là où se rejoignent les places piétonnes et romaines. | 8809edc |
| 18/12/2026 | Quand la place manque, le jeu entoure en vert les endroits où une ville tient en entier. | 9da6647 |
| 18/12/2026 | Les idées de quartier expliquent pourquoi chaque bâtiment est proposé. | 9da6647 |
