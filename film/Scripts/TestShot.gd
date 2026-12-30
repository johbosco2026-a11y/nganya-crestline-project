extends SceneTree

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var psky := ProceduralSkyMaterial.new()
	psky.sky_top_color = Color(0.12, 0.24, 0.5)
	psky.sky_horizon_color = Color(0.8, 0.6, 0.45)
	psky.ground_bottom_color = Color(0.06, 0.06, 0.07)
	psky.ground_horizon_color = Color(0.5, 0.42, 0.36)
	sky.sky_material = psky
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.8
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.0
	env.glow_enabled = true
	env.glow_intensity = 0.5
	env.ssr_enabled = true
	env.ssao_enabled = true
	var we := WorldEnvironment.new()
	we.environment = env
	world.add_child(we)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-35, -40, 0)
	sun.light_energy = 2.2
	sun.light_color = Color(1.0, 0.82, 0.65)
	sun.shadow_enabled = true
	world.add_child(sun)
	var ground := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(80, 80)
	ground.mesh = pm
	var gm := StandardMaterial3D.new()
	gm.albedo_color = Color(0.09, 0.09, 0.1)
	gm.roughness = 0.25
	gm.metallic = 0.1
	ground.material_override = gm
	world.add_child(ground)
	var path: String = "res://Assets/Nganya/Isuzu-NQR81-Nganya-33.glb"
	if OS.get_cmdline_user_args().size() > 0:
		path = OS.get_cmdline_user_args()[0]
	var t0 := Time.get_ticks_msec()
	var ps: PackedScene = load(path)
	print("load ms ", Time.get_ticks_msec() - t0, " scene ", ps)
	var bus := ps.instantiate()
	world.add_child(bus)
	_print_tree(bus, 0)
	var cam := Camera3D.new()
	cam.fov = 35.0
	world.add_child(cam)
	cam.look_at_from_position(Vector3(-11, 4.2, 11), Vector3(0, 1.6, 0), Vector3.UP)
	cam.current = true
	for i in 8:
		await process_frame
	var img := root.get_texture().get_image()
	img.save_png("res://output/test_shot.png")
	print("saved ", img.get_size())
	quit()

func _print_tree(n: Node, depth: int) -> void:
	if depth <= 2:
		var s := "  ".repeat(depth) + n.name + " [" + n.get_class() + "]"
		if n is Node3D:
			s += " pos=" + str((n as Node3D).position) + " aabb=" + str((n as Node3D).get_aabb() if n is VisualInstance3D else "")
		print(s)
	for c in n.get_children():
		_print_tree(c, depth + 1)
