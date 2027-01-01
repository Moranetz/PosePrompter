// Turns the chosen options into joint angles for the wooden figure.
//
// Each menu has a table of [words, pose]. The first row whose words are in the option's
// title wins, then the option's prompt is tried, so options people write themselves work too.
// Angles are in degrees: 0 points down, 90 points right, 180 points up.

const find = (table, option) => {
  if (!option) return null;
  const title = typeof option === 'string' ? option : option.title || '';
  const prompt = typeof option === 'string' ? '' : option.prompt || '';
  const row = table.find(([words]) => words.test(title)) || table.find(([words]) => words.test(prompt));
  return row ? row[1] : null;
};

// thigh and shin: [left, right]. spine leans right when positive. arms: what they do if nobody says.
const STAND = { spine: 0, thigh: [-5, 5], shin: [-2, 2], arms: 'sides' };
const BODY = [
  [/cross-legged/i, { spine: 6, thigh: [-74, 74], shin: [66, -66], arms: 'lap', nod: 14 }],
  [/genuine laugh/i, { spine: -14, thigh: [122, 136], shin: [20, -4], arms: 'grip', tilt: -10 }],
  [/arm knee|composed elegant/i, { spine: -4, thigh: [104, 140], shin: [76, -8], arms: 'knee' }],
  [/curled/i, { spine: 24, thigh: [138, 150], shin: [-16, -26], arms: 'knee', nod: 16 }],
  [/sitting|seated/i, { spine: -6, thigh: [96, 112], shin: [70, -40], arms: 'lap', turn: 0.6, tilt: 8 }],
  [/reclin|lying/i, { spine: -52, thigh: [92, 134], shin: [88, 8], arms: 'knee', tilt: -14 }],
  [/barefoot carefree/i, { spine: 5, thigh: [-30, 26], shin: [-58, 8], arms: 'extend' }],
  [/walking|mid-step/i, { spine: 2, thigh: [-22, 24], shin: [-40, 4], arms: 'sides', nod: 14 }],
  [/s-curve/i, { spine: -11, hip: 14, thigh: [-10, 30], shin: [-4, -24], arms: 'hair', tilt: 10 }],
  [/leaning dock/i, { spine: -13, hip: 10, thigh: [14, -4], shin: [12, -14], arms: 'fold', turn: 0.7 }],
  [/leaning/i, { spine: -15, hip: 16, thigh: [2, 34], shin: [2, -36], arms: 'pocket', tilt: -6 }],
  [/coquettish|playful/i, { spine: 9, hip: -12, thigh: [-4, 16], shin: [-4, -30], arms: 'chin', turn: -0.9, tilt: 12 }],
  [/over-shoulder|over shoulder/i, { spine: 5, hip: -6, thigh: [-3, 9], shin: [-2, 4], arms: 'pocket', turn: -0.95 }],
  [/defiant/i, { spine: -5, hip: 12, thigh: [-8, 18], shin: [-4, 8], arms: 'pocket', nod: 12, tilt: -6 }],
  [/gentle|innocent/i, { spine: 2, thigh: [3, -3], shin: [-9, 9], arms: 'clasp', tilt: 12 }],
  [/delicate|slouch/i, { spine: 5, thigh: [-1, 5], shin: [-1, -5], arms: 'sides', tilt: 8, nod: 6 }],
  [/relaxed stance|foot (slightly )?forward/i, { spine: -2, hip: 6, thigh: [-6, 16], shin: [-3, 6], arms: 'sides' }],
  [/standing/i, STAND],
];

