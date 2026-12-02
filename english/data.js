/* Bobo English — card data
   All artwork is hand-written inline SVG. No Korean anywhere on the cards. */

const INK = '#3B2E2A';

function S(tint, inner) {
  return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
    '<circle cx="100" cy="100" r="88" fill="' + tint + '"/>' + inner + '</svg>';
}

function sparkle(x, y, s, c) {
  return '<path d="M' + x + ' ' + (y - s) +
    ' l' + (s * 0.26) + ' ' + (s * 0.74) + ' ' + (s * 0.74) + ' ' + (s * 0.26) +
    ' -' + (s * 0.74) + ' ' + (s * 0.26) + ' -' + (s * 0.26) + ' ' + (s * 0.74) +
    ' -' + (s * 0.26) + ' -' + (s * 0.74) + ' -' + (s * 0.74) + ' -' + (s * 0.26) +
    ' ' + (s * 0.74) + ' -' + (s * 0.26) + ' Z" fill="' + c + '"/>';
}

function drop(x, y, s, c) {
  return '<path d="M' + x + ' ' + (y - s) +
    ' C' + (x + s * 0.72) + ' ' + (y - s * 0.12) + ', ' + (x + s * 0.72) + ' ' + (y + s * 0.62) + ', ' + x + ' ' + (y + s * 0.62) +
    ' C' + (x - s * 0.72) + ' ' + (y + s * 0.62) + ', ' + (x - s * 0.72) + ' ' + (y - s * 0.12) + ', ' + x + ' ' + (y - s) +
    ' Z" fill="' + c + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
}

function heart(x, y, s, c) {
  return '<path d="M' + x + ' ' + (y + s * 0.65) +
    ' C' + (x - s * 1.15) + ' ' + (y - s * 0.15) + ', ' + (x - s * 0.55) + ' ' + (y - s * 0.95) + ', ' + x + ' ' + (y - s * 0.35) +
    ' C' + (x + s * 0.55) + ' ' + (y - s * 0.95) + ', ' + (x + s * 1.15) + ' ' + (y - s * 0.15) + ', ' + x + ' ' + (y + s * 0.65) +
    ' Z" fill="' + c + '"/>';
}

function zzz(x, y, s, c) {
  const z = function (px, py, ss) {
    return '<path d="M' + px + ' ' + py + ' h' + ss + ' l-' + ss + ' ' + ss + ' h' + ss +
      '" fill="none" stroke="' + c + '" stroke-width="' + Math.max(3, ss * 0.28) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  };
  return z(x, y, s) + z(x + s * 0.95, y - s * 1.05, s * 0.72) + z(x + s * 1.75, y - s * 1.9, s * 0.5);
}

/* a soft mitten hand */
function hand(x, y, s, rot, skin) {
  skin = skin || '#FFE0BE';
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')">' +
    '<rect x="-16" y="-30" width="32" height="34" rx="14" fill="' + skin + '" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="-12" y="-46" width="10" height="24" rx="5" fill="' + skin + '" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<rect x="-1" y="-50" width="10" height="28" rx="5" fill="' + skin + '" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<rect x="10" y="-44" width="10" height="22" rx="5" fill="' + skin + '" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M-16 -18 q-16 -4 -14 -16 q2 -10 12 -6" fill="' + skin + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '</g>';
}

/* a plain emoji-style face (no hair) */
function face(cx, cy, r, opts) {
  opts = opts || {};
  const skin = opts.skin || '#FFE0BE';
  let g = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + skin + '" stroke="' + INK + '" stroke-width="5"/>';
  if (opts.blush !== false) {
    g += '<ellipse cx="' + (cx - r * 0.62) + '" cy="' + (cy + r * 0.26) + '" rx="' + (r * 0.19) + '" ry="' + (r * 0.12) + '" fill="#F7A0B8" opacity=".75"/>';
    g += '<ellipse cx="' + (cx + r * 0.62) + '" cy="' + (cy + r * 0.26) + '" rx="' + (r * 0.19) + '" ry="' + (r * 0.12) + '" fill="#F7A0B8" opacity=".75"/>';
  }
  return g;
}

const TINT = { yum: '#FFE7CC', opp: '#E4F0FA', body: '#FFE1EA', home: '#E4F6E6', sky: '#FFF6D6', fri: '#EFE7FD' };

/* ---------------------------------------------------------------- artwork */
const ART = {};

/* 🍎 Yummy & Fresh -------------------------------------------------- */
ART.fresh = () =>
  '<path d="M100 64 C94 52 80 50 72 58 C58 70 54 92 64 114 C72 132 86 146 100 146 C114 146 128 132 136 114 C146 92 142 70 128 58 C120 50 106 52 100 64 Z" fill="#7ED08A" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M100 64 C100 54 102 46 107 40" stroke="#8A5A3B" stroke-width="6" stroke-linecap="round"/>' +
  '<path d="M107 46 C116 32 132 32 139 40 C133 54 116 58 107 46 Z" fill="#5FB36F" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M78 84 C82 74 92 70 98 70" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".65"/>' +
  drop(84, 104, 8, '#BFEFFF') + drop(108, 120, 7, '#BFEFFF') + drop(120, 96, 6, '#BFEFFF') +
  '<path d="M148 90 C158 90 164 95 170 95" stroke="#7FC8E8" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M150 104 C160 104 166 109 172 109" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>' +
  sparkle(46, 62, 9, '#FFD24D');

ART.sweet = () =>
  '<path d="M100 68 C126 68 146 87 142 111 C138 137 116 158 100 162 C84 158 62 137 58 111 C54 87 74 68 100 68 Z" fill="#F2645A" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<circle cx="86" cy="98" r="3.4" fill="#FFE08A"/><circle cx="108" cy="94" r="3.4" fill="#FFE08A"/>' +
  '<circle cx="96" cy="118" r="3.4" fill="#FFE08A"/><circle cx="120" cy="112" r="3.4" fill="#FFE08A"/>' +
  '<circle cx="78" cy="118" r="3.4" fill="#FFE08A"/><circle cx="106" cy="138" r="3.4" fill="#FFE08A"/>' +
  '<path d="M70 84 C74 76 84 72 90 74" stroke="#FFD9D4" stroke-width="6" stroke-linecap="round" opacity=".8"/>' +
  '<path d="M100 70 C88 58 72 56 62 62 C70 76 88 80 100 72 C112 80 130 76 138 62 C128 56 112 58 100 70 Z" fill="#5FB36F" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M100 62 L100 46" stroke="#5FB36F" stroke-width="6" stroke-linecap="round"/>' +
  sparkle(48, 82, 9, '#FFD24D') + sparkle(152, 124, 7, '#FFD24D') +
  heart(152, 68, 9, '#F9A8C0') + heart(44, 126, 7, '#F9A8C0');

ART.sour = () =>
  '<path d="M52 102 C58 74 78 58 100 58 C122 58 142 74 148 102 C142 130 122 146 100 146 C78 146 58 130 52 102 Z" fill="#FFE066" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M72 80 C78 72 88 70 94 72" stroke="#FFF3B0" stroke-width="6" stroke-linecap="round" opacity=".9"/>' +
  '<path d="M80 94 l11 11 M91 94 l-11 11" stroke="' + INK + '" stroke-width="4.4" stroke-linecap="round"/>' +
  '<path d="M109 94 l11 11 M120 94 l-11 11" stroke="' + INK + '" stroke-width="4.4" stroke-linecap="round"/>' +
  '<path d="M84 120 q8 -9 16 0 q8 9 16 0" stroke="' + INK + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M34 88 l7 -11 l6 11 l7 -11" stroke="#FF8A3D" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M146 120 l7 -11 l6 11 l7 -11" stroke="#FF8A3D" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
  drop(140, 66, 7, '#9BDBF5') + sparkle(60, 52, 6, '#FF8A3D');

ART.yummy = () =>
  face(86, 92, 43) +
  '<path d="M62 88 q9 -11 18 0" stroke="' + INK + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M94 88 q9 -11 18 0" stroke="' + INK + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M74 108 q12 18 26 0 Z" fill="#8C3B3B" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<ellipse cx="87" cy="119" rx="7" ry="4.5" fill="#F07A8A"/>' +
  '<circle cx="154" cy="148" r="25" fill="#E7B374" stroke="' + INK + '" stroke-width="4.5"/>' +
  '<circle cx="146" cy="140" r="4" fill="#8A5A3B"/><circle cx="162" cy="146" r="3.6" fill="#8A5A3B"/>' +
  '<circle cx="150" cy="158" r="3.6" fill="#8A5A3B"/>' +
  sparkle(52, 46, 8, '#FFD24D') + sparkle(126, 52, 7, '#FFD24D');

