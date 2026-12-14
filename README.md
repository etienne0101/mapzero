# MapZero · Web

Ouvrir **MapZero Web.command** pour la version solo MapLibre. [Guide et paramètres](web/README.md).

# MapZero · prototype Mac

Double-cliquer sur Lancer.command dans le Finder. Le moteur officiel Godot 4.5.1 est dans .runtime/Godot.app sur ce Mac. Il reste hors Git. Pour un autre poste ouvrir jeu/project.godot dans Godot 4.5.1 et lancer la scène principale.

## Essai

1. Sélectionner Les Rives ou Les Cimes. Les deux groupes de 100 sont jouables à la main. Le groupe change le nom et les toitures.
2. Faire glisser la Terre, zoomer, cliquer sur une terre émergée. Les raccourcis Pô, St-Laurent et Nil centrent le globe sur trois zones équipées de données locales.
3. Fonder le village ou ouvrir un camp. Ouvrir **Plans / 15** pour parcourir les propositions avec les flèches. Chaque plan est modifiable. Changer de plan écarte les modifications temporaires. Retour ou Échap restaure le village. Adopter remplace tout le plan et crée une archive avant-plan si le village contenait des constructions. Annuler restaure le plan précédent dans la session.
4. Utiliser les outils 1 case, 4 en ligne, 2 × 2, 3 × 3 et Anneau. R tourne la rangée. Un clic bâtit, un autre ajoute un étage du même usage, dans la limite de six. Le clic droit enlève un niveau du motif. Un changement d’usage remplace les cases touchées.
5. Q et E font pivoter la caméra, V bascule entre la vue oblique et la vue plongeante. Glisser pour déplacer, défiler pour zoomer. Le conseil suit la progression école, papeterie et bibliothèque avec des suggestions écrites à l’avance.
6. Terre ou Échap pour revenir au globe. Deux camps au maximum par partie. Nouvelle partie archive la sauvegarde après confirmation.

### Formes à essayer

- Tracer quatre maisons côte à côte pour réunir les toits, puis cliquer à nouveau pour construire la galerie.
- Poser un carré plein de 3 × 3. Les terrasses jointives se prolongent. Un escalier cherche un côté libre pour accéder au premier niveau.
- Ajouter un anneau d’un étage sur la même emprise et avec le même usage. Le centre devient un patio surélevé. Appliquer l’anneau seul sur terrain vide forme une cour au sol.
- [Voir les 15 plans en images](captures/atelier/Plans.html). Chaque capture vient du moteur.

Sauvegardes sous ~/Library/Application Support/Godot/app_userdata/MapZero/ dans mapzero-1.json. Les archives datées peuvent être restaurées en copiant leur contenu dans ce fichier, jeu fermé.

## Cartographie

Le globe orthographique utilise les coordonnées géographiques sur une sphère. Les hauteurs modulent la lumière et la couleur de la mer, sans déformer la sphère. Le bouton Brume active les nuages animés et la brume simulée. Le relief mondial échantillonné tous les 0,088° est indicatif. La couverture en altitude s'arrête à 85° de latitude. Les trois sites préréglés utilisent une interpolation de tuiles de niveau 12 (environ 27 à 33 m par échantillon). Les cases de 5 m sont terrassées et le dénivelé est limité à 10 m autour du centre. Ailleurs, l’atelier est plat. Les cours d’eau restent sur le globe. Leur tracé est généralisé à l’échelle régionale et leur largeur est graphique. Les teintes de végétation sont une interprétation de la couverture naturelle.

- [Natural Earth](https://www.naturalearthdata.com/) en domaine public, NE2_50M_SR_W et couches au 1:10 000 000 land, lakes, rivers_lake_centerlines. Les rives larges viennent aussi du masque des terres.
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) via AWS. [Crédits complets des fournisseurs](jeu/atlas/CREDITS.md). Tuiles Terrarium reprojetées et rééchantillonnées. Données embarquées pour une utilisation sans réseau.
- Pour régénérer l’atlas, extraire les archives Natural Earth dans un dossier avec les 256 tuiles Terrarium mondiales nommées 4-X-Y.png. Exécuter `python3 outils/atlas.py DOSSIER` avec NumPy et Pillow. Les quatre tuiles locales z12 restent dans jeu/atlas.
- Test de la version de développement sur Mac avec `mkdir -p /private/tmp/mzdata` puis `.runtime/Godot.app/Contents/MacOS/Godot --path jeu --quit-after 200 -- --test`. Vérifier MAPZERO TEST OK et l’absence d’erreur de script. Les captures sont écrites dans /private/tmp/mzdata et la sauvegarde de test est distincte.

## Limites

Atelier de construction en grille carrée, sans économie, habitants animés, météo ou IA connectée. Le conseil conserve une décision sans la simuler. Les dessins de concept ne sont pas des captures. Les captures actuelles sont dans captures/atelier. Les anciennes vues restent dans captures/.
