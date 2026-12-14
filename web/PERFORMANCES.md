# MapZero Web · Bilan du 13 décembre 2026

**Le jeu est léger à télécharger. La vue du camp reste fluide sur le M3 testé, mais une grande ville peut encore faire sauter une image lors d’une construction.** Le meilleur investissement graphique est le détail local visible de près. Pour agrandir les villes, la priorité reste le temps d’édition et la mémoire du bâti.

[Vue du jeu](../captures/web/circulation.jpg) · [Tracé de rue](../captures/web/trace-rue.jpg) · [Écran étroit](../captures/web/mobile.jpg) · [Halles](../captures/web/halles.jpg) · [Vitraux](../captures/web/vitraux.jpg) · [Espace naturel](../captures/web/espaces-naturels.jpg) · [Désert](../captures/web/arabie-ensemble.jpg)

## Dernière passe sur le bâti et les échanges

Les fenêtres utilisent une surface par ouverture. Chaque pan de maçonnerie affiche ses joints en une seule surface, ce qui évite de stocker une transformation par joint. Les sept essais précédents ont été rejoués avec le même matériel et les mêmes scripts. Les relevés ci-dessous remplacent les résultats historiques pour la version courante. La grille plus régulière change légèrement les objets visibles.

| Scène | Mémoire JS et tampons avant | Après | Rotation médiane | p95 |
|---|---:|---:|---:|---:|
| Cathédrale | 29,2 Mo | 29,7 Mo | 16,7 ms | 17,5 ms |
| Espace naturel | 29,4 Mo | 29,9 Mo | 16,7 ms | 17,7 ms |
| Rue de 39 cases | 37,9 Mo | 38,1 Mo | 16,7 ms | 18,1 ms |
| Quartier de 312 cases | 44,9 Mo | 42,7 Mo | 16,6 ms | 17,8 ms |
| 440 cases avec circulation | 68,2 Mo | 62,1 Mo | 16,7 ms | 18,3 ms |
| 1 328 cases avec circulation | 101,6 Mo | 80,8 Mo | 16,7 ms | 17,9 ms |
| 2 792 cases avec circulation | 157,8 Mo | 110,3 Mo | 16,7 ms | 18,3 ms |

Sur la plus grande ville, la mémoire mesurée baisse de 30 %. Une maison demande encore 22 ms de reconstruction, une rue 5 ms, la sérialisation 7 ms. La préparation initiale prend 284 ms. Les scénarios denses incluent des commerces mais ne reproduisent pas une ville entièrement couverte de châteaux ou d’universités. Les liaisons, les porches et les nouveaux plans ont été vérifiés séparément dans le navigateur.

Le jeu produit 2 431 305 octets, soit 849 919 octets avec gzip. Les nouveaux bâtiments, commandes et échanges ajoutent 7 789 octets compressés, moins de 1 %. Les anciennes mesures sont conservées ci-dessous pour comparaison.

## Poids du jeu avant cette dernière passe

| État de la version web | Fichiers de production | Avec gzip |
|---|---:|---:|
| Avant cette série de travaux | 3,219 Mo | 979 ko |
| Étape intermédiaire, avant la dernière refonte de l’interface et des mouvements | 2,388 Mo | 833 ko |
| Version vérifiée | **2,413 Mo** | **842 ko** |

La dernière étape ajoute 9 ko compressés. Sur toute la série, le volume baisse de 25 % brut et 14 % compressé. Les limites géographiques passent de 1 337 577 à 454 596 octets grâce au codage des écarts entre les points. La vérification retrouve les 84 429 points des 3 000 polygones. Les icônes et motifs sont dessinés par le jeu. Aucun téléchargement de modèles 3D ou de photos n’a été ajouté.

La taille indiquée additionne les fichiers de `dist`, y compris les modules chargés à la demande, et simule gzip par fichier. Elle exclut les tuiles, les polices ou autres données récupérées en ligne, les sauvegardes et le navigateur. Vite signale encore deux modules JavaScript de plus de 500 ko avant compression, celui de la carte et celui de la vue 3D. Leur chargement et leur compilation peuvent se sentir à la première ouverture.

