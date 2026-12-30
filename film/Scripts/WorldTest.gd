extends SceneTree

var w
var cam: Camera3D
var bus: Node3D
var bus_dist := 0.0
var bus_pos: Vector3
var bus_fwd: Vector3
var bus_right: Vector3

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	w = load("res://Scripts/WorldBuilder.gd").new()
	root.add_child(w)
	cam = Camera3D.new()
	cam.far = 9000.0
	cam.near = 0.15
	root.add_child(cam)
	cam.current = true
	bus = (load("res://Assets/Nganya/Isuzu-NQR81-Nganya-33-Ras-Throne.glb") as PackedScene).instantiate()
	root.add_child(bus)
	await _frames(12)
	await _shot("golden", Vector3(2430, 140, -870), Vector3(2210, 10, -960), 52.0, "world_aerial_golden.png", -1, 0, 0, 0)
	await _shot("day", Vector3(2430, 140, -870), Vector3(2210, 10, -960), 52.0, "world_aerial_day.png", -1, 0, 0, 0)
	_place_bus(98.0)
	await _shot("day", bus_pos + bus_fwd * 11.0 + bus_right * 3.2 + Vector3(0, 1.7, 0), bus_pos + bus_fwd * 1.0 + Vector3(0, 2.0, 0), 44.0, "world_bus_day_front.png", 98.0, 0, 0, 0)
	await _shot("golden", bus_pos + bus_fwd * 11.0 + bus_right * 3.2 + Vector3(0, 1.7, 0), bus_pos + bus_fwd * 1.0 + Vector3(0, 2.0, 0), 44.0, "world_bus_golden_front.png", 98.0, 0, 0, 0)
	await _shot("golden", bus_pos - bus_fwd * 8.5 + bus_right * 4.4 + Vector3(0, 3.1, 0), bus_pos + bus_fwd * 3.0 + Vector3(0, 1.8, 0), 42.0, "world_bus_golden_rear.png", 98.0, 0, 0, 0)
	await _shot("dusk", bus_pos + bus_fwd * 11.0 + bus_right * 3.2 + Vector3(0, 1.7, 0), bus_pos + bus_fwd * 1.0 + Vector3(0, 2.0, 0), 44.0, "world_bus_dusk_front.png", 98.0, 0, 0, 0)
	await _shot("dawn", bus_pos + bus_fwd * 11.0 + bus_right * 3.2 + Vector3(0, 1.7, 0), bus_pos + bus_fwd * 1.0 + Vector3(0, 2.0, 0), 44.0, "world_bus_dawn_front.png", 98.0, 0, 0, 0)
	await _shot("dusk", Vector3(-600, 82, -430), Vector3(-850, 6, 10), 50.0, "world_forest_dusk_aerial.png", -1, 0, 0, 0)
	_place_bus(3520.0)
	await _shot("night", bus_pos - bus_fwd * 10.0 + bus_right * 1.8 + Vector3(0, 2.4, 0), bus_pos + bus_fwd * 6.0 + Vector3(0, 2.0, 0), 42.0, "world_bus_night_forest.png", 3520.0, 0, 0, 0)
	await _shot("night", bus_pos + bus_fwd * 11.0 - bus_right * 3.5 + Vector3(0, 1.6, 0), bus_pos + bus_fwd * 1.0 + Vector3(0, 1.9, 0), 44.0, "world_bus_night_front.png", 3520.0, 0, 0, 0)
	_place_bus(160.0)
	await _shot("night", bus_pos - bus_fwd * 10.0 + bus_right * 2.4 + Vector3(0, 2.6, 0), bus_pos + bus_fwd * 5.0 + Vector3(0, 2.0, 0), 42.0, "world_bus_night_cbd.png", 160.0, 0, 0, 0)
	await _shot("night", Vector3(2430, 140, -870), Vector3(2210, 10, -960), 52.0, "world_aerial_night.png", -1, 0, 0, 0)
	quit()

func _frames(n: int) -> void:
	for i in n:
		await process_frame

func _place_bus(d: float) -> void:
	bus_dist = d
	var s: Dictionary = w.sample_route_dist(d, 3.2)
	bus_pos = s["pos"]
	bus_fwd = s["tangent"]
	bus_right = s["right"]
	var x := -bus_fwd.normalized()
	var y := Vector3.UP
	var z := x.cross(y).normalized()
	bus.transform = Transform3D(Basis(x, y, z), Vector3(bus_pos.x, 0.035, bus_pos.z))
	bus.visible = true

func _shot(look: String, from: Vector3, to: Vector3, fov: float, file: String, use_bus: float, _a: int, _b: int, _c: int) -> void:
	w.apply_look(look)
	cam.fov = fov
	cam.look_at_from_position(from, to, Vector3.UP)
	bus.visible = use_bus >= 0.0
	await _frames(18)
	var img := root.get_texture().get_image()
	img.save_png("res://output/" + file)
	print("SHOT ", file, " ", img.get_size())
