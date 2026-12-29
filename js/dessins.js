/* Dessins des pochettes d'allumettes : formes à plat, comme une étiquette imprimée. Couleurs lues dans le CSS (--c, --p, --n). */
(function () {
  'use strict';
  const FLAMME = 'M50 4C61 28 86 43 86 70a36 36 0 0 1-72 0C14 51 28 45 33 27c8 7 12 14 12 23C54 38 55 20 50 4Z';
  const rayons = function (cx, cy, r1, r2, n, deb, fin) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (deb + (fin - deb) * i / (n - 1)) * Math.PI / 180, b = i % 2 ? r2 * .84 : r2;
      d += 'M' + (cx + r1 * Math.cos(a)).toFixed(1) + ' ' + (cy + r1 * Math.sin(a)).toFixed(1) + 'L' + (cx + b * Math.cos(a)).toFixed(1) + ' ' + (cy + b * Math.sin(a)).toFixed(1);
    }
    return d;
  };
  const svg = function (vb, s, c) { return '<svg viewBox="' + vb + '" aria-hidden="true"' + (c ? ' class="' + c + '"' : '') + '>' + s + '</svg>'; };

  const motifs = {
    /* Étincelle : une allumette qui vient de prendre */
    1: '<path d="' + rayons(100, 82, 34, 78, 25, 0, 360) + '" stroke="var(--p)" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M100 92V196" stroke="var(--p)" stroke-width="13"/><path d="M100 92V196" stroke="var(--n)" stroke-width="2" transform="translate(5)"/>' +
      '<ellipse cx="100" cy="82" rx="16" ry="21" fill="var(--n)"/><path d="M93 74q3-8 9-8" stroke="var(--p)" stroke-width="4" fill="none" stroke-linecap="round"/>',
    /* Braise : un feu de camp, deux bûches et une flamme basse */
    2: '<path d="' + rayons(100, 122, 66, 104, 17, 190, 350) + '" stroke="var(--p)" stroke-width="6" stroke-linecap="round"/>' +
      '<g transform="translate(50 42) scale(1)"><path d="' + FLAMME + '" fill="var(--p)"/></g><g transform="translate(75 88) scale(.5 .56)"><path d="' + FLAMME + '" fill="var(--c)"/></g>' +
      '<path d="M38 180 162 148M38 148 162 180" stroke="var(--n)" stroke-width="17" stroke-linecap="round"/>',
    /* Flamme : un cœur au creux d'une flamme */
    3: '<g transform="translate(8 0) scale(1.84)"><path d="' + FLAMME + '" fill="var(--p)"/></g>' +
      '<path d="M100 172C74 152 62 138 62 122a19 19 0 0 1 38-6 19 19 0 0 1 38 6c0 16-12 30-38 50Z" fill="var(--n)"/>',
    /* Flamme bleue : deux flammes côte à côte */
    4: '<g transform="translate(-4 22) rotate(-9 80 100) scale(1.42 1.6)"><path d="' + FLAMME + '" fill="var(--p)"/></g>' +
      '<g transform="translate(204 22) rotate(9 -80 100) scale(-1.42 1.6)"><path d="' + FLAMME + '" fill="var(--n)" fill-opacity=".92"/></g>' +
      '<g transform="translate(66 92) scale(.68 .84)"><path d="' + FLAMME + '" fill="var(--c)"/></g>',
    /* Brasier : une couronne de flammes autour d'un cœur ardent */
    5: '<g>' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<g transform="rotate(' + a + ' 100 98) translate(74 2) scale(.52 .56)"><path d="' + FLAMME + '" fill="var(--' + (a % 90 ? 'n' : 'p') + ')"/></g>'; }).join('') + '</g>' +
      '<circle cx="100" cy="98" r="44" fill="var(--c)"/><g transform="translate(66 52) scale(.68 .8)"><path d="' + FLAMME + '" fill="var(--p)"/></g>'
  };

  window.Dessins = {
    motif: function (n) { return svg('0 0 200 196', motifs[n], 'motif'); },
    flamme: function (c) { return svg('8 0 84 108', '<path d="' + FLAMME + '" fill="currentColor"/>', c || 'flamme'); },
    allumette: svg('0 0 30 120', '<path d="M15 24V118" stroke="#f3d9ae" stroke-width="8"/><path d="M18 24V118" stroke="#c99f66" stroke-width="2"/><ellipse cx="15" cy="17" rx="10" ry="14" fill="#e8432e"/>'),
    /* Emblème de l'accueil : deux allumettes penchées, une seule flamme */
    embleme: svg('0 0 240 270',
      '<g class="lueur"><circle cx="120" cy="92" r="88" fill="#ff7d5c" opacity=".13"/><circle cx="120" cy="92" r="62" fill="#ffcf5c" opacity=".14"/></g>' +
      '<g class="danse"><g transform="translate(52 4) scale(1.36)"><path d="' + FLAMME + '" fill="#ff7d5c"/></g>' +
      '<g transform="translate(166 46) scale(-.92 .94)"><path d="' + FLAMME + '" fill="#ffcf5c"/></g>' +
      '<g transform="translate(97 88) scale(.46 .5)"><path d="' + FLAMME + '" fill="#fff4dc"/></g></g>' +
      '<g stroke-linecap="butt"><path d="M107 142 56 266" stroke="#ffdfae" stroke-width="13"/><path d="M133 142 184 266" stroke="#f7a8b8" stroke-width="13"/></g>' +
      '<ellipse cx="108" cy="138" rx="13" ry="18" transform="rotate(22 108 138)" fill="#5c1f2c"/><ellipse cx="132" cy="138" rx="13" ry="18" transform="rotate(-22 132 138)" fill="#8c2f3f"/>', 'embleme')
  };
})();
