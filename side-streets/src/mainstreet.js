import { showcase } from './showcase.js';
import { ledge, churchBase } from './highstreet.js';
import { axis, shade } from './model.js';
import { random, local } from './math.js';

// Survey feature IDs and clockwise wall numbers. One outline can include
// several historic buildings or different businesses on the ground floor.
const white = 0xf9f6ed,
  navy = 0x253955,
  dark = 0x292f32,
  pine = 0x254d40,
  ivory = 0xeee5cf,
  slate = 0x46484d,
  stone = 0xd5be99,
  sage = 0x87977d,
  right = Math.PI / 2;
const glass = [0x37474e, 0x374858, 0x435868, 0x48565e, 0x51626e, 0x3b4b54];
const shop = (floors, bays, options = {}) => ({ floors, bays, ...options });
const commercial = (wall, sides, opts = {}) => ({ wall, sides, ...opts });
const shingle = { trim: white, accent: navy, board: true };
const whaler = { ...shingle, accent: dark, shutters: true, brackets: true, base: 4.24, height: 10.94 };
const brickwork = { brick: true, accent: 0x45352d, trim: stone };
const river = {
  ...shingle,
  paired: true,
  accent: 0x2f3651,
  awning: 0x303954,
  awnings: 4,
  base: 4.42,
  entrances: 4,
  height: 15.13,
  brackets: true,
};
const eatery = { goods: 'cafe', accent: 0x285787, trim: white, paired: true, board: true, pizza: true };

const adore = {
  ...shingle,
  wall: 0xb5b5ab,
  height: 6.958,
  trim: white,
  accent: white,
  base: 3.79,
  awning: 0x474440,
  stripes: true,
  fascia: '✦   ADORE   ✦',
  shopColor: '#eeeae1',
  ink: '#241c1a',
  goods: 'clothes',
};

export const frontages = {
  // High and Bank streets, then the two corners of Water Street.
  1556779: commercial(
    0xe2cb8d,
    { 0: { hill: 'porch' }, 7: { hill: 'side' } },
    { grade: ledge, roof: 0x55565b }
  ),
  1556693: commercial(
    0xf2efea,
    { 5: { church: 'nave' }, 7: { church: 'side' }, 8: { church: 'front' } },
    { roof: 0x575a60, grade: churchBase }
  ),
  1553811: commercial(
    0xc8c4ba,
    {
      0: shop(2, 2, { ...shingle, height: 6.02, onlyWindows: true, peak: 2.174 }),
      1: shop(2, 4, { ...shingle, onlyWindows: true, shutters: true, stoop: true }),
    },
    { grade: 2.32, roof: 0x785644 }
  ),
  1553808: commercial(
    0xd7d4cc,
    {
      0: shop(2, 3, { ...shingle, onlyWindows: true, height: 7.932 }),
      1: shop(2, 2, { ...shingle, onlyWindows: true, peak: 1.887, height: 8.241, stoop: true }),
      7: shop(1, 2, { ...shingle, onlyWindows: true, shutters: true }),
    },
    { grade: 2.99 }
  ),
  1553813: commercial(
    0xd3be9d,
    {
      0: shop(2, 4, { ...shingle, onlyWindows: true, height: 6.88 }),
      4: shop(2, 5, { ...shingle, onlyWindows: true, height: 6.465 }),
      5: shop(2, 3, { ...shingle, onlyWindows: true, stoop: true, peak: 2.327, height: 6.722 }),
    },
    { roof: 0x675148 }
  ),
  1556690: commercial(
    0xcdd4d7,
    {
      5: shop(1, 3, {
        ...eatery,
        awning: 0x275d9f,
        awningText: 'MYSTIC PIZZA',
        height: 6.088,
        base: 3.734,
      }),
      7: shop(2, 3, {
        ...eatery,
        peak: 3.09,
        height: 7.32,
        hanging: 'MYSTIC PIZZA',
        signAt: -0.418,
        paint: pizzaBoard,
      }),
      8: shop(2, 4, { ...shingle, paired: true, onlyWindows: true, height: 7.34 }),
    },
    { roof: 0x737b7d }
  ),
  1553930: commercial(
    stone,
    { 3: { bank: 'side' }, 5: { bank: 'portico' }, 7: { bank: 'side' } },
    { roof: 0x908478, trim: 0xdac9a6 }
  ),
  1553817: commercial(0x995948, { 1: shop(1, 5, { accent: 0x6c3b29 }), 4: shop(1, 4, brickwork) }),
  1553794: commercial(0x464f52, {
    0: shop(1, 3, {
      ...shingle,
      wall: 0x9c5747,
      awning: 0x542f75,
      goods: 'gallery',
      awnings: 2,
      medallion: true,
      entrances: 2,
      height: 4.14,
      base: 3.26,
    }),
    1: shop(2, 2, {
      ...shingle,
      wall: 0xf2d7a1,
      awning: 0xe1b452,
      accent: 0x3e4336,
      goods: 'gallery',
      brackets: true,
      height: 6.64,
      base: 3.396,
      bankBay: true,
    }),
    3: shop(2, 3, { ...shingle, accent: 0x393f47, pearl: true, base: 3.42, peak: 2.49, height: 6.335 }),
  }),
  1553799: commercial(0xc9beac, {
    14: [
      shop(3, 3, {
        ...shingle,
        weight: 0.49,
        height: 9.366,
        trim: 0x343938,
        base: 3.52,
        wall: 0xd1c0a4,
        fascia: 'Company of Craftsmen',
        goods: 'gallery',
      }),
      shop(2, 3, {
        ...brickwork,
        weight: 0.51,
        height: 7.492,
        wall: 0x9c583e,
        broad: true,
        trim: 0x3c3a38,
        accent: 0x292e31,
      }),
    ],
    15: { waterReturn: true },
    16: shop(1, 4, {
      square: true,
      awning: 0x514338,
      trim: ivory,
      accent: 0x635144,
      ribbon: true,
      goods: 'gallery',
      base: 3.328,
    }),
    17: shop(1, 2, { ...shingle, accent: 0x78503c, goods: 'gallery' }),
  }),

  // Looking east from Pearl to Gravel. The colors change within the rows.
  1553939: commercial(
    sage,
    {
      0: shop(2, 3, { trim: 0x344d3a, accent: pine, base: 3.526, goods: 'pottery' }),
      1: shop(2, 3, {
        trim: pine,
        accent: 0x4b4033,
        awning: 0xcdb792,
        stripes: true,
        brackets: true,
        goods: 'pottery',
        base: 3.91,
        height: 7.615,
      }),
      3: shop(2, 6, {
        trim: 0x355447,
        accent: 0x445041,
        brackets: true,
        awning: 0xcdb792,
        awnings: 3,
        stripes: true,
        goods: ['pottery', 'gallery', 'clothes'],
        base: 3.906,
        height: 7.563,
        entrances: 3,
      }),
    },
    { roof: 0x505354 }
  ),
  1556749: commercial(0xe9e6d9, {
    1: shop(2, 3, {
      ...shingle,
      base: 3.993,
      paired: true,
      brackets: true,
      awning: 0x3b474f,
      goods: 'cafe',
      height: 7.613,
      hanging: 'ONE',
      small: 'CHAPTER',
      signAt: -0.28,
    }),
  }),
  1556748: commercial(0xd2aa80, {
    1: [
      shop(2, 3, {
        weight: 0.62,
        height: 8.246,
        trim: 0xeedbbd,
        accent: 0x535046,
        awning: 0x323d44,
        goods: 'clothes',
        awningText: 'TIDAL RIVER  CLOTHING CO.',
      }),
      shop(2, 2, {
        weight: 0.38,
        wall: 0xd5b682,
        height: 7.252,
        peak: 2.882,
        trim: white,
        awning: 0xeee1ce,
      }),
    ],
    2: shop(2, 5, { onlyWindows: true, trim: white }),
  }),
  1556750: commercial(0xf1e7d7, {
    19: shop(2, 4, {
      ...shingle,
      shutters: true,
      brackets: true,
      base: 4.151,
      height: 8.825,
      balcony: true,
      goods: 'clothes',
      entrances: 2,
      hanging: 'ARMY NAVY',
      small: 'MYSTIC',
      signAt: 0.277,
    }),
  }),
  1556689: commercial(0xc1c1b5, {
    20: [
      shop(2, 3, {
        ...shingle,
        wall: 0x995b4d,
        weight: 0.32,
        peak: 2.49,
        fascia: 'D A N F O R T H',
        shopColor: '#21436c',
        caption: 'we work metal by hand',
        height: 6.324,
        trim: ivory,
        accent: stone,
      }),
      shop(2, 4, {
        ...shingle,
        weight: 0.38,
        accent: 0x213440,
        awning: 0x294754,
        goods: 'clothes',
        height: 6.73,
      }),
      shop(2, 3, {
        ...shingle,
        wall: 0xf1e5cc,
        weight: 0.3,
        goods: 'clothes',
        awning: 0xc4ae83,
        height: 6.56,
      }),
    ],
    16: shop(1, 4, {
      ...shingle,
      accent: 0x505549,
      awning: 0x283834,
      base: 3.855,
      goods: 'clothes',
      awningText: 'The Black Dog',
    }),
  }),
  1556776: commercial(0xb7b6ac, {
    0: [
      shop(2, 3, { ...adore, weight: 0.55, peak: 2.397 }),
      shop(2, 3, {
        ...shingle,
        wall: 0x8c533b,
        weight: 0.45,
        height: 6.846,
        peak: 2.26,
        awning: 0xe0c395,
        trim: 0xf7e1b8,
        goods: 'cafe',
        awningText: 'VIA  EMILIA',
      }),
    ],
    5: [
      shop(2, 2, { ...shingle, onlyWindows: true, weight: 0.59 }),
      shop(2, 2, { ...adore, weight: 0.41 }),
    ],
  }),

  // The paired ivory windows and the deep red brick opposite the drawbridge.
  1553793: commercial(0xf1e8d6, {
    0: shop(4, 9, {
      ...river,
      upperSign: 'CENTRAL HALL',
      shops: ['FatFace', 'GLOBAL NAVIGATOR', '', 'The Spice & Tea Exchange'],
      goods: ['clothes', 'clothes', 'gallery', 'sweets'],
    }),
    2: shop(4, 10, { ...shingle, paired: true, onlyWindows: true }),
    3: shop(4, 5, { ...shingle, onlyWindows: true, brackets: true }),
  }),
  1553800: commercial(
    0xa6533d,
    {
      8: shop(2, 6, { ...brickwork, onlyWindows: true, trim: white }),
      11: shop(4, 5, { ...brickwork, onlyWindows: true, brackets: true, trim: 0xd8c1ad, accent: dark }),
      12: shop(3, 12, {
        ...brickwork,
        height: 16.161,
        base: 5.157,
        brackets: true,
        shops: [
          'SHADES  OF  MYSTIC',
          'Mystic Sweets',
          'Silver Papillon',
          'Spencer & Lynn',
          'Island Pursuit',
        ],
        goods: ['glasses', 'sweets', 'pottery', 'cafe', 'clothes'],
        doubleHeight: true,
        entrances: 5,
        trim: 0xd4bc94,
      }),
      13: [
        shop(3, 5, {
          ...brickwork,
          weight: 0.746,
          onlyWindows: true,
          height: 16.316,
          brackets: true,
          trim: 0x543832,
        }),
        shop(2, 2, { ...brickwork, weight: 0.254, onlyWindows: true, height: 5.76 }),
      ],
    },
    { roof: 0x666469, trim: 0xcbad84 }
  ),

  // Cottrell Street, Holmes Street, and the east landing.
  1553798: commercial(
    0xf6f4e8,
    Object.fromEntries(
      [0, 1, 3, 4, 6, 9, 13].map((i) => [
        i,
        shop(1, 3, { trim: white, accent: navy, ribbon: true, base: 4.19 }),
      ])
    ),
    { roof: 0xaba89e }
  ),
  1553797: commercial(0x994736, { 5: shop(1, 3, { ...shingle, awning: pine }) }),
  1553905: commercial(0x9b4f38, {}, { trim: white }),
  1553947: commercial(
    0xc2c8c2,
    {
      6: shop(2, 3, { ...shingle, shutters: true, accent: dark, base: 3.586 }),
      8: shop(3, 5, { ...whaler, inn: 'main' }),
      9: shop(3, 3, { ...whaler, inn: 'corner' }),
      11: shop(3, 4, { ...whaler, inn: 'cottrell' }),
    },
    { roof: 0x646968 }
  ),
  1556737: commercial(0xebe7da, { 8: shop(3, 7, { ...whaler, base: 3.875, height: 9.904 }) }),
  1553948: commercial(0xcbc7af, {
    8: shop(2, 4, { ...shingle, shutters: true }),
    12: shop(1, 2, shingle),
  }),
  1556696: commercial(
    0xf1efe3,
    {
      0: { gablePorch: true },
      7: shop(3, 4, { ...shingle, onlyWindows: true, shutters: true }),
      9: { gablePorch: true, west: true },
    },
    { roof: 0x55575b }
  ),
  1553907: commercial(0xf1f0e5, {
    4: { lighthouse: true },
    7: [
      shop(1, 4, {
        weight: 0.29,
        trim: white,
        accent: white,
        awning: 0x2c4675,
        height: 3.58,
        awningText: 'LIGHTHOUSE BAKERY',
      }),
      shop(1, 3, { weight: 0.226, trim: white, accent: white, peak: 2.054, height: 3.654 }),
      shop(1, 4, { weight: 0.291, trim: white, accent: white, awning: 0x2c4675, height: 3.597 }),
      shop(1, 2, { weight: 0.193, trim: white, accent: white, peak: 2.316, height: 3.71 }),
    ],
  }),
  1553941: commercial(
    0xf3f1ea,
    {
      0: { oyster: true },
      2: shop(1, 3, { ...shingle, accent: white, base: 3.012, awning: 0x9d3829 }),
      17: { blank: true },
      19: { blank: true },
    },
    { roof: 0xa08c7c }
  ),

  // Water Street and the businesses you pass coming north from Route 215.
  1553903: commercial(0x9e513d, { 9: shop(4, 5, { ...brickwork, onlyWindows: true }) }),
  1553902: commercial(0xd6d2c6, {
    3: shop(2, 8, { ...shingle, awning: pine, awnings: 3, entrances: 3 }),
  }),
  1553851: commercial(0x978f7e, { 3: shop(1, 2, shingle), 7: shop(1, 2, shingle) }),
  1553845: commercial(0xa7573c, {
    13: shop(2, 3, brickwork),
    15: shop(2, 3, { ...shingle, wall: 0x9dadaf }),
    17: shop(2, 2, shingle),
    19: shop(3, 4, { ...brickwork, awning: 0x2c4842 }),
  }),
  1553901: commercial(0xb6b2ab, {}),
  1553904: commercial(0xc2c0ae, { 13: shop(1, 3, shingle), 15: shop(1, 1, shingle) }),
  1553935: commercial(0xd7cebe, { 9: shop(2, 3, { ...shingle, base: 3.37, awning: 0x376263 }) }),
  1553806: commercial(0xe8dcae, { 5: shop(2, 3, { ...shingle, shutters: true, awning: 0x363d41 }) }),
  1553807: commercial(0xbab8a7, { 3: shop(1, 2, { ...shingle, awning: 0x824133 }) }),
  1553906: commercial(0x9b543f, {
    19: shop(2, 6, { ...brickwork, base: 3.475, awnings: 3, awning: 0x384b39 }),
  }),
  1556777: commercial(0xf1e8da, { 7: shop(2, 3, { ...shingle, accent: pine, shutters: true }) }),
};

