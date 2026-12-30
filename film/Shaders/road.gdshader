shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform float road_half_width = 7.0;
uniform float wetness = 0.0;
uniform vec3 asphalt_color : source_color = vec3(0.050, 0.052, 0.058);
uniform vec3 line_color : source_color = vec3(0.86, 0.87, 0.84);
uniform vec3 yellow_color : source_color = vec3(0.95, 0.70, 0.10);
uniform float lane_dashes = 1.0;
uniform float center_double = 1.0;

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

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * vnoise(p);
		p = p * 2.07 + vec2(11.3, 7.1);
		a *= 0.5;
	}
	return v;
}

void fragment() {
	float u = UV.x; // metres from the centre line
	float v = UV.y; // metres along the road
	float ax = abs(u);

	float coarse = fbm(vec2(u * 0.35, v * 0.10));
	float mid = fbm(vec2(u * 1.7 + 4.0, v * 1.1));
	float fine = vnoise(vec2(u * 24.0, v * 24.0));
	float micro = vnoise(vec2(u * 70.0, v * 70.0));

	vec3 base = asphalt_color * (0.76 + 0.22 * coarse + 0.24 * mid + 0.16 * fine + 0.08 * micro);

	// resurfaced patches and tyre wear lanes
	float patch = smoothstep(0.62, 0.66, fbm(vec2(u * 0.085 + 2.0, v * 0.022 + 9.0)));
	base *= mix(1.0, 0.72, patch);
	base *= 1.0 - 0.10 * exp(-pow((ax - road_half_width * 0.50) / 1.4, 2.0));

	// expansion seams
	float seam_v = smoothstep(0.10, 0.0, abs(fract(v / 16.0) - 0.5) * 2.0);
	float seam_u = smoothstep(0.035, 0.0, abs(ax - 3.45));
	base *= 1.0 - 0.28 * seam_v - 0.10 * seam_u;

	// markings
	float edge = smoothstep(0.075, 0.03, abs(ax - (road_half_width - 0.42)));
	float center_a = smoothstep(0.060, 0.025, abs(ax - 0.20));
	float center_b = smoothstep(0.060, 0.025, abs(ax - 0.46));
	float center = clamp(center_a + center_b, 0.0, 1.0) * center_double;
	float dash_v = fract(v / 10.0);
	float dash = smoothstep(0.0, 0.05, dash_v) * (1.0 - smoothstep(0.42, 0.47, dash_v));
	float lane_x = smoothstep(0.085, 0.035, abs(ax - road_half_width * 0.50));
	float lane = lane_x * mix(1.0, dash, lane_dashes);
	float paint = clamp(edge + lane + center, 0.0, 1.0);
	float wear = smoothstep(0.18, 0.68, fbm(vec2(u * 2.4, v * 2.2)) * 0.55 + fine * 0.45);
	float paint_a = paint * mix(0.42, 1.0, wear);

	vec3 paint_col = mix(line_color, yellow_color, center);
	vec3 albedo = mix(base, paint_col * (0.72 + 0.25 * fine), paint_a);
	float rough = mix(0.88, 0.56, paint_a * wear);

	// rain film and puddles
	float pfield = fbm(vec2(u * 0.14 + 8.0, v * 0.045 + 2.0)) * 0.72 + fbm(vec2(u * 0.55, v * 0.23)) * 0.28;
	float puddle = smoothstep(0.46, 0.62, pfield + wetness * 0.10);
	float wet = clamp(wetness * mix(0.48, 1.0, puddle), 0.0, 1.0);
	albedo *= mix(1.0, 0.48, wet);
	rough = mix(rough, 0.035 + 0.05 * (1.0 - puddle), wet);

	ALBEDO = albedo;
	ROUGHNESS = rough;
	METALLIC = 0.22 * wet;
	SPECULAR = 0.62;
	// gentle normal wobble so puddles do not mirror like a perfect plane
	vec2 ripple = vec2(vnoise(vec2(u * 3.0, v * 3.0 + TIME * 0.6)), vnoise(vec2(u * 3.0 + 5.0, v * 3.0 - TIME * 0.4)));
	NORMAL_MAP_DEPTH = 0.0;
	ALBEDO += vec3(0.002);
}
