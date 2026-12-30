shader_type spatial;
render_mode cull_disabled, diffuse_burley;

uniform sampler2D grass_tex : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform float uv_scale = 0.055;
uniform vec3 dry_tint : source_color = vec3(0.72, 0.68, 0.46);
uniform vec3 lush_tint : source_color = vec3(0.40, 0.52, 0.30);
uniform vec3 earth_tint : source_color = vec3(0.46, 0.36, 0.26);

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

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * vnoise(p);
		p = p * 2.03 + vec2(17.1, 5.3);
		a *= 0.5;
	}
	return v;
}

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = wpos.xz;
	float n1 = fbm(p * 0.012);
	float n2 = fbm(p * 0.055 + 4.0);
	float n3 = vnoise(p * 0.45);
	vec3 tex = texture(grass_tex, p * uv_scale).rgb;
	vec3 tcol = mix(lush_tint, dry_tint, smoothstep(0.52, 0.86, n1));
	tcol = mix(tcol, earth_tint, smoothstep(0.66, 0.90, n2) * 0.42);
	float heightf = clamp(COLOR.r, 0.0, 1.0);
	tcol = mix(tcol, vec3(0.38, 0.42, 0.34), heightf * 0.45);
	vec3 albedo = tcol * (0.60 + 0.75 * tex.g) * (0.86 + 0.28 * n3);
	ALBEDO = albedo;
	ROUGHNESS = 0.96;
	METALLIC = 0.0;
	SPECULAR = 0.25;
}
