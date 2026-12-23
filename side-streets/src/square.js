import { hillFront } from './highstreet.js';
import { v, local, distance } from './math.js';
import { site } from './elevation.js';
import { landmark, rail } from './landmarks.js';
import { garden, planter } from './riverside.js';

const right = Math.PI / 2,
  iron = 0x29302f,
  slate = 0x53585a;
const bankFront = local(v(3148.96, 0, -4295.4), 0.304);

// Hard surfaces at Bank Square, along Water Street and behind the stores.
// Leave the grass and small trees between neighbouring lots.
export function townPaving() {
  const lots = [
    // The approach from High Street.
    [
      [3059, -4233],
      [3078, -4247],
      [3085, -4242],
      [3091, -4226],
      [3069, -4214],
      [3057, -4226],
    ],
    [
      [3081, -4248],
      [3086, -4250],
      [3103, -4248],
      [3102, -4225],
      [3085, -4229],
    ],
    [
      [3084, -4269],
      [3117, -4283],
      [3114, -4308],
      [3094, -4282],
    ],
    // Drive past the red brick building and silver fence on West Main.
    [
      [3101, -4258],
      [3126.2, -4267.31],
      [3129, -4244],
      [3122, -4231],
      [3102, -4233],
    ],
    [
      [3125.1, -4266.72],
      [3157, -4277.64],
      [3157, -4262],
      [3136, -4262],
    ],
    [
      [3140, -4265],
      [3156, -4260],
      [3152, -4240],
      [3142, -4242],
    ],
    // Curb cuts off Water, with a turn into the shops behind Main.
    [
      [3160, -4275],
      [3173, -4283],
      [3187.7, -4287],
      [3192, -4269],
      [3182, -4259],
      [3217, -4258],
      [3217, -4244],
      [3178, -4244],
      [3167, -4248],
      [3156, -4252],
    ],
    [
      [3155, -4229],
      [3172, -4228],
      [3203, -4236],
      [3210, -4226],
      [3196, -4215],
      [3153, -4219],
    ],
    [
      [3135, -4200],
      [3106, -4210],
      [3113, -4233],
      [3147, -4218],
    ],
    [
      [3130, -4186.4],
      [3144, -4186.12],
      [3164, -4176.2],
      [3166, -4155],
      [3146, -4120],
      [3100, -4114],
    ],
    // Public parking around the Water Street mill and the inlet.
    [
      [3148, -4189],
      [3166, -4215],
      [3197, -4237],
      [3218, -4226],
      [3202, -4202],
      [3193, -4179],
      [3155, -4154],
    ],
    [
      [3154, -4179],
      [3194, -4201],
      [3218, -4174],
      [3205, -4160],
      [3182, -4164],
      [3166, -4132],
      [3129, -4118],
    ],
    [
      [3086, -4146],
      [3100, -4168],
      [3074, -4181],
      [3065, -4154],
    ],
    [
      [3156, -4292.2],
      [3164, -4295.34],
      [3164.55, -4312.58],
      [3154.5, -4311.5],
    ],
    // Fill the recessed shopfronts, the brewpub forecourt and the side
    // of the former bank, including the gap behind its colonnade.
    [
      [3118.6, -4277.5],
      [3140.78, -4286.13],
      [3140, -4294],
      [3115.7, -4283],
    ],
    [
      [3140, -4286.1],
      [3161, -4293.4],
      [3159, -4303],
      [3132, -4297],
    ],
    [
      [3187, -4247],
      [3217, -4257],
      [3251, -4254],
      [3284, -4270],
      [3286, -4238],
      [3237, -4224],
      [3199, -4223],
    ],
    [
      [3176, -4269],
      [3211, -4288],
      [3240, -4289],
      [3281, -4287],
      [3279, -4299],
      [3220, -4297],
      [3185, -4289],
    ],
    [
      [3185, -4303.62],
      [3228, -4311.3],
      [3275, -4313.6],
      [3298, -4312.6],
      [3298, -4321],
      [3248, -4320],
      [3191, -4310],
    ],
    [
      [3299, -4298],
      [3335, -4298],
      [3335, -4287],
      [3299, -4287],
    ],
    // At the foot of Steamboat Wharf and around the Whaler's Inn.
    [
      [3284, -4280],
      [3321, -4287],
      [3315, -4266],
      [3303, -4254],
      [3284, -4258],
    ],
    [
      [3410, -4288],
      [3438, -4284],
      [3432, -4259],
      [3417, -4253],
      [3404, -4259],
    ],
    [
      [3447, -4283],
      [3476, -4279],
      [3509, -4261],
      [3499, -4231],
      [3471, -4218],
      [3432, -4238],
    ],
    // Small lot off Holmes, behind the oyster house and flag park.
    [
      [3432.5, -4324],
      [3432.5, -4346.2],
      [3440, -4348],
      [3474, -4331],
      [3461, -4307],
      [3457, -4297],
      [3440, -4299],
      [3428, -4308],
    ],
  ];
  return lots.map((ring) => [ring]);
}

