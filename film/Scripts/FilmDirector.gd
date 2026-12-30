extends Node3D

const WorldBuilder = preload("res://Scripts/WorldBuilder.gd")
const TOTAL := 150.0
const INTRO_DUR := 7.0
const FINALE_DUR := 12.0
const FPS := 24.0
const UP := Vector3.UP
const GOLD := Color(1.0, 0.78, 0.36)
const PIP_X := 1168.0
const PIP_Y := 560.0

const BUS_FILES: Array = [
	"Isuzu-NQR81-Nganya-33.glb",
	"Isuzu-NQR81-Nganya-33-Ras-Throne.glb",
	"Isuzu-NQR81-Nganya-33-Valkyrie-99.glb",
	"Isuzu-NQR81-Nganya-33-Sneaker-Mania.glb",
	"Isuzu-NQR81-Nganya-33-Bushido-X.glb",
	"Isuzu-NQR81-Nganya-33-Magma-Foundry-777.glb",
	"Isuzu-NQR81-Nganya-33-Corleone.glb",
]

var w
var cam: Camera3D
var hero_fill: OmniLight3D

var chapters: Array = []
var buses: Array[Node3D] = []
var _bus_pos: Array[Vector3] = []
var _bus_fwd: Array[Vector3] = []
var _bus_right: Array[Vector3] = []

var film_time := 0.0
var _frame := 0
var still_mode := false
var movie_mode := false
var max_time := 0.0
var _apply_look_last := ""

# HUD
var f_impact: Font
var f_bahn: Font
var f_georgia: Font
var ui: CanvasLayer
var post_mat: ShaderMaterial
var intro_root: Control
var title_root: Control
var brand_root: Control
var finale_root: Control
var blackout: ColorRect
var ch_index_lbl: Label
var ch_name_lbl: Label
var ch_title_lbl: Label
var ch_desc_lbl: Label
var title_accent: ColorRect
var progress_fill: ColorRect

var pip_root: Panel
var pip_header: Label
var pip_meta: Label
var pip_rect: TextureRect
var pip_accent: ColorRect
var pip_foot: Label
var pip_tex: ImageTexture
var _pip_active_ch := -1
var _pip_loaded_ch := -1
var _pip_frame := -1
var _hud_chapter := -1

const CLIP_FRAMES: Array = [144, 144, 144, 180, 94, 120, 192]


func _ready() -> void:
	_parse_args()
	chapters = _build_chapters()
	w = WorldBuilder.new()
	add_child(w)
	_clear_bus_arrays()
	_spawn_buses()

	cam = Camera3D.new()
	cam.name = "FilmCamera"
	cam.far = 9000.0
	cam.near = 0.15
	add_child(cam)
	cam.current = true
	hero_fill = OmniLight3D.new()
	hero_fill.name = "HeroFill"
	hero_fill.omni_range = 52.0
	hero_fill.omni_attenuation = 1.15
	hero_fill.light_specular = 0.65
	hero_fill.shadow_enabled = false
	cam.add_child(hero_fill)

	_build_post_layer()
	_build_hud()
	if not still_mode:
		_apply_timeline(0.0, 0.0, false)
	else:
		_run_stills.call_deferred(_parse_still_times())


func _parse_args() -> void:
	if OS.has_feature("movie"):
		movie_mode = true
	for a in OS.get_cmdline_args():
		if a == "--write-movie" or a.begins_with("--write-movie="):
			movie_mode = true
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--stills="):
			still_mode = true
		elif a.begins_with("--max-time="):
			max_time = float(a.trim_prefix("--max-time="))


func _parse_still_times() -> Array:
	var times: Array = []
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--stills="):
			for s in a.trim_prefix("--stills=").split(","):
				if s.strip_edges() != "":
					times.append(float(s))
	return times


func _clear_bus_arrays() -> void:
	buses.clear()
	_bus_pos.clear()
	_bus_fwd.clear()
	_bus_right.clear()
	for i in 7:
		_bus_pos.append(Vector3.ZERO)
		_bus_fwd.append(Vector3.FORWARD)
		_bus_right.append(Vector3.RIGHT)


func _spawn_buses() -> void:
	for i in BUS_FILES.size():
		var ps: PackedScene = load("res://Assets/Nganya/" + String(BUS_FILES[i]))
		var b: Node3D = ps.instantiate()
		b.name = "Nganya_" + str(i)
		b.visible = false
		add_child(b)
		buses.append(b)


# ---------------------------------------------------------------- chapters
func _beat(t: float, a: Array, b: Array, ta: Array, tb: Array, f0: float, f1: float) -> Dictionary:
	return {"t": t, "a": a, "b": b, "ta": ta, "tb": tb, "fov": [f0, f1]}


