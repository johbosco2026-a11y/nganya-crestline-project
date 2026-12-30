extends Node3D

const Landmarks = preload("res://Scripts/FilmLandmarks.gd")
const Traffic = preload("res://Scripts/FilmTraffic.gd")
const ROUTE_PATH := "res://Assets/Map/route111.json"

var route: Dictionary = {}
var main_pts: PackedVector3Array = PackedVector3Array()
var main_dist: PackedFloat32Array = PackedFloat32Array()
var main_total := 0.0

var env: Environment
var we: WorldEnvironment
var sun: DirectionalLight3D
var fill: DirectionalLight3D
var mat_sky: ShaderMaterial
var mat_terrain: ShaderMaterial
var mat_facade: ShaderMaterial
var mat_sidewalk: ShaderMaterial
var mat_curb: StandardMaterial3D
var road_mats: Dictionary = {}
var tower_mats: Array[ShaderMaterial] = []
var mat_concrete: StandardMaterial3D
var mat_dark_metal: StandardMaterial3D
var mat_glass_dark: StandardMaterial3D
var mat_lamp: StandardMaterial3D
var neon_mats: Array[StandardMaterial3D] = []
var street_lights: Array[OmniLight3D] = []
var traffic: Array = []
var look_name := "golden"

const ROAD_W := {"trunk": 7.0, "secondary": 5.2, "motorway": 8.5, "tertiary": 3.8}
const MAIN_TRUNK_END := 207


func _ready() -> void:
	build()


func build() -> void:
	_load_route()
	_build_environment()
	_build_ground()
	_build_rivers()
	_build_roads()
	_build_sidewalks()
	_build_buildings()
	_build_trees()
	_build_streetlights()
	Landmarks.build(self)
	_build_billboards()
	Traffic.build(self)
	apply_look("golden")


func _load_route() -> void:
	var f := FileAccess.open(ROUTE_PATH, FileAccess.READ)
	route = JSON.parse_string(f.get_as_text())
	main_pts.clear()
	main_dist.clear()
	var d := 0.0
	for p in route["main"]:
		main_pts.append(Vector3(float(p[0]), 0.0, float(p[1])))
	for i in main_pts.size():
		if i > 0:
			d += Vector2(main_pts[i].x - main_pts[i - 1].x, main_pts[i].z - main_pts[i - 1].z).length()
		main_dist.append(d)
	main_total = d


func _vec_pts(raw: Array) -> Array:
	var out: Array = []
	for p in raw:
		out.append(Vector3(float(p[0]), 0.0, float(p[1])))
	return out


func main_half_at_index(i: int) -> float:
	return 7.0 if i < MAIN_TRUNK_END else 5.2


func sample_main(dist: float) -> Vector3:
	return _sample(main_pts, main_dist, dist)


func tangent_main(dist: float) -> Vector3:
	var a := sample_main(maxf(dist - 1.5, 0.0))
	var b := sample_main(minf(dist + 1.5, main_total))
	var t := b - a
	t.y = 0.0
	if t.length() < 0.0001:
		return Vector3(0, 0, -1)
	return t.normalized()


func index_dist(i: int) -> float:
	return main_dist[clampi(i, 0, main_dist.size() - 1)]


func section_dist(a_idx: int, b_idx: int) -> Vector2:
	return Vector2(index_dist(a_idx), index_dist(b_idx))


func sample_route_dist(dist: float, lane: float = 0.0) -> Dictionary:
	var d := clampf(dist, 0.0, main_total)
	var pos := sample_main(d)
	var t := tangent_main(d)
	var r := Vector3(-t.z, 0.0, t.x)
	# lane > 0 is the right-hand lane for travel along the route
	return {"pos": pos + r * lane, "tangent": t, "right": r, "dist": d}


func _sample(pts: PackedVector3Array, cum: PackedFloat32Array, dist: float) -> Vector3:
	if pts.size() == 0:
		return Vector3.ZERO
	var d := clampf(dist, 0.0, cum[cum.size() - 1])
	var lo := 0
	var hi := cum.size() - 1
	while hi - lo > 1:
		var mid := (lo + hi) >> 1
		if cum[mid] <= d:
			lo = mid
		else:
			hi = mid
	var seg := cum[hi] - cum[lo]
	var f := 0.0 if seg < 0.0001 else (d - cum[lo]) / seg
	return pts[lo].lerp(pts[hi], f)