// Individual parking stalls. Empty spaces can be pulled into, and the
// occupied ones use cars with the same suspension as the player's.
function row(s, x, z, angle, pattern) {
  const at = local(v(x, 0, z), angle);
  const pitch = 2.91;
  (s.lotMarks ??= []).push([x, z, angle, pattern.length, pitch]);
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '-') continue;
    const p = at(i * pitch, 0, 0);
    s.geo.parking.push([p.x, p.z, angle + (pattern[i] === '<' ? Math.PI : 0)]);
  }
}

function bankPatio(s) {
  const center = bankFront(0, 0, 0);
  const patio = landmark(s, site(center.x, 0.015, center.z), 0.304, 164);
  for (const k of [-1, 1]) {
    rail(patio, k * 6.764, 4.229, 8.743, 0, iron, 0.842, 0, 0.137);
    rail(patio, k * 11.123, 1.517, 5.381, right, iron, 0.842, 0, 0.137);
    // Metal frames with timber bench seats and tables.
    for (const dx of [6.77, 9.43]) {
      const x = k * dx,
        z = dx > 8 ? 0.362 : 1.271;
      patio.prop('table', x, 0.011, z);
      for (const dir of [-1, 1]) patio.prop('bench', x, 0.014, z + 0.94 * dir);
    }
    const x = k * 5.995;
    patio.box(0xd8d9cf, x, 0.228, 3.545, 1.036, 0.645, 0.937);
    patio.box(null, x, 1.595, 3.545, 0.154, 2.279, 0.164);
    patio.detail((m, g, pt) => {
      // The seasonal palms in the white square planters.
      m.at(pt(x, 0, 3.545), 0);
      m.box(0x59462e, 0, 0.549, 0, 0.956, 0.062, 0.869);
      m.tube(0x837148, 0, 1.511, 0, 0.124, 1.834, 8, undefined, 0.47);
      for (let j = 0; j < 15; j++) {
        m.at(pt(x, 2.363, 3.545), 2.4 * j);
        const c = [0x466331, 0x6b8435, 0x769636, 0x5a7a32][j % 4];
        const h = 0.15 + (j % 5) * 0.205,
          len = 1.358 - 0.77 * h;
        m.rod(c, [0, 0, 0], [len * 0.457, h, 0.017], 0.022);
        const a = [len * 0.18, h * 0.594, 0],
          b = [len * 0.65, h, -0.179],
          d = [len * 1.153, 1.22 * h - 0.394, 0];
        const top = [len * 0.637, h + 0.094, 0],
          c2 = [b[0], h, 0.161];
        m.face(c, a, b, top);
        m.face(c, b, d, top);
        m.face(c, top, d, c2);
        m.face(c, c2, a, top);
      }
    });
  }
  patio.box(0xfbfbec, 10.759, 1.999, 3.621, 0.094, 4.029, 0.094);
  patio.box(0xf8f5ee, 10.047, 3.896, 3.621, 1.625, 0.117, 0.09);
  patio.box(iron, 10.082, 3.302, 3.621, 1.189, 1.138, 0.064);
  patio.sign('BANK', 10.082, 3.309, 3.658, 1.162, 1.107, {
    small: '& BRIDGE BREWING',
    trim: '#d6b773',
    color: '#eee7d9',
    bg: '#1f2c41',
    both: 0.077,
  });
  patio.detail((m) => {
    for (const k of [-1, 1]) {
      m.rod(iron, [k * 2.08, 1.898, 1.82], [k * 2.08, 1.156, 3.524], 0.043);
      for (const z of [1.82, 3.524])
        m.box(iron, k * 2.08, z < 2 ? 1.37 : 0.613, z, 0.055, 1.059, 0.055);
    }
  });
}

