extends SceneTree
func _init():
 var noise=FastNoiseLite.new()
 noise.seed=83
 noise.frequency=.008
 noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
 noise.fractal_octaves=6
 var im=noise.get_seamless_image(1024,1024)
 print(im.save_png("res://atlas/clouds.png"))
 quit()
