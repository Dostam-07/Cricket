const star = (x, y, size, c = '#fff', n = 5) =>
  '<polygon fill="' +
  c +
  '" points="' +
  Array.from({ length: n * 2 }, (_, i) => {
    let a = (i * Math.PI) / n,
      r = size * (i % 2 ? 0.44 : 1)
    return x + Math.sin(a) * r + ',' + (y - Math.cos(a) * r)
  }).join(' ') +
  '"/>'
const union =
  '<path stroke="white" stroke-width="6" d="M0 0L45 15M0 15L45 0"/><path stroke="#cc1238" stroke-width="2.5" d="M0 0L45 15M0 15L45 0"/><path stroke="white" stroke-width="8" d="M21 0V30M0 14H45"/><path stroke="#cc1238" stroke-width="4.5" d="M21 0V30M0 14H45"/>'
const cross =
  '<svg x="0" y="0" width="45" height="30" viewBox="0 0 45 30"><path stroke="white" stroke-width="5" d="M0 0L45 30M0 30L45 0"/><path stroke="#cc1238" stroke-width="2" d="M0 0L45 30M0 30L45 0"/>' +
  union.slice(union.indexOf('<path stroke="white" stroke-width="8"')) +
  '</svg>'
const south = [
  [69, 12],
  [58, 27],
  [79, 22],
  [69, 47],
]
const indian = [0x985739, 0xb4784c, 0x914526, 0xb76c3a],
  fair = [0xe5a37c, 0xbd805e, 0xdc956e],
  mixed = [...fair, 0x794229, 0x61331e]
export const teams = [
  [
    'India',
    'IND',
    0x1263df,
    0xff8728,
    0x114fc8,
    0x102957,
    '#ffab47',
    indian,
    'Shah Iyer Rana Dutta Kaul Verma Nair Rizvi Gillani Rao Basu',
    '#fff',
    '<path fill="#ff922f" d="M0 0H90V20H0Z"/><path fill="#128333" d="M0 40H90V60H0Z"/><circle cx="45" cy="30" r="8.5" stroke="#132878" stroke-width="1.25"/>' +
      Array.from(
        { length: 24 },
        (_, i) =>
          '<path d="M45 30V22" stroke="#132878" stroke-width=".53" transform="rotate(' +
          i * 15 +
          ' 45 30)"/>',
      ).join(''),
  ],
  [
    'Australia',
    'AUS',
    0xffcf16,
    0x037451,
    0xf4bd09,
    0x005942,
    '#064534',
    fair,
    'Fraser Baker Knox Watson Clarke Evans Archer Ward Oates Hart Kelly',
    '#052565',
    cross +
      star(21, 45, 10, 'white', 7) +
      south.map((p) => star(...p, 5, 'white', 7)).join('') +
      star(74, 32, 3),
  ],
  [
    'England',
    'ENG',
    0x72c9fc,
    0xe92f4d,
    0x173466,
    0x102453,
    '#122743',
    mixed,
    'Lane Bell Heath Dale Perry Hayes Finch King Foster Read Price',
    '#fff',
    '<path stroke="#d30c2e" stroke-width="12" d="M45 0V60M0 30H90"/>',
  ],
  [
    'Pakistan',
    'PAK',
    0x007344,
    0xc4fe3f,
    0x035339,
    0x004329,
    '#effa9d',
    indian,
    'Ali Abbas Zafar Yasin Ahmed Aslam Malik Khan Farooq Mir Waseem',
    '#014728',
    '<path fill="white" d="M0 0H22V60H0Z"/><circle cx="54" cy="30" r="17" fill="white"/><circle cx="60" cy="25" r="15" fill="#014728"/>' +
      star(63, 24, 7),
  ],
  [
    'New Zealand',
    'NZ',
    0x272f37,
    0xeceef2,
    0x18191e,
    0x1b1b1e,
    'white',
    mixed,
    'Grant Hall Scott Walsh Day West McKay Marsh Martin Roy Willett',
    '#002564',
    cross + south.map((p) => star(...p, 6) + star(...p, 4, 'red')).join(''),
  ],
  [
    'South Africa',
    'SA',
    0x01866b,
    0xffc526,
    0x01563f,
    0x084437,
    '#ffc938',
    mixed,
    'Visser Smit Louw Mokoena Jacobs Nel Deane Venter Botha Dube Adams',
    '#da342b',
    '<path fill="#103ea1" d="M0 30H90V60H0Z"/><path stroke="white" stroke-width="22" d="M-8 -6L42 30H90M-8 66L42 30"/><path stroke="#007558" stroke-width="14" d="M-8 -6L42 30H90M-8 66L42 30"/><path fill="#ffc033" d="M0 7L33 30L0 53Z"/><path fill="black" d="M0 13L26 30L0 47Z"/>',
  ],
  [
    'Bangladesh',
    'BAN',
    0x027454,
    0xf23a43,
    0x014d3a,
    0x004434,
    'white',
    indian,
    'Islam Haque Alam Nawaz Rahman Hasan Karim Hossain Bashar Sarker Rana',
    '#006a4d',
    '<circle fill="#f42a41" cx="41" cy="30" r="19"/>',
  ],
].map(([name, code, kit, accent, pants, helmet, print, skin, names, bg, body]) => ({
  name,
  code,
  kit,
  accent,
  pants,
  helmet,
  print,
  skin,
  players: names.split(' '),
  flag:
    '<span class="flag"><svg viewBox="0 0 90 60" preserveAspectRatio="none"><rect width="90" height="60" fill="' +
    bg +
    '"/>' +
    body +
    '</svg></span>',
}))
const icons = {
  night: 'M21 14A9 9 0 0 1 10 3 9 9 0 1 0 21 14Z',
  day: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M6 18L18 6',
  full: 'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',
  sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
  venue: 'M2 8c0-4 20-4 20 0s-20 4-20 0Z M2 8l2 9c2 3 14 3 16 0l2-9 M8 14v3m8-3v3M6 5V2m12 3V2',
  sun: 'M2 17h20M5 21h14M7 14a5 5 0 0 1 10 0M12 3v2M4 6l2 2m14-2-2 2M2 12h2m16 0h2',
  pause: 'M9 5v14m6-14v14',
  camera: 'M4 8h3l2-2h6l2 2h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM12 10.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
}
export const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[k] + '"/></svg>'