func _build_chapters() -> Array:
	return [
		{
			"start": 7.0, "dur": 19.0, "bus": 0, "look": "night", "d0": 175.0, "speed": 7.2,
			"name": "ORIGINAL NGANYA", "clip_title": "NEON CITY", "place": "CBD  ·  ROUTE 111",
			"desc": "The Original Nganya — first of the seven, built for the night run.",
			"accent": Color(1.0, 0.27, 0.58),
			"beats": [
				_beat(0.0, [-17.0, -4.2, 4.0], [-12.5, -2.8, 3.0], [6.5, 0.4, 2.1], [5.0, 0.3, 2.0], 50.0, 45.0),
				_beat(4.5, [12.6, 4.2, 1.9], [8.8, 2.8, 1.4], [1.0, 0.2, 2.0], [1.0, 0.1, 2.0], 44.0, 41.0),
				_beat(9.2, [-2.6, -10.2, 2.3], [2.8, -9.0, 1.9], [0.4, 0.0, 2.0], [0.4, 0.0, 2.0], 44.0, 44.0),
				_beat(13.9, [28.0, -7.0, 15.0], [46.0, -8.0, 28.0], [8.0, 0.0, 2.0], [14.0, 2.0, 3.0], 46.0, 48.0),
			],
		},
		{
			"start": 26.0, "dur": 19.0, "bus": 1, "look": "golden", "d0": 210.0, "speed": 6.6,
			"name": "RAS THRONE", "clip_title": "KICC BEND", "place": "KICC  ·  ROUTE 111",
			"desc": "Ras Throne rolls past the KICC spire as the city turns to gold.",
			"accent": Color(1.0, 0.72, 0.28),
			"beats": [
				_beat(0.0, [11.6, 4.0, 1.8], [8.4, 2.6, 1.3], [1.0, 0.2, 2.0], [1.0, 0.1, 2.0], 45.0, 42.0),
				_beat(4.5, [-24.0, -10.0, 3.4], [-19.0, -8.0, 3.0], [6.0, 10.0, 11.0], [8.0, 13.0, 11.0], 50.0, 50.0),
				_beat(9.2, [-6.0, -9.8, 3.6], [2.0, -9.0, 3.0], [1.5, 5.0, 5.0], [1.5, 4.0, 4.4], 52.0, 56.0),
				_beat(14.2, [28.0, -6.0, 15.0], [44.0, -7.0, 28.0], [6.0, 6.0, 3.0], [8.0, 12.0, 6.0], 48.0, 50.0),
			],
		},
		{
			"start": 45.0, "dur": 19.0, "bus": 2, "look": "dusk", "d0": 470.0, "speed": 6.4,
			"name": "VALKYRIE-99", "clip_title": "BRITAM TOWER", "place": "UPPER HILL  ·  ROUTE 111",
			"desc": "Valkyrie-99 climbs into the dusk beneath Britam's glass spire.",
			"accent": Color(0.42, 0.82, 1.0),
			"beats": [
				_beat(0.0, [11.5, 4.0, 1.8], [8.6, 2.6, 1.35], [1.0, 0.2, 2.0], [1.0, 0.1, 2.0], 45.0, 42.0),
				_beat(4.2, [9.5, 5.0, 2.6], [7.4, 4.4, 2.2], [-1.0, -3.0, 3.0], [-0.2, -2.4, 3.4], 54.0, 56.0),
				_beat(8.8, [-10.0, 4.2, 3.0], [-7.5, 3.0, 2.4], [3.0, -0.2, 2.0], [3.0, -0.2, 2.0], 43.0, 43.0),
				_beat(13.6, [28.0, -7.0, 15.0], [44.0, -8.0, 28.0], [6.0, 6.0, 3.0], [10.0, 10.0, 6.0], 47.0, 49.0),
			],
		},
		{
			"start": 64.0, "dur": 19.0, "bus": 3, "look": "day", "d0": 2420.0, "speed": 8.5,
			"name": "SNEAKER MANIA", "clip_title": "THIKA BUS", "place": "THIKA ROAD  ·  ROUTE 111",
			"desc": "Sneaker Mania takes the highway — Route 111 at full stride.",
			"accent": Color(0.62, 0.95, 0.48),
			"beats": [
				_beat(0.0, [12.0, 4.2, 1.9], [9.0, 2.8, 1.4], [1.0, 0.2, 2.0], [1.0, 0.1, 2.0], 46.0, 43.0),
				_beat(4.0, [-16.0, -3.5, 3.6], [-12.0, -2.5, 3.0], [8.0, 0.0, 2.0], [8.0, 0.0, 2.0], 48.0, 46.0),
				_beat(8.2, [-3.0, -10.8, 2.4], [3.4, -9.8, 2.1], [0.4, 0.0, 2.0], [0.4, 0.0, 2.0], 46.0, 46.0),
				_beat(13.4, [28.0, -7.0, 15.0], [46.0, -8.0, 28.0], [8.0, 0.0, 2.0], [14.0, 2.0, 3.0], 46.0, 48.0),
			],
		},
		{
			"start": 83.0, "dur": 19.0, "bus": 4, "look": "dawn", "d0": 3130.0, "speed": 7.3,
			"name": "BUSHIDO-X", "clip_title": "SPADE REVEAL", "place": "FOREST ROAD  ·  ROUTE 111",
			"desc": "Bushido-X slips through the dawn mist of the forest road.",
			"accent": Color(0.62, 0.70, 1.0),
			"beats": [
				_beat(0.0, [8.8, 3.4, 1.25], [6.8, 2.4, 1.05], [1.0, 0.1, 1.9], [1.0, 0.1, 1.9], 42.0, 40.0),
				_beat(4.4, [-4.5, -11.0, 2.1], [2.0, -9.8, 1.9], [0.5, 0.0, 2.0], [0.5, 0.0, 2.0], 43.0, 42.0),
				{"t": 8.6, "orbit": true, "r0": 10.5, "r1": 8.0, "h0": 2.4, "h1": 3.8, "a0": 135.0, "a1": 30.0,
					"ta": [1.0, 0.0, 2.0], "tb": [1.0, 0.0, 2.0], "fov": [42.0, 42.0]},
				_beat(13.2, [24.0, -10.0, 20.0], [38.0, -18.0, 34.0], [6.0, 0.0, 2.0], [10.0, 2.0, 4.0], 46.0, 48.0),
			],
		},
		{
			"start": 102.0, "dur": 17.0, "bus": 5, "look": "night", "d0": 1660.0, "speed": 7.0,
			"name": "MAGMA FOUNDRY 777", "clip_title": "PLATE DOODLE", "place": "INDUSTRIAL AREA  ·  ROUTE 111",
			"desc": "Magma Foundry 777 burns through the industrial night.",
			"accent": Color(1.0, 0.42, 0.16),
			"beats": [
				_beat(0.0, [-10.5, -4.2, 2.2], [-7.8, -2.8, 1.7], [3.0, 0.0, 1.8], [3.0, 0.0, 1.8], 43.0, 41.0),
				_beat(4.2, [10.6, 4.2, 1.8], [8.0, 2.8, 1.3], [1.0, 0.1, 2.0], [1.0, 0.1, 2.0], 45.0, 42.0),
				_beat(8.4, [-3.4, -9.8, 2.0], [3.0, -8.8, 1.8], [0.5, 0.0, 1.9], [0.5, 0.0, 1.9], 43.0, 43.0),
				_beat(12.6, [28.0, -7.0, 15.0], [44.0, -8.0, 28.0], [8.0, 0.0, 2.0], [12.0, 2.0, 3.0], 46.0, 48.0),
			],
		},
		{
			"start": 119.0, "dur": 19.0, "bus": 6, "look": "golden", "d0": 760.0, "speed": 6.8,
			"name": "CORLEONE", "clip_title": "NEIGHBOURS DINNER", "place": "NGONG ROAD  ·  ROUTE 111",
			"desc": "Corleone calls everyone to the table as evening settles on Ngong Road.",
			"accent": Color(1.0, 0.30, 0.26),
			"beats": [
				_beat(0.0, [-4.0, -9.8, 2.2], [2.8, -8.8, 1.9], [0.5, 0.0, 2.0], [0.5, 0.0, 2.0], 43.0, 43.0),
				_beat(4.5, [11.8, 4.2, 1.8], [8.8, 2.8, 1.35], [1.0, 0.1, 2.0], [1.0, 0.1, 2.0], 45.0, 42.0),
				_beat(9.2, [-13.5, -3.8, 3.3], [-10.5, -2.8, 2.8], [5.0, 0.0, 2.0], [5.0, 0.0, 2.0], 46.0, 44.0),
				_beat(13.9, [28.0, -7.0, 15.0], [46.0, -8.0, 28.0], [8.0, 0.0, 2.0], [14.0, 2.0, 3.0], 46.0, 48.0),
			],
		},
	]