function sidewalkRail(s, a, b, color, h = 1.105) {
  const p = a.clone().lerp(b, 0.5),
    yaw = Math.atan2(a.z - b.z, b.x - a.x);
  const lot = landmark(s, p, yaw, 120);
  const w = distance(a, b),
    n = Math.ceil(w / 2.641);
  lot.box(null, 0, 0.42, 0, w, h + 0.24, 0.122);
  lot.detail((m) => {
    const point = (t, y) => [w * (t - 0.5), y + (b.y - a.y) * (t - 0.5), 0];
    for (const y of [0.105, h - 0.123, h]) m.rod(color, point(0, y), point(1, y), 0.045, 7);
    for (let i = 0; i <= n * 13; i++) {
      const post = i % 13 === 0;
      m.rod(
        color,
        point(i / n / 13, post ? -0.253 : 0.094),
        point(i / n / 13, post ? h + 0.068 : h),
        post ? 0.049 : 0.016,
        6
      );
    }
  });
}

function paperBox(s, p, yaw) {
  const b = landmark(s, p, yaw, 94);
  b.box(0x1463aa, 0, 0.572, 0, 0.671, 1.169, 0.534);
  b.detail((m) => {
    m.box(0x18578d, 0, 1.193, 0.034, 0.721, 0.142, 0.613);
    m.box(0x252938, 0, 1.086, 0.273, 0.523, 0.104, 0.122);
    m.box(0xcdcfc7, 0, 0.875, 0.281, 0.52, 0.156, 0.025);
    m.box(slate, 0, 0.551, 0.284, 0.521, 0.449, 0.034);
    m.box(0xb4c1c1, 0, 0.569, 0.317, 0.412, 0.366, 0.029);
    m.box(0x55839a, 0, 0.642, 0.338, 0.278, 0.118, 0.039);
    m.box(iron, 0, 0.227, 0.282, 0.338, 0.047, 0.048);
  });
}

// The small wedge of sidewalk where Water meets West Main. The lip is
// wider than the cast iron pedestal, so the tyres can get closer to the
// base than a walker or the bonnet of a car can get to the bowl.
function fountain(s) {
  const b = landmark(s, site(3169.377, 0.11, -4279.447), 0.353, 147);
  const patina = 0x286447,
    deep = 0x154934,
    edge = 0x417e60;
  b.box(null, 0, 0.44, 0, 0.858, 0.902, 0.847);
  for (let j = 0; j < 4; j++) {
    b.box(null, 0, 1.067, 0, 2.164, 0.252, 0.897, (j * Math.PI) / 4);
    b.box(null, 0, 1.882, 0, 1.121, 0.158, 0.466, (j * Math.PI) / 4);
  }
  b.box(null, 0, 1.506, 0, 0.293, 1.164, 0.286);
  b.detail((m) => {
    const level = (c, y, r, h, up = 1) => m.tube(c, 0, y, 0, r, h, 20, undefined, up);
    level(0x928c7d, 0.007, 1.587, 0.131);
    level(0xbcafa0, 0.075, 1.447, 0.057);
    level(deep, 0.13, 0.538, 0.112);
    level(patina, 0.278, 0.487, 0.25, 0.747);
    m.blob(0x307253, 0, 0.439, 0, 0.417, 0.317, 0.417, undefined, 1);
    level(deep, 0.655, 0.305, 0.172, 1.114);
    level(edge, 0.733, 0.392, 0.079);
    level(deep, 1.528, 0.109, 0.962);
    for (const [y, r] of [
      [1.137, 1.156],
      [1.916, 0.606],
    ]) {
      level(deep, y - 0.21 * r, 0.343 * r, 0.231 * r, 2.42);
      level(patina, y - 0.097 * r, 0.831 * r, 0.116 * r, 1.14);
      level(edge, y - 0.04 * r, r, 0.091 * r);
      level(0x65949a, y + 0.008 * r, r * 0.914, 0.013);
      level(deep, y + 0.026, 0.218 * r, 0.177 * r, 0.625);
      level(patina, y + 0.159, 0.158 * r, 0.089);
    }
    m.blob(patina, 0, 2.164, 0, 0.127, 0.213, 0.127, undefined, 1);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.25) * Math.PI) / 4;
      const stream = (t) => [
        (0.597 + 0.239 * t) * Math.cos(a),
        1.9 - 0.761 * t * t,
        (0.597 + 0.239 * t) * Math.sin(a),
      ];
      for (let j = 0; j < 5; j++) m.rod(0xb1dadb, stream(j / 5), stream((j + 1) / 5), 0.013, 4);
    }
  });
}