ART.hungry = () =>
  face(88, 82, 40) +
  '<path d="M62 58 l16 8" stroke="' + INK + '" stroke-width="4.4" stroke-linecap="round"/>' +
  '<path d="M114 58 l-16 8" stroke="' + INK + '" stroke-width="4.4" stroke-linecap="round"/>' +
  '<circle cx="74" cy="86" r="5" fill="' + INK + '"/><circle cx="102" cy="86" r="5" fill="' + INK + '"/>' +
  '<ellipse cx="88" cy="104" rx="7" ry="8" fill="#8C3B3B" stroke="' + INK + '" stroke-width="3.4"/>' +
  '<path d="M30 146 h120 c0 22 -27 36 -60 36 c-33 0 -60 -14 -60 -36 Z" fill="#FFF8EC" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M44 146 q56 12 112 0" stroke="#D9C9B4" stroke-width="3" fill="none"/>' +
  '<path d="M150 112 q10 -10 18 0" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="5 5"/>' +
  '<path d="M148 126 q10 -8 18 2" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="5 5"/>';

ART.full = () =>
  face(100, 76, 37) +
  '<path d="M84 70 q8 -8 16 0" stroke="' + INK + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M100 70 q8 -8 16 0" stroke="' + INK + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M88 88 q12 11 24 0" stroke="' + INK + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M126 80 q6 -6 10 -2 M126 90 q8 -4 12 2" stroke="#7FC8E8" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M54 158 q-6 -42 46 -42 q52 0 46 42 q-4 22 -46 22 q-42 0 -46 -22 Z" fill="#8ED1F5" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M56 136 q-18 4 -16 20" stroke="' + INK + '" stroke-width="12" stroke-linecap="round" fill="none"/>' +
  '<path d="M56 136 q-18 4 -16 20" stroke="#FFE0BE" stroke-width="7" stroke-linecap="round" fill="none"/>' +
  '<circle cx="100" cy="160" r="4" fill="#6FB6DE"/>' +
  '<path d="M136 148 q16 -8 20 2 q4 10 -12 14 q-10 2 -14 -6" fill="#FFE0BE" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M162 132 q8 -6 12 0 M164 144 q8 -6 12 0" stroke="' + INK + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
  heart(44, 72, 9, '#F9A8C0') + sparkle(150, 62, 7, '#FFD24D');

ART.drink = () =>
  '<path d="M116 36 L104 112" stroke="#F2645A" stroke-width="10" stroke-linecap="round"/>' +
  '<path d="M116 36 L104 112" stroke="#FF9A8C" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>' +
  '<path d="M68 74 L76 148 q1 12 12 12 h24 q11 0 12 -12 L132 74 Z" fill="#EAF8FF" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M72 104 h56 l-6 44 q-1 8 -8 8 h-28 q-7 0 -8 -8 Z" fill="#6FCBF0"/>' +
  '<path d="M72 104 q14 11 28 0 q14 -11 28 0" fill="#9BDBF5"/>' +
  '<path d="M86 122 q6 6 12 0" stroke="#D6F2FF" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  drop(146, 66, 8, '#BFEFFF') + drop(54, 96, 7, '#BFEFFF') +
  sparkle(148, 116, 7, '#FFD24D');

ART.bite = () =>
  '<circle cx="92" cy="104" r="48" fill="#E7B374" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="74" cy="86" r="5.5" fill="#8A5A3B"/><circle cx="86" cy="124" r="5" fill="#8A5A3B"/>' +
  '<circle cx="62" cy="112" r="4.5" fill="#8A5A3B"/><circle cx="96" cy="80" r="4.5" fill="#8A5A3B"/>' +
  '<circle cx="134" cy="80" r="21" fill="' + TINT.yum + '" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M124 68 q6 4 4 10" stroke="#C9995F" stroke-width="3" fill="none"/>' +
  '<path d="M150 44 a16 16 0 0 1 14 18 l-14 2 Z" fill="#E7B374" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M146 118 q10 4 12 12" stroke="#C9995F" stroke-width="3.4" stroke-dasharray="4 5" fill="none" stroke-linecap="round"/>' +
  sparkle(48, 56, 8, '#FFD24D');

ART.milk = () =>
  '<path d="M72 66 L80 148 q1 11 11 11 h18 q10 0 11 -11 L128 66 Z" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M75 92 L82 146 q1 8 9 8 h18 q8 0 9 -8 L125 92 Z" fill="#F7FCFF"/>' +
  '<ellipse cx="100" cy="68" rx="27" ry="7" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M80 106 q20 9 40 0" stroke="#DCEFFA" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<path d="M78 78 q22 8 44 0" stroke="#EAF6FD" stroke-width="5" fill="none"/>' +
  drop(150, 84, 8, '#DFF3FD') + drop(52, 112, 6, '#DFF3FD') +
  sparkle(146, 126, 7, '#FFD24D') + heart(56, 62, 7, '#F9A8C0');

ART.apple = () =>
  '<path d="M100 64 C94 52 80 50 72 58 C58 70 54 92 64 114 C72 132 86 146 100 146 C114 146 128 132 136 114 C146 92 142 70 128 58 C120 50 106 52 100 64 Z" fill="#EF5350" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M100 64 C100 54 102 46 107 40" stroke="#8A5A3B" stroke-width="6" stroke-linecap="round"/>' +
  '<path d="M107 46 C116 32 132 32 139 40 C133 54 116 58 107 46 Z" fill="#5FB36F" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M78 84 C82 74 92 70 98 70" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".55"/>' +
  '<path d="M64 118 C66 128 72 136 80 140" stroke="#FFB3B0" stroke-width="5" stroke-linecap="round" opacity=".8"/>' +
  sparkle(48, 60, 8, '#FFD24D') + sparkle(152, 108, 6, '#FFD24D');

/* 🌡️ Feelings & Opposites ------------------------------------------- */
ART.hot = () =>
  '<path d="M128 100 q26 0 26 20 q0 20 -26 20" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>' +
  '<path d="M62 92 h70 l-7 50 q-1 11 -12 11 h-32 q-11 0 -12 -11 Z" fill="#F2645A" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M70 104 h54 l-4 32 q-1 6 -7 6 h-32 q-6 0 -7 -6 Z" fill="#FF8A7A" opacity=".7"/>' +
  '<path d="M82 78 q9 -13 0 -25 q-9 -12 0 -23" stroke="#FF8A3D" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M100 78 q9 -13 0 -25 q-9 -12 0 -23" stroke="#FFB020" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M118 78 q9 -13 0 -25 q-9 -12 0 -23" stroke="#FF8A3D" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>' +
  '<path d="M44 104 q-8 4 -8 12" stroke="#FF8A3D" stroke-width="4" fill="none" stroke-linecap="round"/>';

ART.cold = () =>
  '<path d="M70 84 L78 150 q1 11 11 11 h22 q10 0 11 -11 L130 84 Z" fill="#DFF3FD" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<rect x="76" y="104" width="24" height="24" rx="6" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4" transform="rotate(-12 88 116)"/>' +
  '<rect x="102" y="116" width="22" height="22" rx="6" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4" transform="rotate(10 113 127)"/>' +
  '<rect x="98" y="92" width="20" height="20" rx="5" fill="#EAF8FF" stroke="' + INK + '" stroke-width="4" transform="rotate(18 108 102)"/>' +
  '<path d="M100 60 v-22 M90 66 l-14 -16 M110 66 l14 -16 M86 50 l-6 -10 M114 50 l6 -10" stroke="#5FC3EC" stroke-width="4" stroke-linecap="round"/>' +
  '<path d="M56 92 q-6 6 -6 14 M144 92 q6 6 6 14" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round"/>';

ART.big = () =>
  '<circle cx="84" cy="96" r="52" fill="#F2645A" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M36 84 q48 -26 96 0" stroke="#FFF3DC" stroke-width="11" fill="none" stroke-linecap="round"/>' +
  '<path d="M64 62 q-8 8 -10 20" stroke="#FFB3B0" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>' +
  '<circle cx="162" cy="140" r="13" fill="#5FC3EC" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M34 168 h104 M34 168 l12 -7 M34 168 l12 7 M138 168 l-12 -7 M138 168 l-12 7" stroke="' + INK + '" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M150 34 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 Z" fill="#FFD24D"/>';