// Storefront parts sit in the plane of their own wall, including on the
// angled lots at Pearl, Water and Cottrell streets.
function pane(m, c, x, y, z, w, h) {
  m.face(
    c,
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z]
  );
}
function glazing(m, c, x, y, z, w, h) {
  m.pane(
    c,
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z]
  );
}
function lettering(site, title, pt, yaw, w, h, bg, color = '#fff8dd', other = {}) {
  site.signs.push({ title, p: pt, yaw, w, h, options: { bg, color, ...other } });
}
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

function sash(m, x, y, w, h, c, trim, accent, a) {
  const border = a.brick ? 0x724630 : trim;
  pane(m, shade(border, 0.64), x, y - 0.024, 0.101, w + 0.374, h + 0.354);
  pane(m, border, x, y, 0.143, w + 0.236, h + 0.211);
  glazing(m, c, x, y, 0.155, w, h);
  glazing(m, shade(c, 1.35), x, y + h * 0.253, 0.168, w, h * 0.492);
  pane(m, trim, x, y + 0.02, 0.182, w, 0.063);
  if (a.doubleHeight || a.paired) pane(m, trim, x, y, 0.188, 0.065, h);
  if (a.shutters)
    for (const k of [-1, 1]) pane(m, accent, x + k * (w / 2 + 0.344), y, 0.133, 0.451, h + 0.191);
  m.box(trim, x, y - h / 2 - 0.126, 0.159, w + 0.449, 0.134, 0.304);
  if (a.brackets || a.brick) {
    m.box(a.brick ? 0xb47a5b : trim, x, y + h / 2 + 0.141, 0.151, w + 0.413, 0.196, 0.27);
    if (a.brackets) m.box(trim, x, y + h / 2 + 0.255, 0.18, w + 0.47, 0.064, 0.342);
  }
}

function pediment(m, x, y, z, w, rise, body, trim) {
  m.face(body, [x - w / 2, y, z], [x + w / 2, y, z], [x, y + rise, z]);
  const length = Math.hypot(w / 2, rise);
  for (const k of [-1, 1]) {
    const angle = axis(0, 0, -k * Math.atan2(rise, w / 2));
    m.box(trim, x + k * w * 0.25, y + rise * 0.5, z + 0.061, length + 0.419, 0.202, 0.295, angle);
    m.box(
      slate,
      x + k * w * 0.25,
      y + rise * 0.5 + 0.125,
      z + 0.04,
      length + 0.458,
      0.102,
      0.341,
      angle
    );
  }
}