# ---------------------------------------------------------------- timeline
func _process(delta: float) -> void:
	if still_mode:
		return
	if movie_mode:
		film_time = float(_frame) / FPS
		_frame += 1
		_apply_timeline(film_time, 1.0 / FPS, false)
		var stop_at := TOTAL if max_time <= 0.0 else minf(max_time, TOTAL)
		if film_time >= stop_at - 0.0001:
			get_tree().quit()
	else:
		film_time += delta
		if film_time > TOTAL:
			film_time = 0.0
		_apply_timeline(film_time, delta, false)


func _chapter_at(t: float) -> int:
	if t < INTRO_DUR:
		return 0
	for i in chapters.size():
		var ch: Dictionary = chapters[i]
		if t < float(ch["start"]) + float(ch["dur"]):
			return i + 1
	return 8


func _apply_timeline(t: float, _delta: float, still: bool) -> void:
	t = clampf(t, 0.0, TOTAL)
	var ch_idx := _chapter_at(t)
	var local := 0.0
	if ch_idx == 0:
		local = t
		_show_only(0)
		var e := smoothstep(0.0, 1.0, clampf(local / INTRO_DUR, 0.0, 1.0))
		_pose_bus(0, 14.0 + 5.5 * local)
		var bp: Vector3 = _bus_pos[0]
		var fwd: Vector3 = _bus_fwd[0]
		var right: Vector3 = _bus_right[0]
		var cpos := bp + fwd * lerpf(-10.0, -28.0, e) + right * lerpf(-9.0, -13.0, e) + UP * lerpf(2.6, 18.0, e)
		var ctgt := bp + fwd * lerpf(24.0, 30.0, e) + right * lerpf(10.0, 8.0, e) + UP * lerpf(3.0, 2.0, e)
		_set_camera(cpos, ctgt, lerpf(40.0, 46.0, e))
		_set_look("golden")
	elif ch_idx <= 7:
		var ch: Dictionary = chapters[ch_idx - 1]
		local = t - float(ch["start"])
		var bi := int(ch["bus"])
		_show_only(bi)
		_pose_bus(bi, float(ch["d0"]) + float(ch["speed"]) * local)
		var picked := _pick_beat(ch["beats"], local, float(ch["dur"]))
		var pose := _eval_beat(picked[0], float(picked[1]), _bus_pos[bi], _bus_fwd[bi], _bus_right[bi])
		_set_camera(pose["pos"], pose["target"], float(pose["fov"]))
		_set_look(String(ch["look"]))
	else:
		local = t - (TOTAL - FINALE_DUR)
		_show_only(-1)
		var lead_d := 150.0 + 5.5 * local
		for i in 7:
			_pose_bus(i, lead_d - 17.5 * float(i))
		var fp := _finale_camera(local)
		_set_camera(fp["pos"], fp["target"], float(fp["fov"]))
		_set_look("golden")
	_update_hud(t, ch_idx, local)
	_update_pip(ch_idx, local, still)


