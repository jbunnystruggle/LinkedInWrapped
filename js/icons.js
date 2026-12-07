// Folk Charm illustrations. Each desk icon is drawn in a 110×110 box; each range icon in a 120×120 box.
// Every id used inside an icon is prefixed by the caller so ids stay unique within a slide.

export const DESK_ICONS = {
  coffee: { label: 'Coffee cup', svg: () => `
<g fill="none" stroke="#f4a6b8" stroke-width="4" stroke-linecap="round"><path d="M42 32Q36 24 42 16Q48 8 42 2"/><path d="M60 32Q54 24 60 16Q66 8 60 2"/></g>
<path d="M78 52Q98 52 96 68Q94 84 74 82" fill="none" stroke="#e5432f" stroke-width="8"/>
<path d="M22 40H80L74 96Q72 102 66 102H36Q30 102 28 96Z" fill="#e5432f"/>
<line x1="34" y1="70" x2="70" y2="70" stroke="#fff6ee" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 10"/>` },
  phone: { label: 'Phone with a half-built app', svg: () => `
<rect x="30" y="6" width="50" height="98" rx="10" fill="#3f63c4"/>
<rect x="36" y="16" width="38" height="74" rx="4" fill="#141012"/>
<rect x="36" y="53" width="38" height="37" rx="3" fill="#f4a6b8"/>
<line x1="40" y1="53" x2="70" y2="53" stroke="#fff6ee" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 7"/>
<path d="M92 10C93 18 95 20 103 21C95 22 93 24 92 32C91 24 89 22 81 21C89 20 91 18 92 10Z" fill="#e9c46a"/>` },
  notes: { label: 'Notes with an apple', svg: () => `
<g transform="rotate(-6 50 54)"><rect x="18" y="10" width="64" height="86" rx="4" fill="#fff6ee"/>
<g stroke="#3657a8" stroke-width="4" stroke-linecap="round"><line x1="28" y1="28" x2="70" y2="28"/><line x1="28" y1="42" x2="72" y2="42"/><line x1="28" y1="56" x2="64" y2="56"/><line x1="28" y1="70" x2="56" y2="70"/></g></g>
<circle cx="82" cy="84" r="17" fill="#e5432f"/>
<path d="M82 68Q84 60 90 58" stroke="#5f8a45" stroke-width="4" fill="none" stroke-linecap="round"/>
<ellipse cx="74" cy="64" rx="7" ry="4" fill="#5f8a45" transform="rotate(-30 74 64)"/>` },
  envelope: { label: 'Envelope with a heart seal', svg: () => `
<rect x="10" y="28" width="90" height="60" rx="6" fill="#f4a6b8"/>
<path d="M12 32L55 64L98 32" fill="none" stroke="#141012" stroke-width="3" stroke-linejoin="round"/>
<path d="M55 78C47 72 42 67 42 61C42 56 46 53 50 53C52 53 54 54 55 57C56 54 58 53 60 53C64 53 68 56 68 61C68 67 63 72 55 78Z" fill="#e5432f"/>` },
  dogs: { label: 'Two dogs asleep', svg: () => `
<ellipse cx="34" cy="64" rx="28" ry="18" fill="#e9c46a"/>
<circle cx="54" cy="56" r="14" fill="#e9c46a"/>
<ellipse cx="60" cy="47" rx="6" ry="10" fill="#b8902e" transform="rotate(30 60 47)"/>
<path d="M49 57Q53 60 57 57" fill="none" stroke="#141012" stroke-width="2.5" stroke-linecap="round"/>
<ellipse cx="72" cy="88" rx="26" ry="16" fill="#fff6ee"/>
<circle cx="92" cy="82" r="12" fill="#fff6ee"/>
<ellipse cx="97" cy="74" rx="5" ry="9" fill="#d9c8b6" transform="rotate(30 97 74)"/>
<path d="M88 83Q91 86 95 83" fill="none" stroke="#141012" stroke-width="2.5" stroke-linecap="round"/>
<path d="M14 24C15 30 17 32 23 33C17 34 15 36 14 42C13 36 11 34 5 33C11 32 13 30 14 24Z" fill="#f4a6b8"/>` },
  cat: { label: 'Cat asleep', svg: () => `
<path d="M24 82Q6 76 12 58" stroke="#f4a6b8" stroke-width="8" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="76" rx="36" ry="22" fill="#f4a6b8"/>
<path d="M66 52L70 36L80 48ZM84 48L94 37L96 54Z" fill="#f4a6b8"/>
<circle cx="81" cy="62" r="17" fill="#f4a6b8"/>
<g fill="none" stroke="#141012" stroke-width="2.5" stroke-linecap="round"><path d="M72 62Q75 65 78 62"/><path d="M84 62Q87 65 90 62"/></g>
<line x1="30" y1="80" x2="62" y2="80" stroke="#fff6ee" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 9"/>
<path d="M22 14C23 20 25 22 31 23C25 24 23 26 22 32C21 26 19 24 13 23C19 22 21 20 22 14Z" fill="#e9c46a"/>` },
  laptop: { label: 'Laptop', svg: () => `
<rect x="18" y="22" width="74" height="52" rx="6" fill="#3f63c4"/>
<rect x="25" y="29" width="60" height="38" rx="3" fill="#141012"/>
<path d="M55 58C49 54 46 51 46 47C46 44 48 42 51 42C53 42 54 43 55 45C56 43 57 42 59 42C62 42 64 44 64 47C64 51 61 54 55 58Z" fill="#e5432f"/>
<path d="M6 80H104L96 94H14Z" fill="#8aa6f2"/>
<line x1="24" y1="87" x2="86" y2="87" stroke="#fff6ee" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 8"/>` },
  plant: { label: 'Potted plant', svg: () => `
<path d="M55 72V34" stroke="#5f8a45" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="42" cy="54" rx="13" ry="6" fill="#5f8a45" transform="rotate(-30 42 54)"/>
<ellipse cx="68" cy="46" rx="13" ry="6" fill="#5f8a45" transform="rotate(30 68 46)"/>
<g fill="#f4a6b8" transform="translate(55 24)"><circle cx="0" cy="-9" r="7"/><circle cx="8.5" cy="-3" r="7"/><circle cx="5" cy="7" r="7"/><circle cx="-5" cy="7" r="7"/><circle cx="-8.5" cy="-3" r="7"/></g>
<circle cx="55" cy="24" r="5" fill="#e9c46a"/>
<path d="M32 72H78L72 104H38Z" fill="#e5432f"/>
<line x1="38" y1="84" x2="72" y2="84" stroke="#fff6ee" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 9"/>` },
  book: { label: 'Open book', svg: () => `
<path d="M8 30Q32 20 55 32V98Q32 86 8 96Z" fill="#fff6ee"/>
<path d="M102 30Q78 20 55 32V98Q78 86 102 96Z" fill="#f4a6b8"/>
<g stroke="#3657a8" stroke-width="3.5" stroke-linecap="round"><line x1="18" y1="44" x2="46" y2="40"/><line x1="18" y1="56" x2="46" y2="52"/><line x1="18" y1="68" x2="40" y2="65"/></g>
<path d="M78 46C72 42 69 39 69 35C69 32 71 30 74 30C76 30 77 31 78 33C79 31 80 30 82 30C85 30 87 32 87 35C87 39 84 42 78 46Z" fill="#e5432f"/>` },
  headphones: { label: 'Headphones', svg: () => `
<path d="M22 66V56Q22 22 55 22Q88 22 88 56V66" stroke="#8aa6f2" stroke-width="8" fill="none" stroke-linecap="round"/>
<rect x="12" y="58" width="22" height="38" rx="9" fill="#e5432f"/>
<rect x="76" y="58" width="22" height="38" rx="9" fill="#e5432f"/>
<line x1="23" y1="66" x2="23" y2="88" stroke="#fff6ee" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 7"/>
<line x1="87" y1="66" x2="87" y2="88" stroke="#fff6ee" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 7"/>
<path d="M55 40C56 46 58 48 64 49C58 50 56 52 55 58C54 52 52 50 46 49C52 48 54 46 55 40Z" fill="#e9c46a"/>` },
  badge: { label: 'Conference badge', svg: () => `
<path d="M42 4L55 30L68 4" stroke="#e9c46a" stroke-width="5" fill="none" stroke-linejoin="round"/>
<rect x="26" y="28" width="58" height="78" rx="8" fill="#fff6ee"/>
<path d="M26 36Q26 28 34 28H76Q84 28 84 36V48H26Z" fill="#e5432f"/>
<circle cx="55" cy="68" r="12" fill="#3f63c4"/>
<line x1="38" y1="92" x2="72" y2="92" stroke="#141012" stroke-width="4" stroke-linecap="round"/>` },
  sparkle: { label: 'Sparkle', svg: () => `
<path d="M55 8C59 40 70 51 102 55C70 59 59 70 55 102C51 70 40 59 8 55C40 51 51 40 55 8Z" fill="#e9c46a"/>
<path d="M92 8C93 14 95 16 101 17C95 18 93 20 92 26C91 20 89 18 83 17C89 16 91 14 92 8Z" fill="#f4a6b8"/>` },
};