function display(m, w, h, style, trim, accent, rnd) {
  const frame = style.broad ? dark : style.ribbon ? white : style.brick ? stone : accent;
  const shops = style.entrances || 1;
  const width = w / shops;
  const base = Math.min(h - 0.452, 4.11),
    top = base - 0.31;
  const height = top - 0.519;
  m.box(frame, 0, base * 0.5 + 0.014, 0.104, w, base + 0.061, 0.178);
  for (let j = 0; j < shops; j++) {
    const mid = width * (j + 0.5) - w / 2;
    const doors = style.ribbon ? 0 : Math.min(1.629, width * 0.267);
    const span = (width - doors) / 2;
    const pieces = Math.max(1, Math.round(span / (style.ribbon ? 1.52 : 2.59)));
    for (const k of [-1, 1]) {
      const dw = span / pieces;
      for (let i = 0; i < pieces; i++) {
        const x = mid + k * (doors / 2 + dw * (i + 0.5));
        const color = rnd.pick(glass);
        pane(m, 0x232c31, x, 0.519 + height / 2, 0.21, dw - 0.12, height);
        glazing(m, color, x, 0.58 + height / 2, 0.229, dw - 0.244, height - 0.123);
        glazing(m, shade(color, 1.22), x, top - 0.295, 0.232, dw - 0.25, 0.437);
        pane(m, trim, x, top - 0.554, 0.245, dw - 0.121, 0.071);

        const mode = Array.isArray(style.goods) ? style.goods[j] : style.goods;
        showcase(
          m,
          x,
          dw,
          top,
          mode ||
            (style.ribbon
              ? 'gallery'
              : style.brick
                ? 'pottery'
                : rnd.pick(['clothes', 'cafe', 'pottery', 'gallery'])),
          rnd
        );
        m.box(trim, x, 0.526, 0.236, dw - 0.03, 0.113, 0.152);
      }
      m.box(
        trim,
        mid + k * (width * 0.5 - 0.125),
        base * 0.5 + 0.069,
        0.204,
        0.239,
        base + 0.159,
        0.284
      );
      if (!style.ribbon) {
        m.box(accent, mid + k * (doors * 0.5 + 0.091), base * 0.5, 0.203, 0.172, base, 0.31);
      }
    }
    if (!style.ribbon) {
      pane(m, 0x191f24, mid, 1.543, 0.239, doors, 2.987);
      pane(m, style.brick ? dark : shade(accent, 1.41), mid, 1.463, 0.26, doors - 0.099, 2.709);
      glazing(m, 0x45585d, mid, 1.752, 0.279, doors - 0.282, 1.857);
      glazing(m, 0x4e636a, mid, 2.342, 0.282, doors - 0.287, 0.631);
      m.box(0xc7a765, mid + doors * 0.328, 1.329, 0.327, 0.051, 0.396, 0.1);
    }
  }
  if (style.doubleHeight) {
    m.box(stone, 0, (base + h) * 0.5 - 0.16, 0.177, w, h - base + 0.42, 0.219);
    m.box(0x70554b, 0, base - 0.364, 0.182, w, 0.112, 0.267);
    for (let j = 0; j <= shops; j++) {
      const x = j * width - w / 2;
      m.box(stone, x, base / 2, 0.244, 0.576, base + 0.167, 0.259);
      m.box(0xa38769, x, 0.412, 0.252, 0.707, 0.815, 0.299);
      m.box(stone, x, base - 0.287, 0.294, 0.818, 0.278, 0.373);
    }
  }
  m.box(frame, 0, base, 0.228, w + 0.079, 0.176, 0.344);
  m.box(trim, 0, base + 0.147, 0.246, w + 0.107, 0.115, 0.424);
  if (style.ribbon) {
    m.box(white, 0, base + 0.213, 0.418, w + 0.081, 0.552, 0.866);
    m.box(0x172a39, 0, base + 0.471, 0.511, w + 0.118, 0.209, 1.066);
    m.box(dark, 0, base + 0.594, 0.454, w + 0.13, 0.061, 1.173);
  }
}
function canopy(m, x, y, w, color, stripes) {
  const n = stripes ? Math.round(w / 0.234) : 1;
  for (let i = 0; i < n; i++) {
    const a = x + w * ((i + 0.5) / n - 0.5),
      c = i % 2 ? ivory : color;
    const left = a - w / (2 * n),
      r = a + w / (2 * n);
    m.face(
      c,
      [left, y - 0.57, 1.549],
      [r, y - 0.57, 1.549],
      [r, y + 0.084, 0.263],
      [left, y + 0.084, 0.263]
    );
    m.face(
      c,
      [left, y - 0.832, 1.549],
      [r, y - 0.832, 1.549],
      [r, y - 0.57, 1.549],
      [left, y - 0.57, 1.549]
    );
  }
  for (const k of [-1, 1]) {
    const a = x + k * w * 0.5;
    m.face(color, [a, y - 0.58, 1.549], [a, y + 0.08, 0.262], [a, y - 0.577, 0.262]);
    m.rod(0x2c3536, [a, y - 1.02, 0.27], [a, y - 0.599, 1.495], 0.022, 4);
  }
}