func _show_only(idx: int) -> void:
	for i in buses.size():
		buses[i].visible = idx < 0 or i == idx


func _pick_beat(beats: Array, local: float, dur: float) -> Array:
	for i in beats.size():
		var t0 := float(beats[i]["t"])
		var t1: float = dur if i == beats.size() - 1 else float(beats[i + 1]["t"])
		if local < t1 or i == beats.size() - 1:
			var u := clampf((local - t0) / maxf(t1 - t0, 0.001), 0.0, 1.0)
			return [beats[i], u]
	return [beats[beats.size() - 1], 1.0]


func _eval_beat(beat: Dictionary, u: float, bp: Vector3, fwd: Vector3, right: Vector3) -> Dictionary:
	var e := u * u * (3.0 - 2.0 * u)
	var ta: Array = beat["ta"]
	var tb: Array = beat["tb"]
	var t_a := bp + fwd * float(ta[0]) + right * float(ta[1]) + UP * float(ta[2])
	var t_b := bp + fwd * float(tb[0]) + right * float(tb[1]) + UP * float(tb[2])
	var fovs: Array = beat["fov"]
	var fv := lerpf(float(fovs[0]), float(fovs[1]), e)
	if bool(beat.get("orbit", false)):
		var ang := deg_to_rad(lerpf(float(beat["a0"]), float(beat["a1"]), e))
		var r := lerpf(float(beat["r0"]), float(beat["r1"]), e)
		var h := lerpf(float(beat["h0"]), float(beat["h1"]), e)
		var pos := bp + (fwd * cos(ang) + right * sin(ang)) * r + UP * h
		return {"pos": pos, "target": t_a.lerp(t_b, e), "fov": fv}
	var a: Array = beat["a"]
	var b: Array = beat["b"]
	var p_a := bp + fwd * float(a[0]) + right * float(a[1]) + UP * float(a[2])
	var p_b := bp + fwd * float(b[0]) + right * float(b[1]) + UP * float(b[2])
	return {"pos": p_a.lerp(p_b, e), "target": t_a.lerp(t_b, e), "fov": fv}


func _finale_camera(local: float) -> Dictionary:
	if local < 3.4:
		var u := clampf(local / 3.4, 0.0, 1.0)
		var e := u * u * (3.0 - 2.0 * u)
		var mp: Vector3 = _bus_pos[3]
		var mf: Vector3 = _bus_fwd[3]
		var mr: Vector3 = _bus_right[3]
		var cpos := mp + mf * lerpf(4.5, -1.0, e) + mr * (-8.8) + UP * lerpf(2.5, 3.2, e)
		var ap: Vector3 = _bus_pos[2]
		var af: Vector3 = _bus_fwd[2]
		var ar: Vector3 = _bus_right[2]
		var ctgt := ap + af * lerpf(1.0, 8.0, e) + ar * 1.0 + UP * 2.0
		return {"pos": cpos, "target": ctgt, "fov": lerpf(42.0, 46.0, e)}
	var u2 := clampf((local - 3.4) / (FINALE_DUR - 3.4), 0.0, 1.0)
	var e2 := u2 * u2 * (3.0 - 2.0 * u2)
	var leadp: Vector3 = _bus_pos[0]
	var tailp: Vector3 = _bus_pos[6]
	var f: Vector3 = _bus_fwd[0]
	var r: Vector3 = _bus_right[0]
	var cpos2 := tailp - f * lerpf(60.0, 84.0, e2) - r * 8.0 + UP * lerpf(46.0, 82.0, e2)
	var ctgt2 := leadp + f * (6.0 * e2) + UP * lerpf(2.5, 8.0, e2)
	return {"pos": cpos2, "target": ctgt2, "fov": lerpf(48.0, 44.0, e2)}