func _make_ribbon(pts: Array, halfw: float, y: float, offset: float) -> ArrayMesh:
	var verts := PackedVector3Array()
	var norms := PackedVector3Array()
	var uvs := PackedVector2Array()
	var idx := PackedInt32Array()
	var n := pts.size()
	if n < 2:
		return ArrayMesh.new()
	var cum := 0.0
	for i in n:
		var p: Vector3 = pts[i]
		var t: Vector3
		if i == 0:
			t = pts[1] - pts[0]
		elif i == n - 1:
			t = pts[n - 1] - pts[n - 2]
		else:
			t = pts[i + 1] - pts[i - 1]
		t.y = 0.0
		if t.length() < 0.0001:
			t = Vector3(0, 0, -1)
		t = t.normalized()
		var r := Vector3(-t.z, 0.0, t.x)
		if i > 0:
			cum += Vector2(p.x - pts[i - 1].x, p.z - pts[i - 1].z).length()
		var c := Vector3(p.x, 0.0, p.z) + r * offset
		var a := c - r * halfw
		var b := c + r * halfw
		verts.append(Vector3(a.x, y, a.z))
		verts.append(Vector3(b.x, y, b.z))
		norms.append(Vector3.UP)
		norms.append(Vector3.UP)
		uvs.append(Vector2(-halfw, cum))
		uvs.append(Vector2(halfw, cum))
	for i in range(n - 1):
		var k := i * 2
		idx.append(k)
		idx.append(k + 2)
		idx.append(k + 1)
		idx.append(k + 1)
		idx.append(k + 2)
		idx.append(k + 3)
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	arrays[Mesh.ARRAY_NORMAL] = norms
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return m


func _add_mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3, rot_deg: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.rotation_degrees = rot_deg
	parent.add_child(mi)
	return mi


func _build_environment() -> void:
	we = WorldEnvironment.new()
	env = Environment.new()
	mat_sky = ShaderMaterial.new()
	mat_sky.shader = load("res://Shaders/sky.gdshader")
	var sky := Sky.new()
	sky.sky_material = mat_sky
	sky.radiance_size = Sky.RADIANCE_SIZE_128
	sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.7
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.0
	env.tonemap_white = 6.0
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.glow_strength = 1.0
	env.glow_bloom = 0.08
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT
	env.ssr_enabled = true
	env.ssr_max_steps = 40
	env.ssr_fade_in = 0.15
	env.ssr_fade_out = 2.0
	env.ssr_depth_tolerance = 0.25
	env.ssao_enabled = true
	env.ssao_radius = 1.5
	env.ssao_intensity = 2.2
	env.ssao_power = 1.4
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	env.fog_density = 0.00055
	env.fog_light_color = Color(0.55, 0.42, 0.34)
	env.fog_sky_affect = 0.35
	env.fog_sun_scatter = 0.3
	we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new()
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_max_distance = 520.0
	sun.directional_shadow_split_1 = 0.08
	sun.directional_shadow_split_2 = 0.22
	sun.directional_shadow_split_3 = 0.48
	sun.shadow_bias = 0.035
	sun.shadow_normal_bias = 1.5
	sun.shadow_blur = 1.5
	add_child(sun)
	fill = DirectionalLight3D.new()
	fill.shadow_enabled = false
	fill.light_energy = 0.3
	add_child(fill)

	mat_concrete = StandardMaterial3D.new()
	mat_concrete.albedo_color = Color(0.42, 0.39, 0.35)
	mat_concrete.roughness = 0.82
	mat_concrete.metallic = 0.05

	mat_dark_metal = StandardMaterial3D.new()
	mat_dark_metal.albedo_color = Color(0.09, 0.10, 0.11)
	mat_dark_metal.roughness = 0.42
	mat_dark_metal.metallic = 0.8

	mat_glass_dark = StandardMaterial3D.new()
	mat_glass_dark.albedo_color = Color(0.025, 0.04, 0.06)
	mat_glass_dark.roughness = 0.06
	mat_glass_dark.metallic = 0.85
	mat_glass_dark.emission_enabled = true
	mat_glass_dark.emission = Color(1.0, 0.68, 0.34)
	mat_glass_dark.emission_energy_multiplier = 0.0

	mat_lamp = StandardMaterial3D.new()
	mat_lamp.albedo_color = Color(1.0, 0.86, 0.64)
	mat_lamp.roughness = 0.3
	mat_lamp.emission_enabled = true
	mat_lamp.emission = Color(1.0, 0.70, 0.36)
	mat_lamp.emission_energy_multiplier = 4.0

	mat_sidewalk = ShaderMaterial.new()
	mat_sidewalk.shader = load("res://Shaders/sidewalk.gdshader")

	mat_facade = ShaderMaterial.new()
	mat_facade.shader = load("res://Shaders/facade.gdshader")


func _build_ground() -> void:
	mat_terrain = ShaderMaterial.new()
	mat_terrain.shader = load("res://Shaders/terrain.gdshader")
	mat_terrain.set_shader_parameter("grass_tex", load("res://Assets/Textures/grass.jpg"))
	var plane := PlaneMesh.new()
	plane.size = Vector2(9000, 9000)
	var ground := MeshInstance3D.new()
	ground.mesh = plane
	ground.material_override = mat_terrain
	ground.position.y = -0.07
	ground.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ground)

	var hill_mat := StandardMaterial3D.new()
	hill_mat.albedo_color = Color(0.11, 0.15, 0.10)
	hill_mat.roughness = 1.0
	for pk in route.get("peaks", []):
		var r := float(pk["r"])
		var h := float(pk["h"])
		var cone := CylinderMesh.new()
		cone.top_radius = r * 0.06
		cone.bottom_radius = r
		cone.height = h
		cone.radial_segments = 28
		cone.rings = 4
		var pos := Vector3(float(pk["pos"][0]), h * 0.5 - 14.0, float(pk["pos"][1]))
		_add_mesh(self, cone, hill_mat, pos)


