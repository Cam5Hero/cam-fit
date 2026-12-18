// Offline inline SVG exercise form diagrams & cues (dark-mode, 320x175 viewBox).
// Zero external dependencies.

const BG = '#1a1d22';
const FLOOR = '#2d323b';
const EQUIP = '#59657a';
const EQUIP2 = '#3a4456';
const PLATE = '#273142';
const PLATE_RIM = '#8d98ab';
const BODY = '#dce4f0';
const BODY_DIM = '#7d8aa0';
const ACC = '#5ca37d';
const MUTED = '#989fa9';

const ln = (x1, y1, x2, y2, c = BODY, w = 5.5, extra = '') =>
  '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"' + extra + '/>';

const pl = (pts, c = BODY, w = 5.5) =>
  '<polyline points="' + pts.map(p => p[0] + ',' + p[1]).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';

const circ = (cx, cy, r, fill = BODY, stroke = 'none', sw = 0) =>
  '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';

const rect = (x, y, w, h, fill = EQUIP, rx = 3, stroke = 'none', sw = 0) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';

const txt = (x, y, s, c = MUTED, size = 10, anchor = 'middle', weight = 700) =>
  '<text x="' + x + '" y="' + y + '" fill="' + c + '" font-size="' + size + '" font-weight="' + weight + '" text-anchor="' + anchor + '" font-family="-apple-system,BlinkMacSystemFont,system-ui,sans-serif">' + s + '</text>';

// Straight emerald arrow with inline arrowhead (no <marker> IDs, safe for multiple SVGs on one page).
function arrow(x1, y1, x2, y2, c = ACC) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hs = 7.5;
  const ax1 = (x2 - hs * Math.cos(ang - 0.52)).toFixed(1);
  const ay1 = (y2 - hs * Math.sin(ang - 0.52)).toFixed(1);
  const ax2 = (x2 - hs * Math.cos(ang + 0.52)).toFixed(1);
  const ay2 = (y2 - hs * Math.sin(ang + 0.52)).toFixed(1);
  const lx2 = (x2 - 4.5 * Math.cos(ang)).toFixed(1);
  const ly2 = (y2 - 4.5 * Math.sin(ang)).toFixed(1);
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + lx2 + '" y2="' + ly2 + '" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/>' +
    '<polygon points="' + x2 + ',' + y2 + ' ' + ax1 + ',' + ay1 + ' ' + ax2 + ',' + ay2 + '" fill="' + c + '"/>';
}

// Curved emerald arrow along quadratic bezier (x1,y1 -> cx,cy -> x2,y2).
function arcArrow(x1, y1, cx, cy, x2, y2, c = ACC) {
  const ang = Math.atan2(y2 - cy, x2 - cx);
  const hs = 7.5;
  const ax1 = (x2 - hs * Math.cos(ang - 0.52)).toFixed(1);
  const ay1 = (y2 - hs * Math.sin(ang - 0.52)).toFixed(1);
  const ax2 = (x2 - hs * Math.cos(ang + 0.52)).toFixed(1);
  const ay2 = (y2 - hs * Math.sin(ang + 0.52)).toFixed(1);
  return '<path d="M' + x1 + ',' + y1 + ' Q' + cx + ',' + cy + ' ' + x2 + ',' + y2 + '" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/>' +
    '<polygon points="' + x2 + ',' + y2 + ' ' + ax1 + ',' + ay1 + ' ' + ax2 + ',' + ay2 + '" fill="' + c + '"/>';
}

// Draw a side-view human figure from joint coordinates.
function fig(p, col = BODY) {
  let s = '';
  // Back limb (slightly dimmer) if provided
  if (p.hip && p.kn2 && p.an2) s += pl([p.hip, p.kn2, p.an2], BODY_DIM, 5);
  if (p.sh && p.el2 && p.ha2) s += pl([p.sh, p.el2, p.ha2], BODY_DIM, 4.5);
  // Front leg
  if (p.hip && p.kn && p.an) s += pl([p.hip, p.kn, p.an], col, 5.8);
  // Torso
  if (p.sh && p.hip) s += ln(p.sh[0], p.sh[1], p.hip[0], p.hip[1], col, 7.5);
  // Head
  if (p.hd) s += circ(p.hd[0], p.hd[1], 8.5, col);
  // Front arm
  if (p.sh && p.el && p.ha) s += pl([p.sh, p.el, p.ha], col, 5);
  return s;
}

// Barbell plate (side view) or horizontal dumbbell
const plate = (cx, cy, r = 13) =>
  circ(cx, cy, r, PLATE, PLATE_RIM, 2) + circ(cx, cy, 2.5, PLATE_RIM);

const db = (cx, cy, w = 14) =>
  ln(cx - w / 2, cy, cx + w / 2, cy, PLATE_RIM, 3) +
  rect(cx - w / 2 - 3, cy - 5, 4, 10, PLATE_RIM, 1.5) +
  rect(cx + w / 2 - 1, cy - 5, 4, 10, PLATE_RIM, 1.5);

const flatBench = (x, y, w = 86) =>
  rect(x, y, w, 7, EQUIP, 3) +
  rect(x + 12, y + 7, 5, 152 - (y + 7), EQUIP2, 2) +
  rect(x + w - 17, y + 7, 5, 152 - (y + 7), EQUIP2, 2);