func _bus_basis(fwd: Vector3) -> Basis:
	var x := -fwd.normalized()
	var y := Vector3.UP
	var z := x.cross(y).normalized()
	return Basis(x, y, z)


func _pose_bus(i: int, d: float) -> void:
	var s: Dictionary = w.sample_route_dist(clampf(d, 0.0, float(w.main_total)), 3.1)
	var pos: Vector3 = (s["pos"] as Vector3) + Vector3(0.0, 0.035, 0.0)
	var fwd: Vector3 = (s["tangent"] as Vector3).normalized()
	var right: Vector3 = s["right"]
	buses[i].transform = Transform3D(_bus_basis(fwd), pos)
	_bus_pos[i] = pos
	_bus_fwd[i] = fwd
	_bus_right[i] = right


func _set_camera(pos: Vector3, target: Vector3, fov: float) -> void:
	cam.global_position = pos
	cam.look_at(target, Vector3.UP)
	cam.fov = fov


func _set_look(look: String) -> void:
	if look != _apply_look_last:
		w.apply_look(look)
		_apply_look_last = look
	match look:
		"night":
			hero_fill.light_energy = 2.9
			hero_fill.light_color = Color(0.62, 0.74, 1.0)
		"dusk":
			hero_fill.light_energy = 0.85
			hero_fill.light_color = Color(0.80, 0.72, 1.0)
		"dawn":
			hero_fill.light_energy = 0.75
			hero_fill.light_color = Color(1.0, 0.78, 0.64)
		"golden":
			hero_fill.light_energy = 0.25
			hero_fill.light_color = Color(1.0, 0.82, 0.66)
		_:
			hero_fill.light_energy = 0.12
			hero_fill.light_color = Color(0.82, 0.90, 1.0)


# ---------------------------------------------------------------- HUD build
func _build_post_layer() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 0
	add_child(layer)
	var rect := ColorRect.new()
	rect.position = Vector2.ZERO
	rect.size = Vector2(1920, 1080)
	rect.color = Color(1, 1, 1, 1)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	post_mat = ShaderMaterial.new()
	post_mat.shader = load("res://Shaders/post.gdshader")
	post_mat.set_shader_parameter("vignette_strength", 0.36)
	post_mat.set_shader_parameter("grain_strength", 0.035)
	post_mat.set_shader_parameter("saturation", 1.05)
	post_mat.set_shader_parameter("fade", 0.0)
	rect.material = post_mat
	layer.add_child(rect)


func _new_label(parent: Node, text: String, pos: Vector2, size: Vector2, font: Font, fsize: int, color: Color, outline: int = 0, align: int = HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	l.text = text
	l.position = pos
	l.size = size
	l.add_theme_font_override("font", font)
	l.add_theme_font_size_override("font_size", fsize)
	l.add_theme_color_override("font_color", color)
	if outline > 0:
		l.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.82))
		l.add_theme_constant_override("outline_size", outline)
	l.horizontal_alignment = align
	l.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.clip_text = false
	parent.add_child(l)
	return l


func _gradient(parent: Node, pos: Vector2, size: Vector2, c0: Color, c1: Color, horizontal: bool) -> TextureRect:
	var g := Gradient.new()
	g.set_color(0, c0)
	g.set_color(1, c1)
	g.set_offset(0, 0.0)
	g.set_offset(1, 1.0)
	var gt := GradientTexture2D.new()
	gt.gradient = g
	if horizontal:
		gt.width = 256
		gt.height = 8
		gt.fill_from = Vector2(0.0, 0.0)
		gt.fill_to = Vector2(1.0, 0.0)
	else:
		gt.width = 8
		gt.height = 256
		gt.fill_from = Vector2(0.0, 0.0)
		gt.fill_to = Vector2(0.0, 1.0)
	var tr := TextureRect.new()
	tr.texture = gt
	tr.position = pos
	tr.size = size
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_SCALE
	tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(tr)
	return tr


func _root(parent: Node) -> Control:
	var r := Control.new()
	r.position = Vector2.ZERO
	r.size = Vector2(1920, 1080)
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(r)
	return r