func _build_rivers() -> void:
	var river_mat := StandardMaterial3D.new()
	river_mat.albedo_color = Color(0.035, 0.075, 0.075)
	river_mat.roughness = 0.06
	river_mat.metallic = 0.45
	for rv in route.get("rivers", []):
		if rv is Array and rv.size() > 1:
			var pts := _vec_pts(rv)
			_add_mesh(self, _make_ribbon(pts, 9.0, -0.035, 0.0), river_mat, Vector3.ZERO)


func _build_roads() -> void:
	for key in ["trunk", "secondary", "motorway", "tertiary"]:
		var rm := ShaderMaterial.new()
		rm.shader = load("res://Shaders/road.gdshader")
		rm.set_shader_parameter("road_half_width", ROAD_W[key])
		rm.set_shader_parameter("center_double", 1.0)
		rm.set_shader_parameter("lane_dashes", 1.0)
		road_mats[key] = rm
	var roads: Array = route["roads"]
	for i in roads.size():
		var rd: Dictionary = roads[i]
		var key: String = rd["hw"]
		var pts := _vec_pts(rd["pts"])
		var y := 0.032 if i <= 1 else 0.018 + float(i) * 0.001
		var mi := _add_mesh(self, _make_ribbon(pts, ROAD_W[key], y, 0.0), road_mats[key], Vector3.ZERO)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func _build_sidewalks() -> void:
	mat_curb = StandardMaterial3D.new()
	mat_curb.albedo_color = Color(0.46, 0.44, 0.40)
	mat_curb.roughness = 0.8
	var roads: Array = route["roads"]
	for ri in [0, 1]:
		var rd: Dictionary = roads[ri]
		var pts := _vec_pts(rd["pts"])
		var hw: float = ROAD_W[rd["hw"]]
		for s in [-1.0, 1.0]:
			var walk_off: float = s * (hw + 1.15)
			_add_mesh(self, _make_ribbon(pts, 1.15, 0.135, walk_off), mat_sidewalk, Vector3.ZERO)
			_add_mesh(self, _make_ribbon(pts, 0.075, 0.17, s * (hw + 0.075)), mat_curb, Vector3.ZERO)


func _near_landmark_clearing(c: Vector2) -> bool:
	var spots := [
		[Vector2(2267.5, -964.8), 23.0],
		[Vector2(2140.0, -1045.0), 37.0],
		[Vector2(2005.0, -748.0), 23.0],
		[Vector2(1960.0, -742.0), 21.0],
	]
	for s in spots:
		if c.distance_to(s[0]) < s[1]:
			return true
	return false


