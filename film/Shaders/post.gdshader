shader_type canvas_item;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform float vignette_strength = 0.42;
uniform float grain_strength = 0.045;
uniform float saturation = 1.06;
uniform float fade = 0.0;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec3 col = texture(screen_tex, uv).rgb;

	float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
	col = mix(vec3(luma), col, saturation);
	// gentle teal shadows / warm highlights
	col += (1.0 - smoothstep(0.0, 0.45, luma)) * vec3(-0.010, 0.002, 0.018);
	col += smoothstep(0.55, 1.0, luma) * vec3(0.018, 0.008, -0.014);

	vec2 c = uv - 0.5;
	float vig = smoothstep(0.30, 0.90, length(c * vec2(1.03, 0.95)));
	col *= 1.0 - vig * vig * vignette_strength;

	float g = hash21(floor(uv * vec2(1920.0, 1080.0)) + floor(TIME * 24.0) * vec2(17.0, 31.0)) - 0.5;
	col += g * grain_strength * (0.55 + 0.45 * (1.0 - luma));

	col *= (1.0 - fade);
	COLOR = vec4(col, 1.0);
}