// A painted board perpendicular to the storefront at Bank Street.
function pizzaBoard(ctx, w, h, { title, options }) {
  ctx.scale(w / 1000, h / 1000);
  ctx.strokeStyle = '#a82e29';
  ctx.lineWidth = 35;
  ctx.strokeRect(22, 22, 956, 956);
  const [town, dish] = title.split(' ');
  ctx.fillStyle = '#bd302b';
  ctx.font = 'bold 235px sans-serif';
  ctx.fillText(town, 500, 203, 854);
  ctx.fillStyle = '#302823';
  ctx.font = 'bold 178px Georgia,serif';
  ctx.fillText(dish, 497, 407, 529);
  ctx.save();
  ctx.translate(541, 622);
  ctx.rotate(-0.486);
  ctx.beginPath();
  ctx.moveTo(-302, 0);
  ctx.lineTo(199, -138);
  ctx.quadraticCurveTo(264, 0, 199, 154);
  ctx.closePath();
  ctx.fillStyle = '#ffc044';
  ctx.fill();
  ctx.lineWidth = 21;
  ctx.strokeStyle = '#9e541f';
  ctx.stroke();
  ctx.fillStyle = '#bb3f22';
  for (const [x, y] of [
    [102, -49],
    [140, 55],
    [-54, 0],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 39, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#2d3034';
  ctx.font = 'bold 82px sans-serif';
  ctx.fillText(options.small, 500, 891, 840);
}

function storefront(site, a, at, yaw, w, top, material) {
  const wall = a.wall ?? material,
    trim = a.trim ?? white,
    accent = a.accent ?? navy;
  const h = a.height || top;
  const base = a.base || Math.min(h - 0.216, 3.609);
  const upper = a.floors - (a.onlyWindows ? 0 : 1);
  const y0 = a.onlyWindows ? 0.105 : base + 0.226;
  const storey = (h - y0 - 0.23) / Math.max(1, upper);
  const center = at(0, 0, 0);
  const seed = Math.floor(center.x * 3 - center.z);
  const signX = w * (a.signAt ?? -0.34);
  site.detail((m) => {
    m.at(center, yaw);
    const rnd = random(seed);
    m.box(wall, 0, h / 2 - 0.041, 0.005, w + 0.031, h + 0.088, 0.087);
    if (a.board) {
      for (let y = y0 + 0.19; y < h; y += 0.214) pane(m, shade(wall, 0.807), 0, y, 0.069, w, 0.023);
    }
    for (const k of [-1, 1])
      m.box(a.brick ? 0x88422f : trim, k * (w / 2 - 0.1), h / 2, 0.089, 0.204, h, 0.178);
    for (let f = 0; f < upper; f++) {
      const space = w / a.bays,
        sy = y0 + storey * (f + 0.489);
      const wy = Math.min(a.doubleHeight ? 3.337 : 2.251, storey * 0.61);
      for (let j = 0; j < a.bays; j++) {
        const x = (j + 0.5) * space - w * 0.5;
        if (a.paired) {
          const wx = Math.min(1.027, space * 0.318);
          for (const k of [-1, 1])
            sash(m, x + k * (wx * 0.5 + 0.162), sy, wx, wy, rnd.pick(glass), trim, accent, a);
        } else
          sash(
            m,
            x,
            sy,
            a.broad
              ? space * 0.641
              : Math.min(a.doubleHeight ? 1.825 : 1.454, space * (a.shutters ? 0.4 : 0.478)),
            wy,
            rnd.pick(glass),
            trim,
            accent,
            a
          );
        if (a.brick) m.box(0x914a32, x - space / 2, sy, 0.082, 0.317, storey, 0.228);
      }
      if (a.brick) m.box(0x5f4234, 0, y0 + storey * f, 0.19, w + 0.082, 0.317, 0.448);
    }
    const cornice = a.brick ? 0x6c4532 : trim;
    m.box(cornice, 0, h - 0.119, 0.204, w + 0.216, 0.294, 0.488);
    m.box(shade(cornice, 0.706), 0, h + 0.078, 0.165, w + 0.262, 0.122, 0.539);
    if (a.brackets)
      for (let x = -w / 2 + 0.295; x < w / 2; x += 1.046) {
        m.box(cornice, x, h - 0.364, 0.189, 0.146, 0.341, 0.371);
      }
    if (a.peak) {
      pediment(m, 0, h - 0.034, 0.238, w, a.peak, wall, trim);
      if (a.pizza) {
        m.tube(white, 0, h + 1.736, 0.338, 0.62, 0.157, 16, axis(right));
        m.tube(0x445563, 0, h + 1.737, 0.427, 0.497, 0.126, 16, axis(right));
        m.box(white, 0, h + 1.057, 0.337, 1.24, 1.43, 0.177);
        m.box(0x415365, 0, h + 1.076, 0.443, 0.987, 1.354, 0.087);
        m.box(white, 0, h + 1.719, 0.5, 1.029, 0.078, 0.049);
        m.box(white, 0, h + 0.393, 0.494, 1.434, 0.123, 0.216);
      } else if (a.peak > 2.57 || a.pearl) {
        m.box(trim, 0, h + 1.015, 0.315, 1.012, 1.477, 0.146);
        m.box(0x41586a, 0, h + 1.056, 0.391, 0.784, 1.254, 0.066);
      }
    }
    if (a.inn) porch(m, w, a.inn);
    else if (a.pearl) pearlStreet(m, w);
    else if (!a.onlyWindows) display(m, w, base, a, trim, accent, rnd);
    if (a.pizza) {
      m.box(white, 0, 3.423, 0.276, w, 0.251, 0.255);
      m.box(white, 0, 0.527, 0.295, w, 0.173, 0.24);
      m.box(0x995441, 0, 0.151, 0.237, w, 0.38, 0.223);
      for (const k of [-1, 1]) {
        m.box(white, k * (w * 0.5 - 0.143), 1.914, 0.321, 0.218, 3.19, 0.229);
        m.box(white, k * 2.923, 1.904, 0.32, 0.098, 2.935, 0.12);
      }
    }
    if (a.awning) {
      const n = a.awnings || 1;
      for (let i = 0; i < n; i++)
        canopy(m, w * ((i + 0.5) / n - 0.5), base - 0.007, w / n - 0.322, a.awning, a.stripes);
    }
    if (a.bankBay) bankSquareBay(m, w, wall);
    if (a.medallion) medallion(m);
    if (a.balcony) armyNavy(m, w);
    if (a.hanging) {
      m.rod(dark, [signX, 4.814, 0.138], [signX, 4.814, 2.119], 0.044);
      m.rod(dark, [signX, 5.394, 0.138], [signX, 4.814, 1.827], 0.023);
      m.box(
        a.pizza ? 0xa32823 : dark,
        signX,
        a.pizza ? 3.97 : 4.087,
        1.262,
        0.13,
        a.pizza ? 1.747 : 1.467,
        1.748
      );
    }
  });
  if (a.square) {
    // The narrow band of upper windows is set back behind a flat shop roof.
    site.detail((m) => {
      m.at(at(0.432, 0, -3.544), yaw);
      m.box(0xa47b66, 0, 5.27, -0.269, w - 0.767, 2.972, 0.61);
      m.box(0x514641, 0, 6.708, -0.264, w - 0.546, 0.193, 0.864);
      m.box(white, 0, 6.517, 0.118, w - 0.724, 0.155, 0.404);
      for (let j = 0; j < 5; j++)
        sash(m, (j - 2) * 2.092, 5.325, 1.36, 1.664, glass[j], white, slate, { paired: true });
      m.at(center, yaw);
      m.box(white, 0, 3.487, 0.341, w + 0.059, 0.178, 0.671);
      for (const k of [-1, 1]) m.box(0x935141, k * (w / 2 - 0.172), 1.725, 0.322, 0.349, 3.515, 0.309);
    });
  }
  if (a.bankBay) {
    site.box(null, ...relative(site, at(0, 5.43, -2.835)), w, 2.538, 5.67, yaw - site.yaw);
  }
  if (a.stoop) {
    const x = -w * 0.24;
    const color = 0x3a5260;
    site.detail((m) => {
      m.at(at(x, 0, 0), yaw);
      m.box(trim, 0, 1.822, 0.254, 1.497, 2.421, 0.189);
      m.box(color, 0, 1.788, 0.358, 1.167, 2.217, 0.052);
      glazing(m, 0x516a73, 0, 2.356, 0.399, 0.889, 0.866);
      for (const k of [-1, 1]) {
        m.box(shade(color, 0.74), k * 0.258, 1.313, 0.398, 0.408, 0.851, 0.05);
        m.rod(trim, [k * 0.916, 1.477, 0.42], [k * 0.916, 0.674, 1.993], 0.041);
        for (const j of [0, 0.5, 1])
          m.tube(trim, k * 0.916, 1.089 - 0.741 * j, 0.42 + 1.573 * j, 0.068, 0.946, 6);
      }
      m.box(0xcbab66, 0.447, 1.628, 0.421, 0.061, 0.185, 0.042);
      m.box(white, 0, 3.121, 0.462, 1.798, 0.194, 0.871);
    });
    for (let j = 0; j < 5; j++) {
      const y = 0.749 - j * 0.157;
      site.box(
        j % 2 ? 0xada799 : 0xbab3a5,
        ...relative(site, at(x, y - 0.58, 0.45 + j * 0.33)),
        1.862,
        1.16,
        0.347,
        yaw - site.yaw
      );
    }
  }
  if (a.inn) {
    const projection = a.inn === 'main' ? 0.766 : 1.23;
    site.box(
      null,
      ...relative(site, at(0, 2.053, projection / 2)),
      w,
      4.181,
      projection,
      yaw - site.yaw
    );
    if (a.inn === 'main') {
      lettering(site, 'THE WHALER’S INN', at(-0.092, 3.875, 0.905), yaw, 4.38, 0.521, '#203b4c');
    }
    if (a.inn === 'cottrell') {
      for (let j = 0; j < 4; j++) {
        const y = 0.744 - 0.158 * (j + 1),
          z = 1.341 + j * 0.342;
        site.box(0x928b7c, ...relative(site, at(0, y / 2, z)), 2.858, y, 0.37, yaw - site.yaw);
      }
      lettering(site, 'WHALER’S', at(3.18, 7.588, 0.376), yaw, 2.823, 0.782, '#f0f0de', '#2b3f4e', {
        trim: '#344659',
        small: 'I N N',
      });
    }
    if (a.inn === 'corner') {
      lettering(site, 'THE WHALER’S INN', at(-2.41, 3.612, 1.344), yaw, 2.84, 0.555, '#264160');
    }
  }
  if (a.hanging) {
    lettering(
      site,
      a.hanging,
      at(signX + 0.072, a.pizza ? 3.97 : 4.098, 1.262),
      yaw + right,
      1.685,
      a.pizza ? 1.676 : 1.374,
      a.pizza ? '#fffef4' : '#ffeecb',
      '#283844',
      {
        both: 0.144,
        trim: a.pizza ? null : '#524634',
        paint: a.paint,
        small: a.pizza ? 'A SLICE OF HEAVEN' : a.small || 'CONNECTICUT',
      }
    );
  }
  if (a.awningText) {
    lettering(
      site,
      a.awningText,
      at(0, base - 0.711, 1.561),
      yaw,
      Math.min(6.328, w * 0.84),
      0.292,
      hex(a.awning)
    );
  }
  if (a.balcony) {
    for (const k of [-1, 1]) {
      site.box(
        null,
        ...relative(site, at(k * w * 0.204, 1.91, 1.076)),
        0.228,
        3.823,
        0.229,
        yaw - site.yaw
      );
    }
    lettering(
      site,
      '★  MYSTIC’S ARMY  NAVY STORE  ★',
      at(0, 3.918, 1.263),
      yaw,
      w * 0.404,
      0.367,
      '#28547b'
    );
  }
  if (a.fascia) {
    const y = a.awning ? base + 0.358 : base - 0.33;
    const h = a.caption ? 0.688 : 0.564;
    lettering(
      site,
      a.fascia,
      at(0, y, 0.541),
      yaw,
      w * (a.caption ? 0.436 : 0.657),
      h,
      a.shopColor || '#f2ecdc',
      a.ink || (a.caption ? '#e7f1ff' : '#2f393b'),
      { small: a.caption, face: 'sans-serif' }
    );
  }
  if (a.shops)
    for (const [i, name] of a.shops.entries()) {
      if (!name) continue;
      const x = w * ((i + 0.5) / a.shops.length - 0.5);
      const sweet = name === 'Mystic Sweets';
      lettering(
        site,
        name,
        at(x, a.awning ? base - 0.694 : 4.547, a.awning ? 1.571 : 0.583),
        yaw,
        (w / a.shops.length) * 0.816,
        a.awning ? 0.278 : 0.607,
        a.awning
          ? hex(a.awning)
          : sweet
            ? '#762e50'
            : name === 'Silver Papillon'
              ? '#91494f'
              : '#d8c7a8',
        a.awning || sweet || name === 'Silver Papillon' ? '#fbf2dc' : '#493930'
      );
      if (sweet) {
        site.detail((m) => {
          m.at(at(x, 0, 0), yaw);
          m.rod(dark, [-1.828, 4.21, 0.189], [-1.828, 4.21, 2.018], 0.042);
          m.rod(dark, [-1.828, 4.677, 0.182], [-1.828, 4.21, 1.583], 0.031);
          m.tube(0x96315d, -1.828, 3.494, 1.444, 0.722, 0.107, 19, axis(0, 0, right));
          m.tube(0xd49749, -1.828, 3.16, 1.782, 0.044, 1.116, 8, undefined, 7.3);
          for (const k of [-1, 0, 1])
            m.blob(
              k < 0 ? white : k ? 0x8b553c : 0xec82a4,
              -1.828,
              3.888 + k * 0.059,
              1.795 + k * 0.315,
              0.177,
              0.245,
              0.246
            );
        });
      }
    }
  if (a.upperSign) {
    lettering(
      site,
      a.upperSign,
      at(-w * 0.221, y0 + storey, 0.347),
      yaw,
      Math.min(5.438, w * 0.64),
      0.876,
      '#faf5e6',
      '#253739',
      { trim: '#38483d' }
    );
  }
}

function bank(site, at, yaw, w, a) {
  const color = 0xd7c6a7,
    shadow = 0x8e7755;
  const portico = a.bank === 'portico';
  const h = portico ? 8.684 : 6.195;
  const center = at(0, 0, 0);
  site.detail((m) => {
    m.at(center, yaw);
    const n = portico ? 3 : 2;
    for (let j = 0; j < n; j++) {
      const x = w * ((j + 0.5) / n - 0.5);
      m.box(shadow, x, 3.028, 0.087, 1.977, 4.26, 0.19);
      m.box(0x34434d, x, 3.027, 0.199, 1.738, 4.114, 0.117);
      for (let i = -1; i <= 1; i++) m.box(color, x + i * 0.428, 3.027, 0.281, 0.054, 4.136, 0.055);
      for (let i = -3; i <= 3; i++) m.box(color, x, 3.005 + i * 0.48, 0.284, 1.76, 0.057, 0.061);
      if (portico && j === 1) {
        m.box(dark, x, 2.216, 0.258, 2.13, 3.343, 0.161);
        for (const k of [-1, 1]) {
          m.box(0x543725, x + k * 0.512, 2.425, 0.371, 0.97, 2.873, 0.182);
          m.box(0x385460, x + k * 0.512, 2.797, 0.465, 0.762, 1.697, 0.056);
          m.box(0x7a5941, x + k * 0.512, 1.443, 0.459, 0.741, 0.597, 0.074);
          m.box(0xb39551, x + k * 0.178, 2.104, 0.509, 0.072, 0.543, 0.084);
        }
        m.box(color, x, 2.177, 0.37, 0.114, 3.343, 0.071);
      }
    }
    m.box(color, 0, h - 0.414, 0.283, w + 0.522, 0.701, 0.787);
    m.box(0x977450, 0, h - 0.971, 0.188, w + 0.291, 0.156, 0.362);
    m.box(color, 0, h + 0.019, 0.247, w + 0.712, 0.155, 0.889);
    if (portico) {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * w * 0.299;
        m.tube(color, x, 4.237, 1.28, 0.361, 6.942, 13, undefined, 0.824);
        for (const y of [0.987, 7.534]) m.tube(color, x, y, 1.28, 0.473, 0.264, 13);
        m.box(color, x, 7.733, 1.28, 0.946, 0.24, 0.874);
      }
      m.box(color, 0, 8.342, 1.056, w + 0.674, 1.137, 2.13);
      pediment(m, 0, 8.822, 2.118, w + 0.787, 2.246, 0xba9d70, color);
      for (let i = 0; i < 5; i++)
        m.box(0xa89885, 0, 0.464 - i * 0.074, 1.409 + i * 0.368, w + 0.3, 0.913 - i * 0.15, 0.874);
    }
  });
  if (portico) {
    for (let i = 0; i < 4; i++)
      site.box(
        null,
        ...relative(site, at((i - 1.5) * w * 0.299, 4.193, 1.28)),
        0.651,
        7.441,
        0.651,
        yaw - site.yaw
      );
    for (let i = 0; i < 5; i++)
      site.box(
        null,
        ...relative(site, at(0, 0.462 - i * 0.074, 1.409 + i * 0.368)),
        w + 0.3,
        0.912 - i * 0.15,
        0.87,
        yaw - site.yaw
      );
    lettering(site, 'B R E W   P U B', at(0, 8.37, 2.136), yaw, 4.351, 0.751, '#c9b699', '#fff9e9', {
      face: 'sans-serif',
    });
  }
}
function relative(site, p) {
  return [p.x - site.p.x, p.y - site.p.y, p.z - site.p.z];
}

function arch(m, x, y, z, r, h, c, frame) {
  m.box(frame, x, y + h * 0.5, z, 2 * r + 0.216, h, 0.131);
  m.tube(frame, x, y + h, z, r + 0.107, 0.134, 24, axis(right));
  m.tube(c, x, y + h, z + 0.105, r, 0.107, 24, axis(right));
  m.box(c, x, y + h * 0.5, z + 0.108, r * 2, h, 0.125);
  for (let i = -1; i <= 1; i++) m.box(frame, x + i * 0.47 * r, y + h * 0.5, z + 0.199, 0.07, h, 0.063);
  for (let j = 0; j < 6; j++) m.box(frame, x, y + j * h * 0.2, z + 0.203, 2 * r, 0.078, 0.064);
  for (let j = 1; j < 6; j++) {
    const a = (j * Math.PI) / 6;
    m.rod(
      frame,
      [x, y + h, z + 0.199],
      [x + r * Math.cos(a), y + h + r * Math.sin(a), z + 0.199],
      0.034,
      4
    );
  }
}

// Two full-width gallery levels above the stone ledge at High Street.
function highHouse(site, at, yaw, w, front) {
  site.detail((m) => {
    m.at(at(0, 0, 0), yaw);
    for (let row = 0; row < 2; row++) {
      for (let j = 0; j < 4; j++)
        sash(
          m,
          w * ((j + 0.5) / 4 - 0.5),
          2.071 + 3.227 * row,
          1.03,
          1.882,
          0x4a5963,
          white,
          0x3a4948,
          { paired: true }
        );
    }
    m.box(white, 0, 7.026, 0.08, w, 0.313, 0.26);
    for (let side of [-1, 1]) m.box(white, side * (w * 0.5 - 0.14), 3.603, 0.094, 0.277, 7.189, 0.208);
    if (!front) return;
    for (let i = 0; i <= 2; i++) {
      const y = 0.54 + i * 3.23;
      m.box(white, 0, y, 1.21, w + 0.23, 0.308, 2.451);
      m.box(0xe4e3d7, 0, y - 0.148, 2.374, w + 0.27, 0.238, 0.118);
      if (i === 2) break;
      for (let j = 0; j <= 3; j++) {
        const x = (j / 3 - 0.5) * (w - 0.197);
        m.box(white, x, y + 1.641, 2.163, 0.223, 3.22, 0.234);
        m.box(white, x, y + 0.416, 2.165, 0.304, 0.581, 0.313);
      }
      for (let j = 0; j <= 38; j++) {
        const x = (j / 38 - 0.5) * (w - 0.149);
        m.box(white, x, y + 0.588, 2.169, 0.068, 0.97, 0.068);
      }
      m.box(white, 0, y + 1.068, 2.148, w, 0.129, 0.127);
      for (const k of [-1, 1]) {
        m.box(white, k * (w * 0.5 - 0.143), y + 1.069, 1.114, 0.124, 0.134, 2.17);
        for (let j = 0; j < 11; j++)
          m.box(white, k * (w * 0.5 - 0.143), y + 0.567, 0.218 + j * 0.178, 0.069, 0.979, 0.069);
      }
    }
    pediment(m, 0, 7.23, 2.347, w + 0.34, 1.91, 0xf4e7c1, white);
    for (const k of [-1, 1])
      m.box(
        slate,
        k * (w + 0.34) * 0.25,
        8.18,
        1.246,
        Math.hypot((w + 0.34) * 0.5, 1.91),
        0.154,
        2.633,
        axis(0, 0, -k * 0.476)
      );
    m.box(white, 0, 7.91, 2.44, 0.637, 0.861, 0.103);
    for (let j = 0; j < 6; j++) m.box(0x726c5e, 0, 7.628 + 0.108 * j, 2.51, 0.468, 0.054, 0.069);
    m.rod(0x56514a, [1.145, 4.046, 2.205], [1.145, 5.429, 3.821], 0.034);
    for (let j = 0; j < 13; j++)
      m.box(
        j % 2 ? white : 0xaa292f,
        0.423,
        5.366 - 0.056 * j,
        3.75,
        1.396,
        0.057,
        0.029,
        axis(0, 0, -0.099)
      );
    m.box(navy, 0.867, 5.158, 3.747, 0.55, 0.37, 0.04, axis(0, 0, -0.099));
  });
  if (front) {
    for (let j = 0; j < 3; j++)
      site.box(null, ...relative(site, at(0, 0.54 + j * 3.23, 1.21)), w + 0.23, 0.308, 2.451, yaw);
    for (let j = 0; j <= 3; j++)
      site.box(
        null,
        ...relative(site, at((j / 3 - 0.5) * (w - 0.197), 3.659, 2.163)),
        0.223,
        6.74,
        0.234,
        yaw
      );
    for (let j = 0; j <= 3; j++)
      site.box(
        0x98948c,
        ...relative(site, at(0, 0.241 - 0.089 * j, 2.508 + j * 0.346)),
        w * 0.353,
        0.904 - 0.178 * j,
        0.395,
        yaw
      );
  }
}

function church(site, at, yaw, w, a) {
  const front = a.church === 'front',
    body = 0xf4f0e6;
  site.detail((m) => {
    m.at(at(0, 0, 0), yaw);
    const n = front ? 3 : a.church === 'nave' ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w;
      arch(
        m,
        x,
        front ? 0.61 : 2.124,
        0.076,
        front ? 1.486 : 0.88,
        front ? 6.69 : 5.039,
        front ? 0x978d82 : 0x465663,
        white
      );
      if (front) {
        m.box(white, x, 2.393, 0.349, 2.419, 3.971, 0.215);
        for (const k of [-1, 1]) {
          m.box(0xddd6c8, x + k * 0.581, 2.366, 0.491, 1.02, 3.852, 0.134);
          m.box(white, x + k * 0.581, 2.367, 0.572, 0.903, 3.655, 0.091);
          m.box(0xaa8957, x + k * 0.17, 2.414, 0.679, 0.101, 0.517, 0.09);
        }
      }
    }
    m.box(white, 0, 10.346, 0.105, w + 0.385, 0.437, 0.543);
    if (front) {
      for (let i = 0; i < 4; i++) {
        const x = (i / 3 - 0.5) * (w - 0.657);
        m.box(body, x, 5.26, 1.33, 0.649, 9.947, 0.792);
        m.box(white, x, 7.557, 1.33, 0.947, 0.342, 1.066);
        m.box(0xb59e7e, x, 1.089, 1.336, 0.824, 1.655, 0.918);
      }
      // The porch has three open round arches between the piers.
      const pitch = (w - 0.657) / 3,
        r = pitch / 2 - 0.301;
      for (const x of [-pitch, 0, pitch]) {
        for (let j = 0; j < 16; j++) {
          const a = (j * Math.PI) / 16,
            b = a + Math.PI / 16;
          const point = (t, z) => [x + r * Math.cos(t), 7.694 + r * Math.sin(t), z];
          const u = point(a, 1.736),
            v = point(b, 1.736);
          m.face(body, u, [u[0], 10.34, u[2]], [v[0], 10.34, v[2]], v);
          m.face(0xebe7dc, u, v, point(b, 0.966), point(a, 0.966));
          m.rod(white, u, v, 0.083, 5);
        }
      }
      m.box(white, 0, 10.582, 0.957, w + 0.756, 0.755, 1.982);
      pediment(m, 0, 10.739, 1.916, w + 0.797, 3.58, body, white);
      for (let j = 0; j < 7; j++) {
        m.box(0xaea99d, 0, 0.544 - 0.063 * j, 1.025 + j * 0.373, w - 0.926, 1.104 - 0.123 * j, 0.989);
      }
      for (let i = -1; i <= 1; i++) {
        const x = i * 4.065;
        m.rod(dark, [x, 1.99, 0.68], [x, 1.04, 3.854], 0.054);
        for (let j = 0; j < 3; j++)
          m.rod(
            dark,
            [x, 1.989 - 0.467 * j, 0.744 + 1.544 * j],
            [x, 1.032 - 0.462 * j, 0.744 + 1.544 * j],
            0.042
          );
      }
    }
  });
  if (front) {
    for (let j = 0; j < 7; j++)
      site.box(
        null,
        ...relative(site, at(0, 0.544 - 0.063 * j, 1.025 + j * 0.373)),
        w - 0.926,
        1.104 - 0.123 * j,
        0.989,
        yaw
      );
    for (let j = 0; j < 4; j++)
      site.box(
        null,
        ...relative(site, at((j / 3 - 0.5) * (w - 0.657), 5.26, 1.33)),
        0.649,
        9.947,
        0.792,
        yaw
      );
    site.detail((m) => {
      // Clock tower over the east portico. Airborne lidar captured the
      // belfry but the fine tapered spire is below the point spacing.
      m.at(site.p, 0);
      const x = 19.72,
        z = 2.17;
      m.box(white, x, 17.714, z, 5.094, 6.033, 5.035);
      for (const y of [15.459, 20.654]) m.box(body, x, y, z, 5.596, 0.41, 5.637);
      for (const k of [0, 1, 2, 3]) {
        const a = k * right;
        m.at(local(site.p, 0)(x, 17.992, z), a);
        m.tube(dark, 0, 0, 2.59, 1.438, 0.143, 30, axis(right));
        m.tube(white, 0, 0, 2.68, 1.37, 0.082, 30, axis(right));
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6;
          m.box(
            dark,
            1.168 * Math.cos(a),
            1.168 * Math.sin(a),
            2.741,
            0.236,
            0.064,
            0.064,
            axis(0, 0, a)
          );
        }
        m.rod(dark, [0, 0, 2.795], [-0.468, 0.955, 2.795], 0.06);
        m.rod(dark, [0, 0, 2.78], [0.465, 0.506, 2.78], 0.085);
        m.box(0x656863, 0, 4.951, 1.82, 1.29, 2.799, 0.15);
        for (let i = 0; i < 9; i++) m.box(white, 0, 3.81 + i * 0.293, 1.921, 1.319, 0.091, 0.087);
      }
      m.at(site.p, 0);
      m.tube(white, x, 23.043, z, 1.976, 4.533, 8);
      for (const y of [24.655, 25.581]) m.tube(body, x, y, z, 2.106, 0.288, 8);
      m.tube(white, x, 30.186, z, 1.849, 9.016, 8, undefined, 0.014);
      m.tube(0xb69244, x, 34.925, z, 0.074, 1.54);
      m.box(0xc2ae77, x, 35.181, z, 1.141, 0.111, 0.114);
    });
    site.range = 426;
  }
}