func _build_buildings() -> void:
	var palette_tall := [
		Color(0.12, 0.17, 0.21), Color(0.15, 0.16, 0.17), Color(0.10, 0.15, 0.20),
		Color(0.19, 0.17, 0.15), Color(0.16, 0.19, 0.23), Color(0.21, 0.20, 0.18),
	]
	var palette_mid := [
		Color(0.36, 0.33, 0.28), Color(0.28, 0.27, 0.26), Color(0.40, 0.35, 0.29),
		Color(0.34, 0.31, 0.30), Color(0.38, 0.32, 0.26), Color(0.25, 0.24, 0.24),
		Color(0.32, 0.35, 0.37), Color(0.36, 0.29, 0.25),
	]
	var palette_low := [
		Color(0.33, 0.29, 0.24), Color(0.40, 0.36, 0.30), Color(0.30, 0.28, 0.26),
		Color(0.42, 0.38, 0.32), Color(0.26, 0.29, 0.26), Color(0.38, 0.26, 0.22),
		Color(0.32, 0.36, 0.38), Color(0.28, 0.24, 0.21),
	]
	var rng := RandomNumberGenerator.new()
	rng.seed = 111
	var items: Array = []
	var roofs: Array = []
	for b in route["buildings"]:
		var pts: Array = b["pts"]
		if pts.size() < 3:
			continue
		var cx := 0.0
		var cz := 0.0
		for p in pts:
			cx += float(p[0])
			cz += float(p[1])
		cx /= float(pts.size())
		cz /= float(pts.size())
		if _near_landmark_clearing(Vector2(cx, cz)):
			continue
		var dx01: float = float(pts[1][0]) - float(pts[0][0])
		var dz01: float = float(pts[1][1]) - float(pts[0][1])
		var dx12: float = float(pts[2][0]) - float(pts[1][0])
		var dz12: float = float(pts[2][1]) - float(pts[1][1])
		var w := sqrt(dx01 * dx01 + dz01 * dz01)
		var d := sqrt(dx12 * dx12 + dz12 * dz12)
		if w < 3.0 or d < 3.0:
			continue
		w = clampf(w, 4.0, 95.0)
		d = clampf(d, 4.0, 95.0)
		var h := clampf(float(b["h"]), 4.0, 120.0)
		var yaw := atan2(-dz01, dx01)
		var col: Color
		if h > 40.0:
			col = palette_tall[rng.randi_range(0, palette_tall.size() - 1)]
		elif h > 17.0:
			col = palette_mid[rng.randi_range(0, palette_mid.size() - 1)]
		else:
			col = palette_low[rng.randi_range(0, palette_low.size() - 1)]
		col = col * rng.randf_range(0.86, 1.12)
		var basis := Basis(Vector3.UP, yaw) * Basis.from_scale(Vector3(w, h, d))
		items.append([Transform3D(basis, Vector3(cx, h * 0.5, cz)), col])
		if h > 8.0:
			var n_roof := 1
			if w > 22.0 and d > 22.0 and h > 30.0:
				n_roof = 2
			for k in n_roof:
				var ox := rng.randf_range(-0.26, 0.26) * w
				var oz := rng.randf_range(-0.26, 0.26) * d
				var rw := w * rng.randf_range(0.16, 0.30)
				var rd := d * rng.randf_range(0.16, 0.30)
				var rh := rng.randf_range(1.5, 3.0) + (2.4 if h > 45.0 else 0.0)
				var loff := Basis(Vector3.UP, yaw) * Vector3(ox, 0.0, oz)
				var rpos := Vector3(cx + loff.x, h + rh * 0.5, cz + loff.z)
				var rb := Basis(Vector3.UP, yaw) * Basis.from_scale(Vector3(rw, rh, rd))
				roofs.append(Transform3D(rb, rpos))

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	var box := BoxMesh.new()
	box.size = Vector3(1, 1, 1)
	mm.mesh = box
	mm.instance_count = items.size()
	for i in items.size():
		mm.set_instance_transform(i, items[i][0])
		mm.set_instance_color(i, items[i][1])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = mat_facade
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	mmi.name = "CityBuildings"
	add_child(mmi)

	var rmm := MultiMesh.new()
	rmm.transform_format = MultiMesh.TRANSFORM_3D
	rmm.mesh = BoxMesh.new()
	rmm.instance_count = roofs.size()
	for i in roofs.size():
		rmm.set_instance_transform(i, roofs[i])
	var rmi := MultiMeshInstance3D.new()
	rmi.multimesh = rmm
	var roof_mat := StandardMaterial3D.new()
	roof_mat.albedo_color = Color(0.21, 0.21, 0.20)
	roof_mat.roughness = 0.85
	roof_mat.metallic = 0.05
	rmi.material_override = roof_mat
	rmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	rmi.name = "CityRooftops"
	add_child(rmi)


func _dist_to_main_sq(p: Vector2) -> float:
	var best := 1.0e18
	for i in range(0, main_pts.size(), 2):
		var dx := main_pts[i].x - p.x
		var dz := main_pts[i].z - p.y
		var dd := dx * dx + dz * dz
		if dd < best:
			best = dd
	return best


