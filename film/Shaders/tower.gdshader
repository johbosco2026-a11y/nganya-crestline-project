shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

uniform float night = 0.0;
uniform vec3 glass_color : source_color = vec3(0.055, 0.105, 0.17);
uniform vec3 frame_color : source_color = vec3(0.62, 0.67, 0.72);
uniform vec3 warm_light : source_color = vec3(1.0, 0.74, 0.42);
uniform vec3 cool_light : source_color = vec3(0.62, 0.82, 1.0);
uniform float floor_height = 3.8;
uniform float bay_width = 2.1;
uniform float lit_ratio = 0.18;
uniform float frame_width = 0.055;
uniform float glow_strength = 1.0;
uniform float diagrid = 0.0;

varying vec3 wpos;
varying vec3 wn;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	float wall = 1.0 - smoothstep(0.35, 0.65, abs(wn.y));
	float along = abs(wn.x) > abs(wn.z) ? wpos.z : wpos.x;
	vec2 cell = vec2(along / bay_width, wpos.y / floor_height);
	vec2 f = fract(cell);
	vec2 id = floor(cell);
	vec2 aa = fwidth(cell) * 1.2;

	float fx = smoothstep(frame_width - aa.x, frame_width + aa.x, f.x) * (1.0 - smoothstep(1.0 - frame_width - aa.x, 1.0 - frame_width + aa.x, f.x));
	float fy = smoothstep(frame_width - aa.y, frame_width + aa.y, f.y) * (1.0 - smoothstep(1.0 - frame_width - aa.y, 1.0 - frame_width + aa.y, f.y));
	float glassmask = fx * fy * wall;

	// vertical fins and spandrel bands
	float spandrel = 1.0 - smoothstep(0.055 + aa.y, 0.075 + aa.y, f.y);
	float mullion = 1.0 - smoothstep(0.020 + aa.x, 0.032 + aa.x, abs(f.x - 0.5));
	float frame = clamp(spandrel + mullion * 0.55, 0.0, 1.0) * wall;

	float rnd = hash21(id + 2.0);
	float lit = step(1.0 - lit_ratio, rnd) * night;
	float grad = 0.70 + 0.55 * f.y;
	vec3 glass = glass_color * (0.72 + 0.52 * rnd) * grad;
	// sky reflection gradient on upper glass
	glass += vec3(0.10, 0.14, 0.18) * pow(1.0 - f.y, 2.0) * (1.0 - night * 0.7);

	vec3 frame_col = frame_color * (0.74 + 0.26 * f.y);
	vec3 col = mix(glass, frame_col, frame);
	col = mix(col, frame_color * 0.55, (1.0 - wall));

	float diag = 0.0;
	if (diagrid > 0.5) {
		float d1 = abs(fract((f.x + f.y) * 0.5) - 0.5);
		float d2 = abs(fract((f.x - f.y) * 0.5) - 0.5);
		float lw = 0.035 + 0.05 * aa.x;
		float lines = max(1.0 - smoothstep(lw, lw + 0.025, d1), 1.0 - smoothstep(lw, lw + 0.025, d2));
		// only draw complete diamonds across a 2x2 bay
		vec2 g = vec2(along / bay_width, wpos.y / floor_height);
		float ga = abs(fract((g.x + g.y) * 0.5) - 0.5);
		float gb = abs(fract((g.x - g.y) * 0.5) - 0.5);
		diag = max(1.0 - smoothstep(0.030, 0.050, ga), 1.0 - smoothstep(0.030, 0.050, gb)) * wall;
		frame = clamp(frame + diag, 0.0, 1.0);
		col = mix(col, frame_color * 1.12, clamp(diag, 0.0, 1.0));
	}

	vec3 lcol = mix(warm_light, cool_light, step(0.68, rnd));
	vec3 em = lcol * lit * glassmask * (0.42 + 0.75 * rnd) * glow_strength;
	// crown lights at the top
	em += vec3(1.0, 0.82, 0.55) * night * step(0.94, f.y) * frame * 0.25;

	ALBEDO = col * 0.82;
	ROUGHNESS = mix(0.18, 0.55, frame);
	METALLIC = mix(0.55, 0.78, frame);
	SPECULAR = 0.62;
	EMISSION = em;
}