Pour situer l’ordre de grandeur, les configurations minimales Windows publiées indiquent 250 Mo de stockage et 512 Mo de RAM pour [Banished](https://store.steampowered.com/app/242920/Banished/), 1 Go et 4 Go pour [Townscaper](https://store.steampowered.com/app/1291340/Townscaper/), 60 Go et 8 Go pour [Cities: Skylines II](https://store.steampowered.com/app/949230/Cities_Skylines_II/). Ces jeux installés couvrent des périmètres différents. Leurs exigences système ne permettent pas de déduire la RAM nécessaire à un onglet MapZero.

## Coût d’une rotation de caméra

Chromium 149.0.7827.55, Apple M3, ANGLE Metal. Scènes locales générées, sans réseau ni globe MapLibre. Les intervalles sont chronométrés entre images du navigateur. La médiane décrit le rythme courant. Le 95ᵉ centile, ou p95, indique le seuil que dépassent les 5 % d’images les plus lentes. À 60 images/s, le budget est de 16,7 ms par image, à 30 images/s il est de 33,3 ms.

### Petites scènes · 1 280 × 850, densité 1

Rotation après échauffement, circulation en pause, 40 intervalles. Les deux colonnes de mémoire comparent la version intermédiaire et la version vérifiée sur le même protocole.

| Scène | Médiane | p95 | Triangles sur l’image médiane | Mémoire avant | Mémoire finale |
|---|---:|---:|---:|---:|---:|
| Cathédrale de 64 cases | 16,7 ms | 17,8 ms | 17 416 | 29,1 Mo | 29,2 Mo |
| Espace naturel de 64 cases | 16,7 ms | 17,5 ms | 30 016 | 29,2 Mo | 29,4 Mo |
| Rue de 39 cases, 36 habitants | 16,7 ms | 18,3 ms | 73 320 | 42,5 Mo | 37,9 Mo |
| Quartier de 312 cases, 288 habitants | 16,7 ms | 17,9 ms | 227 832 | 49,4 Mo | 44,9 Mo |

Les deux maquettes isolées gagnent environ 0,2 Mo chacune. La mémoire des deux quartiers baisse de 9 à 11 %. À caméra fixe, le compteur du calque animé donne environ 54 mises à jour par seconde sur 2,2 secondes, comme avant la dernière passe. Il exclut le rendu direct utilisé juste après le mouvement de caméra.

### Grandes villes · 1 440 × 900, écran Retina simulé, rendu plafonné à 1,6

Ces villes comportent du relief, des arbres, des rues, des logements, des commerces, des ateliers et deux grandes zones. Rotation sur 90 intervalles, circulation active. Les huit éditions de test viennent après le comptage des cases. Les durées d’édition correspondent à la reconstruction côté JavaScript, hors historique, interface, sauvegarde, calcul différé des trajets et affichage final.

| Cases au départ | Rotation médiane | p95 | Maison | Rue | Préparation initiale | Mémoire finale |
|---:|---:|---:|---:|---:|---:|---:|
| 440 | 16,7 ms | 17,8 ms | 6 ms | 3 ms | 197 ms | 68,2 Mo |
| 1 328 | 16,7 ms | 18,6 ms | 14 ms | 4 ms | 256 ms | 101,6 Mo |
| 2 792 | 16,7 ms | 17,9 ms | 22 ms | 5 ms | 323 ms | 157,8 Mo |

À 2 792 cases, la seule conversion de la sauvegarde en JSON prend 6 ms. Une maison peut donc dépasser le budget d’une image avant même le prochain rendu. Au survol, le p95 atteint 22,1 ms. La préparation initiale mesure l’appel de création de la vue, avant la première image complète.

**Périmètre mémoire.** Somme du tas JavaScript et des tampons rapportés par Chromium après récupération des objets inutilisés. Les essais chargent directement la vue 3D via Vite. Ils excluent notamment la mémoire vidéo, le reste du navigateur et la vraie carte en arrière-plan. Ce sont des mesures ponctuelles, sans test thermique prolongé ni téléphone physique. Le test de Riyad utilise ses coordonnées sur un terrain synthétique. Le rendu logiciel sans accélération graphique peut être beaucoup plus lent.

## Où pousser la qualité

- **Monuments et paysage.** Une texture commune de 512 × 384 pixels regroupe les décors de façade. Des versions réduites filtrent les motifs lointains. Les détails trop fins s’effacent au dézoom. On peut enrichir les ornements de proximité en réutilisant ces surfaces. Les silhouettes lointaines du décor sont conservées et les branches, feuillages et éboulis détaillés sont générés par secteurs autour de la caméra. Le relief et la grille restent disponibles pour la simulation.
- **Circulation.** La simulation conserve tous les trajets pour la carte des flux. La vue anime au plus 128 personnes et attelages visibles. Le calcul des écarts se limite aux voisins. Les dépassements conservent leur côté, les épaules trop proches sont écartées et les pas suivent la distance réellement parcourue. Le test de groupe vérifie 720 images à quatre marcheurs. Les interactions aux carrefours restent une approximation.
- **Éditions et grandes villes.** Pour progresser encore, mesurer le clic complet avec l’interface et plusieurs camps, puis limiter les copies de l’historique aux parcelles modifiées et sérialiser uniquement les camps modifiés. Le cache de géométrie reste le poste à surveiller à plusieurs milliers de bâtiments.
- **Budget graphique.** Conserver les ombres en cache, le plafonnement de résolution et le repli de l’animation à 30 images/s. Les [essais de charge précédents](PERF.md) montrent que passer systématiquement en Retina natif ou quadrupler la foule visible consomme la marge disponible. La priorité est de stabiliser les images lentes avant de relever ces limites.

## Reproduire les essais

Dans `web`, lancer `npm run dev -- --port 5180 --strictPort`. Dans un autre terminal ouvert dans le même dossier, avec Playwright et Chromium installés, exécuter les commandes suivantes. Pour une installation externe, définir `PLAYWRIGHT_MODULE` avec le chemin absolu du module Playwright. Le réglage Metal cible macOS.

```sh
npm test
npm run build
METAL=1 node scripts/profile.mjs
SYNC=1 SIZES=6x8,12x16,18x24 node scripts/heavy.mjs
```

Sans `SYNC=1`, le script de charge retire la synchronisation de l’affichage. Ses intervalles ne sont alors plus comparables aux chiffres de rotation du tableau.