func _build_trees() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	var spots: Array = []
	var trees: Array = []
	var forest: Dictionary = route["forest"]
	var fx := float(forest["pos"][0])
	var fz := float(forest["pos"][1])
	var frx := float(forest["rx"])
	var frz := float(forest["rz"])
	var attempts := 0
	while trees.size() < 330 and attempts < 5000:
		attempts += 1
		var ang := rng.randf() * TAU
		var rad := sqrt(rng.randf()) * 0.98
		var x := fx + cos(ang) * frx * rad
		var z := fz + sin(ang) * frz * rad
		if _dist_to_main_sq(Vector2(x, z)) < 13.0 * 13.0:
			continue
		trees.append([Vector3(x, 0.0, z), rng.randf_range(0.85, 1.55), rng.randf_range(0.0, TAU)])
	# avenue trees on the Ngong Road forest stretch
	for i in range(176, 232, 2):
		for s in [-1.0, 1.0]:
			if rng.randf() < 0.72:
				var p := main_pts[i]
				var t := tangent_main(main_dist[i])
				var r := Vector3(-t.z, 0.0, t.x)
				var off: Vector3 = r * float(s) * (main_half_at_index(i) + 3.2 + rng.randf() * 2.5)
				if _dist_to_main_sq(Vector2(p.x + off.x, p.z + off.z)) > 8.0 * 8.0:
					trees.append([Vector3(p.x + off.x, 0.0, p.z + off.z), rng.randf_range(0.95, 1.5), rng.randf_range(0.0, TAU)])
	for p in route.get("parks", []):
		var c := Vector2(float(p["pos"][0]), float(p["pos"][1]))
		var rr := float(p["r"])
		for k in 30:
			var ang2 := rng.randf() * TAU
			var x2 := c.x + cos(ang2) * rr * rng.randf_range(0.2, 0.9)
			var z2 := c.y + sin(ang2) * rr * rng.randf_range(0.2, 0.9)
			if _dist_to_main_sq(Vector2(x2, z2)) > 10.0 * 10.0:
				trees.append([Vector3(x2, 0.0, z2), rng.randf_range(0.9, 1.5), rng.randf_range(0.0, TAU)])

	var trunk_mm := MultiMesh.new()
	trunk_mm.transform_format = MultiMesh.TRANSFORM_3D
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.14
	cyl.bottom_radius = 0.24
	cyl.height = 3.4
	cyl.radial_segments = 6
	cyl.rings = 1
	trunk_mm.mesh = cyl
	trunk_mm.instance_count = trees.size()
	var canopy_mm := MultiMesh.new()
	canopy_mm.transform_format = MultiMesh.TRANSFORM_3D
	canopy_mm.use_colors = true
	var sph := SphereMesh.new()
	sph.radius = 2.2
	sph.height = 5.0
	sph.radial_segments = 8
	sph.rings = 4
	canopy_mm.mesh = sph
	canopy_mm.instance_count = trees.size()

	for i in trees.size():
		var pos: Vector3 = trees[i][0]
		var sc: float = trees[i][1]
		var yaw: float = trees[i][2]
		trunk_mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, yaw) * Basis.from_scale(Vector3(sc, sc, sc)), pos + Vector3(0, 1.7 * sc, 0)))
		var cb := Basis(Vector3.UP, yaw) * Basis.from_scale(Vector3(sc * rng.randf_range(0.85, 1.2), sc * rng.randf_range(0.85, 1.15), sc * rng.randf_range(0.85, 1.2)))
		canopy_mm.set_instance_transform(i, Transform3D(cb, pos + Vector3(0, 4.6 * sc, 0)))
		var g := rng.randf()
		canopy_mm.set_instance_color(i, Color(0.26 + g * 0.12, 0.38 + g * 0.10, 0.16 + g * 0.06))

	var trunk_mat := StandardMaterial3D.new()
	trunk_mat.albedo_color = Color(0.13, 0.10, 0.075)
	trunk_mat.roughness = 0.95
	var leaf_mat := StandardMaterial3D.new()
	leaf_mat.albedo_color = Color(1, 1, 1)
	leaf_mat.vertex_color_use_as_albedo = true
	leaf_mat.roughness = 0.95
	leaf_mat.specular_mode = BaseMaterial3D.SPECULAR_DISABLED

	var tmi := MultiMeshInstance3D.new()
	tmi.multimesh = trunk_mm
	tmi.material_override = trunk_mat
	tmi.name = "TreeTrunks"
	add_child(tmi)
	var cmi := MultiMeshInstance3D.new()
	cmi.multimesh = canopy_mm
	cmi.material_override = leaf_mat
	cmi.name = "TreeCanopies"
	add_child(cmi)