func _build_hud() -> void:
	f_impact = load("res://Assets/Fonts/Impact.ttf")
	f_bahn = load("res://Assets/Fonts/Bahnschrift.ttf")
	f_georgia = load("res://Assets/Fonts/GeorgiaBold.ttf")
	ui = CanvasLayer.new()
	ui.layer = 2
	add_child(ui)
	_build_intro()
	_build_titles()
	_build_brand()
	_build_pip()
	_build_finale()
	blackout = ColorRect.new()
	blackout.position = Vector2.ZERO
	blackout.size = Vector2(1920, 1080)
	blackout.color = Color(0, 0, 0, 1)
	blackout.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(blackout)


func _build_intro() -> void:
	intro_root = _root(ui)
	_gradient(intro_root, Vector2(0, 0), Vector2(1280, 1080), Color(0, 0, 0, 0.84), Color(0, 0, 0, 0.0), true)
	_gradient(intro_root, Vector2(0, 720), Vector2(1920, 360), Color(0, 0, 0, 0.0), Color(0, 0, 0, 0.55), false)
	_new_label(intro_root, "A ROUTE 111 FILM", Vector2(98, 292), Vector2(900, 34), f_bahn, 24, GOLD, 5)
	_new_label(intro_root, "NGANYA", Vector2(80, 318), Vector2(1100, 230), f_impact, 196, Color(1, 1, 1, 1), 12)
	_new_label(intro_root, "SEVEN RIDES.  ONE ROAD.", Vector2(96, 548), Vector2(1000, 56), f_bahn, 42, GOLD, 6)
	var line := ColorRect.new()
	line.position = Vector2(98, 614)
	line.size = Vector2(96, 5)
	line.color = GOLD
	line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	intro_root.add_child(line)
	_new_label(intro_root, "A Nairobi street-legend film   ·   2 min 30 s", Vector2(98, 636), Vector2(1000, 42), f_georgia, 26, Color(1, 1, 1, 0.92), 4)
	_new_label(intro_root, "S T A R R I N G", Vector2(98, 892), Vector2(600, 24), f_bahn, 17, GOLD, 4)
	_new_label(intro_root, "ORIGINAL  ·  RAS THRONE  ·  VALKYRIE-99  ·  SNEAKER MANIA  ·  BUSHIDO-X  ·  MAGMA FOUNDRY 777  ·  CORLEONE", Vector2(98, 922), Vector2(1700, 30), f_bahn, 19, Color(1, 1, 1, 0.88), 4)
	intro_root.modulate.a = 0.0


func _build_titles() -> void:
	title_root = _root(ui)
	_gradient(title_root, Vector2(0, 640), Vector2(1920, 440), Color(0, 0, 0, 0.0), Color(0, 0, 0, 0.62), false)
	title_accent = ColorRect.new()
	title_accent.position = Vector2(72, 782)
	title_accent.size = Vector2(6, 150)
	title_accent.color = GOLD
	title_accent.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_root.add_child(title_accent)
	ch_index_lbl = _new_label(title_root, "CHAPTER 01 / 07", Vector2(98, 742), Vector2(560, 32), f_bahn, 22, GOLD, 5)
	ch_name_lbl = _new_label(title_root, "ORIGINAL NGANYA", Vector2(96, 770), Vector2(1040, 96), f_impact, 78, Color(1, 1, 1, 1), 8)
	ch_title_lbl = _new_label(title_root, "CLIP 01   ·   NEON CITY", Vector2(98, 870), Vector2(1040, 42), f_bahn, 30, GOLD, 5)
	ch_desc_lbl = _new_label(title_root, "", Vector2(98, 912), Vector2(1040, 34), f_bahn, 22, Color(1, 1, 1, 0.9), 4)
	title_root.modulate.a = 0.0


func _build_brand() -> void:
	brand_root = _root(ui)
	var sq := ColorRect.new()
	sq.position = Vector2(92, 60)
	sq.size = Vector2(10, 10)
	sq.color = GOLD
	sq.mouse_filter = Control.MOUSE_FILTER_IGNORE
	brand_root.add_child(sq)
	_new_label(brand_root, "NGANYA   ·   ROUTE 111", Vector2(112, 48), Vector2(800, 32), f_bahn, 21, Color(1, 1, 1, 0.95), 4)
	_new_label(brand_root, "NAIROBI, KENYA   ·   A STREET-LEGEND FILM", Vector2(1180, 50), Vector2(650, 28), f_bahn, 17, Color(1, 1, 1, 0.72), 4, HORIZONTAL_ALIGNMENT_RIGHT)
	var bg := ColorRect.new()
	bg.position = Vector2(90, 1046)
	bg.size = Vector2(1740, 3)
	bg.color = Color(1, 1, 1, 0.22)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	brand_root.add_child(bg)
	var ticks := [7.0, 26.0, 45.0, 64.0, 83.0, 102.0, 119.0, 138.0]
	for tv in ticks:
		var tk := ColorRect.new()
		tk.position = Vector2(90.0 + 1740.0 * float(tv) / TOTAL, 1042)
		tk.size = Vector2(1, 8)
		tk.color = Color(1, 1, 1, 0.45)
		tk.mouse_filter = Control.MOUSE_FILTER_IGNORE
		brand_root.add_child(tk)
	progress_fill = ColorRect.new()
	progress_fill.position = Vector2(90, 1046)
	progress_fill.size = Vector2(0, 3)
	progress_fill.color = GOLD
	progress_fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	brand_root.add_child(progress_fill)
	brand_root.modulate.a = 0.0


