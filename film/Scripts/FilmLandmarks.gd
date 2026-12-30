extends RefCounted

static func build(w) -> void:
	_kicc(w)
	_times(w)
	_britam(w)
	_uap(w)
	_stages(w)
	_neon(w)


static func _box(w, size: Vector3, pos: Vector3, mat: Material, yaw_deg: float = 0.0) -> MeshInstance3D:
	var m := BoxMesh.new()
	m.size = size
	var mi := MeshInstance3D.new()
	mi.mesh = m
	mi.material_override = mat
	mi.position = pos
	mi.rotation_degrees.y = yaw_deg
	w.add_child(mi)
	return mi


static func _cyl(w, top_r: float, bot_r: float, h: float, pos: Vector3, mat: Material, segs: int = 28) -> MeshInstance3D:
	var m := CylinderMesh.new()
	m.top_radius = top_r
	m.bottom_radius = bot_r
	m.height = h
	m.radial_segments = segs
	m.rings = 2
	var mi := MeshInstance3D.new()
	mi.mesh = m
	mi.material_override = mat
	mi.position = pos
	w.add_child(mi)
	return mi


static func _tower_mat(w, glass: Color, frame: Color, floor_h: float, bay_w: float, lit: float, glow: float, diagrid: float) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://Shaders/tower.gdshader")
	m.set_shader_parameter("night", 1.0)
	m.set_shader_parameter("glass_color", glass)
	m.set_shader_parameter("frame_color", frame)
	m.set_shader_parameter("floor_height", floor_h)
	m.set_shader_parameter("bay_width", bay_w)
	m.set_shader_parameter("lit_ratio", lit)
	m.set_shader_parameter("glow_strength", glow)
	m.set_shader_parameter("diagrid", diagrid)
	w.tower_mats.append(m)
	return m


static func _label(w, text: String, pos: Vector3, height_m: float, color: Color, yaw_deg: float = 0.0, billboard: bool = true, font_path: String = "res://Assets/Fonts/Bahnschrift.ttf", outline: int = 8) -> Label3D:
	var lab := Label3D.new()
	lab.text = text
	lab.font = load(font_path)
	lab.font_size = 96
	lab.pixel_size = height_m / 96.0
	lab.modulate = color
	lab.outline_size = outline
	lab.outline_modulate = Color(0.01, 0.01, 0.015, 1.0)
	lab.shaded = false
	lab.double_sided = false
	lab.no_depth_test = false
	lab.billboard = BaseMaterial3D.BILLBOARD_ENABLED if billboard else BaseMaterial3D.BILLBOARD_DISABLED
	lab.position = pos
	lab.rotation_degrees.y = yaw_deg
	lab.width = 1600.0
	w.add_child(lab)
	return lab


static func _kicc(w) -> void:
	var c := Vector3(2140.0, 0.0, -1045.0)
	var warm_glass := Color(0.11, 0.085, 0.05)
	var warm_frame := Color(0.38, 0.31, 0.22)
	var tm := _tower_mat(w, warm_glass, warm_frame, 3.6, 2.6, 0.28, 0.75, 0.0)
	# circular paved plaza and stepped amphitheatre
	_cyl(w, 31.0, 31.0, 1.4, c + Vector3(0, 0.7, 0), w.mat_concrete, 48)
	_cyl(w, 23.5, 26.5, 2.6, c + Vector3(0, 2.7, 0), w.mat_concrete, 40)
	_cyl(w, 18.5, 21.5, 4.2, c + Vector3(0, 6.0, 0), tm, 36)
	# main shaft
	_cyl(w, 9.6, 11.8, 58.0, c + Vector3(0, 36.8, 0), tm, 36)
	# observation ring
	var tor := TorusMesh.new()
	tor.inner_radius = 10.8
	tor.outer_radius = 12.4
	tor.rings = 36
	tor.ring_segments = 8
	var ring := MeshInstance3D.new()
	ring.mesh = tor
	ring.material_override = w.mat_concrete
	ring.position = c + Vector3(0, 65.8, 0)
	w.add_child(ring)
	# copper-coloured conical roof and spire
	var copper := StandardMaterial3D.new()
	copper.albedo_color = Color(0.16, 0.27, 0.21)
	copper.metallic = 0.65
	copper.roughness = 0.34
	_cyl(w, 0.55, 10.4, 8.8, c + Vector3(0, 74.2, 0), copper, 36)
	_cyl(w, 0.1, 0.28, 11.0, c + Vector3(0, 84.1, 0), copper, 12)
	# entrance canopy on the road-facing side
	_box(w, Vector3(18, 0.5, 6.5), c + Vector3(0, 5.0, 27.0), w.mat_dark_metal, 0.0)
	_box(w, Vector3(0.5, 4.8, 0.5), c + Vector3(-7.5, 2.5, 28.0), w.mat_dark_metal, 0.0)
	_box(w, Vector3(0.5, 4.8, 0.5), c + Vector3(7.5, 2.5, 28.0), w.mat_dark_metal, 0.0)
	_label(w, "KICC", c + Vector3(0, 97.0, 0), 5.2, Color(1.0, 0.82, 0.48), 0.0, true, "res://Assets/Fonts/Impact.ttf", 12)
	var flood := OmniLight3D.new()
	flood.position = c + Vector3(0, 16.0, 22.0)
	flood.light_color = Color(1.0, 0.72, 0.42)
	flood.light_energy = 1.4
	flood.omni_range = 64.0
	flood.shadow_enabled = false
	w.add_child(flood)