ART.small = () =>
  '<circle cx="68" cy="112" r="48" fill="#D8D3CA" stroke="#A79E92" stroke-width="4"/>' +
  '<circle cx="126" cy="116" r="40" fill="#FFFFFF" fill-opacity=".5" stroke="' + INK + '" stroke-width="7"/>' +
  '<path d="M155 145 l24 24" stroke="' + INK + '" stroke-width="10" stroke-linecap="round"/>' +
  '<circle cx="126" cy="116" r="14" fill="#FFD24D" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M111 88 q10 -8 20 -2" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>' +
  sparkle(48, 52, 8, '#5FC3EC') + sparkle(160, 74, 6, '#FFD24D');

ART.soft = () =>
  '<path d="M46 84 q-8 24 0 46 q26 10 54 10 q28 0 54 -10 q8 -22 0 -46 q-26 -10 -54 -10 q-28 0 -54 10 Z" fill="#F9C9DA" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<ellipse cx="100" cy="108" rx="28" ry="11" fill="#F2A9C2"/>' +
  '<path d="M100 70 v-16 M84 74 l-7 -14 M116 74 l7 -14" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
  '<path d="M100 46 l-7 8 h14 Z" fill="' + INK + '"/>' +
  '<path d="M100 80 l-8 9 h16 Z" fill="' + INK + '"/>' +
  '<path d="M132 58 q18 -20 32 -10 q-8 18 -28 22 q-8 2 -4 -12 Z" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  heart(52, 66, 9, '#F07A8A') + sparkle(152, 122, 7, '#FFD24D');

ART.hard = () =>
  '<path d="M50 150 l14 -42 l28 -16 l30 12 l16 36 l-6 20 h-76 Z" fill="#B9B3A8" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M70 128 l18 -12 M96 116 l20 8" stroke="#8F887C" stroke-width="4" stroke-linecap="round"/>' +
  '<path d="M104 70 l52 30" stroke="#B9805A" stroke-width="11" stroke-linecap="round"/>' +
  '<rect x="86" y="52" width="46" height="24" rx="6" fill="#A8B4BE" stroke="' + INK + '" stroke-width="5" transform="rotate(-30 109 64)"/>' +
  '<path d="M78 44 l-9 -9 M70 62 l-12 -2 M88 34 l-2 -12" stroke="#FF8A3D" stroke-width="4" stroke-linecap="round"/>' +
  '<path d="M40 170 h120" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>';

ART.wet = () =>
  '<path d="M26 62 h148" stroke="#B9805A" stroke-width="6" stroke-linecap="round"/>' +
  '<path d="M62 62 h76 v68 q0 8 -8 8 h-60 q-8 0 -8 -8 Z" fill="#8ED1F5" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M62 62 q38 20 76 0" fill="#B7E2F7" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M74 86 q26 8 52 0 M74 104 q26 8 52 0" stroke="#B7E2F7" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  drop(78, 156, 8, '#6FCBF0') + drop(104, 160, 7, '#6FCBF0') + drop(124, 152, 6, '#6FCBF0') +
  '<ellipse cx="100" cy="178" rx="56" ry="8" fill="#8ED1F5" stroke="' + INK + '" stroke-width="3.4"/>';

ART.dry = () =>
  '<path d="M26 62 h148" stroke="#B9805A" stroke-width="6" stroke-linecap="round"/>' +
  '<path d="M62 62 h76 v68 q0 8 -8 8 h-60 q-8 0 -8 -8 Z" fill="#FFE9C9" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M62 62 q38 20 76 0" fill="#FFF3DC" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M74 88 q26 8 52 0 M74 108 q26 8 52 0" stroke="#F6DDB4" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<circle cx="156" cy="140" r="18" fill="#FFD24D" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M156 112 v-8 M156 168 v8 M128 140 h-8 M184 140 h8 M136 120 l-6 -6 M176 120 l6 -6 M136 160 l-6 6 M176 160 l6 6" stroke="#FFB020" stroke-width="4" stroke-linecap="round"/>' +
  '<path d="M44 96 q-10 8 0 16 q10 8 0 16" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  sparkle(40, 54, 7, '#FFD24D');

ART.clean = () =>
  '<circle cx="96" cy="112" r="52" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="96" cy="112" r="37" fill="#F4FAFF" stroke="#CFE8F7" stroke-width="4"/>' +
  '<path d="M70 96 q22 -14 44 -2" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<circle cx="152" cy="66" r="13" fill="#DFF3FD" stroke="' + INK + '" stroke-width="3.4"/>' +
  '<circle cx="136" cy="46" r="8" fill="#EAF8FF" stroke="' + INK + '" stroke-width="3"/>' +
  '<circle cx="164" cy="92" r="7" fill="#EAF8FF" stroke="' + INK + '" stroke-width="3"/>' +
  '<path d="M146 58 q4 -4 8 -2" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>' +
  sparkle(46, 62, 9, '#FFD24D') + sparkle(120, 160, 7, '#FFD24D');

ART.messy = () =>
  '<path d="M38 168 h124" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
  '<rect x="46" y="122" width="38" height="38" rx="7" fill="#FFD24D" stroke="' + INK + '" stroke-width="4.5" transform="rotate(-12 65 141)"/>' +
  '<rect x="112" y="112" width="34" height="34" rx="7" fill="#7ED08A" stroke="' + INK + '" stroke-width="4.5" transform="rotate(16 129 129)"/>' +
  '<rect x="86" y="146" width="30" height="30" rx="6" fill="#F9A8C0" stroke="' + INK + '" stroke-width="4.5" transform="rotate(-4 101 161)"/>' +
  '<circle cx="152" cy="72" r="22" fill="#E8E2D6" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M142 62 l16 10 M144 80 l14 -8" stroke="#BDB5A6" stroke-width="3.4" stroke-linecap="round"/>' +
  '<path d="M56 74 q14 -12 26 0 q-14 12 -26 0 Z" fill="#C98B5E" opacity=".55"/>' +
  '<path d="M96 62 q10 -6 16 4" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  '<path d="M40 104 q10 6 12 16" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-dasharray="5 5"/>';

/* 🫶 Heart & Body ---------------------------------------------------- */
ART.happy = () =>
  face(100, 100, 52) +
  '<path d="M72 92 q11 -13 22 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M106 92 q11 -13 22 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M74 116 q26 28 52 0 Z" fill="#8C3B3B" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<ellipse cx="100" cy="132" rx="11" ry="6" fill="#F07A8A"/>' +
  heart(44, 52, 10, '#F2645A') + heart(160, 60, 8, '#F9A8C0') +
  sparkle(150, 148, 8, '#FFD24D') + sparkle(48, 152, 7, '#FFD24D');

ART.sad = () =>
  face(100, 98, 50) +
  '<path d="M70 78 l22 -12" stroke="' + INK + '" stroke-width="4.6" stroke-linecap="round"/>' +
  '<path d="M130 78 l-22 -12" stroke="' + INK + '" stroke-width="4.6" stroke-linecap="round"/>' +
  '<circle cx="80" cy="92" r="5.5" fill="' + INK + '"/><circle cx="120" cy="92" r="5.5" fill="' + INK + '"/>' +
  '<path d="M80 130 q20 -18 40 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  drop(136, 108, 11, '#6FCBF0') +
  '<path d="M60 124 q-4 6 0 10" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round"/>';

ART.sleepy = () =>
  face(96, 106, 46) +
  '<path d="M70 96 q11 10 22 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M100 96 q11 10 22 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<ellipse cx="96" cy="126" rx="13" ry="16" fill="#8C3B3B" stroke="' + INK + '" stroke-width="4"/>' +
  '<ellipse cx="96" cy="136" rx="7" ry="4" fill="#F07A8A"/>' +
  zzz(134, 52, 15, '#7A5FD0') +
  '<path d="M158 108 a16 16 0 1 0 0 32 a13 13 0 1 1 0 -32" fill="#FFE066" stroke="' + INK + '" stroke-width="3"/>';