func _pip_sb(accent: Color) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.022, 0.025, 0.036, 0.93)
	sb.border_color = Color(accent.r, accent.g, accent.b, 0.9)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(6)
	sb.shadow_color = Color(0.0, 0.0, 0.0, 0.55)
	sb.shadow_size = 16
	sb.shadow_offset = Vector2(0, 8)
	return sb


func _build_pip() -> void:
	pip_root = Panel.new()
	pip_root.position = Vector2(PIP_X, PIP_Y)
	pip_root.size = Vector2(660, 448)
	pip_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pip_root.add_theme_stylebox_override("panel", _pip_sb(GOLD))
	ui.add_child(pip_root)
	pip_header = _new_label(pip_root, "STORY REEL   ·   CLIP 01 / 07", Vector2(16, 7), Vector2(430, 28), f_bahn, 19, GOLD)
	pip_meta = _new_label(pip_root, "SOURCE REEL", Vector2(430, 9), Vector2(212, 24), f_bahn, 15, Color(1, 1, 1, 0.62), 0, HORIZONTAL_ALIGNMENT_RIGHT)
	pip_rect = TextureRect.new()
	pip_rect.position = Vector2(10, 38)
	pip_rect.size = Vector2(640, 360)
	pip_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	pip_rect.stretch_mode = TextureRect.STRETCH_SCALE
	pip_rect.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	pip_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pip_root.add_child(pip_rect)
	pip_accent = ColorRect.new()
	pip_accent.position = Vector2(16, 410)
	pip_accent.size = Vector2(4, 22)
	pip_accent.color = GOLD
	pip_accent.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pip_root.add_child(pip_accent)
	pip_foot = _new_label(pip_root, "ORIGINAL NGANYA   ·   CBD  ·  ROUTE 111", Vector2(28, 406), Vector2(616, 28), f_bahn, 17, Color(1, 1, 1, 0.84), 0)
	pip_root.visible = false


func _build_finale() -> void:
	finale_root = _root(ui)
	_gradient(finale_root, Vector2(0, 700), Vector2(1920, 380), Color(0, 0, 0, 0.0), Color(0, 0, 0, 0.78), false)
	var line := ColorRect.new()
	line.position = Vector2(910, 768)
	line.size = Vector2(100, 4)
	line.color = GOLD
	line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	finale_root.add_child(line)
	_new_label(finale_root, "SEVEN RIDES. ONE ROAD.", Vector2(0, 780), Vector2(1920, 130), f_impact, 104, Color(1, 1, 1, 1), 10, HORIZONTAL_ALIGNMENT_CENTER)
	_new_label(finale_root, "NGANYA   ·   ROUTE 111   ·   NAIROBI", Vector2(0, 902), Vector2(1920, 42), f_bahn, 30, GOLD, 6, HORIZONTAL_ALIGNMENT_CENTER)
	_new_label(finale_root, "ORIGINAL  ·  RAS THRONE  ·  VALKYRIE-99  ·  SNEAKER MANIA  ·  BUSHIDO-X  ·  MAGMA FOUNDRY 777  ·  CORLEONE", Vector2(0, 960), Vector2(1920, 30), f_bahn, 20, Color(1, 1, 1, 0.86), 4, HORIZONTAL_ALIGNMENT_CENTER)
	finale_root.modulate.a = 0.0
	finale_root.visible = false


# ---------------------------------------------------------------- HUD animate
func _fade_window(x: float, i0: float, i1: float, o0: float, o1: float) -> float:
	return clampf(smoothstep(i0, i1, x) * (1.0 - smoothstep(o0, o1, x)), 0.0, 1.0)


func _setup_chapter_hud(idx: int, ch: Dictionary) -> void:
	_hud_chapter = idx
	var ac: Color = ch["accent"]
	ch_index_lbl.text = "CHAPTER %02d / 07" % idx
	ch_index_lbl.add_theme_color_override("font_color", ac)
	ch_name_lbl.text = String(ch["name"])
	ch_title_lbl.text = "CLIP %02d   ·   %s" % [idx, String(ch["clip_title"])]
	ch_title_lbl.add_theme_color_override("font_color", ac)
	ch_desc_lbl.text = String(ch["desc"])
	title_accent.color = ac
	progress_fill.color = ac