function frame(title, body, leftLbl = 'START', rightLbl = 'FINISH', split = true) {
  return '<svg viewBox="0 0 320 175" class="ex-svg" role="img" aria-label="' + title + ' form diagram">' +
    rect(0, 0, 320, 175, BG, 12) +
    ln(12, 152, 308, 152, FLOOR, 1.5) +
    (split ? ln(160, 14, 160, 146, FLOOR, 1, ' stroke-dasharray="3 4"') : '') +
    (leftLbl ? rect(54, 7, 56, 16, 'rgba(255,255,255,0.06)', 8) + txt(82, 18.5, leftLbl, '#989fa9', 9) : '') +
    (rightLbl ? rect(210, 7, 56, 16, 'rgba(92,163,125,0.16)', 8) + txt(238, 18.5, rightLbl, '#5ca37d', 9) : '') +
    body +
    '</svg>';
}

// Each entry: { muscles, cues: [...], svg: () => string }
const DB = {
  'barbell bench press': {
    muscles: 'Chest · Front delts · Triceps',
    cues: [
      'Plant feet flat, pull shoulder blades back and down into the bench.',
      'Lower the bar with control to your lower/mid chest with elbows ~45° from your torso.',
      'Press up and slightly back toward your shoulders, keeping wrists stacked over elbows.'
    ],
    svg: () => frame('Barbell bench press',
      // Left: bottom (bar at chest)
      flatBench(36, 118, 86) +
      fig({ hd: [54, 110], sh: [68, 114], hip: [106, 114], kn: [122, 128], an: [120, 150], el: [78, 128], ha: [84, 100] }) +
      plate(84, 98, 12) +
      arrow(84, 82, 84, 56) +
      txt(82, 166, 'Lower to mid-chest', MUTED, 9.5) +
      // Right: lockout
      flatBench(196, 118, 86) +
      fig({ hd: [214, 110], sh: [228, 114], hip: [266, 114], kn: [282, 128], an: [280, 150], el: [232, 92], ha: [234, 68] }) +
      plate(234, 66, 12) +
      arrow(254, 98, 254, 66) +
      txt(238, 166, 'Press & lock out', ACC, 9.5)
    )
  },

  'overhead press': {
    muscles: 'Shoulders · Triceps · Upper chest · Core',
    cues: [
      'Start with the bar resting across your upper chest/front shoulders, elbows slightly in front of the bar.',
      'Brace your abs and glutes tightly so your lower back does not arch.',
      'Press straight up, tucking your chin back slightly, then push your head through at the top.'
    ],
    svg: () => frame('Overhead press',
      // Left: rack position
      fig({ hd: [80, 56], sh: [80, 74], hip: [80, 108], kn: [82, 130], an: [80, 150], el: [92, 90], ha: [92, 72] }) +
      plate(94, 72, 10) +
      arrow(108, 72, 108, 38) +
      txt(82, 166, 'Bar at collarbone', MUTED, 9.5) +
      // Right: overhead lockout
      fig({ hd: [238, 56], sh: [238, 74], hip: [238, 108], kn: [240, 130], an: [238, 150], el: [238, 52], ha: [238, 32] }) +
      plate(238, 30, 10) +
      arrow(258, 66, 258, 32) +
      txt(238, 166, 'Stack over shoulders', ACC, 9.5)
    )
  },

  'barbell row': {
    muscles: 'Mid-back · Lats · Rear delts · Biceps',
    cues: [
      'Hinge at the hips to roughly a 30–45° torso angle with a flat back and soft knees.',
      'Pull the bar toward your lower ribs/navel by driving your elbows back.',
      'Pause briefly at the top, then lower with control without jerking your torso.'
    ],
    svg: () => frame('Barbell row',
      // Left: hang
      fig({ hd: [110, 64], sh: [96, 74], hip: [66, 98], kn: [78, 126], an: [72, 150], el: [98, 98], ha: [98, 122] }) +
      plate(98, 124, 12) +
      arrow(114, 122, 104, 96) +
      txt(82, 166, 'Flat back, arms long', MUTED, 9.5) +
      // Right: pulled to ribs
      fig({ hd: [268, 64], sh: [254, 74], hip: [224, 98], kn: [236, 126], an: [230, 150], el: [236, 72], ha: [246, 94] }) +
      plate(246, 96, 12) +
      arrow(266, 116, 258, 92) +
      txt(238, 166, 'Pull to lower ribs', ACC, 9.5)
    )
  },

  'lat pulldown (or pull-ups)': {
    muscles: 'Lats · Upper back · Biceps',
    cues: [
      'Grip slightly wider than shoulder-width and lock knees under the pad (or hang with active shoulders).',
      'Lean back slightly and pull your elbows down toward your hips until the bar nears your upper chest.',
      'Control the bar all the way back up to a full overhead stretch.'
    ],
    svg: () => frame('Lat pulldown',
      // Left: top stretch
      ln(82, 26, 82, 46, EQUIP, 2) + ln(64, 46, 100, 46, PLATE_RIM, 3.5) +
      rect(56, 116, 48, 7, EQUIP, 3) + rect(76, 123, 6, 29, EQUIP2, 2) +
      fig({ hd: [80, 68], sh: [80, 84], hip: [80, 114], kn: [104, 116], an: [106, 148], el: [78, 66], ha: [82, 48] }) +
      arrow(106, 52, 106, 88) +
      txt(82, 166, 'Full overhead stretch', MUTED, 9.5) +
      // Right: bar at upper chest
      ln(238, 26, 238, 84, EQUIP, 2) + ln(220, 84, 256, 84, PLATE_RIM, 3.5) +
      rect(212, 116, 48, 7, EQUIP, 3) + rect(232, 123, 6, 29, EQUIP2, 2) +
      fig({ hd: [232, 68], sh: [234, 84], hip: [238, 114], kn: [262, 116], an: [264, 148], el: [222, 102], ha: [238, 84] }) +
      arrow(264, 56, 264, 88) +
      txt(238, 166, 'Elbows down to ribs', ACC, 9.5)
    )
  },

  'dumbbell curl': {
    muscles: 'Biceps · Forearms',
    cues: [
      'Stand tall with dumbbells at your sides and elbows pinned close to your ribs.',
      'Curl the weights up by bending only at the elbows, turning palms upward as you lift.',
      'Lower slowly for 2–3 seconds without swinging your torso.'
    ],
    svg: () => frame('Dumbbell curl',
      // Left: bottom
      fig({ hd: [80, 44], sh: [80, 64], hip: [80, 104], kn: [82, 128], an: [80, 150], el: [80, 86], ha: [84, 110] }) +
      db(84, 110, 12) +
      arcArrow(98, 108, 112, 86, 98, 66) +
      txt(82, 166, 'Elbows at sides', MUTED, 9.5) +
      // Right: top curl
      fig({ hd: [236, 44], sh: [236, 64], hip: [236, 104], kn: [238, 128], an: [236, 150], el: [238, 88], ha: [252, 68] }) +
      db(254, 68, 12) +
      arcArrow(266, 96, 274, 80, 266, 66) +
      txt(238, 166, 'Squeeze, no swing', ACC, 9.5)
    )
  },

  'triceps pushdown': {
    muscles: 'Triceps',
    cues: [
      'Stand tall with a slight forward lean and pin your upper arms to your sides.',
      'Press the bar or rope down until your elbows fully straighten at the bottom.',
      'Let your forearms rise back to ~90° without letting your elbows drift forward.'
    ],
    svg: () => frame('Triceps pushdown',
      // Left: 90° start
      rect(34, 28, 14, 124, EQUIP2, 2) + ln(48, 34, 100, 78, EQUIP, 2) +
      fig({ hd: [108, 46], sh: [106, 64], hip: [110, 104], kn: [110, 128], an: [108, 150], el: [106, 86], ha: [92, 82] }) +
      ln(86, 82, 98, 82, PLATE_RIM, 3.5) +
      arcArrow(80, 86, 74, 100, 86, 112) +
      txt(82, 166, 'Elbows pinned at 90°', MUTED, 9.5) +
      // Right: extended bottom
      rect(194, 28, 14, 124, EQUIP2, 2) + ln(208, 34, 256, 112, EQUIP, 2) +
      fig({ hd: [268, 46], sh: [266, 64], hip: [270, 104], kn: [270, 128], an: [268, 150], el: [266, 86], ha: [262, 112] }) +
      ln(254, 112, 266, 112, PLATE_RIM, 3.5) +
      arrow(242, 84, 246, 112) +
      txt(238, 166, 'Full elbow lockout', ACC, 9.5)
    )
  },

  'face pull': {
    muscles: 'Rear delts · Upper back · Rotator cuff',
    cues: [
      'Set the cable at upper-chest or face height and step back until the line is taut.',
      'Pull the rope toward your forehead while pulling the handles apart.',
      'Finish with thumbs pointing back and elbows high; pause 1 second each rep.'
    ],
    svg: () => frame('Face pull',
      // Left: arms extended
      rect(26, 36, 14, 116, EQUIP2, 2) + ln(40, 62, 84, 66, EQUIP, 2) +
      fig({ hd: [118, 48], sh: [118, 66], hip: [120, 104], kn: [116, 128], an: [114, 150], el: [100, 66], ha: [84, 66] }) +
      arrow(76, 80, 104, 80) +
      txt(82, 166, 'Arms extended forward', MUTED, 9.5) +
      // Right: pulled to face
      rect(186, 36, 14, 116, EQUIP2, 2) + ln(200, 62, 266, 56, EQUIP, 2) +
      fig({ hd: [274, 48], sh: [274, 66], hip: [276, 104], kn: [272, 128], an: [270, 150], el: [284, 62], ha: [268, 54] }) +
      arrow(226, 78, 256, 78) +
      txt(238, 166, 'Pull to forehead', ACC, 9.5)
    )
  },

  'back squat': {
    muscles: 'Quads · Glutes · Core',
    cues: [
      'Rest the bar across your upper back, feet shoulder-width with toes angled slightly out.',
      'Brace your core, sit hips back and down, and let knees track over your toes.',
      'Descend until thighs are at least parallel, then drive up through your whole foot.'
    ],
    svg: () => frame('Back squat',
      // Left: standing setup
      fig({ hd: [80, 40], sh: [78, 58], hip: [78, 98], kn: [80, 125], an: [78, 150], el: [70, 72], ha: [76, 58] }) +
      plate(76, 58, 11) +
      arrow(102, 74, 102, 110) +
      txt(82, 166, 'Brace & sit down', MUTED, 9.5) +
      // Right: bottom squat
      fig({ hd: [248, 68], sh: [236, 82], hip: [212, 116], kn: [252, 116], an: [244, 150], el: [228, 96], ha: [234, 82] }) +
      plate(234, 82, 11) +
      ln(206, 116, 258, 116, ACC, 1.3, ' stroke-dasharray="3 3"') +
      arrow(268, 114, 268, 78) +
      txt(238, 166, 'Parallel & drive up', ACC, 9.5)
    )
  },

  'romanian deadlift': {
    muscles: 'Hamstrings · Glutes · Lower back',
    cues: [
      'Hold the bar at hip height with a flat back and a slight, fixed bend in your knees.',
      'Push your hips straight back while sliding the bar close along your thighs and shins.',
      'Stop when you feel a strong hamstring stretch (mid-shin), then drive hips forward to stand.'
    ],
    svg: () => frame('Romanian deadlift',
      // Left: standing top
      fig({ hd: [80, 40], sh: [80, 58], hip: [80, 96], kn: [82, 124], an: [80, 150], el: [82, 80], ha: [86, 102] }) +
      plate(86, 104, 11) +
      arrow(66, 94, 46, 94) +
      txt(82, 166, 'Push hips back', MUTED, 9.5) +
      // Right: hinged bottom
      fig({ hd: [268, 76], sh: [252, 82], hip: [216, 96], kn: [226, 125], an: [224, 150], el: [248, 104], ha: [244, 126] }) +
      plate(244, 128, 11) +
      arrow(244, 106, 244, 72) +
      txt(238, 166, 'Flat back, mid-shin', ACC, 9.5)
    )
  },

  'leg press': {
    muscles: 'Quads · Glutes',
    cues: [
      'Place feet shoulder-width near the middle of the sled and keep your lower back flat on the pad.',
      'Lower the sled with control until your knees bend to ~90° without your hips lifting off the seat.',
      'Press through your whole foot and stop just short of snapping your knees locked.'
    ],
    svg: () => frame('Leg press',
      // Left: bent knees
      ln(38, 128, 124, 58, EQUIP2, 4) +
      ln(36, 92, 62, 128, EQUIP, 7) +
      rect(60, 124, 24, 7, EQUIP, 3) +
      fig({ hd: [42, 92], sh: [50, 104], hip: [72, 122], kn: [90, 96], an: [108, 86], el: [64, 118], ha: [78, 120] }) +
      ln(112, 66, 122, 98, PLATE_RIM, 5) +
      arrow(102, 72, 126, 52) +
      txt(82, 166, 'Lower to ~90°', MUTED, 9.5) +
      // Right: extended press
      ln(198, 128, 288, 54, EQUIP2, 4) +
      ln(196, 92, 222, 128, EQUIP, 7) +
      rect(220, 124, 24, 7, EQUIP, 3) +
      fig({ hd: [202, 92], sh: [210, 104], hip: [232, 122], kn: [256, 98], an: [278, 76], el: [224, 118], ha: [238, 120] }) +
      ln(280, 56, 290, 88, PLATE_RIM, 5) +
      arrow(254, 72, 276, 54) +
      txt(238, 166, 'Press, soft lockout', ACC, 9.5)
    )
  },

  'walking lunge (dumbbells)': {
    muscles: 'Quads · Glutes · Balance',
    cues: [
      'Hold dumbbells at your sides, stand tall, and take a comfortable stride forward.',
      'Lower your back knee gently toward the floor with your front shin nearly vertical.',
      'Push through your front heel to stand and step into the next rep.'
    ],
    svg: () => frame('Walking lunge',
      // Left: step out
      fig({ hd: [80, 42], sh: [80, 60], hip: [80, 98], kn: [84, 124], an: [82, 150], kn2: [76, 124], an2: [74, 150], el: [80, 82], ha: [80, 106] }) +
      db(80, 108, 12) +
      arrow(96, 118, 122, 118) +
      txt(82, 166, 'Step forward tall', MUTED, 9.5) +
      // Right: lunge bottom
      fig({ hd: [242, 62], sh: [242, 78], hip: [240, 112], kn: [270, 114], an: [270, 150], kn2: [222, 144], an2: [200, 146], el: [242, 98], ha: [242, 122] }) +
      db(242, 124, 12) +
      arrow(274, 96, 274, 68) +
      txt(238, 166, '90° knees, drive up', ACC, 9.5)
    )
  },

  'leg curl': {
    muscles: 'Hamstrings',
    cues: [
      'Align your knees with the machine pivot and set the roller pad just above your heels.',
      'Keep your hips pressed into the pad and curl your heels smoothly toward your glutes.',
      'Pause briefly at full bend, then lower with control.'
    ],
    svg: () => frame('Leg curl',
      // Left: legs extended (seated)
      rect(34, 62, 7, 54, EQUIP, 3) + rect(36, 110, 44, 7, EQUIP, 3) + rect(52, 117, 6, 35, EQUIP2, 2) +
      fig({ hd: [48, 56], sh: [48, 72], hip: [56, 108], kn: [84, 108], an: [118, 112], el: [56, 92], ha: [70, 104] }) +
      circ(116, 120, 6, PLATE_RIM) +
      arcArrow(122, 122, 118, 142, 96, 146) +
      txt(82, 166, 'Legs extended', MUTED, 9.5) +
      // Right: legs curled under
      rect(194, 62, 7, 54, EQUIP, 3) + rect(196, 110, 44, 7, EQUIP, 3) + rect(212, 117, 6, 35, EQUIP2, 2) +
      fig({ hd: [208, 56], sh: [208, 72], hip: [216, 108], kn: [244, 108], an: [232, 140], el: [216, 92], ha: [230, 104] }) +
      circ(224, 140, 6, PLATE_RIM) +
      arcArrow(262, 116, 260, 136, 244, 144) +
      txt(238, 166, 'Curl & squeeze', ACC, 9.5)
    )
  },

  'standing calf raise': {
    muscles: 'Calves (gastrocnemius & soleus)',
    cues: [
      'Stand with the balls of your feet on a step or block and knees nearly straight.',
      'Lower your heels below the step for a full 1–2 second stretch at the bottom.',
      'Drive up as high onto your toes as possible and pause 1 second at the top.'
    ],
    svg: () => frame('Standing calf raise',
      // Left: heel drop stretch
      rect(60, 138, 38, 14, EQUIP, 3) +
      fig({ hd: [80, 42], sh: [80, 60], hip: [80, 98], kn: [80, 122], an: [80, 144], el: [80, 82], ha: [80, 104] }) +
      ln(80, 144, 92, 138, BODY, 4.5) +
      arrow(106, 124, 106, 146) +
      txt(82, 166, 'Full heel stretch', MUTED, 9.5) +
      // Right: top tiptoe peak
      rect(218, 138, 38, 14, EQUIP, 3) +
      fig({ hd: [238, 32], sh: [238, 50], hip: [238, 88], kn: [238, 112], an: [238, 128], el: [238, 72], ha: [238, 94] }) +
      ln(238, 128, 248, 138, BODY, 4.5) +
      arrow(264, 136, 264, 106) +
      txt(238, 166, 'Pause high on toes', ACC, 9.5)
    )
  },

  'dumbbell lateral raise': {
    muscles: 'Side delts (shoulders)',
    cues: [
      'Stand tall holding light dumbbells at your sides with a soft bend in your elbows.',
      'Raise your arms out to the sides (slightly forward of your torso) to shoulder height.',
      'Lead with your elbows and lower slowly without shrugging your traps.'
    ],
    svg: () => frame('Dumbbell lateral raise',
      // Left: front view start
      circ(82, 46, 8.5, BODY) + ln(82, 55, 82, 102, BODY, 8) +
      ln(68, 62, 96, 62, BODY, 6) +
      pl([[76, 102], [74, 150]], BODY, 5.5) + pl([[88, 102], [90, 150]], BODY, 5.5) +
      pl([[68, 62], [62, 94]], BODY, 4.8) + pl([[96, 62], [102, 94]], BODY, 4.8) +
      db(60, 96, 9) + db(104, 96, 9) +
      arcArrow(50, 94, 42, 74, 52, 58) + arcArrow(114, 94, 122, 74, 112, 58) +
      txt(82, 166, 'Soft elbow bend', MUTED, 9.5) +
      // Right: raised T-pose
      circ(238, 46, 8.5, BODY) + ln(238, 55, 238, 102, BODY, 8) +
      ln(224, 62, 252, 62, BODY, 6) +
      pl([[232, 102], [230, 150]], BODY, 5.5) + pl([[244, 102], [246, 150]], BODY, 5.5) +
      pl([[224, 62], [192, 60]], BODY, 4.8) + pl([[252, 62], [284, 60]], BODY, 4.8) +
      db(188, 60, 9) + db(288, 60, 9) +
      arrow(188, 80, 188, 68) + arrow(288, 80, 288, 68) +
      txt(238, 166, 'Raise to shoulder height', ACC, 9.5)
    )
  },

  'cable crunch': {
    muscles: 'Abs · Core',
    cues: [
      'Kneel below a high cable with the rope held beside your temples or forehead.',
      'Keep your hips still and curl your ribs down toward your pelvis by flexing your abs.',
      'Pause at the bottom crunch, then slowly uncurl to a stretch.'
    ],
    svg: () => frame('Cable crunch',
      // Left: kneeling tall
      rect(26, 26, 14, 126, EQUIP2, 2) + ln(40, 32, 86, 62, EQUIP, 2) +
      fig({ hd: [96, 56], sh: [96, 74], hip: [98, 114], kn: [98, 148], an: [126, 148], el: [82, 72], ha: [88, 60] }) +
      arcArrow(114, 66, 114, 96, 92, 110) +
      txt(82, 166, 'Hips fixed, tall torso', MUTED, 9.5) +
      // Right: crunched down
      rect(186, 26, 14, 126, EQUIP2, 2) + ln(200, 32, 232, 108, EQUIP, 2) +
      fig({ hd: [230, 104], sh: [242, 100], hip: [262, 116], kn: [258, 148], an: [286, 148], el: [232, 118], ha: [230, 108] }) +
      arcArrow(258, 70, 242, 78, 232, 92) +
      txt(238, 166, 'Curl ribs to pelvis', ACC, 9.5)
    )
  },

  'goblet squat': {
    muscles: 'Quads · Glutes · Core',
    cues: [
      'Cup one dumbbell vertically against your chest with elbows tucked down.',
      'Sit your hips down between your knees while keeping your chest upright.',
      'Drive up through your full foot and squeeze your glutes at the top.'
    ],
    svg: () => frame('Goblet squat',
      // Left: top hold
      fig({ hd: [80, 40], sh: [80, 58], hip: [80, 98], kn: [82, 124], an: [80, 150], el: [88, 82], ha: [94, 66] }) +
      rect(92, 58, 8, 18, PLATE_RIM, 2) +
      arrow(110, 74, 110, 110) +
      txt(82, 166, 'Hold close to chest', MUTED, 9.5) +
      // Right: deep upright squat
      fig({ hd: [240, 68], sh: [236, 84], hip: [218, 118], kn: [252, 116], an: [246, 150], el: [246, 104], ha: [252, 88] }) +
      rect(250, 80, 8, 18, PLATE_RIM, 2) +
      arrow(272, 114, 272, 76) +
      txt(238, 166, 'Chest tall, deep squat', ACC, 9.5)
    )
  },

  'incline dumbbell press': {
    muscles: 'Upper chest · Front delts · Triceps',
    cues: [
      'Set the bench to a moderate 30° incline and plant your feet firmly.',
      'Lower dumbbells outside your upper chest with elbows at ~45° from your sides.',
      'Press up and slightly inward until arms are straight over your upper chest.'
    ],
    svg: () => frame('Incline dumbbell press',
      // Left: bottom
      ln(38, 80, 86, 122, EQUIP, 7) + rect(82, 120, 26, 7, EQUIP, 3) +
      rect(48, 92, 5, 60, EQUIP2, 2) + rect(96, 127, 5, 25, EQUIP2, 2) +
      fig({ hd: [50, 76], sh: [64, 92], hip: [90, 116], kn: [114, 122], an: [116, 150], el: [64, 110], ha: [78, 96] }) +
      db(80, 94, 12) +
      arrow(82, 82, 82, 52) +
      txt(82, 166, '30° bench, elbows 45°', MUTED, 9.5) +
      // Right: top lockout
      ln(198, 80, 246, 122, EQUIP, 7) + rect(242, 120, 26, 7, EQUIP, 3) +
      rect(208, 92, 5, 60, EQUIP2, 2) + rect(256, 127, 5, 25, EQUIP2, 2) +
      fig({ hd: [210, 76], sh: [224, 92], hip: [250, 116], kn: [274, 122], an: [276, 150], el: [226, 72], ha: [228, 52] }) +
      db(228, 50, 12) +
      arrow(248, 86, 248, 52) +
      txt(238, 166, 'Press over upper chest', ACC, 9.5)
    )
  },

  'seated cable row': {
    muscles: 'Mid-back · Lats · Biceps',
    cues: [
      'Sit tall with knees slightly bent and chest up; avoid rounding your lower back.',
      'Pull the handle to your lower ribs by driving your elbows straight back.',
      'Squeeze your shoulder blades together for a beat, then extend smoothly.'
    ],
    svg: () => frame('Seated cable row',
      // Left: forward reach
      rect(24, 48, 12, 104, EQUIP2, 2) + rect(78, 124, 52, 7, EQUIP, 3) + rect(98, 131, 6, 21, EQUIP2, 2) +
      ln(36, 98, 72, 96, EQUIP, 2) +
      fig({ hd: [104, 62], sh: [100, 80], hip: [106, 118], kn: [78, 122], an: [48, 128], el: [86, 90], ha: [72, 96] }) +
      arrow(76, 76, 104, 76) +
      txt(82, 166, 'Chest tall, arms long', MUTED, 9.5) +
      // Right: pulled to ribs
      rect(184, 48, 12, 104, EQUIP2, 2) + rect(238, 124, 52, 7, EQUIP, 3) + rect(258, 131, 6, 21, EQUIP2, 2) +
      ln(196, 98, 258, 98, EQUIP, 2) +
      fig({ hd: [268, 62], sh: [266, 80], hip: [266, 118], kn: [238, 122], an: [208, 128], el: [282, 98], ha: [260, 98] }) +
      arrow(224, 76, 254, 76) +
      txt(238, 166, 'Squeeze shoulder blades', ACC, 9.5)
    )
  },

  'dumbbell bench press': {
    muscles: 'Chest · Front delts · Triceps',
    cues: [
      'Lie back with feet planted and shoulder blades tucked underneath you.',
      'Lower dumbbells outside your chest with elbows ~45° from your torso.',
      'Press smoothly back up until dumbbells meet above your chest without clanging.'
    ],
    svg: () => frame('Dumbbell bench press',
      flatBench(36, 118, 86) +
      fig({ hd: [54, 110], sh: [68, 114], hip: [106, 114], kn: [122, 128], an: [120, 150], el: [78, 128], ha: [84, 100] }) +
      db(84, 98, 14) +
      arrow(84, 84, 84, 56) +
      txt(82, 166, 'Control to chest level', MUTED, 9.5) +
      flatBench(196, 118, 86) +
      fig({ hd: [214, 110], sh: [228, 114], hip: [266, 114], kn: [282, 128], an: [280, 150], el: [232, 92], ha: [234, 68] }) +
      db(234, 66, 14) +
      arrow(254, 96, 254, 66) +
      txt(238, 166, 'Press & stack wrists', ACC, 9.5)
    )
  },

  'one-arm dumbbell row': {
    muscles: 'Lats · Mid-back · Biceps',
    cues: [
      'Brace one knee and hand firmly on a bench with your back flat and level.',
      'Row the dumbbell toward your hip pocket, keeping your elbow close to your side.',
      'Lower to a full shoulder stretch without twisting your torso.'
    ],
    svg: () => frame('One-arm dumbbell row',
      // Left: bottom stretch
      flatBench(36, 106, 84) +
      fig({ hd: [118, 70], sh: [102, 74], hip: [62, 76], kn: [64, 104], an: [42, 104], kn2: [74, 116], an2: [76, 150], el2: [106, 90], ha2: [106, 104], el: [96, 100], ha: [94, 126] }) +
      db(94, 128, 13) +
      arrow(110, 124, 102, 96) +
      txt(82, 166, 'Back flat, full stretch', MUTED, 9.5) +
      // Right: pulled to hip
      flatBench(196, 106, 84) +
      fig({ hd: [278, 70], sh: [262, 74], hip: [222, 76], kn: [224, 104], an: [202, 104], kn2: [234, 116], an2: [236, 150], el2: [266, 90], ha2: [266, 104], el: [240, 62], ha: [244, 88] }) +
      db(244, 90, 13) +
      arrow(264, 118, 256, 90) +
      txt(238, 166, 'Row toward hip', ACC, 9.5)
    )
  },

  'seated dumbbell shoulder press': {
    muscles: 'Shoulders · Triceps',
    cues: [
      'Sit upright with back supported, dumbbells at ear height and elbows slightly forward.',
      'Press both dumbbells overhead until your arms are nearly straight without arching your back.',
      'Lower with control back to ear level.'
    ],
    svg: () => frame('Seated dumbbell shoulder press',
      // Left: ear level
      rect(60, 60, 7, 56, EQUIP, 3) + rect(62, 112, 42, 7, EQUIP, 3) + rect(78, 119, 6, 33, EQUIP2, 2) +
      fig({ hd: [76, 56], sh: [76, 74], hip: [80, 110], kn: [106, 112], an: [108, 150], el: [86, 92], ha: [88, 68] }) +
      db(88, 66, 12) +
      arrow(106, 70, 106, 36) +
      txt(82, 166, 'Start at ear height', MUTED, 9.5) +
      // Right: overhead
      rect(220, 60, 7, 56, EQUIP, 3) + rect(222, 112, 42, 7, EQUIP, 3) + rect(238, 119, 6, 33, EQUIP2, 2) +
      fig({ hd: [236, 56], sh: [236, 74], hip: [240, 110], kn: [266, 112], an: [268, 150], el: [238, 52], ha: [238, 32] }) +
      db(238, 30, 12) +
      arrow(260, 66, 260, 32) +
      txt(238, 166, 'Press straight up', ACC, 9.5)
    )
  },

  'overhead dumbbell triceps extension': {
    muscles: 'Triceps (long head focus)',
    cues: [
      'Hold one dumbbell with both hands overhead, elbows pointing up and tucked in.',
      'Lower the dumbbell behind your head until you feel a deep triceps stretch.',
      'Extend your elbows smoothly back to the top while keeping upper arms still.'
    ],
    svg: () => frame('Overhead triceps extension',
      // Left: lowered behind head
      fig({ hd: [84, 52], sh: [84, 70], hip: [84, 106], kn: [86, 128], an: [84, 150], el: [84, 44], ha: [68, 64] }) +
      rect(62, 58, 9, 14, PLATE_RIM, 2) +
      arcArrow(56, 62, 56, 36, 74, 28) +
      txt(82, 166, 'Deep stretch behind head', MUTED, 9.5) +
      // Right: extended overhead
      fig({ hd: [238, 52], sh: [238, 70], hip: [238, 106], kn: [240, 128], an: [238, 150], el: [238, 46], ha: [238, 28] }) +
      rect(233, 20, 10, 14, PLATE_RIM, 2) +
      arrow(256, 56, 256, 28) +
      txt(238, 166, 'Extend elbows tall', ACC, 9.5)
    )
  },

  'dumbbell romanian deadlift': {
    muscles: 'Hamstrings · Glutes · Lower back',
    cues: [
      'Hold dumbbells in front of your thighs with shoulders pulled back and knees softly bent.',
      'Hinge your hips straight back, keeping the dumbbells grazing your thighs and shins.',
      'Drive your hips forward to stand tall once you feel a strong hamstring stretch.'
    ],
    svg: () => frame('Dumbbell Romanian deadlift',
      fig({ hd: [80, 40], sh: [80, 58], hip: [80, 96], kn: [82, 124], an: [80, 150], el: [82, 80], ha: [86, 102] }) +
      db(86, 104, 12) +
      arrow(66, 94, 46, 94) +
      txt(82, 166, 'Hinge hips back', MUTED, 9.5) +
      fig({ hd: [268, 76], sh: [252, 82], hip: [216, 96], kn: [226, 125], an: [224, 150], el: [248, 104], ha: [244, 126] }) +
      db(244, 128, 12) +
      arrow(244, 106, 244, 72) +
      txt(238, 166, 'Keep DBs close to legs', ACC, 9.5)
    )
  },

  'bulgarian split squat': {
    muscles: 'Quads · Glutes · Single-leg stability',
    cues: [
      'Place the top of your rear foot on a bench behind you, holding dumbbells at your sides.',
      'Drop your hips straight down with a slight forward torso lean until your front thigh is parallel.',
      'Drive up through your front foot and keep your front knee tracking over your toes.'
    ],
    svg: () => frame('Bulgarian split squat',
      // Left: top stance
      rect(28, 114, 34, 7, EQUIP, 3) + rect(42, 121, 5, 31, EQUIP2, 2) +
      fig({ hd: [96, 46], sh: [96, 64], hip: [92, 100], kn: [96, 126], an: [96, 150], kn2: [72, 120], an2: [48, 112], el: [96, 86], ha: [96, 108] }) +
      db(96, 110, 11) +
      arrow(114, 76, 114, 110) +
      txt(82, 166, 'Rear foot on bench', MUTED, 9.5) +
      // Right: bottom split squat
      rect(188, 114, 34, 7, EQUIP, 3) + rect(202, 121, 5, 31, EQUIP2, 2) +
      fig({ hd: [256, 66], sh: [252, 82], hip: [240, 116], kn: [268, 116], an: [266, 150], kn2: [226, 140], an2: [206, 112], el: [252, 102], ha: [252, 124] }) +
      db(252, 126, 11) +
      arrow(282, 114, 282, 78) +
      txt(238, 166, 'Drop straight down', ACC, 9.5)
    )
  },

  'dumbbell hip thrust': {
    muscles: 'Glutes · Hamstrings',
    cues: [
      'Rest your upper back against a sturdy bench with a dumbbell across your hips and feet flat.',
      'Drive through your heels to lift your hips until your torso and thighs form a straight line.',
      'Tuck your chin, squeeze glutes hard for 1 second at the top, and lower with control.'
    ],
    svg: () => frame('Dumbbell hip thrust',
      // Left: hips low
      rect(26, 106, 36, 7, EQUIP, 3) + rect(40, 113, 6, 39, EQUIP2, 2) +
      fig({ hd: [56, 88], sh: [64, 104], hip: [84, 134], kn: [110, 112], an: [114, 150], el: [72, 120], ha: [84, 130] }) +
      db(84, 128, 12) +
      arrow(84, 118, 84, 92) +
      txt(82, 166, 'Upper back on bench', MUTED, 9.5) +
      // Right: hips locked out flat
      rect(186, 106, 36, 7, EQUIP, 3) + rect(200, 113, 6, 39, EQUIP2, 2) +
      fig({ hd: [212, 92], sh: [224, 104], hip: [256, 104], kn: [282, 104], an: [282, 150], el: [240, 104], ha: [256, 100] }) +
      db(256, 98, 12) +
      arrow(256, 126, 256, 110) +
      txt(238, 166, 'Full hip extension', ACC, 9.5)
    )
  }
};

