# MapZero · rendu 3D et marge de progression

## Diagnostic

Le téléchargement de la partie locale reste assez compact pour de la 3D. Le coût du rendu peut en revanche être élevé sur un quartier dense. La ville en mouvement présente le risque principal, suivie de la construction initiale de la scène. La marge est meilleure pour des variations de matériaux, des évènements locaux et des silhouettes que pour une augmentation générale du nombre d’objets animés.

## Mesures locales

Scène de test générée avec 441 cases occupées dans un carré de 21 × 21, 750 habitants, maisons de trois niveaux, restaurants et voies romaines. Chromium automatisé, fenêtre de 1 280 × 900, échelle 1, Vite en développement. Les demandes HTTPS sont bloquées pour isoler la ville et éviter de solliciter les services de cartographie. Les mesures excluent donc les tuiles, le globe en ligne et les sauvegardes du joueur.

| Indicateur | Avant cette passe | Essais intermédiaires | Deux derniers essais |
|---|---:|---:|---:|
| Caméra fixe, cadence du navigateur | 50 Hz | 18 à 55 Hz | 60 et 60 Hz |
| Déplacement proche | 19 Hz | 21 à 45 Hz | 60 et 60 Hz |
| Déplacement en vue générale | 37 Hz | 35 à 60 Hz | 60 et 60 Hz |
| Entrée dans le camp, jusqu’au canevas visible | 2,26 s | 2,24 à 3,61 s | 1,27 et 0,65 s |
| Mémoire JavaScript rapportée | 81 Mo | 68 à 81 Mo | 68 et 77 Mo |

Ces fenêtres de 65 rappels d’animation sont courtes. La caméra se déplace en fonction du temps écoulé, donc le cadrage varie aussi. La cadence indique combien de fois le navigateur donne la main à la page. Les personnages peuvent être actualisés moins souvent. Ces essais ne permettent ni de garantir 60 images affichées par seconde, ni d’attribuer toute la différence aux changements de code. Les essais intermédiaires incluent des versions différentes du réglage adaptatif. Il manque des mesures sur Safari, mobile, écran Retina et sur une ville à plusieurs milliers d’habitants.

À 60 Hz, le budget pour une image est d’environ 16,7 ms selon [Rendering performance, web.dev](https://web.dev/articles/rendering-performance/). Sur les deux derniers essais, 95 % des intervalles sont d’environ 18 ms ou moins. Le plus long blocage du fil principal sur la page atteint encore 334 à 769 ms. Les deux fenêtres proches ont soumis environ 300 appels WebGL et 491 000 triangles par rappel contre 4 appels et 41 000 triangles caméra fixe. Ces estimations incluent les passes annexes et dépendent du cadrage. Le cache de profondeur et de couleur est précieux.

### Chargement et mémoire

Le build Vite produit environ 588 ko compressés avec gzip, dont 354 ko de JavaScript principal, 212 ko pour la vue village chargée à la demande, 17 ko de CSS et 3 ko pour l’atelier. Deux fichiers JavaScript dépassent le seuil d’avertissement de Vite de 500 ko avant compression. Ce ne sont pas des mesures de mémoire vive.

La mémoire JavaScript est une estimation fournie par Chromium. Elle exclut notamment la mémoire vidéo, les ressources du pilote et une partie des allocations natives. Une seule image RGBA de 1 280 × 900 prend environ 4,6 Mo à échelle 1 et 11,8 Mo à échelle 1,6. Les tampons de profondeur, l’anticrénelage, les ombres et les textures s’ajoutent. Les données des camps restent disponibles pour la simulation, avec une seule scène de camp active.

### Indicateurs Web

Sur les deux dernières ouvertures locales, la plus grande peinture de contenu observée arrive en 72 à 108 ms. Elle porte sur l’interface initiale. Le plus grand décalage de mise en page isolé vaut 0,128. Le plus long évènement observé prend 176 à 264 ms. Ces deux dernières mesures ne sont ni un CLS cumulé ni un INP terrain. Une évaluation de production demanderait le chargement complet des cartes et des sessions réelles.

## Changements et priorités

1. **Caméra et reflets de l’interface.** La résolution baisse si le rythme ralentit en mouvement. Les détails coûteux sont filtrés, les petites pièces emploient des formes simplifiées et les éléments décoratifs fins ne projettent plus tous des ombres. Le flou de bordure s’efface en mouvement ou si le navigateur peine, le voile clair reste visible.
2. **Animation locale.** Les clients utilisent les mêmes lots d’instances que les autres personnages. Au maximum 32 clients visibles en plan rapproché partagent la limite de 168 acteurs. En déplacement allégé, l’horloge des figurines et des précipitations se fige. Le budget des personnages reste identique. Les clients sont décoratifs, sans incidence sur les emplois ou les stocks. Les calculs du globe sont espacés quand la carte est cachée.
3. **Prochaine priorité technique.** Découper la préparation du maillage et le calcul des trajets sur plusieurs images ou dans un Worker. Réserver les préchargements aux secteurs proches. Mesurer ensuite les temps de trame sur un trajet de caméra identique pendant 30 secondes, avec plusieurs densités et résolutions.
4. **Prochaine priorité de jeu.** Faire vivre les quais selon les arrivages avec caisses, porteurs et marchés temporaires. Moduler l’occupation des terrasses selon l’heure et les commerces desservis. Des variations saisonnières de feuillage et des voiles aux couleurs des camps sont peu gourmandes en géométrie. Tester les reflets d’eau simplifiés en dernier, à proximité seulement.

## Refaire le test

Avec le serveur Vite sur le port 5180, lancer `node scripts/benchmark.mjs` dans le répertoire web. Le script utilise Playwright et Chromium, disponibles séparément du jeu. La variable `PLAYWRIGHT_MODULE` accepte le chemin du module si celui-ci est installé ailleurs. Le scénario emploie un contexte isolé et une sauvegarde de session temporaire.

## Contrôle local avec météo et vélos

Sur une variante du scénario Chromium ci-dessus, la pluie nocturne a ajouté un appel de dessin à caméra fixe (5 contre 4). Les fenêtres de 65 rappels ont donné 60 Hz à caméra fixe, en rotation et en déplacement, avec un 95ᵉ percentile de 18 à 19 ms. Le test avec rotation comprenait un clic de rotation puis la fin de son mouvement. Le temps d’entrée dans le camp a atteint 5,15 s sur cet essai, avec une tâche de 1,93 s sur le fil principal. Ces observations ponctuelles en cours de développement ne mesurent pas la cadence sur un téléphone.

Les précipitations emploient 1 200 points animés par le processeur graphique. Le manteau neigeux évolue par paliers de 5 % pour conserver le cache de la scène entre les changements. Les fenêtres et les halos au sol utilisent des matériaux émissifs sans lumière dynamique par fenêtre. Les vélos, remorques et brouettes partagent les quatre lots de géométries des habitants. La sélection visuelle des vélos se fait sur le trajet entier avant le départ pour éviter leur disparition au milieu d’un carrefour.