ART.hug = () =>
  '<circle cx="66" cy="150" r="34" fill="#F9A8C0" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="134" cy="150" r="34" fill="#8ED1F5" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="78" cy="74" r="27" fill="#FFE0BE" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="124" cy="74" r="27" fill="#FFD3AE" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="70" cy="72" r="4" fill="' + INK + '"/><circle cx="86" cy="72" r="4" fill="' + INK + '"/>' +
  '<path d="M70 84 q8 7 16 0" stroke="' + INK + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
  '<circle cx="116" cy="72" r="4" fill="' + INK + '"/><circle cx="132" cy="72" r="4" fill="' + INK + '"/>' +
  '<path d="M116 84 q8 7 16 0" stroke="' + INK + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
  '<path d="M92 108 q20 -14 40 6" stroke="' + INK + '" stroke-width="12" stroke-linecap="round" fill="none"/>' +
  '<path d="M92 108 q20 -14 40 6" stroke="#FFE0BE" stroke-width="7" stroke-linecap="round" fill="none"/>' +
  heart(100, 44, 11, '#F2645A');

ART.smile = () =>
  face(100, 100, 52) +
  '<path d="M72 88 q12 -9 24 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M104 88 q12 -9 24 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M72 116 q28 26 56 0" stroke="' + INK + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<path d="M84 126 q16 8 32 0" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  sparkle(46, 58, 8, '#FFD24D') + sparkle(154, 60, 7, '#FFD24D');

ART.clap = () =>
  hand(70, 118, 1.15, 18) +
  hand(130, 118, 1.15, -18) +
  '<path d="M100 44 l-8 12 M100 44 l8 12 M100 44 v-14" stroke="#FF8A3D" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M58 62 q10 -10 20 -6" stroke="#FF8A3D" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
  '<path d="M122 56 q10 -4 20 6" stroke="#FF8A3D" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
  sparkle(150, 168, 8, '#FFD24D') + sparkle(46, 166, 7, '#FFD24D');

ART.washhands = () =>
  '<path d="M36 52 h40 q32 0 32 30 v12" fill="none" stroke="#A8B4BE" stroke-width="16" stroke-linecap="round"/>' +
  '<path d="M36 52 h40 q32 0 32 30 v12" fill="none" stroke="#C6D0D8" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M108 92 v26" stroke="#6FCBF0" stroke-width="11" stroke-linecap="round"/>' +
  drop(108, 132, 8, '#9BDBF5') +
  hand(86, 158, 1.05, 8) + hand(126, 158, 1.05, -8) +
  '<circle cx="62" cy="112" r="14" fill="#FFFFFF" fill-opacity=".7" stroke="' + INK + '" stroke-width="3.4"/>' +
  '<circle cx="52" cy="88" r="9" fill="#FFFFFF" fill-opacity=".7" stroke="' + INK + '" stroke-width="3"/>' +
  '<circle cx="146" cy="118" r="11" fill="#FFFFFF" fill-opacity=".7" stroke="' + INK + '" stroke-width="3"/>' +
  sparkle(152, 74, 7, '#5FC3EC');

ART.brushteeth = () =>
  '<path d="M80 104 q0 -38 20 -38 q20 0 20 38 q0 22 -6 32 q-3 7 -8 1 q-3 -14 -6 -14 q-3 0 -6 14 q-5 6 -8 -1 q-6 -10 -6 -32 Z" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M90 86 q10 -6 20 0" stroke="#DCEFFA" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M120 138 L156 74" stroke="#5FC3EC" stroke-width="13" stroke-linecap="round"/>' +
  '<path d="M120 138 L156 74" stroke="#8ED1F5" stroke-width="6" stroke-linecap="round"/>' +
  '<g transform="rotate(-30 146 88)"><rect x="132" y="66" width="30" height="16" rx="5" fill="#FFFFFF" stroke="' + INK + '" stroke-width="3.6"/>' +
  '<path d="M136 66 v-8 M143 66 v-8 M150 66 v-8 M157 66 v-8" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/></g>' +
  '<path d="M52 62 q10 -8 20 0 q-10 8 -20 0 Z" fill="#9BDBF5" stroke="#7FC8E8" stroke-width="3"/>' +
  sparkle(60, 118, 8, '#FFD24D') + sparkle(146, 158, 6, '#FFD24D');

ART.stretch = () =>
  '<circle cx="100" cy="66" r="24" fill="#FFE0BE" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="92" cy="64" r="3.6" fill="' + INK + '"/><circle cx="108" cy="64" r="3.6" fill="' + INK + '"/>' +
  '<path d="M92 76 q8 6 16 0" stroke="' + INK + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
  '<path d="M100 90 v14" stroke="#F9A8C0" stroke-width="20" stroke-linecap="round"/>' +
  '<path d="M84 112 h32 l8 44 h-48 Z" fill="#F9A8C0" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M86 100 q-30 -12 -38 -38" stroke="' + INK + '" stroke-width="15" stroke-linecap="round" fill="none"/>' +
  '<path d="M114 100 q30 -12 38 -38" stroke="' + INK + '" stroke-width="15" stroke-linecap="round" fill="none"/>' +
  '<path d="M86 100 q-30 -12 -38 -38" stroke="#FFE0BE" stroke-width="9" stroke-linecap="round" fill="none"/>' +
  '<path d="M114 100 q30 -12 38 -38" stroke="#FFE0BE" stroke-width="9" stroke-linecap="round" fill="none"/>' +
  '<path d="M76 148 v18 M124 148 v18" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/>' +
  '<circle cx="100" cy="50" r="0" fill="none"/>' +
  '<path d="M34 78 q-8 8 0 16 M166 78 q8 8 0 16" stroke="#FF8A3D" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  sparkle(50, 46, 7, '#FFD24D') + sparkle(152, 44, 8, '#FFD24D');

ART.jump = () =>
  '<ellipse cx="100" cy="180" rx="46" ry="8" fill="#C9D8C9"/>' +
  '<circle cx="100" cy="58" r="24" fill="#FFE0BE" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="92" cy="56" r="3.6" fill="' + INK + '"/><circle cx="108" cy="56" r="3.6" fill="' + INK + '"/>' +
  '<path d="M90 68 q10 9 20 0" stroke="' + INK + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
  '<path d="M84 104 h32 l8 38 h-48 Z" fill="#7ED08A" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M86 92 q-30 -10 -40 -34" stroke="' + INK + '" stroke-width="15" stroke-linecap="round" fill="none"/>' +
  '<path d="M114 92 q30 -10 40 -34" stroke="' + INK + '" stroke-width="15" stroke-linecap="round" fill="none"/>' +
  '<path d="M86 92 q-30 -10 -40 -34" stroke="#FFE0BE" stroke-width="9" stroke-linecap="round" fill="none"/>' +
  '<path d="M114 92 q30 -10 40 -34" stroke="#FFE0BE" stroke-width="9" stroke-linecap="round" fill="none"/>' +
  '<path d="M86 144 q-12 16 -4 26 M114 144 q12 16 4 26" stroke="' + INK + '" stroke-width="9" stroke-linecap="round" fill="none"/>' +
  '<path d="M46 158 q10 6 12 16 M154 158 q-10 6 -12 16" stroke="#3FA35C" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  sparkle(48, 60, 7, '#FFD24D') + sparkle(154, 74, 7, '#FFD24D');

/* 🏡 Around Me -------------------------------------------------------- */
ART.open = () =>
  '<path d="M56 110 L26 84 l12 -12 L66 96 Z" fill="#FFC02E" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M144 110 L174 84 l-12 -12 L134 96 Z" fill="#FFC02E" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M90 104 l-8 -34 M100 100 v-38 M110 104 l8 -34" stroke="#FFE066" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M56 110 h88 v50 q0 8 -8 8 h-72 q-8 0 -8 -8 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M56 110 h88 v14 h-88 Z" fill="#F0A91D" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<circle cx="74" cy="146" r="6" fill="#F2645A"/>' +
  sparkle(40, 56, 8, '#FFD24D') + sparkle(164, 60, 6, '#FFD24D');

ART.close = () =>
  '<path d="M54 96 h92 v58 q0 8 -8 8 h-76 q-8 0 -8 -8 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<rect x="48" y="76" width="104" height="24" rx="6" fill="#FFC02E" stroke="' + INK + '" stroke-width="5"/>' +
  '<rect x="94" y="100" width="12" height="62" fill="#FFEFC9" stroke="#C9995F" stroke-width="2.6"/>' +
  '<rect x="88" y="106" width="24" height="16" rx="4" fill="#A8B4BE" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M166 74 q10 0 10 10" stroke="' + INK + '" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-dasharray="4 4"/>' +
  sparkle(160, 60, 7, '#FFD24D');