function fallback(name) {
  return {
    muscles: 'Target muscle group',
    cues: [
      'Set a stable stance or seat and brace your core before starting each rep.',
      'Move through a full, controlled range of motion with smooth tempo.',
      'Keep breathing steady and add weight only when all reps stay clean.'
    ],
    svg: () => frame(name || 'Exercise',
      fig({ hd: [80, 46], sh: [80, 64], hip: [80, 102], kn: [82, 126], an: [80, 150], el: [80, 86], ha: [86, 104] }) +
      arrow(102, 102, 102, 66) +
      txt(82, 166, 'Controlled setup', MUTED, 9.5) +
      fig({ hd: [238, 46], sh: [238, 64], hip: [238, 102], kn: [240, 126], an: [238, 150], el: [244, 72], ha: [248, 52] }) +
      arrow(264, 92, 264, 56) +
      txt(238, 166, 'Full range of motion', ACC, 9.5)
    )
  };
}

export function getDiagram(name) {
  const key = String(name || '').trim().toLowerCase();
  if (DB[key]) return DB[key];
  // Partial match if user renamed an exercise slightly
  for (const [k, v] of Object.entries(DB)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  return fallback(name);
}

export function renderDiagramBox(name) {
  const d = getDiagram(name);
  return '<div class="diag-box">' +
    d.svg() +
    '<div class="diag-muscles"><span class="chip acc">' + d.muscles + '</span></div>' +
    '<ul class="diag-cues">' + d.cues.map(c => '<li>' + c + '</li>').join('') + '</ul>' +
    '</div>';
}

export const DIAGRAM_KEYS = Object.keys(DB);