function lighthouse(site, at, yaw, w) {
  const x = -w * 0.269;
  const p = at(x, 0, 0.012);
  site.detail((m) => {
    m.at(p, yaw);
    m.tube(white, 0, 4.66, 0, 2.273, 9.658, 8, axis(0, Math.PI / 8), 0.711);
    for (const y of [0.387, 7.355, 7.732, 9.36])
      m.tube(0xe6ebeb, 0, y, 0, y < 1 ? 2.312 : 1.944, 0.19, 8, axis(0, Math.PI / 8));
    m.tube(0x9b8759, 0, 10.313, 0, 2.029, 1.714, 8, axis(0, Math.PI / 8), 0.02);
    m.tube(0xf0ebdf, 0, 7.01, 0, 1.784, 0.737, 8, axis(0, Math.PI / 8), 1.229);
    m.tube(white, 0, 7.443, 0, 2.454, 0.531, 8, axis(0, Math.PI / 8));
    m.tube(0xbcc2bb, 0, 7.768, 0, 2.489, 0.121, 8, axis(0, Math.PI / 8));
    for (let j = 0; j < 8; j++) {
      m.at(p, yaw + Math.PI * j * 0.25);
      m.box(0x455974, 0, 8.588, 1.563, 1.148, 1.271, 0.095);
      m.box(white, 0, 8.588, 1.651, 0.089, 1.312, 0.097);
      m.box(0x405460, 0, 5.489, 1.869, 0.64, 2.067, 0.12, axis(-0.067));
      for (const k of [-1, 1]) {
        m.box(white, k * 0.36, 5.487, 1.928, 0.081, 2.131, 0.083, axis(-0.067));
        m.box(white, k * 0.676, 8.591, 1.549, 0.136, 1.614, 0.146);
      }
      for (let j = 0; j < 6; j++) {
        const y = 0.386 + j * 0.295;
        m.box(white, 0, 1.365 + y, 2.263 - y * 0.071, 0.654, 0.046, 0.088);
        m.box(white, 0, 4.209 + y, 2.068 - y * 0.071, 0.729, 0.048, 0.087);
      }
      m.box(slate, 0, 2.304, 2.013, 0.581, 2.33, 0.14);
    }
  });
  site.box(null, ...relative(site, at(x, 5, 0)), 3.65, 10, 3.726, yaw);
  site.detail((m) => {
    // Small rooftop lanterns repeat the lighthouse on the Holmes Street wing.
    m.at(p, yaw);
    for (const z of [-13.36, -33.33]) {
      m.box(white, 1.243, 5.94, z, 1.442, 1.822, 1.47);
      m.box(slate, 1.243, 6.094, z, 1.467, 0.808, 1.482);
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          m.box(white, 1.243 + i * 0.69, 6.077, z + j * 0.682, 0.104, 0.949, 0.108);
      m.tube(0x998561, 1.243, 7.108, z, 1.311, 0.802, 4, axis(0, right * 0.5), 0.13);
    }
  });
}