ART.push = () =>
  '<path d="M40 168 h120" stroke="' + INK + '" stroke-width="4.4" stroke-linecap="round"/>' +
  '<rect x="98" y="96" width="66" height="66" rx="8" fill="#FFD24D" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M112 118 l12 11 l-12 11 M134 118 l12 11 l-12 11" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
  hand(74, 132, 1.05, 84) +
  '<path d="M26 112 h22 M26 132 h16 M26 152 h20" stroke="#7A5FD0" stroke-width="4.4" stroke-linecap="round" opacity=".8"/>';

ART.pull = () =>
  '<path d="M40 168 h120" stroke="' + INK + '" stroke-width="4.4" stroke-linecap="round"/>' +
  '<rect x="92" y="100" width="62" height="56" rx="8" fill="#F2645A" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="106" cy="160" r="9" fill="#5A4B44" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="140" cy="160" r="9" fill="#5A4B44" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M92 118 L58 136" stroke="#B9805A" stroke-width="6" stroke-linecap="round"/>' +
  hand(48, 142, 1.0, -95) +
  '<path d="M30 96 h-8 M34 112 h-12 M30 128 h-8" stroke="#7A5FD0" stroke-width="4.4" stroke-linecap="round" opacity=".8"/>';

ART.in = () =>
  '<path d="M52 96 h96 v54 q0 8 -8 8 h-80 q-8 0 -8 -8 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M52 96 h96 v12 h-96 Z" fill="#C9995F" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M100 30 v34" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M100 72 l-10 -13 M100 72 l10 -13" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<circle cx="100" cy="112" r="17" fill="#5FC3EC" stroke="' + INK + '" stroke-width="4.4"/>' +
  '<path d="M52 96 h96 v12 h-96 Z" fill="#C9995F" opacity=".35"/>' +
  '<path d="M40 132 h-12 M40 150 h-16 M40 168 h-12" stroke="#7A5FD0" stroke-width="4" stroke-linecap="round" opacity=".6"/>';

ART.out = () =>
  '<path d="M52 116 h96 v44 q0 8 -8 8 h-80 q-8 0 -8 -8 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M52 116 h96 v12 h-96 Z" fill="#C9995F" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="100" cy="64" r="18" fill="#5FC3EC" stroke="' + INK + '" stroke-width="4.4"/>' +
  '<path d="M100 116 L100 88" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 6"/>' +
  '<path d="M100 34 v-8 M78 46 l-6 -6 M122 46 l6 -6" stroke="#7A5FD0" stroke-width="4" stroke-linecap="round"/>' +
  '<path d="M164 132 h-12 M164 150 h-16 M164 168 h-12" stroke="#7A5FD0" stroke-width="4" stroke-linecap="round" opacity=".6"/>';

ART.up = () =>
  '<ellipse cx="78" cy="80" rx="30" ry="36" fill="#F2645A" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M68 66 q10 -10 20 -4" stroke="#FFB3B0" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<path d="M78 116 l-5 10 h10 Z" fill="#F2645A" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
  '<path d="M78 126 q-16 18 6 34 q16 12 4 26" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M148 168 v-96" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M148 64 l-12 18 M148 64 l12 18" stroke="' + INK + '" stroke-width="8" fill="none" stroke-linecap="round"/>' +
  '<path d="M162 140 q10 -6 14 2 M162 124 q10 -6 14 2" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  sparkle(40, 48, 7, '#FFD24D');

ART.down = () =>
  '<circle cx="86" cy="86" r="30" fill="#5FC3EC" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M76 70 q10 -8 18 -3" stroke="#BFEFFF" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<path d="M64 58 q-8 8 -6 16 M104 54 q8 8 6 16 M58 108 q-10 8 -8 18" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  '<path d="M86 124 v14 M86 124 v14" stroke="#7FC8E8" stroke-width="4" stroke-dasharray="4 6" stroke-linecap="round"/>' +
  '<ellipse cx="86" cy="168" rx="30" ry="7" fill="#B9E4F7" opacity=".8"/>' +
  '<path d="M156 36 v100" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M156 148 l-12 -18 M156 148 l12 -18" stroke="' + INK + '" stroke-width="8" fill="none" stroke-linecap="round"/>' +
  '<path d="M28 172 h140" stroke="#3FA35C" stroke-width="5" stroke-linecap="round"/>';

ART.here = () =>
  '<circle cx="100" cy="126" r="30" fill="none" stroke="' + INK + '" stroke-width="5" stroke-dasharray="9 9"/>' +
  '<circle cx="100" cy="126" r="11" fill="#F2645A" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M100 40 v48" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/>' +
  '<path d="M80 74 l20 24 l20 -24" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M46 126 q-10 0 -10 10 M154 126 q10 0 10 10" stroke="#7A5FD0" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  sparkle(48, 82, 7, '#FFD24D') + sparkle(152, 82, 6, '#FFD24D');

ART.look = () =>
  '<ellipse cx="70" cy="106" rx="26" ry="19" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5"/>' +
  '<ellipse cx="126" cy="106" rx="26" ry="19" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="78" cy="106" r="9" fill="' + INK + '"/><circle cx="134" cy="106" r="9" fill="' + INK + '"/>' +
  '<circle cx="81" cy="102" r="3" fill="#FFFFFF"/><circle cx="137" cy="102" r="3" fill="#FFFFFF"/>' +
  '<path d="M48 84 q22 -14 44 -2 M104 82 q22 -12 44 2" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M98 136 q4 8 14 8 M126 136 q-4 8 -14 8" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  '<path d="M156 96 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="2.6"/>' +
  '<path d="M150 78 q10 -8 4 -18" stroke="#7A5FD0" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-dasharray="4 5"/>';

/* 🌦️ Sky & Nature ---------------------------------------------------- */
ART.sunny = () =>
  '<g stroke="#FFB020" stroke-width="6" stroke-linecap="round">' +
  '<path d="M100 34 v-0 M100 166 v0 M34 100 h0 M166 100 h0"/>' +
  '<path d="M100 26 v14 M100 160 v14 M26 100 h14 M160 100 h14"/>' +
  '<path d="M48 48 l10 10 M152 48 l-10 10 M48 152 l10 -10 M152 152 l-10 -10"/>' +
  '</g>' +
  '<circle cx="100" cy="100" r="44" fill="#FFD24D" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="86" cy="94" r="5" fill="' + INK + '"/><circle cx="114" cy="94" r="5" fill="' + INK + '"/>' +
  '<path d="M84 110 q16 14 32 0" stroke="' + INK + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
  sparkle(150, 132, 7, '#FF8A3D');

ART.rainy = () =>
  '<path d="M60 106 C44 106 34 96 34 84 C34 72 44 64 56 64 C58 44 76 32 96 32 C116 32 132 44 136 62 C152 60 166 72 166 86 C166 98 156 106 142 106 Z" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  drop(70, 132, 9, '#6FCBF0') + drop(100, 140, 10, '#6FCBF0') + drop(130, 130, 8, '#6FCBF0') +
  '<ellipse cx="100" cy="172" rx="52" ry="9" fill="#8ED1F5" stroke="' + INK + '" stroke-width="3.4"/>' +
  '<path d="M44 154 q10 6 10 14" stroke="#7FC8E8" stroke-width="3.4" fill="none" stroke-linecap="round"/>';

ART.windy = () =>
  '<path d="M30 78 q34 -26 62 -2 q28 24 60 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M26 106 q30 -22 56 -2 q26 20 54 2 q10 -6 8 -16" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M40 136 q28 -18 50 -2 q22 16 46 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M150 60 q14 -14 24 -4 q-6 14 -20 16 Z" fill="#7ED08A" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
  '<path d="M96 148 q12 -12 22 -4 q-6 12 -18 14 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
  '<path d="M52 44 q10 -12 20 -4 q-6 12 -16 12 Z" fill="#F9A8C0" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';

ART.cloud = () =>
  '<path d="M60 122 C42 122 30 110 30 96 C30 82 42 72 56 72 C58 50 78 36 100 36 C122 36 140 50 144 70 C162 68 176 82 176 96 C176 110 164 122 148 122 Z" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M56 96 q18 -12 34 -2" stroke="#DCEFFA" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<path d="M118 100 q16 -10 30 -2" stroke="#DCEFFA" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<path d="M50 148 q10 -10 22 -6" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  sparkle(46, 60, 7, '#FFD24D') + sparkle(158, 142, 6, '#FFD24D');