const LEGS = [
  [/water/i, { thigh: [-28, 20], shin: [-50, 4] }],
  [/mid-stride|walking/i, { thigh: [-26, 28], shin: [-40, 14] }],
  [/foot forward/i, { thigh: [-6, 18], shin: [-3, 10] }],
  [/bent weight/i, { thigh: [-3, 26], shin: [-1, -20] }],
  [/side sitting/i, { thigh: [84, 92], shin: [-58, -66] }],
  [/positioned side/i, { thigh: [100, 88], shin: [50, 62] }],
  [/at knee/i, { thigh: [126, 104], shin: [0, 36] }],
  [/tucked/i, { thigh: [144, 152], shin: [-20, -28] }],
  [/reclining|kneeling/i, { thigh: [124, 138], shin: [14, 0] }],
  [/bent extended/i, { thigh: [92, 138], shin: [90, 2] }],
  [/raised|elevated/i, { thigh: [-2, 82], shin: [-1, 6], block: true }],
  [/ankle crossed/i, { thigh: [8, -2], shin: [20, -8] }],
  [/ankles crossed/i, { thigh: [4, -4], shin: [13, -13] }],
  [/together/i, { thigh: [2, -2], shin: [1, -1] }],
  [/apart/i, { thigh: [-13, 13], shin: [-9, 9] }],
];

// How each foot points: [left, right]. 90 is flat and facing right.
const FEET = [
  [/ballet|pointed/i, [-70, 8]],
  [/downward|dangling/i, [-14, 14]],
  [/inward/i, [66, -66]],
  [/tucked/i, [-130, 130]],
  [/mid-step|natural/i, [-40, 84]],
  [/surf|water/i, [-26, 60]],
  [/crossed/i, [-84, 24]],
  [/leaning/i, [-58, 84]],
  [/flat/i, [-84, 84]],
];

const TORSO = [
  [/over shoulder/i, { spine: 7, shoulders: -12, narrow: 0.74 }],
  [/three-quarter/i, { spine: 2, shoulders: 4, narrow: 0.8 }],
  [/profile/i, { spine: -4, narrow: 0.58 }],
  [/hunched/i, { spine: 17, drop: 9 }],
  [/leaning forward/i, { spine: 12 }],
  [/weight shifted|leaning/i, { spine: -13, hip: 12 }],
  [/hip shifted|s-curve/i, { spine: -10, hip: 20, shoulders: 9 }],
  [/chest forward/i, { spine: -3, drop: -6, wide: 1.08 }],
  [/slouch/i, { spine: 6, drop: 7 }],
  [/curved back/i, { spine: 10, drop: 3 }],
  [/natural spine|natural curve/i, { spine: -5, hip: 6 }],
  [/elongated/i, { spine: 0, drop: -4, long: 1.07 }],
  [/upright/i, { spine: 0 }],
];

const HEAD = [
  [/over shoulder/i, { turn: -0.95, tilt: -5 }],
  [/complete profile/i, { turn: 1 }],
  [/three-quarter/i, { turn: 0.6 }],
  [/hand shoulder|resting on/i, { tilt: 24, nod: 4 }],
  [/looking upward|toward sky/i, { nod: -22, tilt: -4 }],
  [/tipped back/i, { nod: -15, tilt: -13 }],
  [/chin tucked|tilted forward/i, { nod: 20 }],
  [/held high/i, { nod: -8 }],
  [/cheekbone|angled/i, { turn: 0.35, tilt: -8 }],
  [/one side/i, { tilt: 15 }],
  [/relaxed natural/i, { tilt: 5, nod: 3 }],
  [/neutral/i, { tilt: 0, nod: 0, turn: 0 }],
];

const ARMS = [
  [/brushing hair/i, 'hair'], [/head resting/i, 'temple'], [/\bchin\b/i, 'chin'], [/lips/i, 'lips'],
  [/cupping/i, 'cup'], [/touching face/i, 'cheek'], [/shielding/i, 'shield'],
  [/meditation/i, 'meditate'], [/gripping/i, 'grip'], [/skirt/i, 'skirt'], [/book/i, 'book'], [/small object/i, 'hold'],
  [/toward camera/i, 'reach'], [/clasped/i, 'clasp'], [/hip gesturing/i, 'hipWave'], [/hands hips|on hip/i, 'hips'],
  [/folded/i, 'fold'], [/wrapped/i, 'wrap'], [/raised side/i, 'raise'], [/extended/i, 'extend'], [/behind/i, 'behind'],
  [/hand adjusting/i, 'cuff'], [/adjusting/i, 'collar'], [/draped lap/i, 'drape'], [/lap/i, 'lap'],
  [/around knee/i, 'knee'], [/forearm/i, 'forearm'], [/knee/i, 'thigh'], [/pocket/i, 'pocket'], [/sides/i, 'sides'],
];