export function faces(site, style, at, yaw, width, top, wall) {
  let pos = -width * 0.5;
  for (const a of Array.isArray(style) ? style : [style]) {
    const w = (a.weight || 1) * width;
    const center = local(at(pos + w * 0.5, 0, 0), yaw);
    if (a.blank) return;
    if (a.gablePorch) gablePorch(site, center, yaw, w, a.west);
    else if (a.oyster) oysterHouse(site, center, yaw, w);
    else if (a.waterReturn)
      site.detail((m) => {
        m.at(center(0, 0, 0), yaw);
        waterReturn(m, w, top);
      });
    else if (a.bank) bank(site, center, yaw, w, a);
    else if (a.hill) highHouse(site, center, yaw, w, a.hill === 'porch');
    else if (a.church) church(site, center, yaw, w, a);
    else if (a.lighthouse) lighthouse(site, center, yaw, w);
    else storefront(site, a, center, yaw, w, top, wall);
    pos += w;
  }
}

// The hotel porch wraps the Cottrell corner. Its shallow arches have
// a white fascia, brick plinth, square columns and black iron railings.
function porch(m, w, section) {
  const main = section === 'main',
    inn = section === 'cottrell';
  const z = main ? 0.739 : 1.206,
    n = main ? 4 : inn ? 3 : 2;
  const span = w / n;
  m.box(white, 0, 2.157, 0.098, w, 4.123, 0.139);
  m.box(0x934b35, 0, 0.346, z / 2, w, 0.632, z);
  m.box(0xbdb2a3, 0, 0.702, z / 2, w + 0.096, 0.089, z + 0.077);
  m.box(white, 0, 3.976, z / 2, w + 0.187, 0.643, z + 0.186);
  m.box(0xe4e6de, 0, 4.261, z / 2, w + 0.228, 0.139, z + 0.367);
  m.box(slate, 0, 4.388, z / 2, w + 0.259, 0.073, z + 0.416);
  for (let j = 0; j < n; j++) {
    const mid = span * (j + 0.5) - w / 2;
    const entrance = inn && j === 1;
    const opening = !main || j === n - 1;
    const wide = span - 0.506;
    if (entrance) {
      m.box(0x334646, mid, 2.194, 0.174, 1.701, 2.897, 0.169);
      m.box(0x4d615f, mid, 2.183, 0.291, 1.394, 2.805, 0.085);
      m.box(0x342f2c, mid, 2.221, 0.367, 0.97, 2.817, 0.134);
      m.blob(0xe3c272, mid - 0.35, 1.716, 0.467, 0.057);
    } else {
      m.box(0xd3d3cd, mid, 2.109, 0.179, 1.843, 2.246, 0.158);
      pane(m, 0x344a55, mid, 2.153, 0.268, 1.548, 1.916);
      pane(m, 0x939c92, mid, 2.589, 0.3, 1.547, 0.979);
      pane(m, white, mid, 2.194, 0.32, 0.072, 1.986);
    }
    if (!opening) continue;
    for (let i = 0; i < 9; i++) {
      const x = (j) => wide * (j / 9 - 0.5);
      const y = (j) => 3.692 - 0.511 * (j / 4.5 - 1) ** 2;
      m.face(
        white,
        [mid + x(i), 3.768, z],
        [mid + x(i), y(i), z],
        [mid + x(i + 1), y(i + 1), z],
        [mid + x(i + 1), 3.768, z]
      );
      m.face(
        0xdadbd7,
        [mid + x(i), y(i), z],
        [mid + x(i), y(i), z - 0.28],
        [mid + x(i + 1), y(i + 1), z - 0.28],
        [mid + x(i + 1), y(i + 1), z]
      );
    }
    for (const k of [-1, 1]) {
      const x = mid + k * wide * 0.5;
      m.box(white, x, 2.126, z - 0.117, 0.288, 3.352, 0.314);
      m.box(0xe6e6de, x, 0.901, z - 0.098, 0.357, 0.409, 0.401);
      m.box(0xe6e6de, x, 3.19, z - 0.1, 0.37, 0.211, 0.395);
    }
    if (!entrance) {
      m.box(dark, mid, 1.747, z - 0.149, wide, 0.07, 0.079);
      m.box(dark, mid, 0.847, z - 0.138, wide, 0.045, 0.04);
      for (let x = -wide / 2 + 0.204; x < wide / 2 - 0.106; x += 0.163)
        m.box(dark, mid + x, 1.267, z - 0.148, 0.037, 0.973, 0.038);
    }
  }
}