func _build_streetlights() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 77
	var poles: Array = []
	var arms: Array = []
	var bulbs: Array = []
	var d := 12.0
	var side := 1.0
	while d < main_total - 8.0:
		var pos := sample_main(d)
		var t := tangent_main(d)
		var r := Vector3(-t.z, 0.0, t.x)
		var hw := 7.0
		# find approximate index along the route for the road width
		var lo := 0
		var hi := main_dist.size() - 1
		while hi - lo > 1:
			var mid := (lo + hi) >> 1
			if main_dist[mid] <= d:
				lo = mid
			else:
				hi = mid
		hw = main_half_at_index(lo)
		var inward := -r * side
		var base := pos + r * side * (hw + 1.45)
		base.y = 0.13
		poles.append(base)
		var yaw := atan2(-inward.z, inward.x)
		arms.append(Transform3D(Basis(Vector3.UP, yaw), base + inward * 0.72 + Vector3(0, 8.72, 0)))
		var bulb_pos := base + inward * 1.38 + Vector3(0, 8.62, 0)
		bulbs.append(bulb_pos)
		# real omni pools only in the hero zones: CBD and the Ngong forest night run
		if d < 1500.0 or (d > 3000.0 and d < 4150.0):
			var ol := OmniLight3D.new()
			ol.position = bulb_pos - Vector3(0, 0.3, 0)
			ol.omni_range = 30.0
			ol.omni_attenuation = 1.35
			ol.light_color = Color(1.0, 0.72, 0.42)
			ol.light_energy = 2.8
			ol.shadow_enabled = false
			add_child(ol)
			street_lights.append(ol)
		d += 34.0
		side = -side

	var pole_mm := MultiMesh.new()
	pole_mm.transform_format = MultiMesh.TRANSFORM_3D
	var pole_mesh := CylinderMesh.new()
	pole_mesh.top_radius = 0.085
	pole_mesh.bottom_radius = 0.13
	pole_mesh.height = 8.6
	pole_mesh.radial_segments = 6
	pole_mesh.rings = 1
	pole_mm.mesh = pole_mesh
	pole_mm.instance_count = poles.size()
	for i in poles.size():
		pole_mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, poles[i] + Vector3(0, 4.3, 0)))
	var pmi := MultiMeshInstance3D.new()
	pmi.multimesh = pole_mm
	pmi.material_override = mat_dark_metal
	add_child(pmi)

	var arm_mm := MultiMesh.new()
	arm_mm.transform_format = MultiMesh.TRANSFORM_3D
	var arm_mesh := BoxMesh.new()
	arm_mesh.size = Vector3(1.5, 0.075, 0.075)
	arm_mm.mesh = arm_mesh
	arm_mm.instance_count = arms.size()
	for i in arms.size():
		arm_mm.set_instance_transform(i, arms[i])
	var ami := MultiMeshInstance3D.new()
	ami.multimesh = arm_mm
	ami.material_override = mat_dark_metal
	add_child(ami)

	var bulb_mm := MultiMesh.new()
	bulb_mm.transform_format = MultiMesh.TRANSFORM_3D
	var bulb_mesh := SphereMesh.new()
	bulb_mesh.radius = 0.26
	bulb_mesh.height = 0.52
	bulb_mesh.radial_segments = 8
	bulb_mesh.rings = 4
	bulb_mm.mesh = bulb_mesh
	bulb_mm.instance_count = bulbs.size()
	for i in bulbs.size():
		bulb_mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, bulbs[i]))
	var bmi := MultiMeshInstance3D.new()
	bmi.multimesh = bulb_mm
	bmi.material_override = mat_lamp
	bmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(bmi)


func _build_billboards() -> void:
	var specs := [
		[0.240, 1.0, 27.0, "NGANYA NAIROBI", Color(1.0, 0.18, 0.52)],
		[0.720, -1.0, 31.0, "ROUTE 111  ·  NGONG ROAD", Color(1.0, 0.72, 0.20)],
		[0.350, 1.0, 25.0, "SEVEN RIDES. ONE CITY.", Color(0.24, 0.82, 1.0)],
		[0.780, -1.0, 30.0, "SNEAKER MANIA  ·  CORLEONE", Color(0.95, 0.28, 0.86)],
		[0.600, 1.0, 23.0, "BUSHIDO X  ·  VALKYRIE 99", Color(0.38, 1.0, 0.72)],
		[0.675, -1.0, 26.0, "RAS THRONE  ·  MAGMA 777", Color(1.0, 0.44, 0.18)],
		[0.860, 1.0, 24.0, "KAREN  ·  NGONG  ·  ROUTE 111", Color(1.0, 0.82, 0.42)],
	]
	var font: Font = load("res://Assets/Fonts/Bahnschrift.ttf")
	var board_mat := StandardMaterial3D.new()
	board_mat.albedo_color = Color(0.015, 0.017, 0.024)
	board_mat.roughness = 0.45
	board_mat.metallic = 0.3
	for sp in specs:
		var dist: float = main_total * float(sp[0])
		var d := sample_route_dist(dist, 0.0)
		var pos: Vector3 = d["pos"]
		var r: Vector3 = d["right"]
		var side: float = float(sp[1])
		var lo := 0
		var hi := main_dist.size() - 1
		while hi - lo > 1:
			var mid := (lo + hi) >> 1
			if main_dist[mid] <= dist:
				lo = mid
			else:
				hi = mid
		var hw := main_half_at_index(lo)
		var inward := -r * side
		# rooftop-height neon boards set well back from the carriageway
		var base := pos + r * side * (hw + 12.5)
		var pivot := Node3D.new()
		pivot.position = Vector3(base.x, float(sp[2]), base.z)
		pivot.rotation.y = atan2(inward.x, inward.z)
		add_child(pivot)
		var mast := CylinderMesh.new()
		mast.top_radius = 0.16
		mast.bottom_radius = 0.34
		mast.height = float(sp[2])
		mast.radial_segments = 6
		mast.rings = 1
		_add_mesh(pivot, mast, board_mat, Vector3(0, -float(sp[2]) * 0.5, -0.22))
		var frame := BoxMesh.new()
		frame.size = Vector3(12.4, 3.1, 0.28)
		_add_mesh(pivot, frame, board_mat, Vector3(0, 0, 0))
		var panel_mat := StandardMaterial3D.new()
		panel_mat.albedo_color = Color(0.025, 0.025, 0.035)
		panel_mat.roughness = 0.4
		panel_mat.metallic = 0.2
		panel_mat.emission_enabled = true
		panel_mat.emission = sp[4]
		panel_mat.emission_energy_multiplier = 0.14
		neon_mats.append(panel_mat)
		var panel := BoxMesh.new()
		panel.size = Vector3(11.8, 2.55, 0.06)
		_add_mesh(pivot, panel, panel_mat, Vector3(0, 0, 0.17))
		var lab := Label3D.new()
		lab.text = sp[3]
		lab.font = font
		lab.font_size = 128
		lab.pixel_size = 0.0125
		var lcol: Color = sp[4]
		lab.modulate = lcol.lerp(Color(1.0, 1.0, 1.0), 0.55)
		lab.outline_size = 6
		lab.outline_modulate = Color(0.01, 0.01, 0.015, 0.9)
		lab.shaded = false
		lab.double_sided = false
		lab.position = Vector3(0, 0, 0.235)
		lab.width = 1400.0
		lab.autowrap_mode = TextServer.AUTOWRAP_OFF
		pivot.add_child(lab)