const SIZE = [[/lean/i, 0.84], [/toned/i, 0.92], [/average/i, 1], [/curvy soft/i, 1.13], [/full figured/i, 1.26], [/plus size/i, 1.42]];

const HAIR_COLOR = [
  [/blonde|honey|golden hair/i, ['#ffd45e', '#c98a12']],
  [/black hair|jet/i, ['#4a3046', '#1d0f1c']],
  [/brown|brunette|tortoiseshell/i, ['#a8562b', '#5c2410']],
];
const HAIR_STYLE = [
  [/pigtail/i, 'pigtails'], [/bun|hair up/i, 'bun'], [/braid/i, 'braid'], [/half-up|half-ponytail/i, 'down'],
  [/ponytail|slicked|ribbon|swept back|elegance/i, 'pony'], [/hush|short|bend shoulder/i, 'bob'], [/./, 'down'],
];

const EYES = [[/closed|crescent/i, 'closed'], [/half|sleepy|heavy|lowered|downcast/i, 'half'], [/wide|doe|bright|sparkl/i, 'wide'], [/./, 'open']];
const MOUTH = [
  [/laugh|grin|beam|wide smile/i, 'laugh'], [/pout|downturn/i, 'pout'], [/parted|open/i, 'open'],
  [/smil|smirk|joy|playful|warm/i, 'smile'], [/./, 'flat'],
];

const rad = (d) => (d * Math.PI) / 180;
export const along = ([x, y], angle, length) => [x + Math.sin(rad(angle)) * length, y + Math.cos(rad(angle)) * length];
const angleTo = ([ax, ay], [bx, by]) => (Math.atan2(bx - ax, by - ay) * 180) / Math.PI;

export const LENGTH = { spine: 108, neck: 24, head: 42, upper: 66, fore: 62, thigh: 88, shin: 86, foot: 30 };

// Two bones from a to b. `out` says which way the elbow goes: -1 left, 1 right. `down` lets it hang instead.
function reach(a, b, out, down) {
  const { upper, fore } = LENGTH;
  const d = Math.min(Math.hypot(b[0] - a[0], b[1] - a[1]), upper + fore - 1);
  const far = Math.max(d, Math.abs(upper - fore) + 4);
  const inner = (Math.acos(Math.max(-1, Math.min(1, (upper ** 2 + far ** 2 - fore ** 2) / (2 * upper * far)))) * 180) / Math.PI;
  const straight = angleTo(a, b);
  const first = [straight + inner, straight - inner];
  const elbows = first.map((t) => along(a, t, upper));
  const pick = (down ? elbows[0][1] - elbows[1][1] : (elbows[0][0] - elbows[1][0]) * out) > 0 ? 0 : 1;
  return [first[pick], angleTo(elbows[pick], along(a, straight, far))];
}