export function bankSquare(s, main, water) {
  fountain(s);
  bankPatio(s);
  hillFront(s, main);
  for (const q of [
    [3021.17, -4240.81, 8.842],
    [3023.173, -4247.17, 11.272],
    [3026.864, -4240.97, 9.777],
    [3038.73, -4248.93, 7.994],
    [3043.409, -4251.108, 10.68],
    [3046.408, -4253.801, 7.78],
    [3050.811, -4258.66, 6.69],
    [3056.13, -4272, 8.64],
    [3081.25, -4238.35, 8.207],
    [3050.36, -4229.56, 9.703],
    [3044.88, -4210.33, 8.854],
    [3030.39, -4259.77, 10.675],
    [3038.21, -4272, 9.375],
    [3092.18, -4276.06, 6.695],
    [3101.33, -4275.92, 7.505],
    [3095.33, -4273.58, 6.782],
  ])
    garden(s, ...q);
  for (const q of [
    [3028.86, -4240.67, 2.7, 0.662],
    [3043.61, -4249.867, 6.2, 0.487],
    [3055.724, -4256.856, 4.7, 0.178, true],
    [3066.477, -4261.495, 2.26, 0.412],
    [3089.13, -4242.861, 4.509, 1.683],
    [3088.91, -4270.44, 3.38, 0.352],
  ])
    planter(s, ...q);
  row(s, 3065.76, -4233.19, -1.141, '->-<->-');
  row(s, 3076.659, -4240.42, -1.222, '->---<-');
  row(s, 3216.32, -4240.46, 0.077, '--->--<--->-<--->');
  row(s, 3184.52, -4196.44, -1.938, '->----<->-');
  row(s, 3197.65, -4191.79, -1.938, '--<-->--');
  row(s, 3107.53, -4244.3, 1.502, '<->-<');
  row(s, 3118.66, -4258.54, -1.631, '->--<>>');
  row(s, 3168.62, -4274.28, -1.676, '<->-');
  row(s, 3124.63, -4212.8, 0.294, '<-<>-');
  row(s, 3135.56, -4176.43, -1.991, '--->->-<--');
  row(s, 3149.82, -4170.15, -1.991, '-><-->-<-');
  row(s, 3128.73, -4120.68, 0.09, '>->-');
  row(s, 3293.64, -4264.65, 0.015, '>-->-');
  row(s, 3438.15, -4343.95, -0.482, '--<>--->--');
  row(s, 3453.91, -4313.21, 0.987, '--->-');
  row(s, 3469.16, -4254.76, -0.295, '->--<---');
  // The fence and hedge are set back from the sidewalk by Water Street.
  const a = main(3128.3, 8.622).p,
    b = main(3146.2, 8.616).p;
  sidewalkRail(s, a, b, 0xbec3be);
  sidewalkRail(s, b, site(3148.12, 0.115, -4256.35), 0xbec3be);
  planter(s, 3143.57, -4269.012, 6.088, 0.315);
  planter(s, 3147.295, -4263.36, 6.491, 1.413, true);
  garden(s, 3141, -4268.51, 5.748);
  garden(s, 3112.7, -4254.172, 6.106);
  for (const [x, z, h] of [
    [3137, -4183, 6.3],
    [3120.16, -4135.6, 6.81],
    [3135, -4140.29, 5.7],
    [3174, -4278.3, 6.591],
    [3162, -4298, 4.694],
    [3091, -4269.5, 7.57],
    [3104.437, -4279.711, 7.667],
    [3186, -4253.36, 7.976],
  ])
    garden(s, x, z, h);
  for (const [fn, u, k] of [
    [main, 3156.94, -1],
    [main, 3184.723, -1],
    [water, 4270.134, 1],
  ]) {
    const a = fn(u, k * (fn(u).edge.width / 2 + 0.576));
    paperBox(s, a.p, a.yaw + (k > 0 ? Math.PI : 0));
  }
  // On the corner between the curb and the small parking apron.
  const a1 = main(3142, 5.977);
  const b1 = landmark(s, a1.p, a1.yaw - right, 135);
  b1.box(0x566c64, 0, 1.749, 0, 0.069, 3.503, 0.069);
  b1.box(iron, 0, 2.934, 0, 0.788, 1.326, 0.057);
  b1.sign('25', 0, 3.083, 0.037, 0.747, 0.972, {
    bg: '#fcfaf2',
    color: '#161b21',
    small: 'M P H',
    face: 'sans-serif',
  });
  b1.sign('DO NOT BLOCK', 0, 2.431, 0.037, 0.747, 0.256, {
    bg: '#fcfaf2',
    color: '#161b21',
    face: 'sans-serif',
  });
}