// The white building behind the small lighthouse has two gables on
// the west end, two on East Main, and a recessed dark porch below.
function gablePorch(site, at, yaw, w, west) {
  const offset = west ? -0.93 : 0;
  const width = west ? w - 1.83 : w;
  const inset = west ? 0.115 : -1.99;
  site.detail((m) => {
    m.at(at(offset, 0, 0.027), yaw);
    const base = 4.136;
    m.box(0x323735, 0, 2.089, 0.087, width, 4.09, 0.154);
    for (let i = 0; i < 5; i++) {
      const x = width * ((i + 0.5) / 5 - 0.5);
      m.box(0x5c6a75, x, 2.38, 0.182, width * 0.144, 2.531, 0.081);
      m.box(0x4f4640, x, 1.491, 0.254, width * 0.144, 0.108, 0.082);
    }
    m.box(0x756a5f, 0, 0.229, 0.361, width, 0.517, 0.847);
    m.box(0x423c39, 0, base - 0.221, 0.384, width + 0.35, 0.394, 0.953);
    m.box(0x272e2b, 0, base - 0.402, 0.419, width + 0.48, 0.132, 1.041);
    for (let i = 0; i <= 5; i++) {
      const x = (width - 0.273) * (i / 5 - 0.5);
      m.box(0x413730, x, 2.147, 0.663, 0.189, 3.374, 0.214);
      m.box(0x57473c, x, 0.694, 0.68, 0.277, 0.396, 0.279);
    }
    for (let i = 0; i <= 39; i++)
      m.box(dark, (width - 0.366) * (i / 39 - 0.5), 0.953, 0.682, 0.041, 0.894, 0.051);
    m.box(0x372d2a, 0, 1.419, 0.684, width, 0.116, 0.151);
    if (!west) {
      m.box(0x565555, 0, 4.22, -0.98, width + 0.241, 0.143, 2.931, axis(0.134));
      m.box(white, 0, 4.121, 0.446, width + 0.334, 0.156, 0.18);
    }
    const width2 = west ? width : 15.16;
    m.at(at(west ? offset : 1.26, 0, inset), yaw);
    m.box(0xe4e1d6, 0, 6.175, 0, width2, 4.326, 0.38);
    for (let i = 0; i < 17; i++) pane(m, 0xb0b2a9, 0, 4.372 + 0.228 * i, 0.208, width2, 0.025);
    m.box(white, 0, 8.154, 0.311, width2 + 0.22, 0.232, 0.373);
    for (let i = 0; i < 4; i++) {
      const x = width2 * ((i + 0.5) / 4 - 0.5);
      m.at(at((west ? offset : 1.26) + x, 0, inset + 0.239), yaw);
      sash(m, 0, 6.109, 1.376, 2.128, 0x3c4a50, white, 0x292c30, { shutters: true, brackets: true });
    }
    for (const k of [-1, 1]) {
      const width = width2 * (west ? 0.5 : 0.437);
      const x = (west ? offset : 1.26) + width2 * k * (west ? 0.246 : 0.258);
      m.at(at(x, 0, inset + 0.422), yaw);
      pediment(m, 0, 7.839, 0, width, 4.424, 0xe7e4de, white);
      m.box(white, 0, 8.401, 0.027, width * 0.799, 1.19, 0.17);
      sash(m, 0, 9.356, 1.213, 1.798, 0x354852, white, 0x333438, { shutters: true });
    }
  });
}

// S&P Oyster. The upper gable is set back behind the lean-to while
// a stepped bank of tall white windows looks straight down the river.
function oysterHouse(site, at, yaw, w) {
  const c = 0xeeeae3,
    casement = 0xfefbf3;
  site.detail((m) => {
    const rnd = random(1553941);
    function window(x, y, width, h, z = 0) {
      m.box(casement, x, y, z + 0.061, width + 0.171, h + 0.196, 0.162);
      m.box(0x596057, x, y, z + 0.123, width + 0.03, h + 0.04, 0.108);
      pane(
        m,
        rnd.pick([0x405356, 0x505f68, 0x394e55, 0x435151]),
        x,
        y,
        z + 0.197,
        width - 0.061,
        h - 0.043
      );
      pane(m, 0x607575, x, y + h * 0.329, z + 0.203, width - 0.072, h * 0.267);
    }
    m.at(at(0, 0, 0.079), yaw);
    m.box(white, 0, 1.596, 0, w, 3.33, 0.144);
    for (let j = -4; j <= 4; j++) window(j * 1.214, 1.652, 0.975, 1.981, 0.083);
    m.box(0x9c7d67, -1.61, 4.195, -1.682, 8.399, 0.186, 4.366, axis(0.517));
    m.box(white, -1.61, 3.118, 0.254, 8.456, 0.231, 0.286);
    m.box(0x8e3025, 4.118, 3.171, 0.641, 3.372, 0.117, 1.457, axis(0.275));
    m.box(0x9c3829, 4.118, 2.878, 1.291, 3.398, 0.298, 0.152);
    m.box(c, 4.165, 4.515, 0.044, 3.302, 2.921, 0.223);
    for (const x of [3.472, 4.869]) window(x, 4.612, 1.015, 1.654, 0.187);
    m.at(at(-1.411, 0, -3.397), yaw);
    m.box(c, 0, 6.524, 0.042, 8.723, 2.453, 0.167);
    pediment(m, 0, 7.479, 0.167, 8.816, 2.629, c, white);
    m.box(white, 0, 5.411, 0.259, 8.864, 0.261, 0.293);
    for (let j = -3; j <= 3; j++) window(1.094 * j, 6.44, 0.892, 1.492, 0.123);
    m.tube(casement, 0, 8.529, 0.276, 0.599, 0.096, 18, axis(right));
    m.tube(0x465260, 0, 8.529, 0.343, 0.434, 0.076, 18, axis(right));
    // River side. Set the two middle sections slightly forward.
    m.at(at(-7.018, 0, -10.658), yaw - right);
    for (const [x, width, panes, z] of [
      [-4.776, 3.329, 2, -0.044],
      [0.364, 6.928, 5, 0.093],
      [5.353, 2.998, 2, -0.037],
    ]) {
      m.box(c, x, 3.817, z - 0.272, width, 7.578, 0.81);
      for (let j = 0; j < 28; j++) pane(m, 0xb7c0bc, x, 0.41 + 0.247 * j, z + 0.145, width, 0.031);
      m.box(white, x, 7.403, z + 0.088, width + 0.118, 0.249, 0.42);
      const windowWidth = width / (panes + 0.315);
      for (let j = 0; j < panes; j++) {
        const u = x + windowWidth * (j - (panes - 1) / 2);
        window(u, 2.11, windowWidth - 0.139, 1.754, z + 0.179);
        window(u, x > 5 ? 5.918 : 5.561, windowWidth - 0.139, x > 5 ? 0.942 : 1.934, z + 0.179);
      }
    }
    for (const x of [-6.486, -3.096, 3.821, 6.846]) m.box(white, x, 3.787, 0.283, 0.181, 7.613, 0.257);
    for (const x of [-7.27, 7.772]) window(x, 2.091, 1.244, 1.877, -1.059);
    m.box(0xa18971, 0.183, 8.735, -2.429, 13.629, 0.209, 6.057, axis(0.545));
    m.box(white, 0.198, 7.281, 0.179, 13.759, 0.196, 0.361);
    for (let i = -2; i <= 2; i++) {
      const x = 0.23 + i * 2.356;
      m.rod(dark, [x, 4.365, 0.301], [x, 4.365, 0.914], 0.037);
      m.rod(dark, [x, 4.365, 0.914], [x, 3.899, 0.914], 0.046);
      m.tube(dark, x, 3.871, 0.913, 0.248, 0.186, 10, undefined, 0.29);
      m.blob(0xffdf88, x, 3.775, 0.917, 0.113, 0.054, 0.109);
    }
    m.tube(white, 5.134, 11.209, -5.165, 0.054, 7.479, 7);
    for (let i = 0; i < 13; i++) {
      const y = 14.878 - i * 0.102;
      m.face(
        i % 2 ? white : 0xb93232,
        [5.133, y, -5.165],
        [7.334, y - 0.213, -5.395],
        [7.334, y - 0.316, -5.395],
        [5.133, y - 0.103, -5.165]
      );
    }
    m.box(navy, 5.639, 14.57, -5.211, 1.031, 0.71, 0.124, axis(0, 0.097, -0.091));
  });
  lettering(site, 'S&P', at(-7.519, 4.011, -5.363), yaw - right, 1.153, 1.158, '#472719', '#ffe9bc', {
    small: 'OYSTER',
    trim: '#d3a368',
  });
  lettering(site, 'S&P OYSTER', at(4.118, 2.875, 1.464), yaw, 3.126, 0.245, '#9c3829');
}