// Where each hand goes, left then right. j has the joints found so far.
const SPOTS = {
  sides: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.shR[0] + 20, j.shR[1] + 118]],
  pocket: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.hip[0] + 47 * j.w, j.hip[1] + 2]],
  knee: (j) => [[j.knR[0] - 6, j.knR[1] + 14], [j.knR[0] + 8, j.knR[1] + 6]],
  forearm: (j) => [[j.shL[0] - 24, j.shL[1] + 112], [j.knR[0] + 14, j.knR[1] - 6]],
  thigh: (j) => [[(j.knL[0] + j.hip[0]) / 2 - 8, (j.knL[1] + j.hip[1]) / 2], [(j.knR[0] + j.hip[0]) / 2 + 10, (j.knR[1] + j.hip[1]) / 2]],
  lap: (j) => [[j.hip[0] - 9, j.hip[1] + 4], [j.hip[0] + 11, j.hip[1] + 4]],
  drape: (j) => [[j.shL[0] - 26, j.shL[1] + 110], [j.hip[0] - 6, j.hip[1] + 4]],
  fold: (j) => [[j.mid[0] + 32, j.mid[1] - 6], [j.mid[0] - 32, j.mid[1] + 4]],
  wrap: (j) => [[j.shL[0] - 62, j.shL[1] - 28], [j.mid[0] - 30, j.mid[1] + 10]],
  raise: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.shR[0] + 62, j.shR[1] - 104]],
  extend: (j) => [[j.shL[0] - 118, j.shL[1] - 28], [j.shR[0] + 118, j.shR[1] - 28]],
  collar: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.top[0] + 10, j.top[1] + 16]],
  cuff: (j) => [[j.mid[0] - 4, j.mid[1] + 20], [j.mid[0] - 16, j.mid[1] + 30]],
  shield: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.head[0] + 24, j.head[1] - 22]],
  hips: (j) => [[j.hip[0] - 47 * j.w, j.hip[1] - 12], [j.hip[0] + 47 * j.w, j.hip[1] - 12]],
  hipWave: (j) => [[j.shL[0] - 72, j.shL[1] - 4], [j.hip[0] + 47 * j.w, j.hip[1] - 12]],
  behind: (j) => [[j.hip[0] + 10, j.hip[1] - 20], [j.hip[0] - 10, j.hip[1] - 20]],
  hair: (j) => [[j.head[0] - 16, j.head[1] - 44], [j.hip[0] + 47 * j.w, j.hip[1] - 12]],
  temple: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.head[0] + 32, j.head[1] + 2]],
  cheek: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.head[0] + 24, j.head[1] + 22]],
  chin: (j) => [[j.mid[0] + 22, j.mid[1] + 14], [j.head[0] + 8, j.head[1] + 44]],
  lips: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.head[0] + 6, j.head[1] + 24]],
  cup: (j) => [[j.head[0] - 24, j.head[1] + 24], [j.head[0] + 24, j.head[1] + 24]],
  hold: (j) => [[j.mid[0] - 10, j.mid[1] + 2], [j.mid[0] + 12, j.mid[1] + 2]],
  book: (j) => [[j.mid[0] - 22, j.mid[1] + 10], [j.mid[0] + 22, j.mid[1] + 10]],
  skirt: (j) => [[j.hip[0] - 88, j.hip[1] - 4], [j.hip[0] + 88, j.hip[1] - 4]],
  reach: (j) => [[j.shL[0] - 20, j.shL[1] + 118], [j.shR[0] + 44, j.shR[1] + 8]],
  clasp: (j) => [[j.hip[0] - 5, j.hip[1] - 4], [j.hip[0] + 7, j.hip[1] - 4]],
  meditate: (j) => [[Math.min(j.knL[0], j.hip[0] - 50), j.knL[1] - 8], [Math.max(j.knR[0], j.hip[0] + 50), j.knR[1] - 8]],
  grip: (j) => [[j.hip[0] - 74, j.hip[1] + 20], [j.hip[0] + 62, j.hip[1] + 20]],
};

const INWARD = new Set(['grip']);
const ELBOW_DOWN = new Set(['chin', 'cheek', 'lips', 'cup', 'temple', 'collar', 'reach']);

/**
 * @param pick   (category) => the chosen option, or undefined
 * @param recent categories in the order they were last changed, newest last. When two menus
 *               disagree, such as Arms and Hands, the newer choice shows.
 */