static func _times(w) -> void:
	var c := Vector3(2267.54, 0.0, -964.76)
	var tm := _tower_mat(w, Color(0.055, 0.08, 0.12), Color(0.34, 0.39, 0.45), 3.7, 2.2, 0.16, 0.70, 0.0)
	_box(w, Vector3(38, 10, 27), c + Vector3(0, 5, 0), w.mat_concrete)
	_box(w, Vector3(38.6, 0.7, 27.6), c + Vector3(0, 10.2, 0), w.mat_dark_metal)
	# twin piers with a recessed dark glass core: reads as the iconic arch
	_box(w, Vector3(10.6, 71.0, 21.0), c + Vector3(-8.6, 46.0, 0), tm)
	_box(w, Vector3(10.6, 71.0, 21.0), c + Vector3(8.6, 46.0, 0), tm)
	_box(w, Vector3(7.4, 68.0, 18.0), c + Vector3(0, 44.5, 0), w.mat_glass_dark)
	_box(w, Vector3(28.0, 13.0, 21.0), c + Vector3(0, 88.0, 0), tm)
	_box(w, Vector3(28.6, 0.8, 21.6), c + Vector3(0, 94.9, 0), w.mat_dark_metal)
	_cyl(w, 0.14, 0.42, 19.0, c + Vector3(0, 104.6, 0), w.mat_dark_metal, 10)
	# gold accent fins
	var gold := StandardMaterial3D.new()
	gold.albedo_color = Color(0.85, 0.62, 0.22)
	gold.metallic = 0.8
	gold.roughness = 0.28
	gold.emission_enabled = true
	gold.emission = Color(1.0, 0.62, 0.22)
	gold.emission_energy_multiplier = 0.35
	for sx in [-13.6, 13.6]:
		_box(w, Vector3(0.45, 66.0, 21.4), c + Vector3(sx, 45.0, 0), gold)
	_label(w, "TIMES TOWER", c + Vector3(0, 91.0, 11.4), 2.9, Color(1.0, 0.82, 0.46), 0.0, false, "res://Assets/Fonts/Bahnschrift.ttf", 10)
	_label(w, "NAIROBI", c + Vector3(0, 98.5, 11.6), 1.9, Color(1.0, 0.55, 0.22), 0.0, false, "res://Assets/Fonts/Impact.ttf", 8)


static func _britam(w) -> void:
	var c := Vector3(2005.0, 0.0, -748.0)
	var tm := _tower_mat(w, Color(0.04, 0.08, 0.125), Color(0.36, 0.41, 0.46), 4.0, 2.2, 0.12, 0.72, 1.0)
	_box(w, Vector3(36, 8, 32), c + Vector3(0, 4, 0), w.mat_concrete)
	_box(w, Vector3(23.0, 156.0, 23.0), c + Vector3(0, 86.0, 0), tm)
	_box(w, Vector3(17.0, 22.0, 17.0), c + Vector3(0, 175.0, 0), tm)
	_box(w, Vector3(18.2, 0.8, 18.2), c + Vector3(0, 164.0, 0), w.mat_dark_metal)
	_cyl(w, 0.12, 0.55, 26.0, c + Vector3(0, 199.0, 0), w.mat_dark_metal, 12)
	var red := StandardMaterial3D.new()
	red.albedo_color = Color(1.0, 0.12, 0.08)
	red.emission_enabled = true
	red.emission = Color(1.0, 0.1, 0.05)
	red.emission_energy_multiplier = 6.0
	_cyl(w, 0.2, 0.2, 0.5, c + Vector3(0, 212.2, 0), red, 8)
	_label(w, "BRITAM", c + Vector3(0, 189.0, 0), 4.4, Color(0.55, 0.88, 1.0), 0.0, true, "res://Assets/Fonts/Bahnschrift.ttf", 12)