ART.moon = () =>
  '<path d="M100 40 C64 40 36 68 36 100 C36 132 64 160 100 160 C118 160 134 152 144 140 C112 136 88 118 88 100 C88 82 112 64 144 60 C134 48 118 40 100 40 Z" fill="#FFE066" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M74 74 q10 -10 22 -6" stroke="#FFF3B0" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>' +
  '<path d="M72 112 q8 8 18 6" stroke="#F0C93C" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M58 92 q6 6 12 2" stroke="#F0C93C" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M150 44 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="2.6"/>' +
  '<path d="M166 112 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="2.4"/>' +
  '<circle cx="140" cy="150" r="4" fill="#FFD24D"/>';

ART.star = () =>
  '<path d="M100 42 L115 83 L159 85 L125 112 L136 154 L100 130 L64 154 L75 112 L41 85 L85 83 Z" fill="#FFD24D" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<circle cx="88" cy="98" r="4.4" fill="' + INK + '"/><circle cx="112" cy="98" r="4.4" fill="' + INK + '"/>' +
  '<path d="M90 110 q10 9 20 0" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  sparkle(40, 44, 8, '#FFB020') + sparkle(164, 60, 6, '#FFB020') + sparkle(160, 148, 7, '#FFB020');

ART.flower = () =>
  '<path d="M100 104 v62" stroke="#3FA35C" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M100 132 q-24 -4 -30 12 q20 8 30 -4 Z" fill="#7ED08A" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M100 150 q24 -4 30 12 q-20 8 -30 -4 Z" fill="#7ED08A" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<circle cx="100" cy="52" r="16" fill="#F9A8C0" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="100" cy="92" r="16" fill="#F9A8C0" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="80" cy="72" r="16" fill="#F9A8C0" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="120" cy="72" r="16" fill="#F9A8C0" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="70" cy="94" r="14" fill="#F9A8C0" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="130" cy="94" r="14" fill="#F9A8C0" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="100" cy="72" r="15" fill="#FFD24D" stroke="' + INK + '" stroke-width="4"/>' +
  '<path d="M32 172 q68 -14 136 0" stroke="#3FA35C" stroke-width="5" fill="none" stroke-linecap="round"/>';

ART.tree = () =>
  '<path d="M92 168 v-48 h16 v48 Z" fill="#B9805A" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M100 122 l-14 -12 M100 134 l14 -12" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
  '<path d="M100 34 C138 34 164 60 160 92 C157 118 132 132 100 132 C68 132 43 118 40 92 C36 60 62 34 100 34 Z" fill="#7ED08A" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<circle cx="76" cy="76" r="9" fill="#5FB36F"/><circle cx="112" cy="62" r="7" fill="#5FB36F"/>' +
  '<circle cx="128" cy="96" r="8" fill="#5FB36F"/><circle cx="92" cy="104" r="7" fill="#5FB36F"/>' +
  '<path d="M28 172 h144" stroke="#3FA35C" stroke-width="5" stroke-linecap="round"/>';

ART.water = () =>
  '<path d="M100 34 C100 34 152 102 152 138 C152 166 129 180 100 180 C71 180 48 166 48 138 C48 102 100 34 100 34 Z" fill="#6FCBF0" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M78 122 q14 10 0 20 q-14 10 0 20" stroke="#D6F2FF" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M104 96 q10 -8 20 0" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>' +
  '<ellipse cx="100" cy="176" rx="62" ry="8" fill="#8ED1F5" stroke="' + INK + '" stroke-width="3"/>' +
  sparkle(158, 74, 7, '#FFFFFF');

ART.splash = () =>
  '<ellipse cx="100" cy="164" rx="60" ry="12" fill="#8ED1F5" stroke="' + INK + '" stroke-width="3.4"/>' +
  '<path d="M62 152 q0 -30 14 -30 q6 0 8 16 q2 -40 16 -40 q14 0 16 40 q2 -16 8 -16 q14 0 14 30 Z" fill="#6FCBF0" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  drop(48, 96, 9, '#6FCBF0') + drop(150, 90, 10, '#6FCBF0') + drop(100, 60, 9, '#6FCBF0') +
  drop(72, 112, 6, '#9BDBF5') + drop(130, 116, 6, '#9BDBF5');

/* 🐾 Little Friends --------------------------------------------------- */
ART.puppy = () =>
  '<ellipse cx="56" cy="106" rx="15" ry="30" fill="#B9805A" stroke="' + INK + '" stroke-width="5" transform="rotate(14 56 106)"/>' +
  '<ellipse cx="144" cy="106" rx="15" ry="30" fill="#B9805A" stroke="' + INK + '" stroke-width="5" transform="rotate(-14 144 106)"/>' +
  '<circle cx="100" cy="98" r="46" fill="#E7B374" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M100 54 a46 46 0 0 1 34 16 q-18 8 -34 -2 q-16 10 -34 2 a46 46 0 0 1 34 -16" fill="#C9995F" opacity=".55"/>' +
  '<circle cx="82" cy="92" r="5.4" fill="' + INK + '"/><circle cx="118" cy="92" r="5.4" fill="' + INK + '"/>' +
  '<ellipse cx="100" cy="116" rx="24" ry="17" fill="#F8E3C8" stroke="' + INK + '" stroke-width="3.6"/>' +
  '<ellipse cx="100" cy="108" rx="9" ry="6.5" fill="' + INK + '"/>' +
  '<path d="M100 114 v6 M100 120 q-8 8 -14 0 M100 120 q8 8 14 0" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M94 128 q6 16 12 0 Z" fill="#F07A8A" stroke="' + INK + '" stroke-width="3"/>';

ART.kitty = () =>
  '<path d="M62 70 l4 -30 l26 16 Z" fill="#F8E3C8" stroke="' + INK + '" stroke-width="4.6" stroke-linejoin="round"/>' +
  '<path d="M138 70 l-4 -30 l-26 16 Z" fill="#F8E3C8" stroke="' + INK + '" stroke-width="4.6" stroke-linejoin="round"/>' +
  '<path d="M66 56 l2 -12 l12 8 Z" fill="#F9A8C0"/><path d="M134 56 l-2 -12 l-12 8 Z" fill="#F9A8C0"/>' +
  '<circle cx="100" cy="102" r="46" fill="#F8E3C8" stroke="' + INK + '" stroke-width="5"/>' +
  '<ellipse cx="80" cy="96" rx="7" ry="9" fill="#7ED08A"/><ellipse cx="120" cy="96" rx="7" ry="9" fill="#7ED08A"/>' +
  '<ellipse cx="80" cy="96" rx="2.6" ry="8" fill="' + INK + '"/><ellipse cx="120" cy="96" rx="2.6" ry="8" fill="' + INK + '"/>' +
  '<path d="M94 116 l6 6 l6 -6 Z" fill="#F07A8A" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
  '<path d="M100 124 q-8 8 -14 2 M100 124 q8 8 14 2" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M56 106 h-18 M56 118 h-20 M144 106 h18 M144 118 h20" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>';

ART.duck = () =>
  '<ellipse cx="96" cy="124" rx="50" ry="34" fill="#FFD24D" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="128" cy="82" r="27" fill="#FFD24D" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M152 76 q20 2 20 12 q0 10 -20 10 Z" fill="#FFA24D" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<circle cx="136" cy="74" r="4.4" fill="' + INK + '"/>' +
  '<path d="M64 118 q24 -14 40 6 q-20 14 -40 -6 Z" fill="#FFC02E" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M60 96 q10 -10 22 -6" stroke="#FFE9A8" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<path d="M44 158 q56 12 112 0" stroke="#7FC8E8" stroke-width="5" fill="none" stroke-linecap="round"/>';

ART.bird = () =>
  '<path d="M28 152 h144" stroke="#B9805A" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M70 152 v-10 M118 152 v-10" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
  '<ellipse cx="96" cy="116" rx="32" ry="26" fill="#5FC3EC" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="122" cy="92" r="20" fill="#5FC3EC" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M140 92 l18 6 l-18 8 Z" fill="#FFA24D" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
  '<circle cx="126" cy="86" r="4" fill="' + INK + '"/>' +
  '<path d="M86 112 q16 -10 26 4 q-16 10 -26 -4 Z" fill="#2E9BD1" stroke="' + INK + '" stroke-width="3.4"/>' +
  '<path d="M66 118 l-24 -12 l4 24 Z" fill="#2E9BD1" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M156 56 l0 12 a6 6 0 1 0 8 4 l0 -16 h10 v-8 h-18 Z" fill="#7A5FD0" opacity=".8"/>' +
  '<path d="M40 76 l0 10 a5 5 0 1 0 7 3 l0 -13 h8 v-7 h-15 Z" fill="#7A5FD0" opacity=".6"/>';