export const DESK_ICON_NAMES = Object.keys(DESK_ICONS);

const HEART = 'M60 108C20 80 6 58 6 38C6 20 20 8 36 8C47 8 55 14 60 24C65 14 73 8 84 8C100 8 114 20 114 38C114 58 100 80 60 108Z';

/** Range slide icons, one per role, in order. */
export const RANGE_ICONS = [
  { label: 'Gold sparkle', svg: () => `
<path d="M60 8C64 44 76 56 112 60C76 64 64 76 60 112C56 76 44 64 8 60C44 56 56 44 60 8Z" fill="#e9c46a"/>
<circle cx="60" cy="60" r="11" fill="#e5432f"/>
<g fill="#fff6ee"><circle cx="60" cy="32" r="2.5"/><circle cx="88" cy="60" r="2.5"/><circle cx="60" cy="88" r="2.5"/><circle cx="32" cy="60" r="2.5"/></g>` },
  { label: 'Red heart with an evil eye', svg: () => `
<path d="${HEART}" fill="#e5432f"/>
<path d="${HEART}" fill="none" stroke="#e9c46a" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 10"/>
<path d="M26 52Q60 26 94 52Q60 78 26 52Z" fill="#fff6ee"/>
<circle cx="60" cy="52" r="14" fill="#3657a8"/>
<circle cx="60" cy="52" r="6" fill="#141012"/>
<g stroke="#141012" stroke-width="3" stroke-linecap="round"><line x1="40" y1="40" x2="36" y2="32"/><line x1="52" y1="35" x2="50" y2="27"/><line x1="68" y1="35" x2="70" y2="27"/><line x1="80" y1="40" x2="84" y2="32"/></g>` },
  { label: 'Blue flower', svg: () => `
<g fill="#3f63c4"><circle cx="60" cy="33" r="21"/><circle cx="86" cy="52" r="21"/><circle cx="76" cy="83" r="21"/><circle cx="44" cy="83" r="21"/><circle cx="34" cy="52" r="21"/></g>
<circle cx="60" cy="61" r="15" fill="#f4a6b8"/>
<circle cx="60" cy="61" r="6" fill="#e9c46a"/>` },
  { label: 'Pink heart', svg: () => `
<path d="${HEART}" fill="#f4a6b8"/>
<path d="M60 96C30 74 18 56 18 40C18 27 28 19 39 19C48 19 55 25 60 33C65 25 72 19 81 19C92 19 102 27 102 40C102 56 90 74 60 96Z" fill="none" stroke="#fff6ee" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 11"/>
<path d="M0 18C-10 11-16 5-16-2C-16-8-11-12-6-12C-3-12-1-10 0-7C1-10 3-12 6-12C11-12 16-8 16-2C16 5 10 11 0 18Z" fill="#e5432f" transform="translate(60 52) scale(1.3)"/>` },
];
