// Decor layer for each Folk Charm slide: folk motifs at top right and a row along the bottom.
// Motifs that may need to move away from text carry data-m (ur = up/right, r = right, dn = down);
// render.js moves or hides any that touch text. `limit` is the lowest y the content may reach.

const defs = p => `
<path id="${p}h" d="M0 18C-10 11-16 5-16-2C-16-8-11-12-6-12C-3-12-1-10 0-7C1-10 3-12 6-12C11-12 16-8 16-2C16 5 10 11 0 18Z"/>
<path id="${p}s" d="M0-16C1.5-5 5-1.5 16 0C5 1.5 1.5 5 0 16C-1.5 5-5 1.5-16 0C-5-1.5-1.5-5 0-16Z"/>
<g id="${p}f"><circle cx="0" cy="-11" r="9"/><circle cx="10.5" cy="-3.4" r="9"/><circle cx="6.5" cy="9" r="9"/><circle cx="-6.5" cy="9" r="9"/><circle cx="-10.5" cy="-3.4" r="9"/></g>`;

const h = (p, fill, x, y, s = 1, m = 'dn', extra = '') =>
  `<use data-m="${m}" href="#${p}h" fill="${fill}" transform="translate(${x} ${y})${extra}${s !== 1 ? ` scale(${s})` : ''}"/>`;
const s = (p, fill, x, y, sc = 1, m = 'dn') =>
  `<use data-m="${m}" href="#${p}s" fill="${fill}" transform="translate(${x} ${y})${sc !== 1 ? ` scale(${sc})` : ''}"/>`;
const f = (p, fill, center, x, y, sc = 1, m = 'dn', dot = '') =>
  `<g data-m="${m}" transform="translate(${x} ${y})${sc !== 1 ? ` scale(${sc})` : ''}"><use href="#${p}f" fill="${fill}"/><circle r="6" fill="${center}"/>${dot}</g>`;

const BIG_HEART = 'M60 108C20 80 6 58 6 38C6 20 20 8 36 8C47 8 55 14 60 24C65 14 73 8 84 8C100 8 114 20 114 38C114 58 100 80 60 108Z';
const eyeHeart = (x, y, sc, m, lashes, dash = '0.1 9', sw = 4) => `
<g data-m="${m}" transform="translate(${x} ${y}) scale(${sc})">
<path d="${BIG_HEART}" fill="#e5432f"/>
<path d="${BIG_HEART}" fill="none" stroke="#e9c46a" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${dash}"/>
<path d="M26 52Q60 26 94 52Q60 78 26 52Z" fill="#fff6ee"/>
<circle cx="60" cy="52" r="14" fill="#3657a8"/>
<circle cx="60" cy="52" r="6" fill="#141012"/>
${lashes ? '<g stroke="#141012" stroke-width="2.5" stroke-linecap="round"><line x1="40" y1="40" x2="36" y2="32"/><line x1="52" y1="35" x2="50" y2="27"/><line x1="68" y1="35" x2="70" y2="27"/><line x1="80" y1="40" x2="84" y2="32"/></g>' : ''}
</g>`;

const svg = inner => `<svg class="decor" aria-hidden="true" width="1080" height="1350" viewBox="0 0 1080 1350">${inner}</svg>`;