ART.frog = () =>
  '<ellipse cx="100" cy="164" rx="58" ry="12" fill="#5FB36F" opacity=".6"/>' +
  '<path d="M100 80 C138 80 156 104 154 128 C152 150 130 160 100 160 C70 160 48 150 46 128 C44 104 62 80 100 80 Z" fill="#7ED08A" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="72" cy="72" r="19" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4.6"/>' +
  '<circle cx="128" cy="72" r="19" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4.6"/>' +
  '<circle cx="74" cy="74" r="8" fill="' + INK + '"/><circle cx="126" cy="74" r="8" fill="' + INK + '"/>' +
  '<path d="M74 122 q26 20 52 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<circle cx="62" cy="112" r="3" fill="#5FB36F"/><circle cx="138" cy="112" r="3" fill="#5FB36F"/>' +
  '<ellipse cx="58" cy="152" rx="16" ry="10" fill="#6DC97F" stroke="' + INK + '" stroke-width="4"/>' +
  '<ellipse cx="142" cy="152" rx="16" ry="10" fill="#6DC97F" stroke="' + INK + '" stroke-width="4"/>';

ART.sleep = () =>
  '<ellipse cx="104" cy="126" rx="56" ry="36" fill="#D8D3CA" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="62" cy="106" r="26" fill="#E4DFD6" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M42 90 l-2 -20 l16 10 Z" fill="#E4DFD6" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M80 88 l4 -20 l-16 10 Z" fill="#E4DFD6" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M50 106 q8 8 16 0 M66 106 q8 8 16 0" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  '<path d="M58 118 q8 6 16 0" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
  '<path d="M140 152 q26 -8 28 -28 q2 -14 -12 -12" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M146 128 q10 -6 18 2" stroke="#BDB5A6" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  zzz(128, 52, 15, '#7A5FD0') +
  '<path d="M40 174 h124" stroke="#BDB5A6" stroke-width="5" stroke-linecap="round"/>';

ART.run = () =>
  '<ellipse cx="96" cy="128" rx="42" ry="26" fill="#E7B374" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="146" cy="100" r="24" fill="#E7B374" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M130 80 q-4 -18 10 -18 q12 0 10 18 Z" fill="#B9805A" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<circle cx="152" cy="94" r="4.4" fill="' + INK + '"/>' +
  '<ellipse cx="168" cy="110" rx="12" ry="9" fill="#F8E3C8" stroke="' + INK + '" stroke-width="3.4"/>' +
  '<ellipse cx="170" cy="106" rx="5" ry="4" fill="' + INK + '"/>' +
  '<path d="M64 118 q-16 -12 -26 -4" stroke="' + INK + '" stroke-width="8" stroke-linecap="round" fill="none"/>' +
  '<path d="M76 150 l-10 20 M96 152 l-6 18 M116 150 l10 20 M128 148 l16 18" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M28 108 h22 M22 124 h18 M32 140 h16" stroke="#9BDBF5" stroke-width="4.4" stroke-linecap="round"/>' +
  '<ellipse cx="42" cy="168" rx="14" ry="6" fill="#D8D3CA" opacity=".8"/>';

ART.fly = () =>
  '<path d="M94 106 C70 96 40 72 22 42 C52 44 80 62 96 84 Z" fill="#8ED1F5" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M106 104 C132 92 160 66 176 36 C148 40 122 58 104 82 Z" fill="#8ED1F5" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M40 56 l-10 -6 M150 52 l10 -8" stroke="' + INK + '" stroke-width="3" opacity=".4" stroke-linecap="round"/>' +
  '<ellipse cx="100" cy="112" rx="19" ry="27" fill="#5FC3EC" stroke="' + INK + '" stroke-width="5"/>' +
  '<circle cx="100" cy="82" r="16" fill="#5FC3EC" stroke="' + INK + '" stroke-width="4.6"/>' +
  '<path d="M114 82 l16 5 l-16 6 Z" fill="#FFA24D" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
  '<circle cx="104" cy="78" r="3.4" fill="' + INK + '"/>' +
  '<path d="M88 138 l12 13 l12 -13" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M28 128 q14 -8 24 0" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  '<path d="M150 146 q14 -8 24 0" stroke="#7FC8E8" stroke-width="4" fill="none" stroke-linecap="round"/>';

ART.peekaboo = () =>
  face(96, 94, 46) +
  '<ellipse cx="120" cy="84" rx="15" ry="17" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4"/>' +
  '<circle cx="123" cy="86" r="7.5" fill="' + INK + '"/>' +
  '<circle cx="126" cy="82" r="2.6" fill="#FFFFFF"/>' +
  '<path d="M84 116 q14 16 30 2" stroke="' + INK + '" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
  '<g transform="rotate(-16 56 92)">' +
    '<rect x="22" y="58" width="66" height="70" rx="22" fill="#FFE0BE" stroke="' + INK + '" stroke-width="4.6"/>' +
    '<path d="M34 74 v34 M50 70 v42 M66 76 v32" stroke="' + INK + '" stroke-width="3" opacity=".35" stroke-linecap="round"/>' +
  '</g>' +
  '<g transform="rotate(20 148 132)">' +
    '<rect x="122" y="112" width="48" height="52" rx="18" fill="#FFD3AE" stroke="' + INK + '" stroke-width="4.4"/>' +
    '<path d="M132 126 v26 M146 124 v28" stroke="' + INK + '" stroke-width="3" opacity=".35" stroke-linecap="round"/>' +
  '</g>' +
  sparkle(60, 44, 8, '#FFD24D') + sparkle(166, 74, 7, '#FFD24D');

ART.goodjob = () =>
  '<path d="M74 112 l-22 46 l18 -4 l10 16 l18 -34 Z" fill="#5FC3EC" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M120 112 l22 46 l-18 -4 l-10 16 l-18 -34 Z" fill="#F2645A" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
  '<circle cx="92" cy="92" r="40" fill="#FFD24D" stroke="' + INK + '" stroke-width="5"/>' +
  '<path d="M92 64 L100 86 L124 87 L105 103 L112 126 L92 112 L72 126 L79 103 L60 87 L84 86 Z" fill="#FFF3DC" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
  '<g transform="translate(158 122)">' +
    '<rect x="-19" y="-24" width="38" height="48" rx="14" fill="#FFE0BE" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="-15" y="-62" width="19" height="42" rx="9.5" fill="#FFE0BE" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M-13 -14 h26 M-13 -1 h26" stroke="' + INK + '" stroke-width="3" opacity=".35" stroke-linecap="round"/>' +
  '</g>' +
  '<path d="M186 62 q8 -8 14 -2" stroke="#3FA35C" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  sparkle(36, 46, 7, '#F2645A') + sparkle(66, 40, 6, '#5FC3EC') + sparkle(34, 146, 6, '#7ED08A') + sparkle(140, 60, 5, '#FFD24D');

/* ---------------------------------------------------------------- cards */
const CATS = [
  { id: 'yum',  emoji: '🍎', name: 'Yummy & Fresh',       tint: TINT.yum,  color: '#F08A3C' },
  { id: 'opp',  emoji: '🌡️', name: 'Feelings & Opposites', tint: TINT.opp,  color: '#3F8FC9' },
  { id: 'body', emoji: '🫶', name: 'Heart & Body',         tint: TINT.body, color: '#E0618F' },
  { id: 'home', emoji: '🏡', name: 'Around Me',            tint: TINT.home, color: '#3FA35C' },
  { id: 'sky',  emoji: '🌦️', name: 'Sky & Nature',        tint: TINT.sky,  color: '#D9A21B' },
  { id: 'fri',  emoji: '🐾', name: 'Little Friends',       tint: TINT.fri,  color: '#7A5FD0' }
];