export function readPose(pick, recent = []) {
  const newer = (a, b) => recent.indexOf(a) > recent.indexOf(b);
  const base = find(BODY, pick('BodyPose')) || STAND;
  const legs = find(LEGS, pick('Legs'));
  const torso = find(TORSO, pick('Torso'));
  const head = find(HEAD, pick('HeadPosition')) || {};
  const size = find(SIZE, pick('BodySize')) || 1;

  const lower = legs && !(pick('BodyPose') && newer('BodyPose', 'Legs')) ? legs : base;
  const arms = find(ARMS, pick('Arms')), hands = find(ARMS, pick('Hands'));
  const does = (arms && (!hands || newer('Arms', 'Hands')) ? arms : hands) || base.arms;

  // A lying figure stays lying: the torso menu adds to it instead of standing it up.
  const spine = torso ? (Math.abs(base.spine) > 40 ? base.spine + torso.spine / 2 : torso.spine) : base.spine;
  const hipShift = torso?.hip ?? base.hip ?? 0;
  const tilt = head.tilt ?? base.tilt ?? 0;

  // Joints with the hip at 0,0. The stand is moved up to meet the lowest one.
  const j = { w: size, hip: [0, 0] };
  const spineLength = LENGTH.spine * (torso?.long || 1);
  j.top = along([0, 0], 180 - spine, spineLength);
  j.mid = along([0, 0], 180 - spine, spineLength * 0.42);
  const wide = 46 * (0.6 + size * 0.4) * (torso?.narrow || 1) * (torso?.wide || 1);
  const slope = -spine * 0.5 + (torso?.shoulders || 0), drop = torso?.drop || 0;
  j.shL = along(j.top, -90 + slope, wide); j.shL[1] += 12 + drop;
  j.shR = along(j.top, 90 + slope, wide); j.shR[1] += 12 + drop;
  const neck = along(j.top, 180 - spine * 0.6 - tilt * 0.3, LENGTH.neck);
  j.head = along(neck, 180 - spine * 0.5 - tilt, LENGTH.head);
  const hipWide = 21 * size;
  const [tl, tr] = lower.thigh, [sl, sr] = lower.shin;
  j.knL = along([-hipWide, 8], tl, LENGTH.thigh); j.knR = along([hipWide, 8], tr, LENGTH.thigh);
  const anL = along(j.knL, sl, LENGTH.shin), anR = along(j.knR, sr, LENGTH.shin);

  const [goL, goR] = SPOTS[does](j);
  const inward = INWARD.has(does), hang = ELBOW_DOWN.has(does);
  const [ul, fl] = reach(j.shL, goL, inward ? 1 : -1, hang && goL[1] < j.shL[1] + 30);
  const [ur, fr] = reach(j.shR, goR, inward ? -1 : 1, hang && goR[1] < j.shR[1] + 30);

  const feet = find(FEET, pick('Feet'));
  const toe = (shin, own, side) => own ?? (Math.abs(shin) > 50 ? shin + side * 24 : side * 62);

  const low = Math.max(30 * size, j.knL[1] + 15, j.knR[1] + 15, anL[1] + 11, anR[1] + 11);
  const xs = [0, j.head[0], anL[0], anR[0], j.knL[0], j.knR[0]];
  const faced = pick('FacialExpression') || pick('Eyes') || pick('Mouth');
  const hair = pick('Hair');

  return {
    // Everything that moves smoothly.
    move: {
      x: -(Math.min(...xs) + Math.max(...xs)) / 2, y: -low,
      spine, spineLength, hipShift, slope, drop, wide, size,
      tilt: tilt + spine * 0.5, neck: spine * 0.6 + tilt * 0.3, nod: head.nod ?? base.nod ?? 0, turn: head.turn ?? base.turn ?? 0,
      ul, fl, ur, fr, tl, tr, sl, sr,
      toeL: toe(sl, feet?.[0], -1), toeR: toe(sr, feet?.[1], 1),
    },
    does,
    armsBehind: does === 'behind',
    block: lower.block ? along([hipWide, 8], tr, LENGTH.thigh) : null,
    hairColor: (hair && find(HAIR_COLOR, { title: '', prompt: hair.prompt || String(hair) })) || ['#f0431a', '#8a1206'],
    hairStyle: hair ? find(HAIR_STYLE, hair) : 'down',
    eyes: faced ? find(EYES, pick('Eyes') || pick('FacialExpression')) || 'open' : null,
    mouth: faced ? find(MOUTH, pick('Mouth') || pick('FacialExpression')) || 'flat' : null,
  };
}

export const TABLES = { BodyPose: BODY, Legs: LEGS, Feet: FEET, Torso: TORSO, HeadPosition: HEAD, Arms: ARMS, Hands: ARMS, BodySize: SIZE };
export const matchesTitle = (menu, title) => TABLES[menu].some(([words]) => words.test(title));
