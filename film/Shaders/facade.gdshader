shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

uniform float night = 0.0;
uniform float lit_ratio = 0.16;
uniform float floor_height = 3.05;
uniform float bay_width = 2.55;
uniform vec3 glass_tint : source_color = vec3(0.075, 0.105, 0.145);
uniform vec3 warm_light : source_color = vec3(1.0, 0.78, 0.52);
uniform vec3 cool_light : source_color = vec3(0.72, 0.85, 1.0);
uniform float window_glow = 1.0;

varying vec3 wpos;
varying vec3 wn;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	float is_wall = 1.0 - smoothstep(0.35, 0.65, abs(wn.y));
	float along = abs(wn.x) > abs(wn.z) ? wpos.z : wpos.x;
	vec2 cell = vec2(along / bay_width, (wpos.y - 0.65) / floor_height);
	vec2 f = fract(cell);
	vec2 id = floor(cell);
	vec2 aa = fwidth(cell) * 1.1;

	float win_x = smoothstep(0.26 - aa.x, 0.26 + aa.x, f.x) * (1.0 - smoothstep(0.74 - aa.x, 0.74 + aa.x, f.x));
	float win_y = smoothstep(0.30 - aa.y, 0.30 + aa.y, f.y) * (1.0 - smoothstep(0.73 - aa.y, 0.73 + aa.y, f.y));
	float win = win_x * win_y * is_wall * step(0.0, cell.y);

	float rnd = hash21(id + floor(wpos.xz * 0.04) * 3.7);
	float rnd2 = hash21(id * 1.37 + 11.0);
	float lit = step(1.0 - lit_ratio, rnd) * night;

	vec3 wall = COLOR.rgb;
	float grit = 0.84 + 0.20 * vnoise(vec2(along, wpos.y) * 0.75) + 0.08 * vnoise(vec2(along, wpos.y) * 3.3);
	wall *= grit;
	wall *= mix(0.62, 1.0, smoothstep(0.0, 4.5, wpos.y));

	// floor slabs as thin slightly lighter horizontal bands
	float slab = smoothstep(0.035, 0.0, abs(f.y - 0.06));
	wall = mix(wall, wall * 0.66, slab * is_wall);

	vec3 glass = mix(glass_tint * 0.88, glass_tint * 1.55, rnd2);
	glass += vec3(0.050, 0.062, 0.076) * (0.35 + 0.65 * f.y);
	glass += vec3(0.030, 0.038, 0.048) * pow(f.y, 2.0);

	// ground-floor shop band
	float shop = is_wall * (1.0 - step(3.1, wpos.y)) * step(0.35, wpos.y);
	float shop_m = smoothstep(0.08, 0.12, f.x) * (1.0 - smoothstep(0.88, 0.92, f.x)) * smoothstep(0.10, 0.16, f.y) * (1.0 - smoothstep(0.88, 0.94, f.y));

	vec3 base = mix(wall, glass, win);
	base = mix(base, glass * 0.55, shop * shop_m * 0.85);

	vec3 lcol = mix(warm_light, cool_light, step(0.62, rnd2));
	float flicker = 0.72 + 0.28 * hash21(id + 3.0);
	vec3 em = lcol * lit * win * (0.34 + 0.58 * rnd2) * window_glow * flicker;
	// shop signs glowing in the evening
	em += mix(warm_light, cool_light, step(0.5, rnd2)) * shop * shop_m * night * 0.16 * window_glow;

	ALBEDO = base;
	ROUGHNESS = mix(0.88, 0.16, win);
	METALLIC = win * 0.35;
	SPECULAR = 0.56;
	EMISSION = em;
}
