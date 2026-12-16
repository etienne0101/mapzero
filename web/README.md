# MapZero web

Le lanceur **MapZero Web.command** à la racine ouvre le jeu sur http://127.0.0.1:5180/. Sur une autre machine, installer Node 22.12 ou plus récent et exécuter `npm ci` dans web. Dans web/.env.local, renseigner VITE_MAPTILER_STYLE avec l’URL complète du style MapZero et sa clé navigateur. La version locale est configurée. Démarrer par `npm run dev -- --port 5180 --strictPort`. Pour vérifier la compilation et les règles, utiliser `npm run build` et `npm test`.

La connexion réseau est nécessaire pour MapTiler. Le style fourni doit exposer les sources terrain_rgb et maptiler_planet_v4. Les requêtes consomment le quota de la clé. La clé navigateur est visible dans les requêtes et la compilation. Restreindre ses origines avant toute diffusion. Attribution © MapTiler et © OpenStreetMap contributors. Le code n'appelle aucun modèle d'IA.

## Première partie

Choisir un lieu sur le globe, puis confirmer le nom du camp.

**Jour suivant** fait avancer tous les camps ensemble. Le joueur peut bâtir aussi longtemps qu’il le souhaite avant de le sélectionner. L’horloge des promeneurs ne change pas le jour de la simulation.

Sur téléphone, déplacer la vue avec un doigt et utiliser deux doigts pour zoomer et pivoter en mode exploration. Choisir une catégorie en bas pour bâtir. La flèche de navigation replie la palette. Le bouton **•••** donne accès aux réserves, aux réglages, aux statistiques, aux transports et aux outils de caméra.

- Le globe permet de choisir une terre ou d'essayer **Île de Loire**. Les courbes de niveau apparaissent à partir du zoom 11. Le relief 3D s'active en se rapprochant. Les couches modernes du style sont filtrées.
- Le relevé utilise les altitudes Terrain RGB et les géométries eau, cours d'eau, bois et sols. La grille mesure 12,5 m par case. Le relief est interpolé et adouci, la végétation est générée d'après la couverture et la région. Les arbres individuels, les ressources et la productivité sont simulés. Les données ne permettent pas une implantation à précision cadastrale.
- Le tracé vise 1 km² utile, hors eau et fortes pentes. La forme octogonale est pondérée selon les pentes et écarts de hauteur. De multiples traversées séparées sur plusieurs coupes indiquent des bras distincts. Le jeu tente alors de relier jusqu'à trois composantes par les traversées courtes disponibles. Le résultat dépend des données et de la portée réglée, certains méandres ou fossés peuvent être mal classés.
- Le clic gauche construit le type sélectionné ou ajoute un niveau compatible, dans la limite de sept. Le clic droit bref efface un tronçon ou retire un niveau. Si un tracé est en cours, il annule le tracé. Les flèches ou le glisser gauche déplacent la caméra, le glisser droit la fait pivoter et la molette règle le zoom. Pendant le tracé à main levée ou le gommage, maintenir Maj en glissant pour déplacer la caméra. **Territoire** montre la zone. Les constructions consomment leurs coûts par niveau. La barre d'outils défile horizontalement.
- Choisir **Gomme** puis cliquer ou glisser avec le bouton gauche pour effacer. Le raccourci **Option + clic gauche** (Alt sous Windows) fonctionne depuis les autres outils. Une suppression ne rembourse pas les matériaux.
- **⌘ Z** annule le dernier geste, y compris son coût. **⌘ Y** ou **⌘ Maj Z** le rétablit. Utiliser Ctrl sur PC. Le camp conserve les 60 derniers gestes de la journée en mémoire. Changer de camp, recharger la page, avancer le jour, valider une opération dans Routes et poste ou modifier les règles réinitialise cet historique.
- Construire une maison et une carrière. Passer deux jours pour débloquer la briqueterie. La scierie, la forge et la mine d’or complètent les filières. Chaque camp dispose de réserves locales. Le globe affiche leur total. La capacité augmente avec les maisons et l'école accélère la croissance. La population totale requise pour l'expansion est initialement de 18.
- **Réglages du jeu** est un éditeur local accessible au joueur. La case Libre supprime les prérequis du bâtiment. Modifier séparément ses coûts ou les réserves pour une construction gratuite. Les coefficients régionaux sont des multiplicateurs. Les modifications du terrain concernent les prochaines implantations.
- Sauvegarde automatique dans le stockage local de ce navigateur et de cette origine. La taille des cartes limite le nombre de camps au quota du navigateur. En cas de saturation, le jeu prévient. La page /?essai conserve une partie indépendante dans la session de l'onglet.

La version native Godot et ses sauvegardes restent indépendantes. Le prototype web possède ses propres modèles de construction et ne reprend pas encore la galerie des quinze plans.

## Commandes rapides du camp

La partie est sauvegardée après chaque action (écritures regroupées, terrain mis en cache) et toutes les 5 minutes. Au rechargement de la page, y compris après une mise à jour du jeu, on revient dans le camp ouvert avec la même position, le même zoom et le même angle de caméra, ou sur le globe à la même vue. Sur un écran haute densité chargé, la résolution baisse pendant les mouvements de caméra puis revient dès l’arrêt. Les relevés lourds (chemins naturels, recalcul des lignes fluviales) attendent que l’on soit sur le globe.


Le nom du camp ouvre le bilan, le choix d’architecture, les chantiers et l’agrandissement. Cliquer à nouveau sur la catégorie active ou sur le pointeur replie les outils. Échap annule d’abord le point de départ ou ferme le bilan.

| Touches | Commande |
|---|---|
| 1 à 5 | Bâtir, Voirie, Commerces, Jardins, Monuments. Chaque catégorie retrouve son dernier choix. |
| G | Gomme |
| X | Alterner entre dessin libre et point à point sur une rue simple |
| Flèches, A et D, + et − | Déplacer, tourner et zoomer |
| C, Q, T | Recentrer, quartier suivant, territoire |
| P, F | Pause des déplacements, carte des flux |