static func _uap(w) -> void:
	var c := Vector3(1960.0, 0.0, -742.0)
	var tm := _tower_mat(w, Color(0.045, 0.06, 0.08), Color(0.38, 0.39, 0.37), 3.9, 2.0, 0.12, 0.70, 0.0)
	_box(w, Vector3(33, 8, 30), c + Vector3(0, 4, 0), w.mat_concrete)
	_box(w, Vector3(21.0, 122.0, 21.0), c + Vector3(0, 69.0, 0), tm)
	_box(w, Vector3(15.0, 16.0, 15.0), c + Vector3(0, 138.0, 0), tm)
	_cyl(w, 0.10, 0.38, 10.0, c + Vector3(0, 151.0, 0), w.mat_dark_metal, 10)
	_label(w, "UAP", c + Vector3(0, 147.5, 0), 3.4, Color(0.92, 0.96, 1.0), 0.0, true, "res://Assets/Fonts/Bahnschrift.ttf", 10)


static func _stages(w) -> void:
	var font: Font = load("res://Assets/Fonts/Bahnschrift.ttf")
	for st in w.route.get("stages", []):
		var sp := Vector2(float(st["pos"][0]), float(st["pos"][1]))
		var best := 0
		var bd := 1.0e18
		for i in range(0, w.main_pts.size()):
			var dx: float = w.main_pts[i].x - sp.x
			var dz: float = w.main_pts[i].z - sp.y
			if dx * dx + dz * dz < bd:
				bd = dx * dx + dz * dz
				best = i
		var p: Vector3 = w.main_pts[best]
		var t: Vector3 = w.sample_route_dist(w.main_dist[best], 0.0)["tangent"]
		var r := Vector3(-t.z, 0.0, t.x)
		var hw: float = w.main_half_at_index(best)
		var side := 1.0
		var inward := -r * side
		var center: Vector3 = p + r * side * (hw + 1.25)
		center.y = 0.13
		var pivot := Node3D.new()
		pivot.position = center
		pivot.rotation.y = atan2(t.x, t.z)
		w.add_child(pivot)
		# roof, posts, bench
		_box_at(pivot, Vector3(1.9, 0.10, 4.2), Vector3(0, 2.95, 0), w.mat_dark_metal)
		_box_at(pivot, Vector3(0.09, 2.9, 0.09), Vector3(0.75, 1.55, -1.75), w.mat_dark_metal)
		_box_at(pivot, Vector3(0.09, 2.9, 0.09), Vector3(0.75, 1.55, 1.75), w.mat_dark_metal)
		_box_at(pivot, Vector3(0.42, 0.08, 2.7), Vector3(0.35, 0.55, 0), w.mat_dark_metal)
		_box_at(pivot, Vector3(0.42, 0.65, 2.7), Vector3(0.87, 0.95, 0), w.mat_dark_metal)
		# sign facing the road
		var lpos: Vector3 = center + inward * 0.78 + Vector3(0, 2.38, 0)
		var lyaw := atan2(inward.x, inward.z)
		var panel := StandardMaterial3D.new()
		panel.albedo_color = Color(0.025, 0.028, 0.04)
		panel.roughness = 0.5
		var pm := _box(w, Vector3(3.5, 0.86, 0.06), lpos, panel)
		pm.rotation_degrees.y = rad_to_deg(lyaw)
		var lab := Label3D.new()
		lab.text = "STAGE  ·  " + String(st["name"])
		lab.font = font
		lab.font_size = 72
		lab.pixel_size = 0.0105
		lab.modulate = Color(1.0, 0.80, 0.42)
		lab.outline_size = 0
		lab.shaded = false
		lab.double_sided = false
		lab.position = lpos + inward * 0.05
		lab.rotation.y = lyaw
		lab.width = 900.0
		w.add_child(lab)


static func _box_at(parent: Node, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var m := BoxMesh.new()
	m.size = size
	var mi := MeshInstance3D.new()
	mi.mesh = m
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	return mi


static func _neon(_w) -> void:
	pass
