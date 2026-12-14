# Performance de la vue de camp · 13 décembre 2026

Mesures sur MacBook Air M3 (sans ventilateur, 24 Go), Chrome (ANGLE Metal), fenêtre 1440 × 900 en Retina (DPR 2, rendu plafonné à 1,6). Villes de test générées par script : rangées de maisons et d’ateliers de 1 à 4 étages le long de voies romaines, avec un jardin et une cathédrale. Le globe MapLibre n’a pas été mesuré.

## Ce qui ramait

| Situation | Cause |
|---|---|
| Tourner ou déplacer la caméra pendant que les habitants circulent | À chaque image, la ville entière était rendue dans une texture multiéchantillonnée puis recopiée plein écran sous les personnages, parfois deux à trois fois dans la même image (caméra + animation). Environ 30 ms par image, soit ~33 fps. |
| Construire un bâtiment | Tout le bâti (≈ 510 000 éléments pour 2 800 cases) était régénéré puis renvoyé entièrement à la carte graphique. 358 ms de gel à 2 800 cases. |
| Tracer une rue | Même reconstruction des rues et recalcul complet des trajets de tous les habitants à chaque case. |
| Survoler la ville | Chaque mouvement de souris testait le rayon contre tous les triangles des toits et des murs : jusqu’à 4,8 ms par événement. |

## Ce qui a changé

- **Un seul passage pendant les mouvements de caméra** (`life.js`). Caméra en mouvement : la ville puis les personnages sont dessinés directement à l’écran. La copie en cache n’est refaite qu’une fois la caméra immobile depuis 250 ms. L’animation ne redessine plus une image déjà dessinée par la caméra.
- **Cache par bâtiment** (`architecture.js`, `village.js`). Chaque groupe de cases est identifié par ses cases, l’anneau de ses 8 voisins et le style. Un bâtiment inchangé rejoue ses instances, son toit et son enveloppe de sélection sans être régénéré.
- **Envoi au GPU limité aux secteurs touchés** (`batches.js`). Un secteur dont le contenu n’a pas changé garde son maillage. Les formes de base sont partagées au lieu d’être copiées dans chaque paquet. Les matrices sont calculées directement dans des tableaux typés.
- **Trajets** (`traffic.js`, `life.js`). Un parcours en largeur par point de départ, réutilisé pour toutes les destinations, au lieu d’un par paire. Itinéraires identiques, vérifié sur 4 000 paires. Le plan de circulation est recalculé quand le navigateur est libre, une seule fois pour un tracé de plusieurs cases.
- **Animation adaptative** (`life.js`). Les personnages bougent à 60 images/s tant que les images tiennent leur rythme, et repassent à 30 sur une machine chargée ou chaude.
- **Ombres 2048** (`village.js`). Carte d’ombres deux fois plus fine, contours des arbres et des toits plus nets. Sans coût en rotation, car elle reste en cache.
- **Sélection à la souris** (`batches.js`, `village.js`). Toits et murs découpés en secteurs de 12 unités, testés seulement si le rayon les traverse. Au plus un test par image.

Le rendu est identique au pixel près avant et après, y compris après une modification incrémentale (comparaison automatique de captures, vue rapprochée et vue d’ensemble).

## Avant / après

Ville de 2 800 cases sauf mention.

| Mesure | Avant | Après |
|---|---:|---:|
| Rotation avec habitants visibles, intervalle médian, machine au repos | 28–32 ms (≈ 33 fps) | 16,7 ms (60 fps) |
| Idem, images de plus de 20 ms sur 80 | 54–75 | 0–1 |
| Idem, machine chargée (autre tâche à 46 % CPU), 3 essais alternés | 35 / 55 / 39 ms | 31 / 19 / 22 ms |
| Animation des habitants, caméra fixe | 30 images/s | 60 images/s, 30 si la machine ne suit pas |
| Clic bâtiment · 440 / 1 330 / 2 800 cases | 53 / 176 / 358 ms | 17 / 22 / 36 ms |
| Clic bâtiment · 4 800 / 8 800 cases | non mesuré | 53 / 96 ms |
| Clic rue · 2 800 cases | 71 ms | 11 ms |
| Survol, coût par événement | 4,8 ms | 0,7 ms |
| Construction initiale de la vue | 650–790 ms | 400–670 ms |