const RAW = [
  /* 🍎 Yummy & Fresh */
  { id: 'fresh',  cat: 'yum', w: 'fresh',      line: 'fresh apple!',       say: 'fresh. ... fresh apple!' },
  { id: 'sweet',  cat: 'yum', w: 'sweet',      line: 'sweet strawberry!',  say: 'sweet. ... sweet strawberry!' },
  { id: 'sour',   cat: 'yum', w: 'sour',       line: 'sour lemon!',        say: 'sour. ... sour lemon!' },
  { id: 'yummy',  cat: 'yum', w: 'yummy',      line: 'yummy, yummy!',      say: 'yummy. ... yummy, yummy!' },
  { id: 'hungry', cat: 'yum', w: 'hungry',     line: "I'm hungry!",        say: "hungry. ... I'm hungry!" },
  { id: 'full',   cat: 'yum', w: 'full',       line: 'my tummy is full!',  say: 'full. ... my tummy is full!' },
  { id: 'drink',  cat: 'yum', w: 'drink',      line: 'drink some water!',  say: 'drink. ... drink some water!' },
  { id: 'bite',   cat: 'yum', w: 'bite',       line: 'one big bite!',      say: 'bite. ... one big bite!' },
  { id: 'milk',   cat: 'yum', w: 'milk',       line: 'warm milk!',         say: 'milk. ... warm milk!' },
  { id: 'apple',  cat: 'yum', w: 'apple',      line: 'a red apple!',       say: 'apple. ... a red apple!' },

  /* 🌡️ Feelings & Opposites */
  { id: 'hot',    cat: 'opp', w: 'hot',        line: 'hot soup!',          say: 'hot. ... hot soup!' },
  { id: 'cold',   cat: 'opp', w: 'cold',       line: 'cold ice!',          say: 'cold. ... cold ice!' },
  { id: 'big',    cat: 'opp', w: 'big',        line: 'a big ball!',        say: 'big. ... a big ball!' },
  { id: 'small',  cat: 'opp', w: 'small',      line: 'a tiny little ball!', say: 'small. ... a tiny little ball!' },
  { id: 'soft',   cat: 'opp', w: 'soft',       line: 'soft pillow!',       say: 'soft. ... soft pillow!' },
  { id: 'hard',   cat: 'opp', w: 'hard',       line: 'hard rock!',         say: 'hard. ... hard rock!' },
  { id: 'wet',    cat: 'opp', w: 'wet',        line: 'wet towel!',         say: 'wet. ... wet towel!' },
  { id: 'dry',    cat: 'opp', w: 'dry',        line: 'nice and dry!',      say: 'dry. ... nice and dry!' },
  { id: 'clean',  cat: 'opp', w: 'clean',      line: 'all clean!',         say: 'clean. ... all clean!' },
  { id: 'messy',  cat: 'opp', w: 'messy',      line: 'so messy!',          say: 'messy. ... so messy!' },

  /* 🫶 Heart & Body */
  { id: 'happy',  cat: 'body', w: 'happy',      line: "I'm happy!",        say: "happy. ... I'm happy!" },
  { id: 'sad',    cat: 'body', w: 'sad',        line: "I'm sad.",          say: "sad. ... I'm sad." },
  { id: 'sleepy', cat: 'body', w: 'sleepy',     line: 'so sleepy.',        say: 'sleepy. ... so sleepy.' },
  { id: 'hug',    cat: 'body', w: 'hug',        line: 'big hug!',          say: 'hug. ... big hug!' },
  { id: 'smile',  cat: 'body', w: 'smile',      line: 'smile at me!',      say: 'smile. ... smile at me!' },
  { id: 'clap',   cat: 'body', w: 'clap',       line: 'clap your hands!',  say: 'clap. ... clap your hands!' },
  { id: 'washhands', cat: 'body', w: 'wash hands', line: 'wash your hands!', say: 'wash hands. ... wash your hands!' },
  { id: 'brushteeth', cat: 'body', w: 'brush teeth', line: 'brush, brush, brush!', say: 'brush teeth. ... brush, brush, brush!' },
  { id: 'stretch', cat: 'body', w: 'stretch',   line: 'stretch up high!',  say: 'stretch. ... stretch up high!' },
  { id: 'jump',   cat: 'body', w: 'jump',       line: 'jump, jump!',       say: 'jump. ... jump, jump!' },

  /* 🏡 Around Me */
  { id: 'open',   cat: 'home', w: 'open',   line: 'open the box!',    say: 'open. ... open the box!' },
  { id: 'close',  cat: 'home', w: 'close',  line: 'close the box!',   say: 'close. ... close the box!' },
  { id: 'push',   cat: 'home', w: 'push',   line: 'push it!',         say: 'push. ... push it!' },
  { id: 'pull',   cat: 'home', w: 'pull',   line: 'pull it!',         say: 'pull. ... pull it!' },
  { id: 'in',     cat: 'home', w: 'in',     line: 'put it in!',       say: 'in. ... put it in!' },
  { id: 'out',    cat: 'home', w: 'out',    line: 'take it out!',     say: 'out. ... take it out!' },
  { id: 'up',     cat: 'home', w: 'up',     line: 'up, up, up!',      say: 'up. ... up, up, up!' },
  { id: 'down',   cat: 'home', w: 'down',   line: 'down we go!',      say: 'down. ... down we go!' },
  { id: 'here',   cat: 'home', w: 'here',   line: 'here it is!',      say: 'here. ... here it is!' },
  { id: 'look',   cat: 'home', w: 'look',   line: 'look at me!',      say: 'look. ... look at me!' },

  /* 🌦️ Sky & Nature */
  { id: 'sunny',  cat: 'sky', w: 'sunny',  line: 'sunny day!',        say: 'sunny. ... sunny day!' },
  { id: 'rainy',  cat: 'sky', w: 'rainy',  line: 'rainy day!',        say: 'rainy. ... rainy day!' },
  { id: 'windy',  cat: 'sky', w: 'windy',  line: 'windy day!',        say: 'windy. ... windy day!' },
  { id: 'cloud',  cat: 'sky', w: 'cloud',  line: 'a fluffy cloud!',   say: 'cloud. ... a fluffy cloud!' },
  { id: 'moon',   cat: 'sky', w: 'moon',   line: 'the moon is up!',   say: 'moon. ... the moon is up!' },
  { id: 'star',   cat: 'sky', w: 'star',   line: 'a twinkly star!',   say: 'star. ... a twinkly star!' },
  { id: 'flower', cat: 'sky', w: 'flower', line: 'a pretty flower!',   say: 'flower. ... a pretty flower!' },
  { id: 'tree',   cat: 'sky', w: 'tree',   line: 'a big tree!',       say: 'tree. ... a big tree!' },
  { id: 'water',  cat: 'sky', w: 'water',  line: 'cool water!',       say: 'water. ... cool water!' },
  { id: 'splash', cat: 'sky', w: 'splash', line: 'splash, splash!',   say: 'splash. ... splash, splash!' },

  /* 🐾 Little Friends */
  { id: 'puppy',    cat: 'fri', w: 'puppy',    line: 'a little puppy!',  say: 'puppy. ... a little puppy!' },
  { id: 'kitty',    cat: 'fri', w: 'kitty',    line: 'a soft kitty!',    say: 'kitty. ... a soft kitty!' },
  { id: 'duck',     cat: 'fri', w: 'duck',     line: 'a yellow duck!',   say: 'duck. ... a yellow duck!' },
  { id: 'bird',     cat: 'fri', w: 'bird',     line: 'a little bird!',   say: 'bird. ... a little bird!' },
  { id: 'frog',     cat: 'fri', w: 'frog',     line: 'a green frog!',    say: 'frog. ... a green frog!' },
  { id: 'sleep',    cat: 'fri', w: 'sleep',    line: 'time to sleep.',   say: 'sleep. ... time to sleep.' },
  { id: 'run',      cat: 'fri', w: 'run',      line: 'run, run, run!',   say: 'run. ... run, run, run!' },
  { id: 'fly',      cat: 'fri', w: 'fly',      line: 'fly up high!',     say: 'fly. ... fly up high!' },
  { id: 'peekaboo', cat: 'fri', w: 'peekaboo', line: 'I see you!',       say: 'peekaboo! ... I see you!' },
  { id: 'goodjob',  cat: 'fri', w: 'good job', line: 'good job!',        say: 'good job. ... good job!' }
];

const CARDS = RAW.map(function (c) {
  return {
    id: c.id, cat: c.cat, w: c.w, line: c.line, say: c.say,
    svg: S(TINT[c.cat], (ART[c.id] || function () { return ''; })())
  };
});
