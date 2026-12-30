shader_type sky;

uniform vec3 top_color : source_color = vec3(0.05, 0.16, 0.42);
uniform vec3 horizon_color : source_color = vec3(0.95, 0.55, 0.28);
uniform vec3 ground_color : source_color = vec3(0.05, 0.045, 0.04);
uniform vec3 sun_color : source_color = vec3(1.0, 0.62, 0.28);
uniform vec3 sun_dir = vec3(0.55, 0.10, -0.82);
uniform float sun_size = 0.55;
uniform float sun_glow = 0.55;
uniform float horizon_glow = 0.65;
uniform vec3 cloud_color : source_color = vec3(1.0, 0.72, 0.58);
uniform vec3 cloud_shadow : source_color = vec3(0.20, 0.16, 0.25);
uniform float cloud_cover = 0.46;
uniform float cloud_detail = 2.4;
uniform float cloud_speed = 0.012;
uniform float cloud_stretch = 1.0;
uniform float star_intensity = 0.0;
uniform float moon_intensity = 0.0;
uniform vec3 moon_dir = vec3(-0.3, 0.55, -0.6);
uniform float exposure = 1.0;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	mat2 m = mat2(vec2(1.6, 1.2), vec2(-1.2, 1.6));
	for (int i = 0; i < 5; i++) {
		v += a * vnoise(p);
		p = m * p;
		a *= 0.5;
	}
	return v;
}

void sky() {
	vec3 d = normalize(EYEDIR);
	vec3 sd = normalize(sun_dir);
	float h = d.y;
	float up = clamp(h, 0.0, 1.0);

	vec3 col = mix(horizon_color, top_color, pow(up, 0.42));

	// warm scattering around the sun's azimuth
	float sdot = max(dot(d, sd), 0.0);
	vec3 flat_d = normalize(vec3(d.x, 0.0001, d.z));
	vec3 flat_s = normalize(vec3(sd.x, 0.0001, sd.z));
	float az = max(dot(flat_d, flat_s), 0.0);
	float horizon_band = pow(1.0 - abs(h), 5.0);
	col += sun_color * az * az * horizon_band * horizon_glow;
	col += sun_color * pow(sdot, 12.0) * 0.35 * sun_glow;
	col += sun_color * pow(sdot, 280.0) * 2.4 * sun_glow;

	// sun disc
	float disc = smoothstep(1.0 - 0.00045 * sun_size, 1.0 - 0.00016 * sun_size, dot(d, sd));
	col += sun_color * disc * 18.0;

	// soft moon
	if (moon_intensity > 0.001) {
		vec3 md = normalize(moon_dir);
		float mdot = max(dot(d, md), 0.0);
		col += vec3(0.72, 0.82, 1.0) * smoothstep(0.99986, 0.99993, mdot) * 4.0 * moon_intensity;
		col += vec3(0.35, 0.48, 0.78) * pow(mdot, 240.0) * 0.55 * moon_intensity;
	}

	// below horizon
	col = mix(col, ground_color + horizon_color * 0.10, smoothstep(0.0, -0.12, h));

	// cloud deck
	if (h > -0.01) {
		vec2 cuv = d.xz / (max(h, 0.0) + 0.16);
		cuv.x *= 0.62 * cloud_stretch;
		cuv = cuv * cloud_detail + vec2(TIME * cloud_speed, TIME * cloud_speed * 0.35);
		float n = fbm(cuv + 1.7);
		float n2 = fbm(cuv * 2.3 + vec2(4.1, -2.2));
		float density = n * 0.72 + n2 * 0.28;
		float cover = smoothstep(1.0 - cloud_cover, 1.0 - cloud_cover + 0.30, density);
		float thick = smoothstep(1.0 - cloud_cover + 0.06, 1.0 - cloud_cover + 0.42, density);
		float lit = fbm(cuv + flat_s.xz * 0.38 + vec2(-1.3, 0.7));
		vec3 ccol = mix(cloud_color, cloud_shadow, smoothstep(0.35, 0.85, thick * (1.15 - lit)));
		ccol += sun_color * pow(sdot, 3.0) * 0.55 * (1.0 - thick * 0.6);
		ccol += sun_color * az * az * horizon_band * 0.35;
		float horizon_fade = smoothstep(-0.005, 0.10, h);
		col = mix(col, ccol, cover * horizon_fade * 0.90);
	}

	// stars and high cirrus at night
	if (star_intensity > 0.001 && h > 0.0) {
		vec2 suv = vec2(atan(d.x, d.z) * 170.0, asin(clamp(h, -1.0, 1.0)) * 190.0);
		vec2 cell = floor(suv);
		vec2 f = fract(suv) - 0.5;
		float rnd = hash21(cell);
		float star = step(0.982, rnd) * smoothstep(0.20, 0.02, length(f + (vec2(hash21(cell + 2.1), hash21(cell + 5.7)) - 0.5) * 0.55));
		float tw = 0.65 + 0.35 * sin(TIME * 2.2 + rnd * 60.0);
		col += mix(vec3(0.70, 0.82, 1.0), vec3(1.0, 0.86, 0.68), hash21(cell + 9.1)) * star * tw * star_intensity * 2.2 * smoothstep(0.0, 0.22, h);
	}

	COLOR = col * exposure;
}
