extends RefCounted

static func build(w) -> void:
	var specs := [
		["1950s-sedan.glb", 1.0, 9.0], ["1970s-sedan.glb", 1.0, 11.0],
		["1980s-hatchback.glb", 1.0, 10.0], ["1990s-police-car.glb", 1.0, 12.0],
		["realistic-modern-car.glb", 2.35, 13.0], ["red-car.glb", 2.35, 12.0],
		["silver-sedan-car.glb", 2.35, 12.5], ["teal-sedan-car.glb", 2.35, 11.5],
		["1950s-sedan.glb", 1.0, 9.5], ["1970s-sedan.glb", 1.0, 10.5],
		["realistic-modern-car.glb", 2.35, 12.8], ["1980s-hatchback.glb", 1.0, 10.2],
		["red-car.glb", 2.35, 13.2], ["1990s-police-car.glb", 1.0, 11.8],
		["silver-sedan-car.glb", 2.35, 11.0],
	]
	var total: float = w.main_total
	var rng := RandomNumberGenerator.new()
	rng.seed = 909
	for i in specs.size():
		var fname: String = specs[i][0]
		var ps: PackedScene = load("res://Assets/Extras/" + fname)
		if ps == null:
			continue
		var car: Node3D = ps.instantiate()
		var box := _aabb(car, Transform3D.IDENTITY)
		var sc: float = specs[i][1]
		var ctr := box.position + box.size * 0.5
		car.scale = Vector3.ONE * sc
		car.position = -Vector3(ctr.x * sc, box.position.y * sc, ctr.z * sc)
		var pivot := Node3D.new()
		pivot.name = "TrafficCar" + str(i)
		pivot.add_child(car)
		w.add_child(pivot)
		var dist: float = 120.0 + (float(i) / float(specs.size())) * total + rng.randf_range(-80.0, 80.0)
		dist = fposmod(dist, total)
		w.traffic.append({
			"node": pivot,
			"dist": dist,
			"dir": 1.0 if i % 2 == 0 else -1.0,
			"speed": float(specs[i][2]) * rng.randf_range(0.85, 1.15),
			"lane": rng.randf_range(0.34, 0.43),
		})
	update(w, 0.0)


static func update(w, delta: float) -> void:
	var total: float = w.main_total
	if total <= 0.0:
		return
	var trunk_end: float = w.main_dist[w.MAIN_TRUNK_END]
	for it in w.traffic:
		var itd: Dictionary = it
		var d: float = fposmod(float(itd["dist"]) + float(itd["speed"]) * float(itd["dir"]) * delta, total)
		itd["dist"] = d
		var s: Dictionary = w.sample_route_dist(d, 0.0)
		var t: Vector3 = s["tangent"]
		var r: Vector3 = s["right"]
		var hw: float = 7.0 if d < trunk_end else 5.2
		var dirf: float = itd["dir"]
		var p: Vector3 = s["pos"] + r * dirf * hw * float(itd["lane"])
		p.y = 0.035
		var node: Node3D = itd["node"]
		node.position = p
		node.rotation.y = atan2(t.x * dirf, t.z * dirf)


static func _aabb(n: Node, xf: Transform3D) -> AABB:
	var out := AABB()
	var has := false
	var local := xf
	if n is Node3D:
		local = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		if mi.mesh != null:
			out = local * mi.get_aabb()
			has = true
	for c in n.get_children():
		var b := _aabb(c, local)
		if b.size != Vector3.ZERO:
			if has:
				out = out.merge(b)
			else:
				out = b
				has = true
	return out
