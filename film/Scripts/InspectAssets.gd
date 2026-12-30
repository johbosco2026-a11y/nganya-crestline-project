extends SceneTree

func _initialize() -> void:
	var dirs := ["res://Assets/Extras", "res://Assets/Nganya"]
	for d in dirs:
		var da := DirAccess.open(d)
		for f in da.get_files():
			if not f.ends_with(".glb"):
				continue
			var ps: PackedScene = load(d + "/" + f)
			if ps == null:
				print("FAIL ", f)
				continue
			var n := ps.instantiate()
			root.add_child(n)
			await process_frame
			var box := _aabb(n, Transform3D.IDENTITY)
			print(f, " | size=", box.size, " | pos=", box.position)
			n.queue_free()
			await process_frame
	quit()

func _aabb(n: Node, xf: Transform3D) -> AABB:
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