func _update_hud(t: float, ch_idx: int, local: float) -> void:
	var intro_a := 0.0
	if ch_idx == 0:
		intro_a = _fade_window(local, 0.35, 1.15, 5.25, 6.5)
	intro_root.visible = intro_a > 0.002
	intro_root.modulate.a = intro_a

	var title_a := 0.0
	if ch_idx >= 1 and ch_idx <= 7:
		if _hud_chapter != ch_idx:
			_setup_chapter_hud(ch_idx, chapters[ch_idx - 1])
		title_a = _fade_window(local, 0.20, 0.65, 3.45, 4.15)
	title_root.visible = title_a > 0.002
	title_root.modulate.a = title_a
	if title_root.visible:
		title_root.position = Vector2(-34.0 * (1.0 - smoothstep(0.0, 0.75, local)), 0.0)

	var brand_a := smoothstep(6.2, 7.0, t) * (1.0 - smoothstep(148.3, 149.4, t))
	brand_root.visible = brand_a > 0.002
	brand_root.modulate.a = brand_a
	if ch_idx == 8:
		progress_fill.color = GOLD
	progress_fill.size = Vector2(1740.0 * clampf(t / TOTAL, 0.0, 1.0), 3.0)

	var fin_a := 0.0
	if ch_idx == 8:
		fin_a = _fade_window(local, 6.1, 7.0, 11.35, 11.95)
	finale_root.visible = fin_a > 0.002
	finale_root.modulate.a = fin_a

	var ba := 0.0
	if t < 0.9:
		ba = 1.0 - smoothstep(0.0, 0.9, t)
	elif t > 148.55:
		ba = smoothstep(0.0, 1.0, (t - 148.55) / (TOTAL - 148.55))
	blackout.visible = ba > 0.002
	blackout.modulate.a = ba


# ---------------------------------------------------------------- PIP clip reel
func _setup_pip(ch_idx: int, ch: Dictionary) -> void:
	_pip_active_ch = ch_idx
	_pip_loaded_ch = -1
	_pip_frame = -1
	var ac: Color = ch["accent"]
	pip_root.add_theme_stylebox_override("panel", _pip_sb(ac))
	pip_header.add_theme_color_override("font_color", ac)
	pip_accent.color = ac
	pip_header.text = "STORY REEL   ·   CLIP %02d / 07" % ch_idx
	pip_meta.text = "SOURCE REEL  ·  %.1f s" % (float(CLIP_FRAMES[ch_idx - 1]) / 24.0)
	pip_foot.text = "%s   ·   %s" % [String(ch["name"]), String(ch["place"])]


func _update_pip(ch_idx: int, local: float, still: bool) -> void:
	if ch_idx < 1 or ch_idx > 7:
		pip_root.visible = false
		_pip_active_ch = -1
		return
	var ch: Dictionary = chapters[ch_idx - 1]
	var frames := int(CLIP_FRAMES[ch_idx - 1])
	var clip_t0 := 0.45
	var clip_dur := float(frames) / 24.0
	var win0 := 0.35
	var win1 := clip_t0 + clip_dur + 0.30
	if local < win0 or local > win1:
		pip_root.visible = false
		_pip_active_ch = -1
		return
	if _pip_active_ch != ch_idx:
		_setup_pip(ch_idx, ch)
	var a_in := smoothstep(0.0, 0.30, local - win0)
	var a_out := 1.0 - smoothstep(win1 - 0.30, win1, local)
	pip_root.modulate.a = clampf(a_in * a_out, 0.0, 1.0)
	pip_root.visible = true
	pip_root.position = Vector2(PIP_X + 22.0 * (1.0 - a_in), PIP_Y + 24.0 * (1.0 - a_in))
	var fi := clampi(int(floor((local - clip_t0) * 24.0)), 0, frames - 1)
	if still or _pip_frame != fi or _pip_loaded_ch != ch_idx:
		_load_pip_frame(ch_idx, fi)


func _load_pip_frame(ch_idx: int, fi: int) -> void:
	var abs_path := ProjectSettings.globalize_path("res://Assets/ClipFrames/c%02d/%04d.jpg" % [ch_idx, fi])
	var img := Image.load_from_file(abs_path)
	if img == null and fi > 0:
		img = Image.load_from_file(ProjectSettings.globalize_path("res://Assets/ClipFrames/c%02d/%04d.jpg" % [ch_idx, fi - 1]))
	if img == null:
		return
	if pip_tex == null or pip_tex.get_width() != img.get_width() or pip_tex.get_height() != img.get_height():
		pip_tex = ImageTexture.create_from_image(img)
		pip_rect.texture = pip_tex
	else:
		pip_tex.update(img)
	_pip_frame = fi
	_pip_loaded_ch = ch_idx


# ---------------------------------------------------------------- still previews
func _run_stills(times: Array) -> void:
	for i in 16:
		await get_tree().process_frame
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://output/stills"))
	for tt in times:
		var tval := float(tt)
		_apply_timeline(tval, 0.0, true)
		for i in 6:
			await get_tree().process_frame
		var img := get_viewport().get_texture().get_image()
		var nm := str(tval).replace(".", "_")
		var out := "res://output/stills/still_" + nm + ".png"
		img.save_png(out)
		print("STILL ", tval, " -> ", out)
	get_tree().quit()