Les mesures de durée varient de ±20 % d’une exécution à l’autre selon la fréquence de la puce. Les ordres de grandeur sont stables.

Coût mémoire : le cache de bâtiments garde une seconde copie des instances en mémoire JavaScript. Estimation d’environ 40 Mo pour 2 800 cases (≈ 510 000 instances × 80 octets), non mesurée.

## Marges de qualité

Tests sur la ville de 2 800 cases et sur une ville de 8 800 cases, en rotation avec habitants visibles, à 60 Hz. Une image « lente » dépasse 20 ms.

| Réglage | 2 800 cases | 8 800 cases | Verdict |
|---|---|---|---|
| Base : pixelRatio 1,6, ombres 1024 | 60 fps au repos | médiane 17,2 ms, 24–32 images lentes sur 80 | À la limite sur une ville très dense plein écran |
| Ombres 2048 | identique à l’actuel | identique à l’actuel | **Appliqué.** Les ombres sont en cache, recalculées seulement quand la vue change de secteur ou de niveau de zoom |
| pixelRatio 2 (Retina natif) | 25 ms, 76/80 lentes | 23 ms, 67/80 lentes | Non. Le coût vient du nombre de pixels à colorier |
| « Ultra » : pixelRatio 2, ombres 2048 douces | 35 ms | 36 ms | Non |
| Ombres recalculées à chaque image | 22 ms | 27 ms, 78/80 lentes | Non. Garder le cache d’ombres |
| 512 personnages au lieu de 128 | animation à 60 fps : 44/150 lentes | 65–75/150 lentes | Non. 128 reste le bon plafond |
| Animation à 60 fps, 128 personnages | 0/150 lentes | 0/150 lentes | **Appliqué**, avec repli à 30 fps |

Côté construction, un clic reste sous 100 ms jusqu’à 8 800 cases occupées (≈ 1,4 km² à 12,5 m la case). C’est plus que le territoire de départ d’environ 1 km² (6 400 cases), et un camp agrandi plafonne à 145 × 145 cases. La taille de ville n’est plus un frein à l’édition.

En résumé, sur ce Mac :

- **Marge utilisée** : ombres 2048 et animation à 60 fps, toutes deux appliquées. Il reste une petite marge pour du détail géométrique hors champ, car les secteurs invisibles ne coûtent presque rien.
- **Pas de marge** pour le Retina natif (pixelRatio 2) ni pour des ombres recalculées en continu : la carte graphique est déjà autour de 12 ms par image (mesure bruitée) sur une vue de ville dense plein écran.
- **Pistes si l’on veut monter la qualité d’écran** : masquer les petits détails de façade (fenêtres, poutres : environ 6 ms par image d’après une mesure bruitée) au zoom intermédiaire et pas seulement au zoom lointain, passer l’anticrénelage matériel à un filtre plein écran plus léger, ou n’activer le Retina natif qu’à caméra immobile.
- Le MacBook Air n’a pas de ventilateur. Après quelques minutes de charge continue ou avec une autre tâche lourde en parallèle, les temps augmentent de 20 à 50 %. Les chiffres « au repos » sont ceux d’une machine froide.

## Reproduire

Lancer Vite sur :5180, puis depuis web :

- `PLAYWRIGHT_MODULE=… METAL=1 node scripts/profile.mjs` pour les quatre scènes réduites d’origine.
- `PLAYWRIGHT_MODULE=… SIZES=6x8,18x24,36x40 node scripts/heavy.mjs` pour les grandes villes : rotation, survol, clic bâtiment, clic rue, sauvegarde. Sans limite de rafraîchissement, les temps de rotation y mesurent surtout le processeur.

Les tests à 60 Hz avec chronométrage GPU et les comparaisons de captures ont été faits avec des scripts ponctuels non conservés.