## Bâti et atelier

Le bouton **Atelier** ouvre une maquette libre sans effet sur la partie. Choisir un plan, changer de style ou ajouter des cases, puis revenir au jeu. Pour les jardins et les monuments, le sélecteur d’emprise permet de changer de surface ou de **Comparer les tailles** à la même échelle. En ville, le sélecteur Architecture modifie tout le camp. Le choix initial dépend des limites de Natural Earth et de la région administrative. Les 34 palettes évoquent l’Europe du XVIIIe siècle et les Amériques du XIXe. Les familles sont partagées entre plusieurs régions et certaines façades sont des interprétations. Hors couverture, une palette générique est proposée.

- Les cases de même usage se raccordent sur une fondation commune. La toiture suit les angles rentrants et les extensions de même hauteur. Le carré 2 × 2 a un seul sommet. Les longues façades regroupent des fenêtres étroites et rythmées. Un carré 3 × 3 forme une terrasse. Chaque terrasse continue dispose d’une ouverture dans la dalle et d’un escalier depuis l’étage inférieur. Surélever les huit cases du pourtour crée un patio. L’accès est modélisé en 3D, les déplacements animés restent sur la voirie extérieure.
- Le fichier public/regions.json est généré à partir de [Natural Earth Admin 1](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/) via scripts/regions.py. Les tracés simplifiés et le rattachement côtier peuvent décaler le choix de quelques kilomètres. Les références visuelles incluent le [patrimoine de la Basse-Zorn](https://www.cc-basse-zorn.fr/FR/Decouvrir/Patrimoine-historique/Maisons-alsaciennes-traditionnelles.html) et les [maisons de La Prairie](https://cpcq.gouv.qc.ca/app/uploads/2020/06/SP-LaPrairie-06032015.pdf#page=44).

### Bâtiments évolutifs

- À partir de 500 habitants dans le camp, **Bâtir** propose le manoir et le château. Les deux accueillent des habitants. Le manoir reçoit un fronton et des ailes à tourelles. Le château se pare de créneaux et de tours à bannière.
- Une colonne résidentielle d’au moins trois niveaux forme une tourelle si elle dépasse ses quatre voisins du même bâtiment. En élargissant le dernier étage, on retrouve un toit commun.
- En pente, les façades descendent jusqu’au sol. Les soupiraux, étages bas et portes suivent le relief sans ajouter de logements ni d’emplois.
- En mode **Porche**, cliquer sur un bâtiment ou glisser en ligne droite à travers plusieurs cases bâties. Le passage emprunte d’abord le soubassement si la hauteur le permet. Sur terrain plat, une maison de plain-pied est soulevée sur une arcade. Le clic droit referme gratuitement un soubassement ou reconstruit un étage au prix habituel.
- Sur trois cases de large avec au moins deux niveaux au centre, faire un clic droit sur la case centrale pour percer un porche. Les appuis latéraux peuvent être plus bas ou d’un autre type. Un seul côté dégagé suffit pour former une entrée couverte. Une annexe basse à l’arrière est conservée. Les niveaux supérieurs restent habitables et la circulation peut traverser le passage entre deux rues. Un second clic droit retire un étage. Le porche disparaît avec le dernier étage.
- L’université développe un corps principal à coupole et des galeries communes. Dans une aile qui ferme une cour, la gomme retire un niveau. Seul le mode **Porche** peut y ouvrir un passage. Pour reproduire la cour de l’Atelier, laisser l’intérieur du rectangle libre puis y planter un jardin ornemental.

[Université](../captures/web/universite.jpg) · [Manoir](../captures/web/manoir.jpg) · [Château](../captures/web/chateau.jpg) · [Porche](../captures/web/porche.jpg)

## Routes et poste

Depuis le globe, **Étang** et **Forêt** proposent deux implantations proches de la Loire. Pour tester sans attendre, cocher dans Super admin « Autoriser les nouveaux camps sans condition ». Fonder les deux camps. Dans un camp ouvrir **Routes et poste**, choisir la destination, chercher un tracé et valider le prix. Une route acquise est à double sens. Les autres voies restent masquées.

Le jeu utilise en priorité les petites voies (minor, service) et pistes (track) présentes dans les tuiles vectorielles MapTiler. Il exclut les tunnels, les accès privés signalés et les grands axes. Si le réseau est discontinu, un second calcul relie les fragments sur les altitudes Terrain RGB. Il pénalise les fortes pentes, les changements de direction et les traversées d’eau. Le tracé proposé reste une simulation. Le devis distingue les kilomètres repris et ceux à aménager et applique le tarif kilométrique à la liaison entière.

La recherche limite le couloir à 32 tuiles par source et le réseau existant à environ 160 000 sommets. Le niveau de détail passe de 13 à 10 pour les longues liaisons. Les tuiles de relief supplémentaires sont demandées uniquement lorsque le réseau seul ne suffit pas. Les petites voies peuvent manquer à faible résolution. Les grandes étendues d’eau, les cols hors du couloir et les distances excessives peuvent encore nécessiter un relais.

- Par défaut la construction coûte 4 bois et 6 pierres par km, arrondis au supérieur. La calèche parcourt 12 km par jour avec un minimum de 1 jour. Le transfert retire le chargement au départ et le crédite à la livraison. Les lettres sont locales à la partie et le registre est consultable aux deux extrémités.
- Une papeterie et une bibliothèque produisent chaque jour un livre par paire d’étages. Avec un livre, transmettre un savoir déjà acquis permet au destinataire de satisfaire le prérequis de bâtiment correspondant. Le seuil de population reste en vigueur.
- Les anciennes réserves communes sont réparties une fois à parts égales, le reliquat allant aux premiers camps. Les nouveaux camps après le premier ont un lot de départ de 36 bois et 30 pierres. Super admin permet de modifier les stocks, le coût des extensions et les conditions de transport.

À chaque extrémité de la liaison, un boulevard d’accès est inclus dans la route et un panneau indique la destination. Cliquer sur le nom du camp dans le panneau de circulation cadre la perspective du boulevard vers la brume et place l’horloge d’animation près du passage d’un convoi ou d’un voyageur. Les flèches indiquent les nombres d’arrivées et de départs du jour. Si le terrain est occupé, le jeu cherche une double rangée libre à proximité. À défaut, il place le panneau près d’une rue existante ou sur le terrain constructible le plus proche. Les bâtiments restent en place.

### Chemins naturels et barques

Sans route, les camps restent reliés. Chaque paire de camps distants de moins de 120 km reçoit en arrière-plan un **chemin naturel**, calculé sur le relief Terrain RGB et l’eau des tuiles. Il contourne les pentes (le coût croît avec le carré de la pente), évite les lignes droites et prend la barque là où aucun pont ne franchit l’eau. Sur le globe, il apparaît en pointillés beiges, avec des tirets bleus pour les traversées en barque. Le panneau **Routes et poste** affiche sa longueur, sa durée et le nombre de traversées.

Les échanges y passent automatiquement, plus lentement (45 % de la vitesse de la calèche) et en petit nombre : 4 unités par ressource et 3 visiteurs au plus par sens. En ville, les voyageurs entrent à pied par le bord du camp tourné vers l’autre camp, sous un panneau ⇢. Une route construite ensuite prend le relais.

Les échanges automatiques sont activés par défaut. **Routes et poste** permet de les suspendre par liaison et de consulter les trajets. Les visiteurs partent dès l’ouverture, restent domiciliés chez eux et reprennent la route le jour de leur arrivée. Leurs déplacements n’augmentent pas la population permanente. Les envois en cours vont à leur terme, retours compris.

Chaque jour, après les livraisons, le camp réserve 16 bois, 14 pierres, 8 briques, 5 fers, 3 ors et les besoins immédiats de ses chantiers. Le surplus peut couvrir les pénuries voisines ou réduire un écart de stock d’au moins 40 unités. Un convoi transporte jusqu’à 8 unités par ressource et par sens. Le calcul inclut les marchandises déjà en route. Les réserves sont débitées au départ et créditées à l’arrivée. Les envois manuels restent indépendants.

[Voir une entrée de camp](../captures/web/entree.jpg)

## Commerces et places

Dans **Commerces**, choisir les halles, un marché alimentaire, une boulangerie, un café, une taverne ou un restaurant. La taille des halles évolue avec leur surface, avec des paliers à 2, 4 et 9 cases. Les anciens marchés deviennent des halles. Le clic gauche ajoute exactement le type sélectionné. Par exemple, garder **Café** et cliquer trois fois sur une case libre pour obtenir un grand café sur trois niveaux. Sélectionner ensuite **Bâtir → Maison** et cliquer sur ce café pour créer un logement au quatrième niveau. Les logements restent au sommet. Le clic droit enlève le niveau le plus haut. Chaque étage commercial offre des emplois. Les réserves, salons et salles de réception donnent leur caractère aux façades et ne modifient pas les stocks.

[Commerces en étage](../captures/web/commerces.jpg) · [Trois niveaux de café et un logement](../captures/web/cafe-maison.jpg)

Juxtaposer au moins quatre cases du même revêtement en carré de 2 × 2 pour créer une place. La voie romaine, la rue piétonne et la route arborée conservent leur caractère. Les cases supplémentaires s’intègrent dès qu’elles participent à un tel carré. Les bancs, fleurs, lampadaires et arbres s’installent sur les bords disponibles. Les cafés, tavernes et restaurants ouvrent leurs terrasses sur les voies voisines.

[Voir la place des Halles](../captures/web/halles.jpg) · [Voir la cathédrale](../captures/web/vitraux.jpg)

Les commerces de prestige (**Bijouterie**, **Banque**, **Bureau de poste**, **Étude de notaire**) prennent le style noble de leur région : fenêtres en arc brisé, pinacles et chaînages de pierre en Europe du Nord, arcades, balcons en fer forgé et fleurs en Europe du Sud, pilastres et frontons ailleurs. Chaque maison a son détail : vitrine à bijoux, colonnes de banque, horloge et enseigne de poste, plaques de laiton du notaire.

[Rue de prestige au nord](../captures/web/prestige-nord.jpg) · [Rue de prestige au sud](../captures/web/prestige-sud.jpg)

Les espaces libres entourés de bâtiments deviennent des patios, même dans un îlot en L. La fontaine, les allées et les plantations s’adaptent au contour. Les porches donnent sur les sentiers. On peut toujours bâtir dans la cour ou y réserver un jardin. Un étage en retrait entouré de façades plus hautes peut aussi former un patio avec une trémie.

Les voiles tendues ombragent les angles des cours. Des guirlandes ou des drapeaux relient les façades de part et d’autre des rues et boulevards, en général tous les trois ou quatre blocs. Les maisons déclinent trois finitions selon les matériaux du style régional. À partir de seize parcelles, les cathédrales disposent d’une façade à trois portails et de deux flèches. Les plus grandes ont aussi une flèche à la croisée du transept.

[Patios](../captures/web/patios-fleuris.jpg) · [Rue pavoisée](../captures/web/rue-pavoisee.jpg) · [Grande cathédrale](../captures/web/cathedrale-gothique.jpg)

## Vie du camp

**Atelier → Heure de pointe** montre un quartier de 36 habitants. Cliquer sur l’heure pour passer au créneau suivant ou sur le bouton de pause pour arrêter les déplacements. La journée animée de 6 h à 22 h se répète en trois minutes. La production, les chantiers et les livraisons interurbaines gardent leur calendrier de jeu. Rejouer les trajets ne change aucun stock.

- Dans un camp, placer maisons et lieux de travail au bord d’un même réseau de rues. Chaque habitant reçoit un foyer selon les capacités disponibles et un emploi s’il existe un poste accessible. Les premiers colons peuvent partir du centre. Les départs du matin sont échelonnés, certains travailleurs font une sortie à midi et les retours se font en fin de journée.
- Les charrettes transportent les volumes prévus par la production locale vers les chantiers, les marchés ou les dépôts. Les envois entre camps génèrent des trajets le jour du départ et de la livraison. Les véhicules peuvent faire la queue et attendre aux croisements. Après six secondes de blocage, le trajet peut disparaître de l’animation sans modifier les livraisons ni les flux. Une rue coupée modifie les itinéraires et les affectations. L’accès routier et l’emploi n’imposent pas de pénalité à la production.
- **Flux** colore la chaussée selon la fréquentation cumulée sur la journée. Une charrette compte pour deux passages à pied dans la couleur. L’échelle s’adapte à la rue la plus fréquentée, avec un minimum de six passages. Survoler une rue affiche les deux comptages séparés. Survoler une maison permet de voir les emplois de ses habitants.

[Voir les déplacements](../captures/web/circulation.jpg) · [Voir la carte des flux](../captures/web/flux.jpg)

### Vivres et visiteurs

Clique sur le panier de la barre des ressources pour consulter le bilan du dernier jour. Chaque case de potager achevée fournit 8 portions par jour. Un habitant consomme une portion là où il passe la journée. Les cafés et bars demandent aussi une portion par étage commercial, les restaurants deux. Une pénurie déclenche une alerte sans réduire la population.

Dans **Jardins → Prairie et élevage**, clique pour ajouter une case ou trace un rectangle en maintenant le bouton gauche. Les parcelles qui partagent un côté forment une exploitation. Chaque case fournit 5 portions par jour. Un abri en bois se place près de la rue et sert de point de collecte. Il occupe une case, puis deux à partir de 6 cases, quatre à partir de 20 et six à partir de 36 si la forme du pré le permet. Le clic droit retire une case. **Atelier → Bocage** permet de tester ces regroupements.

La récolte fraîche nourrit d’abord les habitants et les visiteurs. Le surplus part vers les camps reliés selon leurs besoins, puis hors du territoire. Les importations et réserves antérieures restent disponibles pour les jours suivants. Le fret extérieur utilise les places encore disponibles au port (40 unités par niveau et par jour), puis la voie terrestre. Les exportations de matériaux concernent la production des ateliers après les expéditions et travaux du jour. Elles préservent les chantiers en cours, trois fois le coût unitaire maximal de chaque matériau, la production de base et l’or.

Entre camps, les vivres sont retirés au départ et crédités à l’arrivée. Le calcul tient compte du fret déjà en route. Consulte **Routes, ports et poste** pour retrouver les cargaisons et les dates.

Les universités attirent des étudiants, les monuments et les établissements de restauration des touristes. Clique sur le nom d’un camp voisin dans les commandes de circulation pour voir le passage d’un convoi. L’animation rejoue le trafic du jour. Seul **Jour suivant** actualise les stocks. Les tournées locales sont regroupées et plafonnées à 16 collectes et 20 livraisons visibles par camp. Les départs extérieurs sont représentés par au plus deux bateaux et trois convois terrestres échelonnés. Seul le trajet local est visible.

[Arrivée au port](../captures/web/arrivee-port.jpg) · [Bilan des vivres](../captures/web/bilan-vivres.jpg)

### Logement, offre et demande

Chaque emploi demande un logement. Les lieux de travail créent la demande, les colons, maisons, manoirs et châteaux forment l’offre. S’il manque des places, des abris de fortune (tipis, huttes de terre, bâches, feux de camp et vagabonds) apparaissent sur les terrains libres autour des lieux de travail, en proportion de leurs emplois, à cinq cases au plus et dans la limite de 36 abris par camp. Ils n’empêchent pas de construire. Bâtir des maisons les fait disparaître.

L’université et les commerces de prestige attirent des familles de notables qui demandent des manoirs et des châteaux (une famille par manoir, ailes comprises, et deux par niveau habitable de chaque case de château). Une fois logés, les notables en haut-de-forme ou à ombrelle se promènent vers les commerces de prestige, les cafés, les jardins et l’université, ce qui anime les quartiers riches.

**Stats**, dans la barre du camp ou dans la liste des camps du globe, résume tous les camps (habitants, logements, emplois, sans-logis, notables, production) puis détaille l’offre et la demande du camp actif.

[Abris de fortune](../captures/web/abris.jpg) · [Statistiques](../captures/web/statistiques.jpg)

Supprimer un camp depuis la liste du globe ouvre une fenêtre de confirmation qui rappelle les constructions et liaisons perdues. Sur le globe, les bateaux des envois maritimes quittent le port de départ, suivent la route arrondie et accostent à l’arrivée.

[Confirmation de suppression](../captures/web/suppression-camp.jpg) · [Bateaux sur le globe](../captures/web/bateaux.jpg)

## Territoire

Les limites sont simplifiées et les petites entailles refermées. Les enclaves intérieures restent dans le territoire. Les cases d’eau ou de forte pente restent impropres à la construction. La surface indiquée est la surface utile de la grille. Une extension de 0,20 km² coûte par défaut 10 or après aperçu et validation. Elle conserve les ponts et le bâti et s’arrête si elle empiète sur un autre camp ou dépasse le relevé initial de 145 × 145 cases.

## Voirie et quartiers

Dans **Voirie**, sélectionner **Boulevard**. Cliquer sur un coin de la grille pour poser A. Déplacer la souris vers B pour voir le tracé translucide et son coût, puis cliquer pour construire. Le tracé cherche une suite de bords libres et réutilise les tronçons existants sans les facturer. Si la voie est bloquée ou les matériaux insuffisants, le jeu garde le point de départ et ne prélève rien. Échap ou un clic droit annule le tracé. Glisser pour déplacer la caméra.

Les autres voies se dessinent au clic ou en glissant. **Point à point** permet aussi de choisir deux cases, avec détour autour du bâti et réutilisation des croisements. En mode point à point, y compris pour un mur ou un boulevard, maintenir Maj lors du clic final pour repartir du point B. Maj + glisser déplace alors la caméra. Le prix affiché dans la barre est celui d’un tronçon complet. Le super admin permet de l’ajuster. Les chemins des anciennes parties deviennent des chemins de terre et conservent leur prix personnalisé.

[Voir l’aperçu du boulevard](../captures/web/boulevard.jpg) · [Voir le tracé construit et le mur](../captures/web/voirie.jpg)

| Revêtement | Largeur | Bois | Pierre | Briques |
|---|---:|---:|---:|---:|
| Chemin de terre | ½ | 0 | 1 | 0 |
| Rue piétonne (pavés gris clair en épi) | ½ | 0 | 2 | 1 |
| Piste cyclable | ½ | 1 | 2 | 0 |
| Voie romaine | 1 | 0 | 4 | 0 |
| Voie arborée | 1 | 3 | 2 | 0 |
| Boulevard | 2 | 4 | 6 | 2 |
| Mur | 1 bord | 0 | 4 | 0 |
| Quai | Sur berge | 2 | 4 | 0 |
| Pont de bois / pierre / double | Rive à rive, ≤ 500 m | 6 / 1 / 2 | 1 / 7 / 13 | 0 |

### Forteresse et remparts

[Voir la forteresse bretonne et le port de plaisance](../captures/web/forteresse-marina.jpg)

Dans **Bâtir → Forteresse**, choisir un module à chaque étage. Une caserne ou un donjon donne un garde. Une chapelle, une galerie ou le vide d’un porche n’en donne aucun. Les gardes sont communs à toutes les forteresses du camp. Les châteaux et manoirs restent résidentiels.

Pour essayer une composition, dessiner une cour de 5 × 4 cases, monter les ailes à deux étages et percer un porche au centre de la façade. Ajouter une galerie sur un côté, une chapelle en face de l’entrée et des donjons de trois et quatre étages aux angles. Le plan **Forteresse** de l’atelier permet de comparer les styles régionaux.

Dans **Voirie → Mur**, choisir **Mur fortifié**. Chaque tronçon continu reçoit une première tourelle puis une autre toutes les quinze cases. Un garde fait sa ronde par tourelle. Maintenir Maj au second clic pour prolonger le tracé. Le devis indique si la garnison suffit. Le jeu protège aussi les postes occupés lors du retrait d’un étage ou du percement d’un porche.

Le **Mur simple** suit le trait entre les deux clics, dans n’importe quelle direction, avec un pilier à chaque angle puis tous les 1,4 parcelle. Une enceinte fermée se remplit d’une cour en gravier découpée exactement le long du mur. Le **Quai** relie deux points de la même berge : il longe la rive, se lisse dans les courbes et porte une margelle et des bornes côté eau. Le **Pont** franchit l’eau entre deux rives opposées, dans n’importe quelle direction, dans la limite de la portée réglée par le super admin (500 m par défaut). Trois modèles : **pont de bois** (6 bois, 1 pierre, tablier sur pilotis), **pont de pierre** (1 bois, 7 pierres, arches en plein cintre) et **double pont de pierre** (2 bois, 13 pierres, 1 fer, deux étages d’arcades). Sans route, les habitants marchent quand même sur le terrain, plus lentement : leurs trajets suivent les courbes de niveau, se regroupent sur les passages déjà empruntés et marquent le sol d’une sente d’autant plus claire qu’elle est fréquentée. Ces traces aident à décider où poser les rues. Sa rive d’arrivée peut servir de point de départ à une extension du territoire.

[Voir le pont](../captures/web/pont.jpg) · [bois](../captures/web/pont-bois.jpg) · [pierre](../captures/web/pont-pierre.jpg) · [double](../captures/web/pont-double.jpg) · [sentes](../captures/web/sentiers.jpg) · [chemin naturel](../captures/web/chemin-naturel.jpg) · [le quai](../captures/web/quai.jpg) · [l’enceinte](../captures/web/enceinte.jpg)

Les demi-voies sont centrées et réservent leur parcelle entière. Le boulevard mobilise deux parcelles. Pour enlever un tronçon, choisir **Gomme** et viser son bord. Les parcelles encore utilisées par un autre tronçon restent en place. Le terrain et la chaussée partagent le même maillage. La grille garde quatre voisins par parcelle, ce qui permet de longues rangées droites. Ses rangées ont des largeurs inégales et se courbent doucement selon les pentes, les rives et jusqu’à cinq centralités. Elle apparaît au survol sur une soixantaine de parcelles autour du curseur, puis s’efface. Les sauvegardes de l’ancienne grille sont replacées une fois à la position la plus proche. Le bouton **Quartier suivant** parcourt ces centres. Les adresses logiques des bâtiments restent stables, y compris après une extension. **Atelier → Quartier et voirie** présente les six revêtements ensemble.


## Jardins et monuments

Ouvrir **Jardins** ou **Monuments**, choisir une famille puis cliquer sur deux coins opposés du rectangle. Pour une seule case, cliquer deux fois sur la même case. L’aperçu indique la forme retenue, la surface, le délai de travail et le prix total. Au-delà de 196 cases, seul le terrain est surligné pendant le placement. Le second clic réserve la zone entière. Échap ou un clic droit annule l’aperçu. Pour supprimer un chantier ou une zone achevée, utiliser **Gomme** puis confirmer. Les matériaux déjà consommés restent dépensés.

| Cases | Édifice chrétien | Potager | Ornemental | Nature |
|---|---|---|---|---|
| 1 à 5 | Chapelle | Carré potager | Parterre | Bosquet |
| 6 à 15 | Église | Potager | Jardin ornemental | Espace naturel |
| 16 à 63 | Cathédrale | Jardin maraîcher | Parc ornemental | Parc naturel |
| Dès 64 | Grande cathédrale | Domaine maraîcher | Grand parc paysager | Réserve naturelle |

- Les seize familles de monuments suivent ces seuils. Par exemple, un cadran solaire devient une tour des étoiles, puis un observatoire et enfin une cité des sciences. Les séries de l’amphithéâtre, du beffroi, du palais et de l’arc de triomphe se comparent aussi dans l’Atelier. Les dimensions varient aussi à l’intérieur d’un palier. Chaque édifice occupe au maximum 12 cases par axe. Au-delà, les surfaces restantes accueillent des édifices supplémentaires dimensionnés séparément. Les abords mêlent arbres et dallage piéton.
- Chaque jardin forme un paysage continu à l’échelle du terrain réservé. Les sentiers épousent le relief et les berges des espaces naturels. Les rochers et la végétation se répartissent autour de l’eau et sur les collines. Les potagers s’étendent en champs et vergers. Les grands jardins ornementaux organisent parterres, fontaine et lieu de recueillement autour des allées.
- Une étoile signale une suggestion inspirée de la région et de la palette d’architecture. Le choix reste libre. Ces associations sont des choix artistiques. La couverture géographique reste partielle.
- Un chantier demande quatre jours plus un jour par case, avec un plafond de 100 jours. Les matériaux sont prélevés progressivement sur les réserves locales après la production et les livraisons. Si une échéance ne peut être payée en entier, le chantier attend puis reprend automatiquement. La progression est enregistrée avec le camp. Les anciens jardins à une case sont conservés.

[Comparer les cathédrales](../captures/web/cathedrales.jpg) · [Comparer les amphithéâtres](../captures/web/amphitheatres.jpg) · [Voir la réserve naturelle](../captures/web/espaces-naturels.jpg) · [Voir le jardin ornemental](../captures/web/jardins.jpg)

## Paysages

[Exemple de désert près de Riyad](../captures/web/arabie.jpg)

Le décor naturel suit un biome choisi d’après la latitude, la longitude et l’altitude du camp : forêt tempérée, de montagne ou boréale, haute montagne, toundra, garrigue méditerranéenne, steppe, déserts chauds et froids, désert du Sonora, brousse semi-aride, savane, forêt tropicale sèche ou humide, forêt de nuages, forêt subtropicale, bush australien et île tropicale. Le nom du biome s’affiche sous le nom du camp et dans la proposition de site. La carte des climats est une grille simplifiée faite à la main dans src/biomes.js. Les limites peuvent être décalées de plusieurs dizaines de kilomètres.

- Les sols colorent le terrain selon le biome, l’altitude, la pente, la proximité de l’eau et la couverture MapTiler : prairie, pelouse alpine, litière, aiguilles, humus tropical, latérite, savane, erg, reg, hamada, sable corallien, vase de mangrove, toundra, névé, éboulis, terra rossa, steppe, tourbière, sable volcanique, limon irrigué, champs et sebkha.
- 66 essences d’arbres sont dessinées à partir de 27 silhouettes. Les berges reçoivent des espèces riveraines, les oasis des palmiers dattiers, les vases tropicales des palétuviers. Les arbres d’alignement des rues adoptent une espèce de la région, sauf en climat tempéré.
- Des reliefs de décor occupent les parcelles libres : dunes, chaos rocheux, éboulis, graviers, termitières, touradons, touffes d’herbe et névés. Ils disparaissent sous les constructions comme les arbres.
- Les nouveaux relevés distinguent mer, sable, zones humides, broussailles, prairies, cultures et glace. Les camps existants conservent leur relevé et déduisent ces classes de l’ancienne couverture. Les jardins et monuments gardent leur végétation propre.

## Rendu

Le terrain est découpé en secteurs de 12 unités. La caméra écarte les secteurs hors champ et la souris teste seulement les secteurs que traverse son rayon. Au dézoom, les arbres se simplifient, les petits détails et les ombres disparaissent. Le terrain et les données du camp restent en mémoire. Lors du passage au jour suivant, seuls les chantiers qui avancent changent de géométrie.

Chaque bâtiment est mis en cache avec son voisinage immédiat. Une construction ne régénère que les bâtiments dont une case ou un voisin change, et seuls les secteurs touchés repartent vers la carte graphique. Les trajets des habitants sont recalculés après l’affichage, quand le navigateur est libre.

À caméra fixe, la ville et sa profondeur restent en cache. Pendant un déplacement de caméra, la ville et les personnages sont dessinés en un seul passage. Les personnages et les attelages partagent quatre ensembles de formes 3D. Seuls les trajets en cours dans le champ de la caméra sont dessinés, dans la limite de 168 à la fois, convives compris. Les figurines se simplifient puis disparaissent en dézoomant. Le calcul de **Flux** conserve tous les trajets. Le [bilan de performance](PERFORMANCES.md) complète les [premiers essais de charge](PERF.md).

## Carrière et navigation

- **R** sélectionne la carrière dès le premier jour. Le coût initial est de 8 bois. Survoler une parcelle libre pour voir le bâtiment avant de cliquer.
- Dans **Bâtir → Port de plaisance**, cliquer près de la rive puis sur l’eau. La pierre laisse place à un ponton en bois. Chaque ensemble de pontons reçoit un phare dont la hauteur suit la longueur du quai. Le modèle breton porte des bandes noires et blanches. Les manoirs et châteaux déterminent le nombre de familles de plaisanciers. Leur surface habitable et les banques, bijouteries et études de notaire permettent de passer des voiliers aux catamarans puis aux yachts, dans la limite des places disponibles. Sans famille notable, les pontons restent vides.
- Pour **Port**, **Port de plaisance** ou **Quai**, basculer de **Grille** à **Libre** pour choisir les deux points exacts. On peut prolonger une digue depuis une construction du même type. Le port marchand garde deux halls au maximum. Leurs hauteurs et celle du phare suivent la capacité cumulée.
- Dans **Bâtir → Port** en mode grille, la caméra vise une rive disponible. Le premier quai coûte 14 bois et 10 pierres par défaut. Il suffit d’une eau libre devant la parcelle menant, à cinq cellules au plus, à un chenal qui atteint le bord du terrain étudié : un bras étroit ou une berge peu profonde conviennent.
- Poser une rue contre chaque port et la prolonger vers les halles, les logements et les ateliers. Dans **Routes, ports et poste → Port**, choisir le deuxième camp et ouvrir la ligne. Les envois manuels peuvent inclure douze visiteurs disponibles par niveau, dans la limite de la capacité restante. Les échanges automatiques démarrent au jour suivant.
- Le bouton ⚓ de la destination montre les mouvements du jour. Les voyageurs rentrent chez eux. Les réserves sont débitées au départ et créditées à l’arrivée, même si la ligne ferme en chemin. Les animations rejouent les événements de la journée sans modifier les stocks.
- Ouvrir la ligne cherche un chenal continu sur les tuiles d’eau MapTiler : mers, lacs et fleuves. Le relevé est plus fin (1024 pixels) et le lissage ne garde un point que s’il reste sur l’eau, si bien qu’une ligne fluviale suit les méandres sans couper les boucles. Les lignes déjà ouvertes sont recalculées une fois en arrière-plan. Le tracé reste au milieu du lit, franchit une langue de terre de quelques pixels (écluse ou pont absents des données) et refuse un isthme large. Il est ensuite lissé en courbes et dessiné en pointillés sur le globe. Le délai suit cette distance navigable, à 60 km par jour.
- Cliquer sur le port le surélève, jusqu’au niveau 8 par case. Cliquer sur une case voisine l’étend le long de la côte, vers la terre ou en bordure d’eau. Le chenal d’arrivée reste dégagé. Les bâtiments partagent une orientation, un parvis et un phare. Retirer les ailes avant de supprimer le bâtiment principal. Le plus petit port détermine la capacité de la ligne, à raison de 40 marchandises et 12 voyageurs par jour et par niveau cumulé. Les carrières et mines d’or montent jusqu’à 7 gradins.
- **Voirie → Quai** vise une rive proche. Deux clics près de l’eau suffisent, y compris en léger retrait ou dans l’eau. Le chemin s’adapte au rivage et réutilise les quais déjà construits. Les bancs alternent avec les palmiers en pot jusqu’à 50° de latitude absolue, puis avec des feuillus.
- Un café, bar ou restaurant bordant une place aménage sa façade avec des tables. Les convives se voient en zoom rapproché. Le centre reste dégagé pour la circulation.

[Port et promenade](../captures/web/port-promenade.jpg) · [Mesures du rendu](PERFORMANCE.md) · [Ligne sur le Rhône](../captures/web/rhone.jpg) · [Départ](../captures/web/port-depart.jpg) · [Arrivée](../captures/web/port-arrivee.jpg) · [Liaison en mer](../captures/web/liaison-mer.jpg) · [Liaison par le Rhône](../captures/web/liaison-fleuve.jpg)

## Tracé guidé, vélos et météo

- **Grille** est activée par défaut. Clique dessus pour passer en mode **Libre**. Avec un outil de bâtiment ou de rue simple, glisse un coin du terrain pour ajuster toutes les parcelles qui le partagent. Le déplacement est limité à 41 % d’une case et les angles trop aigus sont refusés. Annuler et rétablir fonctionnent aussi sur les coins. Réactiver la grille conserve ces modifications.
- **Voirie → Piste cyclable** se trace en deux clics, même en diagonale. Garde Maj au deuxième clic pour prolonger. Les autres rues simples acceptent aussi les diagonales en mode libre. Les boulevards conservent leur double emprise. Les trajets privilégient les pistes, avec un facteur de vitesse de 2,35 sur leur longueur. Des promenades animent aussi les pistes isolées à partir de trois cases dans les camps habités.
- **Météo** règle la brume, la pluie, la neige et la nuit dans la vue du camp. Les flocons blanchissent progressivement les sols et les toits ordinaires. La pluie ou **Faire fondre** réduit la couverture. Ces réglages visuels sont indépendants du calendrier et réinitialisés à la fermeture de la vue.
- Les figurines visibles sont prioritaires pendant les mouvements de caméra. Si le rendu ralentit, leur horloge se suspend. Aux carrefours saturés, le moteur sélectionne les vélos avant leur départ pour limiter les superpositions. **Flux** comptabilise tous les trajets.

[Voir la piste de jour](../captures/web/piste-cyclable.jpg) · [Voir le quartier sous la neige de nuit](../captures/web/nuit-neige.jpg)

## Partie en ligne et sauvegarde

[Jouer sur Cloudflare](https://mapzero.etiennepichotdamon.workers.dev/)

La simulation et les sauvegardes fonctionnent dans le navigateur. Reprendre un camp déjà enregistré charge la scène locale sans initialiser l’atlas. Le globe, les relevés et certains trajets entre camps nécessitent MapTiler. Sur Cloudflare, publier également le fichier _headers de dist pour activer le cache des fichiers à nom versionné. Vérifier les origines autorisées et les limites du compte MapTiler avant l’ouverture au public.

L’anglais est sélectionné à la première visite. Dans ⚙, choisir Français ou English. Le changement enregistre la partie puis recharge la page. Le stockage local du navigateur est propre à chaque origine, profil et appareil. Les parties de localhost restent donc séparées des parties en ligne.

Le menu ⚙ permet de télécharger le jeu sauvegardé en JSON. Au retour au globe, choisir **Exporter et quitter** pour télécharger une copie. La fermeture directe de l’onglet utilise l’alerte standard du navigateur lorsque des changements restent à exporter. Le fichier contient la simulation et ses terrains. La caméra et la langue restent des préférences locales. Le jeu ne propose pas d’import de fichier.

Pour publier une mise à jour depuis le dossier web avec le CLI Cloudflare connecté au bon compte et la variable de style configurée, exécuter `npm ci`, `npm test`, `npm run build`, puis `cf deploy dist --dry-run` et `cf deploy dist`. Seul le dossier dist est publié. Un push GitHub seul ne redéploie pas le jeu.

### Vie des quartiers

Dans **Accès**, choisir un quartier pour le cadrer ou l’événement du jour pour trouver ses étals. Le programme suit une semaine et dépend des lieux présents. Les cartes Habitat, Commerces, Tourisme et Centralité affichent une estimation locale sur 100. Survoler une rue pour consulter ses passages et son heure de pointe. L’horloge anime une journée, le bouton Jour suivant fait avancer les stocks, les fêtes et l’usure des sentiers.

Dans **Voirie**, choisir un profil puis cliquer sur un tronçon existant pour le modifier. La piste cyclable occupe une case et le boulevard cyclable deux cases, de part et d’autre du tracé, y compris sur les rampes du pont cyclable. Pour une passerelle couverte, choisir Rue piétonne, Galerie couverte, puis Pont. Les escaliers épousent les pentes sèches admissibles. Pour transformer un sentier, sélectionner le chemin de terre puis Aménager le chemin.

Les arrivées extérieures utilisent le port. Les escales apportent quelques matériaux manquants, des vivres et jusqu’à huit touristes selon les attractions. Les arrivées maritimes des camps du joueur sont prioritaires. Les destinations terrestres correspondent à des camps réellement fondés.


Le panneau **Vie des quartiers** propose jusqu’à trois actions compatibles avec les réserves et les emplacements disponibles. Un clic sélectionne l’outil et éclaire les parcelles possibles. La construction ou la suppression demande un clic sur la carte. Échap annule la sélection.

Les stocks affichent la variation nette du dernier changement de jour. Survoler une ressource pour distinguer production, échanges, chantiers et exports. Avant le premier bilan, seule la production brute est affichée. Les ventes hors territoire de bois, de pierre, de briques et de fer sont limitées au cinquième de la production supplémentaire disponible, arrondi vers le bas.

## Terrain généré et météo

**Explorer des régions → Jouer sans carte** ouvre le générateur. Ajouter `?local` à l’adresse pour démarrer directement sans charger MapLibre ni contacter MapTiler. Un échec de chargement du globe ou un refus HTTP 401, 402, 403 ou 429 des données cartographiques propose aussi ce mode. **Revenir au globe** réessaie la carte.

Chaque code du catalogue géographique donne un point de référence pour le climat et le style architectural. La géographie est fictive. Choisir une plaine, des collines ou des hauts plateaux, puis l’intérieur des terres, la côte ou une baie. Les camps générés restent accessibles dans la liste des camps. Ils peuvent grandir sur leur terrain mais ne figurent pas sur le globe et ne créent pas de liaisons géographiques. Après modification de `public/regions.json`, régénérer l’index compact avec `node scripts/local-regions.mjs`.

Dans **Météo**, **Brume lointaine** règle le voile à distance. La case **Brouillard** ajoute des nappes de 1 à 15 m avec tous les temps. Elles sont plus légères en ville et se prolongent en mer.

**Voir l’horizon** incline la caméra. **Aurores boréales** le fait automatiquement et rétablit l’inclinaison précédente à la sortie si elle est restée inchangée. Par mauvais temps, dézoomer fait apparaître les nuages. En mode **Orage**, la foudre vise les points hauts du paysage et les toits. Le réglage système de réduction des animations désactive les éclairs.

Monter **Sons d’ambiance** dans **Météo** pour entendre les vagues, les passants, les sabots et les échoppes autour du centre de la vue. Le volume démarre à zéro. Les sons sont synthétisés localement. Dézoomer les atténue.

## Statistiques et retours des joueurs

Les envois sont désactivés par défaut. Dans **⚙**, les joueurs peuvent copier leur signalement ou leur suggestion. Pour activer l’intégration ultérieurement, définir `VITE_POSTHOG_TOKEN` avec le jeton public de projet et `VITE_POSTHOG_REGION` avec `eu` ou `us` dans `.env.local`, puis recompiler. Toute variable Vite est publique. Ne jamais y placer de clé personnelle.

Une fois configuré, l’envoi explicite d’un message crée `bug_reported` ou `feature_requested` avec un identifiant aléatoire indépendant, le texte, la langue et le format d’écran. Ces événements sont à filtrer dans PostHog. Aucun ticket externe n’est ouvert.

Les mesures d’usage nécessitent un accord séparé dans les réglages. Do Not Track, Global Privacy Control et le mode de test `?essai` les désactivent. Un identifiant de navigateur aléatoire permet de comparer les visites après accord. Le retrait de l’accord supprime cet identifiant et les événements en attente. Les mesures sont regroupées par lots de 24 ou 20 secondes, puis lors du masquage de la page. En cas de panne, les mesures sont abandonnées. Les formulaires conservent le texte à réessayer.

Suivre la progression avec `game_opened`, `camp_founded`, `first_build` et `day_advanced`. Le premier chantier correspond à la première modification réussie hors suppression de la session. Comparer les résultats de `build_action` par outil en additionnant `count`. Surveiller `save_failed` et comparer `weather_changed` par format d’écran. Les actions antérieures à l’accord ne sont pas enregistrées. Aucun enregistrement de session, nom de camp, courrier, coordonnée ni sauvegarde n’est joint automatiquement. Les envois utilisent directement [l’API par lots de PostHog](https://posthog.com/docs/api/capture).