func _look_data(preset: String) -> Dictionary:
	match preset:
		"day":
			return {
				"top": Color(0.045, 0.22, 0.62), "horizon": Color(0.48, 0.63, 0.84), "ground": Color(0.13, 0.14, 0.13),
				"sun_color": Color(1.0, 0.88, 0.68), "dir": Vector3(0.50, 0.56, -0.62), "sun": 2.0, "ambient": 0.66,
				"night": 0.0, "wet": 0.0, "fog": Color(0.46, 0.60, 0.78), "fog_d": 0.00026, "exp": 0.82, "glow": 0.30,
				"cloud": Color(1.0, 0.96, 0.90), "cloud_sh": Color(0.30, 0.36, 0.46), "cloud_cov": 0.38, "stars": 0.0, "moon": 0.0,
				"street": 0.0, "lamp": 0.15, "sun_size": 0.8, "sun_glow": 0.35, "horizon_glow": 0.35, "sky_exp": 0.88,
				"fill": 0.22,
			}
		"dusk":
			return {
				"top": Color(0.025, 0.055, 0.17), "horizon": Color(0.62, 0.24, 0.25), "ground": Color(0.035, 0.032, 0.04),
				"sun_color": Color(1.0, 0.36, 0.19), "dir": Vector3(0.82, 0.055, -0.48), "sun": 1.25, "ambient": 0.5,
				"night": 0.86, "wet": 0.72, "fog": Color(0.26, 0.16, 0.20), "fog_d": 0.00075, "exp": 1.12, "glow": 1.2,
				"cloud": Color(1.0, 0.48, 0.38), "cloud_sh": Color(0.12, 0.09, 0.17), "cloud_cov": 0.5, "stars": 0.35, "moon": 0.35,
				"street": 0.85, "lamp": 3.4, "sun_size": 0.6, "sun_glow": 0.6, "horizon_glow": 0.8, "sky_exp": 1.0,
				"fill": 0.42,
			}
		"night":
			return {
				"top": Color(0.006, 0.012, 0.040), "horizon": Color(0.038, 0.052, 0.11), "ground": Color(0.008, 0.009, 0.012),
				"sun_color": Color(0.48, 0.60, 1.0), "dir": Vector3(-0.35, 0.52, -0.58), "sun": 0.46, "ambient": 0.50,
				"night": 1.0, "wet": 0.92, "fog": Color(0.022, 0.032, 0.065), "fog_d": 0.00085, "exp": 1.08, "glow": 1.05,
				"cloud": Color(0.10, 0.14, 0.26), "cloud_sh": Color(0.010, 0.014, 0.035), "cloud_cov": 0.34, "stars": 0.95, "moon": 1.0,
				"street": 1.0, "lamp": 4.6, "sun_size": 0.22, "sun_glow": 0.30, "horizon_glow": 0.22, "sky_exp": 0.90,
				"fill": 0.62,
			}
		"dawn":
			return {
				"top": Color(0.055, 0.13, 0.32), "horizon": Color(0.98, 0.57, 0.38), "ground": Color(0.04, 0.035, 0.035),
				"sun_color": Color(1.0, 0.63, 0.38), "dir": Vector3(-0.62, 0.12, 0.54), "sun": 2.05, "ambient": 0.63,
				"night": 0.38, "wet": 0.55, "fog": Color(0.58, 0.42, 0.36), "fog_d": 0.00065, "exp": 1.02, "glow": 0.85,
				"cloud": Color(1.0, 0.70, 0.55), "cloud_sh": Color(0.17, 0.15, 0.25), "cloud_cov": 0.5, "stars": 0.12, "moon": 0.1,
				"street": 0.35, "lamp": 2.0, "sun_size": 0.55, "sun_glow": 0.55, "horizon_glow": 0.75, "sky_exp": 1.0,
				"fill": 0.35,
			}
		_:
			return {
				"top": Color(0.085, 0.21, 0.46), "horizon": Color(0.90, 0.62, 0.42), "ground": Color(0.035, 0.034, 0.036),
				"sun_color": Color(1.0, 0.72, 0.46), "dir": Vector3(0.70, 0.18, -0.48), "sun": 2.35, "ambient": 0.62,
				"night": 0.30, "wet": 0.42, "fog": Color(0.58, 0.47, 0.39), "fog_d": 0.00055, "exp": 1.02, "glow": 0.85,
				"cloud": Color(1.0, 0.78, 0.65), "cloud_sh": Color(0.17, 0.15, 0.24), "cloud_cov": 0.46, "stars": 0.0, "moon": 0.0,
				"street": 0.55, "lamp": 2.8, "sun_size": 0.55, "sun_glow": 0.55, "horizon_glow": 0.7, "sky_exp": 1.0,
				"fill": 0.30,
			}


