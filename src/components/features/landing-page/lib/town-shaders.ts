const ATTRIBUTES = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_position;
layout(location=1) in vec4 a_cell;
layout(location=2) in vec4 a_texture;
layout(location=3) in vec4 a_normal;
layout(location=4) in vec4 a_light;
layout(location=5) in float a_birth;
uniform float u_clock, u_span, u_drop, u_time;

/** Blocks grow out of their cell and drop into place; before their moment they aren't there at all. */
vec3 settle() {
    vec3 at = a_position;
    float t = clamp((u_clock - a_birth) / u_span, 0.0, 1.0);
    if (t < 1.0) {
        float back = t - 1.0;
        float size = t <= 0.0 ? 0.0 : 1.0 + 2.2 * back * back * back + 1.2 * back * back;
        vec3 middle = a_cell.xyz + 0.5;
        at = middle + (at - middle) * size;
        at.y += u_drop * back * back;
    }
    float wind = a_cell.w / 255.0;
    at.x += sin(u_time * 1.4 + a_position.x * 0.6 + a_position.z * 0.45) * 0.07 * wind;
    at.z += cos(u_time * 1.1 + a_position.z * 0.7 + a_position.y * 0.3) * 0.05 * wind;
    return at;
}
`;

export const BLOCK_VERTEX = `${ATTRIBUTES}
uniform mat4 u_camera, u_shadowCamera;
out vec3 v_uv;
out vec3 v_normal;
out vec4 v_light;
out vec4 v_shadow;
out float v_y;
flat out float v_ink;
void main() {
    vec3 at = settle();
    v_uv = vec3(a_texture.xy / 16.0, a_texture.z);
    v_normal = a_normal.xyz;
    v_ink = a_normal.w;
    v_light = a_light;
    v_y = at.y;
    v_shadow = u_shadowCamera * vec4(at + a_normal.xyz * 0.09, 1.0);
    gl_Position = u_camera * vec4(at, 1.0);
}`;

export const BLOCK_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
precision highp sampler2DShadow;
in vec3 v_uv;
in vec3 v_normal;
in vec4 v_light;
in vec4 v_shadow;
in float v_y;
flat in float v_ink;
uniform sampler2DArray u_tiles;
uniform sampler2DShadow u_shadow;
uniform vec3 u_sun, u_sunColour, u_skyColour, u_groundColour;
uniform float u_lamps, u_alpha, u_flow, u_time, u_shadowStep;
out vec4 o_colour;

float sunlight(vec3 normal) {
    vec3 at = v_shadow.xyz / v_shadow.w * 0.5 + 0.5;
    if (any(lessThan(at, vec3(0.0))) || any(greaterThan(at, vec3(1.0)))) return 1.0;
    at.z -= 0.0012;
    float lit = 0.0;
    lit += texture(u_shadow, at + vec3(-0.7, -0.3, 0.0) * u_shadowStep);
    lit += texture(u_shadow, at + vec3(0.3, -0.7, 0.0) * u_shadowStep);
    lit += texture(u_shadow, at + vec3(0.7, 0.3, 0.0) * u_shadowStep);
    lit += texture(u_shadow, at + vec3(-0.3, 0.7, 0.0) * u_shadowStep);
    return lit * 0.25;
}

vec3 film(vec3 c) {
    return clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
    if (v_ink > 0.5) { o_colour = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec3 uv = v_uv;
    uv.y -= u_flow * u_time * (abs(v_normal.y) > 0.5 ? 0.12 : 1.1);
    vec4 tile = texture(u_tiles, uv, 0.35);
    if (tile.a < 0.4) discard;

    vec3 normal = normalize(v_normal);
    float facing = max(dot(normal, u_sun), 0.0);
    float shade = v_light.x;
    vec3 sun = u_sunColour * facing * (facing > 0.0 ? sunlight(normal) : 0.0) * mix(0.75, 1.0, shade);
    float open = v_light.y * v_light.y * 0.86 + 0.14;
    vec3 ambient = mix(u_groundColour, u_skyColour, normal.y * 0.5 + 0.5) * open * shade;
    float lamp = v_light.z * v_light.z;
    vec3 lamps = vec3(1.0, 0.56, 0.24) * lamp * u_lamps * mix(0.7, 1.0, shade);
    vec3 glow = vec3(1.0, 0.86, 0.66) * v_light.w * (0.35 + u_lamps * 0.75);

    vec3 colour = film(tile.rgb * (sun + ambient + lamps + glow) * 0.71);
    // Strong light washes the pastels out, so give some of their colour back.
    colour = max(mix(vec3(dot(colour, vec3(0.3, 0.59, 0.11))), colour, 1.16), 0.0);
    // Sparks are their own light: only the pure colour.
    if (v_light.w > 0.97) colour = pow(tile.rgb, vec3(1.9)) * 1.1;
    colour = pow(colour, vec3(1.0 / 2.2));
    // The bottom of the island dissolves into the sky.
    float alpha = (u_alpha < 1.0 ? tile.a * u_alpha : 1.0) * smoothstep(3.0, 21.0, v_y);
    o_colour = vec4(colour * alpha, alpha);
}`;

export const SHADOW_VERTEX = `${ATTRIBUTES}
uniform mat4 u_shadowCamera;
out vec3 v_uv;
void main() {
    v_uv = vec3(a_texture.xy / 16.0, a_texture.z);
    gl_Position = u_shadowCamera * vec4(settle(), 1.0);
}`;

export const SHADOW_FRAGMENT = `#version 300 es
precision mediump float;
precision mediump sampler2DArray;
in vec3 v_uv;
uniform sampler2DArray u_tiles;
void main() {
    if (texture(u_tiles, v_uv).a < 0.4) discard;
}`;