// One survey footprint covers the low purple canopies, the yellow
// corner bay and the dark gable. Give the bay its own upper return.
function bankSquareBay(m, w, wall) {
  m.box(wall, 0, 5.234, -2.845, w, 2.816, 5.752);
  m.box(0xe7dec9, 0, 6.667, -2.784, w + 0.334, 0.124, 6.033);
  m.box(slate, 0, 6.751, -2.784, w + 0.401, 0.073, 6.12);
  m.box(white, 0, 6.533, -2.784, w + 0.193, 0.192, 5.982);
  for (let n = 0; n < 10; n++) pane(m, shade(wall, 0.852), 0, 4.31 + n * 0.218, 0.071, w, 0.023);
  for (const k of [-1, 1]) {
    m.box(white, k * (w * 0.5 - 0.11), 5.11, 0.108, 0.241, 2.921, 0.13);
    m.box(0xfff2d7, k * w * 0.284, 4.149, 0.33, 1.763, 0.197, 0.607);
    m.box(0x775645, k * w * 0.284, 4.224, 0.642, 1.63, 0.118, 0.066);
  }
}
function medallion(m) {
  const z = 0.381;
  m.tube(0x8f6a3c, 0, 3.316, z, 0.813, 0.217, 24, axis(right));
  m.tube(0xe7bc66, 0, 3.316, z + 0.132, 0.765, 0.092, 24, axis(right));
  m.tube(0x374f46, 0, 3.316, z + 0.181, 0.68, 0.047, 24, axis(right));
  const ivory = 0xf5db9c;
  m.face(
    ivory,
    [-0.442, 3.139, 0.598],
    [0.448, 3.139, 0.598],
    [0.274, 2.999, 0.598],
    [-0.294, 2.999, 0.598]
  );
  m.face(ivory, [-0.035, 3.21, 0.598], [-0.409, 3.21, 0.598], [-0.035, 3.805, 0.598]);
  m.face(ivory, [0.044, 3.224, 0.598], [0.378, 3.224, 0.598], [0.044, 3.677, 0.598]);
}

// The narrow return visible from Water Street is clapboard. The
// brick piers and broad glass panes start around the corner on Main.
function waterReturn(m, w, h) {
  const paint = 0xaba8a7;
  m.box(paint, 0, h / 2 - 0.031, 0.02, w + 0.083, h + 0.168, 0.117);
  for (let y = 0.239; y < h; y += 0.199) pane(m, 0x838388, 0, y, 0.089, w, 0.029);
  m.box(white, 0, h - 0.049, 0.149, w + 0.199, 0.198, 0.351);
  m.box(0x964a35, -w * 0.5 + 0.087, h * 0.5, 0.128, 0.243, h, 0.243);
  m.box(white, w * 0.5 - 0.069, h * 0.5, 0.116, 0.173, h, 0.145);
  for (const k of [-1, 1]) sash(m, 0.126 + k * 0.537, 5.739, 0.831, 1.471, 0x45545b, white, slate, {});
}

// The slate gable across Pearl has two banks of divided windows, a
// recessed red entrance and broad white casing along the pavement.
function pearlStreet(m, w) {
  const body = 0x404448;
  m.box(body, 0, 1.651, 0.105, w, 3.385, 0.221);
  for (let i = 0; i <= 10; i++) pane(m, 0x33363a, 0, 0.214 + i * 0.287, 0.222, w, 0.027);
  for (const side of [-1, 1]) {
    m.box(white, side * (w * 0.5 - 0.187), 1.696, 0.285, 0.286, 3.372, 0.248);
    for (let j = 0; j < 2; j++) {
      const u = side * (1.866 + j * 1.675);
      m.box(white, u, 1.646, 0.275, 1.512, 2.153, 0.138);
      glazing(m, 0x31404c, u, 1.658, 0.371, 1.257, 1.85);
      for (let i = -1; i <= 1; i++) {
        pane(m, white, u, 1.659 + i * 0.475, 0.389, 1.287, 0.057);
        pane(m, white, u + i * 0.326, 1.658, 0.39, 0.047, 1.874);
      }
    }
  }
  pane(m, white, 0, 1.524, 0.271, 2.196, 3.014);
  pane(m, 0x4b2925, 0, 1.492, 0.29, 1.866, 2.777);
  pane(m, 0xdc3936, 0.225, 1.506, 0.304, 1.412, 2.696);
  // The small blue flag over the red door, with a two-colour compass rose.
  m.rod(dark, [0.22, 5.855, 0.147], [0.22, 5.855, 1.608], 0.037, 6);
  m.rod(dark, [0.22, 6.128, 0.129], [0.22, 5.855, 1.26], 0.021, 6);
  m.box(0x263968, 0.22, 5.063, 0.962, 0.074, 1.545, 1.186);
  for (const k of [-1, 1]) {
    const p = (j, r) => [
      0.267 * k,
      5.058 + Math.cos((Math.PI * j) / 8) * r,
      0.962 + Math.sin((Math.PI * j) / 8) * r,
    ];
    for (let j = 0; j < 16; j++) {
      const r = (i) => (i % 2 ? 0.163 : i % 4 ? 0.361 : 0.505);
      m.face(j % 4 < 2 ? 0xdb4945 : 0xf3dfb1, p(j, r(j)), p(j + 1, r(j + 1)), p(0, 0));
    }
  }
  // Painted white waves on the red door.
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 12; i++) {
      const at = (t) => [
        -0.461 + t * 1.39,
        0.41 + 0.39 * row + 0.635 * (2 * t - 1) ** 2 + 0.179 * t,
        0.329,
      ];
      m.rod(white, at(i / 12), at((i + 1) / 12), 0.046, 5);
    }
  }
  m.box(white, 0, 3.254, 0.24, w + 0.029, 0.278, 0.359);
  m.box(white, 0, 3.427, 0.242, w + 0.247, 0.131, 0.637);
  m.box(white, 0, 0.176, 0.17, w, 0.208, 0.166);
}

function armyNavy(m, w) {
  const width = w * 0.416;
  m.box(white, 0, 3.915, 0.561, width, 0.371, 1.372);
  m.box(white, 0, 7.822, 0.536, width + 0.286, 0.389, 1.472);
  for (const k of [-1, 1]) {
    m.box(white, k * width * 0.49, 5.883, 1.076, 0.217, 3.826, 0.221);
    m.box(white, k * width * 0.49, 2.061, 1.076, 0.197, 3.718, 0.221);
    m.box(0xb7b7af, k * width * 0.49, 0.411, 1.076, 0.296, 0.682, 0.293);
  }
  m.box(white, 0, 5.159, 1.084, width, 0.105, 0.131);
  for (let i = 0; i <= 20; i++) m.box(white, width * (i / 20 - 0.5), 4.582, 1.086, 0.049, 1.214, 0.082);
  // The small flag on its angled wall bracket.
  const x = -width * 0.83;
  m.rod(white, [x, 5.15, 0.201], [x, 6.79, 1.771], 0.044);
  const point = (i, h) => [
    x - 0.175 * i,
    6.769 - h - 0.178 * i,
    1.764 - 1.344 * i + 0.092 * Math.sin(9 * i),
  ];
  for (let j = 0; j < 13; j++)
    for (let k = 0; k < 10; k++) {
      const col = k < 4 && j < 7 ? 0x263959 : j % 2 ? white : 0xb33137;
      m.face(
        col,
        point(k / 10, j * 0.076),
        point(k / 10, (j + 1) * 0.076),
        point((k + 1) / 10, (j + 1) * 0.076),
        point((k + 1) / 10, j * 0.076)
      );
    }
}