func _c3(c: Color) -> Vector3:
	return Vector3(c.r, c.g, c.b)


func apply_look(preset: String, wet_override: float = -1.0) -> void:
	look_name = preset
	var d: Dictionary = _look_data(preset)
	var sd: Vector3 = d["dir"]
	sd = sd.normalized()
	mat_sky.set_shader_parameter("top_color", _c3(d["top"]))
	mat_sky.set_shader_parameter("horizon_color", _c3(d["horizon"]))
	mat_sky.set_shader_parameter("ground_color", _c3(d["ground"]))
	mat_sky.set_shader_parameter("sun_color", _c3(d["sun_color"]))
	mat_sky.set_shader_parameter("sun_dir", sd)
	mat_sky.set_shader_parameter("sun_size", d["sun_size"])
	mat_sky.set_shader_parameter("sun_glow", d["sun_glow"])
	mat_sky.set_shader_parameter("horizon_glow", d["horizon_glow"])
	mat_sky.set_shader_parameter("cloud_color", _c3(d["cloud"]))
	mat_sky.set_shader_parameter("cloud_shadow", _c3(d["cloud_sh"]))
	mat_sky.set_shader_parameter("cloud_cover", d["cloud_cov"])
	mat_sky.set_shader_parameter("star_intensity", d["stars"])
	mat_sky.set_shader_parameter("moon_intensity", d["moon"])
	mat_sky.set_shader_parameter("moon_dir", sd)
	mat_sky.set_shader_parameter("exposure", d["sky_exp"])

	sun.light_color = d["sun_color"]
	sun.light_energy = float(d["sun"])
	sun.look_at_from_position(sd * 400.0, Vector3.ZERO, Vector3.UP if absf(sd.y) < 0.94 else Vector3.FORWARD)
	var fd := Vector3(-sd.x, 0.52, -sd.z)
	if fd.length() < 0.05:
		fd = Vector3(0.4, 0.52, 0.6)
	fd = fd.normalized()
	fill.look_at_from_position(fd * 400.0, Vector3.ZERO, Vector3.UP)
	fill.light_energy = float(d["fill"])
	var nv := float(d["night"])
	if nv > 0.8:
		fill.light_color = Color(0.48, 0.60, 0.95)
	elif nv > 0.5:
		fill.light_color = Color(0.85, 0.62, 0.72)
	else:
		fill.light_color = Color(0.72, 0.80, 0.95)
	env.ambient_light_energy = float(d["ambient"])
	env.ambient_light_color = (d["horizon"] as Color).lerp(d["top"], 0.35)
	env.fog_light_color = d["fog"]
	env.fog_density = float(d["fog_d"])
	env.tonemap_exposure = float(d["exp"])
	env.glow_intensity = float(d["glow"])

	var night: float = d["night"]
	var wet: float = d["wet"] if wet_override < 0.0 else wet_override
	mat_facade.set_shader_parameter("night", night)
	for tm in tower_mats:
		tm.set_shader_parameter("night", night)
	for key in road_mats:
		(road_mats[key] as ShaderMaterial).set_shader_parameter("wetness", wet)
	mat_sidewalk.set_shader_parameter("wetness", wet)
	var g_lush := Color(0.16, 0.28, 0.11).lerp(Color(0.075, 0.10, 0.07), night)
	var g_dry := Color(0.36, 0.35, 0.21).lerp(Color(0.11, 0.105, 0.085), night)
	var g_earth := Color(0.28, 0.21, 0.13).lerp(Color(0.085, 0.07, 0.055), night)
	mat_terrain.set_shader_parameter("lush_tint", g_lush)
	mat_terrain.set_shader_parameter("dry_tint", g_dry)
	mat_terrain.set_shader_parameter("earth_tint", g_earth)

	for ol in street_lights:
		ol.light_energy = 3.0 * float(d["street"])
		ol.visible = float(d["street"]) > 0.02
	mat_lamp.emission_energy_multiplier = float(d["lamp"])
	mat_glass_dark.emission_energy_multiplier = night * 0.6
	for nm in neon_mats:
		nm.emission_energy_multiplier = 0.65 + night * 0.9


func _process(delta: float) -> void:
	Traffic.update(self, delta)
