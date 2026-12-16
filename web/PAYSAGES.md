# Paysages et météo

Dans un camp, cocher **Météo → Brouillard** indépendamment du temps choisi. Sur téléphone, ouvrir **•••** en premier. **Brume lointaine** contrôle la perspective atmosphérique. Les nappes commencent à 5 m. La commande de hauteur va de 1 à 15 m et les ondulations créent des écarts locaux. Pour voir le paysage pilote, choisir **Jouer sans carte**, France, FR-13, Hauts plateaux, Baie.

## Une seule recette de terrain

[Les paramètres de surface](src/surface.js) alimentent le même fragment GLSL dans [paving.js](src/paving.js). Les 18 biomes de [biomes.js](src/biomes.js) conservent leurs sols et leurs arbres. Une famille de paramètres règle la couleur de la roche, le couvert, le sable, les eaux peu profondes et le large, puis la pente de transition, la fréquence du bruit, les herbiers, les rides éoliennes et la limite de neige. La pente vient des différences de hauteur à 9 m de part et d’autre des sommets du maillage. Deux parcelles qui partagent un sommet reçoivent la même normale, y compris après déplacement de ce sommet. L'altitude absolue combine la hauteur du sommet avec l'altitude de référence du camp. Les détails se résorbent selon l'empreinte du pixel.

| Famille | Rendu | Adaptation possible des volumes |
| --- | --- | --- |
| Méditerranée | Calcaire, prairies, garrigue, herbiers | Affleurements étagés et pins déjà actifs |
| Bretagne | Granit, lande et eau atlantique | Raccourcir et arrondir les blocs, teinter les fissures de lichen |
| Nord et montagne | Roche froide et limite de neige plus basse | Réduire les arbustes et incliner les dalles |
| Déserts | Reg, hamada et rides de dunes | Allonger les tables rocheuses selon le vent |
| Tropiques | Sable clair, lagon et végétation des sols humides | Aplatir les bancs et espacer les mangroves |

Les volumes méditerranéens sont définis dans [limestone.js](src/limestone.js). Le générateur réserve un voisinage de parcelles pour le décor et l'invalidation des secteurs de 12 unités. La construction garde la priorité. Un affleurement ou un pin parasol se réduit à une silhouette à distance. Les teintes et les embranchements dépendent de la graine du camp.

[Le littoral](src/coast.js) réutilise la texture RG de 145 × 145 pixels. R adoucit le contact avec l'eau. G distingue la mer et encode 0 à 18 m sur 7 bits. Une valeur positive ou nulle de field.depth[i] en mètres prime. Les baies locales ont un profil de fond calculé. Sur les relevés sans bathymétrie, la distance à la côte fournit une estimation. La transparence est une simulation optique par mélange du sable et de l'eau. L'écume suit le rivage lissé et le test de profondeur la masque derrière les pierres. Les blocs individuels ne disposent pas d'une simulation de ressac.

Les pentes douces laissent une plage avec une bande de sable humide. Les plus fortes exposent des strates et des blocs orientés vers la vallée ou la mer. [Les formations rocheuses](src/coast.js) suivent les hauteurs déjà présentes dans le camp, issues de Terrain-RGB de MapTiler ou du générateur local. Chaque élément de l’éboulis repose à sa propre altitude. Les petits graviers sont calculés dans le matériau du sol.

## Ciel et animation

- **Voir l’horizon** conserve le point visé et la direction du regard. À faible inclinaison, la limite de dessin du terrain se fond dans la brume. [Les aurores](src/sky.js) apparaissent uniquement dans les pixels de ciel laissés libres par le relief et les bâtiments.
- Les nuages se déplacent dans le repère du camp. La couverture augmente au dézoom sous la pluie, la neige et l’orage. Les éclairs visent les points hauts du terrain et des constructions présents dans le cadre. Les sommets sont répertoriés à l’entrée dans l’orage et après les changements du village.
- [Le brouillard](src/groundFog.js) utilise la profondeur de chaque surface visible et une carte du relief de 145 × 145 pixels. L’opacité s’atténue à mesure que le regard remonte les façades. La densité est plus forte sur la mer. Un second échantillon en vue rasante tient compte du terrain au premier plan.
- Les brins d’herbe partagent les lots de dessin des troncs. Les feuillages et les herbes portent un poids de flexion dans le canal alpha du cache. La brise réutilise les images déjà animées par temps clair. Elle ne déclenche aucun rafraîchissement supplémentaire au repos.
- [Les sons](src/ambience.js) restent inactifs tant que le volume est à zéro. Une fois activés, les boucles sont synthétisées dans un Worker à la première utilisation. Le mixage tient compte de la proximité de la mer, de l’activité à l’écran, des commerces et des étages de prestige du quartier.

## Coût du rendu

Comparaison sur le même camp côtier fictif avec forteresse et port, en vue oblique à un zoom de 0,44. Rendu logiciel hors navigateur avec Three.js et SwiftShader, 900 × 600 pixels. Les compteurs de la scène fixe et de la couche animée sont lus séparément après stabilisation de la caméra.

| Indicateur | Avant | Après |
| --- | ---: | ---: |
| Appels de dessin de la scène | 147 | 142 |
| Triangles de la scène | 56 910 | 56 490 |
| Appels de la couche animée par temps clair | 5 | 5 |
| Appels de la couche animée sous brouillard | 6 | 5 |
| Triangles de la couche animée sous brouillard | 11 214 | 4 030 |
| Triangles propres aux nappes | 7 184 | 0 |

Le ciel et les nappes utilisent la composition couleur et profondeur de [life.js](src/life.js). Les textures de bruit et de relief occupent ensemble environ 146 Kio de données brutes, allouées à la demande et libérées à la fermeture du camp. Aucun tampon supplémentaire à la résolution de l’écran. L’angle de vue, la résolution, les effets combinés et le matériel influent sur la cadence. Ces compteurs ne mesurent pas les FPS du navigateur.