export const DECOR = {
  cover: {
    limit: 880,
    rebalance: false,
    svg: p => svg(`<defs>${defs(p)}
<path id="${p}sn" d="M-80 1010C140 900 360 960 380 1080C400 1200 600 1260 720 1170C820 1095 790 980 690 1000C620 1015 625 1090 690 1095"/></defs>
${h(p, '#e5432f', 985, 120, 2, 'ur')}
${s(p, '#e9c46a', 880, 230, 1, 'ur')}
${f(p, '#3f63c4', '#f4a6b8', 960, 380, 1.3, 'r')}
${h(p, '#f4a6b8', 860, 560, 1.2, 'r')}
${s(p, '#e5432f', 700, 700, 0.8, 'r')}
${s(p, '#e9c46a', 620, 860, 1.1, 'dn')}
<g fill="none" stroke-linecap="round">
<use href="#${p}sn" stroke="#f0a3b5" stroke-width="70"/>
<use href="#${p}sn" stroke="#fff6ee" stroke-width="5" stroke-dasharray="8 16"/>
<use href="#${p}sn" stroke="#d9787f" stroke-width="16" stroke-dasharray="2 70" opacity="0.75"/>
</g>
<g transform="translate(690 1095) rotate(-80)">
<ellipse rx="46" ry="34" fill="#f0a3b5"/>
<ellipse cx="8" cy="-13" rx="10" ry="7" fill="#fff6ee"/>
<circle cx="11" cy="-13" r="4" fill="#141012"/>
<path d="M44 0L78 0L88-10M78 0L88 10" stroke="#e5432f" stroke-width="4" fill="none" stroke-linecap="round"/>
</g>
${eyeHeart(790, 800, 1.6, 'r', false)}
${f(p, '#3f63c4', '#f4a6b8', 170, 1230, 2.4, 'dn', '<circle r="3" fill="#e9c46a"/>').replace('r="6"', 'r="7"')}
${h(p, '#f4a6b8', 400, 1290, 1.4)}
${s(p, '#e9c46a', 990, 1200, 1.2)}
${h(p, '#e5432f', 930, 1300, 1.1)}`),
  },

  posts: {
    limit: 1140,
    svg: p => svg(`<defs>${defs(p)}
<g id="${p}e"><path d="M-22 0Q0-17 22 0Q0 17-22 0Z" fill="#fff6ee"/><circle r="8" fill="#3657a8"/><circle r="3.5" fill="#141012"/></g>
<path id="${p}gs" d="M1130 150C960 200 990 360 1030 460C1070 560 930 640 975 770C1000 840 1060 860 1100 850"/></defs>
<g fill="none" stroke-linecap="round">
<use href="#${p}gs" stroke="#5f8a45" stroke-width="44"/>
<use href="#${p}gs" stroke="#e5432f" stroke-width="16" stroke-dasharray="14 28"/>
<use href="#${p}gs" stroke="#fff6ee" stroke-width="4" stroke-dasharray="0.1 42"/>
</g>
${s(p, '#e9c46a', 560, 300, 1.6, 'ur')}
${h(p, '#f4a6b8', 660, 420, 1.3, 'r')}
${s(p, '#e5432f', 740, 250, 0.8, 'ur')}
${h(p, '#e5432f', 150, 1230, 1.6)}
${f(p, '#3f63c4', '#e9c46a', 300, 1230, 1.4)}
${s(p, '#e9c46a', 450, 1230, 1.3)}
<use data-m="dn" href="#${p}e" transform="translate(600 1230) scale(1.4)"/>
${h(p, '#f4a6b8', 750, 1230, 1.6)}
${f(p, '#f4a6b8', '#e5432f', 900, 1230, 1.4)}`),
    maxWidth: 800,
  },

  topics: {
    limit: 1080,
    svg: p => svg(`<defs>${defs(p)}
<g id="${p}e"><path d="M-22 0Q0-17 22 0Q0 17-22 0Z" fill="#fff6ee"/><circle r="8" fill="#3657a8"/><circle r="3.5" fill="#141012"/></g></defs>
<use data-m="ur" href="#${p}e" transform="translate(900 150) scale(2)"/>
${s(p, '#e9c46a', 1010, 90, 1, 'ur')}
${h(p, '#e5432f', 780, 90, 1.2, 'ur')}
<g fill="none" stroke-linecap="round">
<path d="M80 1350C120 1250 200 1190 300 1170" stroke="#4f7a3c" stroke-width="6"/>
<path d="M1000 1350C960 1260 880 1210 780 1200" stroke="#4f7a3c" stroke-width="6"/>
</g>
<g fill="#4f7a3c">
<ellipse cx="150" cy="1236" rx="12" ry="26" transform="rotate(-50 150 1236)"/>
<ellipse cx="226" cy="1192" rx="11" ry="24" transform="rotate(50 226 1192)"/>
<ellipse cx="930" cy="1250" rx="12" ry="26" transform="rotate(50 930 1250)"/>
<ellipse cx="856" cy="1210" rx="11" ry="24" transform="rotate(-50 856 1210)"/>
</g>
<g transform="translate(300 1170) scale(1.7)"><use href="#${p}f" fill="#3f63c4"/><circle r="6" fill="#f4a6b8"/></g>
<g transform="translate(780 1200) scale(1.7)"><use href="#${p}f" fill="#f4a6b8"/><circle r="6" fill="#e9c46a"/></g>
${h(p, '#e5432f', 540, 1260, 2)}
${s(p, '#e9c46a', 420, 1300, 0.9)}
${s(p, '#e9c46a', 660, 1300, 0.9)}`),
  },

  topPosts: {
    limit: 1090,
    svg: p => svg(`<defs>${defs(p)}</defs>
${s(p, '#e9c46a', 900, 140, 1.8, 'ur')}
${s(p, '#e5432f', 1000, 230, 0.9, 'ur')}
${s(p, '#f4a6b8', 820, 215, 0.7, 'ur')}
${h(p, '#e5432f', 150, 1180, 2.2)}
${f(p, '#3f63c4', '#e9c46a', 330, 1250, 1.6)}
${s(p, '#e9c46a', 520, 1180, 1.2)}
${h(p, '#f4a6b8', 700, 1260, 1.8)}
${f(p, '#f4a6b8', '#e5432f', 900, 1180, 1.6)}
${s(p, '#e5432f', 1010, 1290, 0.9)}`),
  },

  topPost: {
    limit: 1130,
    svg: p => svg(`<defs>${defs(p)}</defs>
${eyeHeart(740, 1010, 2.3, 'dn', true, '0.1 7', 3)}
${s(p, '#e9c46a', 470, 1215, 1.3)}
${s(p, '#e9c46a', 1030, 900, 0.9, 'r')}
${h(p, '#f4a6b8', 600, 1240, 1.5)}
${f(p, '#3f63c4', '#f4a6b8', 160, 1240, 1.8)}
${h(p, '#e5432f', 360, 1290, 1.3)}
${s(p, '#e5432f', 920, 110, 1.2, 'ur')}
${h(p, '#f4a6b8', 1010, 170, 1.1, 'ur')}`),
  },

  reach: {
    limit: 816,
    svg: p => {
      const eyes = [[170, 900, 1.6], [420, 870, 1.1], [660, 920, 1.8], [910, 880, 1.3], [290, 1030, 1.3], [540, 1070, 2.1], [820, 1050, 1.5],
        [120, 1170, 1.9], [400, 1210, 1.4], [700, 1230, 1.2], [960, 1200, 2], [260, 1310, 1.1], [860, 1320, 1.2]];
      return svg(`<defs>${defs(p)}
<g id="${p}e"><path d="M-22 0Q0-17 22 0Q0 17-22 0Z" fill="#fff6ee"/><circle r="8" fill="#3657a8"/><circle r="3.5" fill="#141012"/><g stroke="#e9c46a" stroke-width="2" stroke-linecap="round"><line x1="-12" y1="-9" x2="-15" y2="-15"/><line x1="0" y1="-12" x2="0" y2="-19"/><line x1="12" y1="-9" x2="15" y2="-15"/></g></g></defs>
<use data-m="ur" href="#${p}e" transform="translate(940 150) scale(2)"/>
<use data-m="r" href="#${p}e" transform="translate(935 290) scale(1.2)"/>
${s(p, '#e9c46a', 1020, 400, 0.9, 'r')}
${eyes.map(([x, y, sc]) => `<use data-m="dn" href="#${p}e" transform="translate(${x} ${y}) scale(${sc})"/>`).join('\n')}
${h(p, '#e5432f', 1020, 1040, 1.2)}
${h(p, '#f4a6b8', 560, 1310, 1.2)}
${s(p, '#e9c46a', 40, 1040, 0.9)}
${s(p, '#e5432f', 760, 1140, 0.8)}`);
    },
  },

  desk: {
    limit: 1170,
    svg: p => svg(`<defs>${defs(p)}</defs>
${s(p, '#e9c46a', 940, 140, 1.4, 'ur')}
${h(p, '#e5432f', 1020, 220, 1, 'ur')}
${h(p, '#f4a6b8', 140, 1260, 1.6)}
${s(p, '#e9c46a', 320, 1290)}
${h(p, '#e5432f', 520, 1250, 1.3)}
${s(p, '#f4a6b8', 720, 1290, 1.1)}
${h(p, '#f4a6b8', 920, 1250, 1.6)}`),
  },

  range: {
    limit: 1035,
    svg: p => {
      const snake = 'M1120 1390C1000 1330 790 1320 800 1200C810 1090 990 1080 1010 1180C1026 1250 930 1270 915 1205';
      return svg(`<defs>${defs(p)}</defs>
${h(p, '#f4a6b8', 770, 112, 1.4, 'ur')}
${h(p, '#e5432f', 1010, 80, 1.8, 'ur')}
${s(p, '#e9c46a', 840, 190, 1, 'ur')}
${s(p, '#e5432f', 660, 236, 0.7, 'ur')}
${f(p, '#3f63c4', '#f4a6b8', 940, 250, 1, 'ur')}
${h(p, '#f4a6b8', 1058, 560, 1.1, 'r')}
${s(p, '#e9c46a', 1030, 760, 0.8, 'r')}
${f(p, '#f4a6b8', '#e9c46a', 1015, 940, 0.8, 'r')}
${h(p, '#e5432f', 70, 1250, 1.3)}
${s(p, '#e9c46a', 180, 1290, 0.9)}
${f(p, '#3f63c4', '#e9c46a', 330, 1260, 0.9)}
<g fill="none" stroke-linecap="round">
<path d="M560 1290C600 1250 650 1240 690 1262" stroke="#4f7a3c" stroke-width="5"/>
<path d="M600 1262C590 1240 600 1222 616 1214C620 1232 614 1250 600 1262Z" fill="#4f7a3c"/>
<path d="M650 1250C650 1228 664 1214 682 1210C680 1230 668 1244 650 1250Z" fill="#4f7a3c"/>
</g>
<g fill="none" stroke-linecap="round">
<path d="${snake}" stroke="#f0a3b5" stroke-width="48"/>
<path d="${snake}" stroke="#fff6ee" stroke-width="4" stroke-dasharray="7 15"/>
<path d="${snake}" stroke="#d9787f" stroke-width="10" stroke-dasharray="2 60" opacity="0.7"/>
</g>
<g transform="translate(912 1196) rotate(-100)">
<ellipse rx="34" ry="24" fill="#f0a3b5"/>
<ellipse cx="6" cy="-9" rx="7" ry="5" fill="#fff6ee"/>
<circle cx="8" cy="-9" r="3" fill="#141012"/>
<path d="M32 0L56 0L64-7M56 0L64 7" stroke="#e5432f" stroke-width="3" fill="none" stroke-linecap="round"/>
</g>`);
    },
  },

  network: {
    limit: 1050,
    svg: p => {
      const stems = ['M120 1350C120 1290 110 1240 130 1190', 'M260 1350C270 1280 250 1230 270 1160', 'M410 1350C400 1290 420 1240 400 1200',
        'M560 1350C570 1270 550 1220 570 1150', 'M710 1350C700 1290 720 1240 700 1195', 'M860 1350C870 1280 850 1230 870 1170', 'M1000 1350C990 1290 1010 1250 990 1210'];
      return svg(`<defs>${defs(p)}</defs>
<g fill="none" stroke="#4f7a3c" stroke-width="5" stroke-linecap="round">${stems.map(d => `<path d="${d}"/>`).join('')}</g>
<g transform="translate(130 1190) scale(1.8)"><use href="#${p}f" fill="#3f63c4"/><circle r="6" fill="#e9c46a"/></g>
<g transform="translate(270 1160) scale(1.5)"><use href="#${p}f" fill="#f4a6b8"/><circle r="6" fill="#e5432f"/></g>
<g transform="translate(400 1200) scale(1.7)"><use href="#${p}f" fill="#e5432f"/><circle r="6" fill="#e9c46a"/></g>
<g transform="translate(570 1150) scale(2)"><use href="#${p}f" fill="#3f63c4"/><circle r="6" fill="#f4a6b8"/></g>
<g transform="translate(700 1195) scale(1.5)"><use href="#${p}f" fill="#e9c46a"/><circle r="6" fill="#e5432f"/></g>
<g transform="translate(870 1170) scale(1.8)"><use href="#${p}f" fill="#f4a6b8"/><circle r="6" fill="#3f63c4"/></g>
<g transform="translate(990 1210) scale(1.4)"><use href="#${p}f" fill="#3f63c4"/><circle r="6" fill="#e9c46a"/></g>
${s(p, '#e9c46a', 600, 300, 1.5, 'ur')}
${h(p, '#e5432f', 700, 400, 1.3, 'r')}
${s(p, '#f4a6b8', 940, 160, 1, 'ur')}`);
    },
  },

  inbox: {
    limit: 1100,
    svg: p => svg(`<defs>${defs(p)}
<g id="${p}v"><rect x="-45" y="-30" width="90" height="60" rx="6"/><path d="M-43-26L0 6L43-26" fill="none" stroke="#141012" stroke-width="3" stroke-linejoin="round"/></g></defs>
<g data-m="r">
<g fill="none" stroke="#e9c46a" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 12">
<path d="M540 440C600 400 640 330 720 300"/>
<path d="M820 440C860 410 880 380 910 330"/>
</g>
<use href="#${p}v" fill="#f4a6b8" transform="translate(780 290) rotate(-12) scale(1.3)"/>
<use href="#${p}h" fill="#e5432f" transform="translate(780 312) rotate(-12)"/>
<use href="#${p}v" fill="#e9c46a" transform="translate(950 230) rotate(10)"/>
<use href="#${p}h" fill="#e5432f" transform="translate(950 248) rotate(10) scale(0.8)"/>
<use href="#${p}v" fill="#8aa6f2" transform="translate(930 430) rotate(-6) scale(1.1)"/>
<use href="#${p}h" fill="#f4a6b8" transform="translate(930 450) rotate(-6) scale(0.9)"/>
<use href="#${p}s" fill="#e9c46a" transform="translate(640 220) scale(1.2)"/>
<use href="#${p}s" fill="#f4a6b8" transform="translate(1030 340) scale(0.8)"/>
</g>
<g data-m="dn"><use href="#${p}v" fill="#f4a6b8" transform="translate(170 1200) rotate(-8) scale(1.4)"/>
<use href="#${p}h" fill="#e5432f" transform="translate(170 1226) rotate(-8) scale(1.1)"/></g>
${s(p, '#e9c46a', 360, 1270)}
${h(p, '#e5432f', 500, 1220, 1.8)}
<g data-m="dn"><use href="#${p}v" fill="#e9c46a" transform="translate(700 1260) rotate(6) scale(1.2)"/>
<use href="#${p}h" fill="#e5432f" transform="translate(700 1282) rotate(6) scale(0.9)"/></g>
${s(p, '#f4a6b8', 880, 1200, 1.1)}
${h(p, '#f4a6b8', 1000, 1280, 1.5)}`),
  },

  jobSearch: {
    limit: 1134,
    svg: p => svg(`<defs>${defs(p)}</defs>
${s(p, '#e9c46a', 940, 150, 1.5, 'ur')}
${h(p, '#f4a6b8', 1020, 240, 1, 'ur')}
${f(p, '#3f63c4', '#e9c46a', 160, 1240, 1.8)}
${s(p, '#e9c46a', 340, 1280)}
${f(p, '#f4a6b8', '#e5432f', 520, 1250, 1.5)}
${h(p, '#e5432f', 720, 1270, 1.6)}
${f(p, '#3f63c4', '#f4a6b8', 920, 1230, 1.8)}`),
  },

  alterEgo: {
    limit: 990,
    svg: p => svg(`<defs>${defs(p)}
<path id="${p}gs" d="M-60 1180C120 1100 300 1260 480 1200C660 1140 700 1040 860 1080C980 1110 1000 1220 900 1240C830 1254 820 1180 880 1170"/></defs>
<g fill="none" stroke-linecap="round">
<use href="#${p}gs" stroke="#5f8a45" stroke-width="54"/>
<use href="#${p}gs" stroke="#e5432f" stroke-width="18" stroke-dasharray="16 30"/>
<use href="#${p}gs" stroke="#fff6ee" stroke-width="5" stroke-dasharray="0.1 46"/>
</g>
<g transform="translate(880 1170) rotate(-150)">
<ellipse rx="38" ry="28" fill="#5f8a45"/>
<ellipse cx="6" cy="-11" rx="8" ry="6" fill="#fff6ee"/>
<circle cx="8" cy="-11" r="3.5" fill="#141012"/>
<path d="M36 0L62 0L70-8M62 0L70 8" stroke="#e5432f" stroke-width="3.5" fill="none" stroke-linecap="round"/>
</g>
${s(p, '#e9c46a', 960, 140, 1.6, 'ur')}
${h(p, '#f4a6b8', 1030, 250, 1, 'ur')}
${s(p, '#e9c46a', 200, 1310, 0.9)}
${h(p, '#e5432f', 620, 1300, 1.3)}`),
  },

  labels: {
    limit: 1124,
    svg: p => svg(`<defs>${defs(p)}</defs>
${s(p, '#e9c46a', 960, 130, 1.5, 'ur')}
${h(p, '#e5432f', 1030, 210, 1.1, 'ur')}
${s(p, '#f4a6b8', 905, 205, 0.8, 'ur')}
${h(p, '#f4a6b8', 150, 1220, 2)}
${f(p, '#3f63c4', '#e9c46a', 340, 1270, 1.6)}
${s(p, '#e9c46a', 520, 1210, 1.3)}
${h(p, '#e5432f', 700, 1270, 1.7)}
${f(p, '#f4a6b8', '#e5432f', 900, 1220, 1.8)}`),
  },

  substack: {
    limit: 1085,
    svg: p => {
      const stems = ['M150 1350C150 1290 140 1250 150 1210', 'M280 1350C285 1280 275 1240 280 1190', 'M410 1350C405 1290 415 1250 410 1220',
        'M540 1350C545 1270 535 1220 540 1175', 'M670 1350C665 1290 675 1250 670 1215', 'M800 1350C805 1280 795 1240 800 1195', 'M930 1350C925 1290 935 1250 930 1220'];
      const flowers = [[150, 1210, '#3f63c4', '#e9c46a'], [280, 1190, '#f4a6b8', '#e5432f'], [410, 1220, '#e9c46a', '#e5432f'], [540, 1175, '#e5432f', '#e9c46a'],
        [670, 1215, '#3f63c4', '#f4a6b8'], [800, 1195, '#f4a6b8', '#3f63c4'], [930, 1220, '#e9c46a', '#e5432f']];
      return svg(`<defs>${defs(p)}</defs>
${s(p, '#e9c46a', 560, 300, 1.6, 'ur')}
${s(p, '#f4a6b8', 940, 180, 1.1, 'ur')}
<g fill="none" stroke="#4f7a3c" stroke-width="5" stroke-linecap="round">${stems.map(d => `<path d="${d}"/>`).join('')}</g>
${flowers.map(([x, y, a, b]) => `<g transform="translate(${x} ${y}) scale(1.5)"><use href="#${p}f" fill="${a}"/><circle r="6" fill="${b}"/></g>`).join('\n')}`);
    },
  },

  summary: {
    limit: 1190,
    svg: p => svg(`<defs>${defs(p)}</defs>
${h(p, '#e5432f', 950, 130, 2, 'ur')}
${s(p, '#e9c46a', 840, 200, 1.2, 'ur')}
${f(p, '#3f63c4', '#f4a6b8', 1010, 260, 1.2, 'ur')}
${h(p, '#f4a6b8', 110, 1270, 1.6)}
${f(p, '#3f63c4', '#e9c46a', 260, 1290, 1.4)}
${s(p, '#e9c46a', 410, 1280)}
${h(p, '#e5432f', 560, 1290, 1.5)}
${f(p, '#f4a6b8', '#e5432f', 710, 1290, 1.4)}
${s(p, '#e9c46a', 850, 1280)}
${h(p, '#f4a6b8', 990, 1270, 1.6)}`),
  },
};
