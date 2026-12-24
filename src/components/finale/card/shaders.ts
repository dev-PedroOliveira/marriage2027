/** Distância de quem olha, em larguras de carta. O CSS usa a mesma na versão sem WebGL2. */
export const EYE = 3.1;

// Uma malha plana ganha volume aqui: o papel é um pouco estufado, e o lacre salta
export const VERTEX = `#version 300 es
in vec3 point; // x e y de 0 a 1; z é o lado: 1 na frente, -1 no verso
uniform vec4 box;
uniform vec2 size;
uniform vec3 pose;
out vec2 uv;
out vec3 normal;
out vec3 across; // Para onde o papel vai na horizontal e na vertical, já girado
out vec3 down;
out float side;

const float RATIO = 0.709;
const vec2 SEAL = vec2(0.497, 0.662);

float relief(vec2 p, float front) {
  vec2 q = abs(p * 2.0 - 1.0);
  float edge = (1.0 - pow(q.x, 26.0)) * (1.0 - pow(q.y, 26.0));
  float z = (front > 0.0 ? 0.011 : 0.019) * edge * (0.72 + 0.28 * (1.0 - dot(q, q) * 0.5));
  if (front > 0.0) {
    float r = length((p - SEAL) * vec2(1.0, RATIO)) / 0.092;
    z += 0.017 * (1.0 - smoothstep(0.8, 1.04, r)) * (1.0 - 0.22 * (1.0 - smoothstep(0.5, 0.72, r)));
  }
  return z;
}

void main() {
  vec2 p = point.xy;
  side = point.z;
  const float e = 0.006;
  vec2 slope = vec2(
    (relief(p + vec2(e, 0.0), side) - relief(p - vec2(e, 0.0), side)) / (2.0 * e),
    (relief(p + vec2(0.0, e), side) - relief(p - vec2(0.0, e), side)) / (2.0 * e * RATIO)
  );
  vec2 q = abs(p * 2.0 - 1.0);
  float rim = smoothstep(0.9, 0.98, max(q.x, q.y));
  vec3 at = vec3(p.x - 0.5, p.y * RATIO, relief(p, side) * side);
  normal = normalize(vec3(-slope * mix(1.0, 0.22, rim), 1.0)) * vec3(1.0, 1.0, side);

  // Gira em torno do prendedor, no meio da borda de cima
  vec3 c = cos(pose), s = sin(pose);
  mat3 turn = mat3(c.x, 0.0, -s.x, 0.0, 1.0, 0.0, s.x, 0.0, c.x);
  mat3 tip = mat3(1.0, 0.0, 0.0, 0.0, c.y, s.y, 0.0, -s.y, c.y);
  mat3 roll = mat3(c.z, s.z, 0.0, -s.z, c.z, 0.0, 0.0, 0.0, 1.0);
  mat3 all = roll * tip * turn;
  at = all * at;
  normal = all * normal;
  across = all * vec3(side, 0.0, 0.0);
  down = all * vec3(0.0, 1.0, 0.0);

  vec2 middle = vec2(0.0, RATIO / 2.0);
  vec2 seen = (at.xy - middle) * ${EYE.toFixed(1)} / (${EYE.toFixed(1)} - at.z) + middle;
  vec2 place = box.xy + box.z * vec2(0.5 + seen.x, seen.y);
  gl_Position = vec4(place.x / size.x * 2.0 - 1.0, 1.0 - place.y / size.y * 2.0, -at.z * 0.8, 1.0);
  uv = vec2(side > 0.0 ? p.x : 1.0 - p.x, p.y);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
in vec3 normal;
in vec3 across;
in vec3 down;
in float side;
uniform sampler2D front, back;
// Vermelho e verde: inclinação do papel amassado. Azul: a carta que está dentro
uniform sampler2D creases;
uniform vec2 mirror; // Espelha o amassado, para nenhuma carta sair igual à outra
out vec4 color;

void main() {
  // O desenho é maior que a carta na tela: o desvio escolhe a versão mais nítida
  vec4 paint = side > 0.0 ? texture(front, uv, -0.6) : texture(back, uv, -0.6);
  if (paint.a < 0.02) discard;
  vec3 n = normalize(normal);
  if (n.z < 0.0) n = -n;
  bool isBack = side < 0.0;
  vec3 crease = texture(creases, (uv - 0.5) * mirror + 0.5).rgb;
  // Na frente, mais leve, para não brigar com a dobra; o lacre é cera e fica liso
  float r = length((uv - vec2(0.497, 0.662)) * vec2(1.0, 0.709));
  float strength = isBack ? 0.62 : 0.46 * smoothstep(0.09, 0.1, r);
  vec2 slope = (crease.xy - 0.5) * 2.0 * mirror * strength;
  n = normalize(n - across * slope.x - down * slope.y);

  // A luz vem de cima e da esquerda; o lacre brilha mais que o papel
  vec3 light = normalize(vec3(-0.42, -0.62, 1.0));
  float shade = mix(0.62, 1.0, clamp(max(dot(n, light), 0.0) / light.z, 0.0, isBack ? 1.22 : 1.16)) * 1.01;
  if (isBack) shade *= mix(0.975, 1.03, crease.z);
  vec3 between = normalize(light + vec3(0.0, 0.0, 1.0));
  float seal = side > 0.0 ? 1.0 - smoothstep(0.088, 0.094, r) : 0.0;
  float tight = mix(18.0, 70.0, seal);
  float shine = max(pow(max(dot(n, between), 0.0), tight) - pow(between.z, tight), 0.0);
  color = vec4(paint.rgb * shade + paint.a * shine * mix(0.05, 0.5, seal), paint.a);
}`;
