shader_type spatial;
render_mode cull_disabled, diffuse_burley;

uniform float wetness = 0.0;
uniform float tile_size = 0.75;
uniform vec3 base_color : source_color = vec3(0.50, 0.48, 0.44);
uniform vec3 grout_color : source_color = vec3(0.20, 0.19, 0.18);

varying vec3 wpos;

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
}

void fragment() {
	vec2 p = wpos.xz / tile_size;
	vec2 f = fract(p);
	vec2 id = floor(p);
	float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
	float grout = 1.0 - smoothstep(0.035, 0.085, edge);
	float tone = 0.80 + 0.30 * hash21(id) + 0.14 * vnoise(wpos.xz * 0.35);
	vec3 col = base_color * tone;
	col *= 0.86 + 0.22 * vnoise(wpos.xz * 3.1);
	col = mix(col, grout_color, grout * 0.8);
	float stain = smoothstep(0.55, 0.8, vnoise(wpos.xz * 0.55 + 4.0));
	col *= mix(1.0, 0.72, stain * 0.5);
	float wet = smoothstep(0.42, 0.68, vnoise(wpos.xz * 0.22 + 9.0)) * wetness;
	col *= mix(1.0, 0.60, wet);
	ALBEDO = col;
	ROUGHNESS = mix(0.86, 0.16, wet * 0.85);
	METALLIC = 0.0;
	SPECULAR = 0.5;
}
