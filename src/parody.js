// Iconic EA Cricket 07 / Brian Lara style misspelled knock-off names ("Classic Names" mode).
// Every legend gets a classic nostalgic spoof; all other players run through a phonetic generator
// so all 681 players across all 47 teams stay hilarious and guessable!

const CLASSIC_SURNAMES = {
  // India legends & stars
  Tendulkar: 'Tendehar',
  Sehwag: 'Seway',
  Gambhir: 'Gambeer',
  Dravid: 'Dravia',
  Dhoni: 'Dhenier',
  Kohli: 'Koli',
  Sharma: 'Sharm',
  Yuvraj: 'Yuvaraj',
  Raina: 'Raine',
  Pathan: 'Pataan',
  Harbhajan: 'Harbajan',
  Zaheer: 'Zahir',
  Bumrah: 'Boomrah',
  Ashwin: 'Ashvin',
  Jadeja: 'Jadejah',
  Pandya: 'Pandyah',
  Chawla: 'Chavla',
  Nehra: 'Nehrah',
  Sreesanth: 'Sresanth',
  Ganguly: 'Gunguly',
  Laxman: 'Lakshman',
  Kumble: 'Kumblay',
  Patel: 'Pattal',
  Khan: 'Khann',
  Singh: 'Sing',
  // Australia
  Ponting: 'Punting',
  Gilchrist: 'Gilkrist',
  Warne: 'Worn',
  McGrath: 'McGrah',
  Lee: 'Lea',
  Watson: 'Watsen',
  Clarke: 'Klark',
  Hussey: 'Husey',
  Haddin: 'Hadin',
  Johnson: 'Jonsen',
  Starc: 'Stark',
  Cummins: 'Kummins',
  Hazlewood: 'Hazelwood',
  Warner: 'Wornar',
  Smith: 'Smyth',
  Maxwell: 'Maxwel',
  Head: 'Hedd',
  Marsh: 'Morsh',
  // England
  Root: 'Rute',
  Stokes: 'Stoakes',
  Buttler: 'Butlar',
  Bairstow: 'Barstow',
  Anderson: 'Andersan',
  Broad: 'Brode',
  Pietersen: 'Petersan',
  Flintoff: 'Flintof',
  Cook: 'Kook',
  Strauss: 'Straus',
  Morgan: 'Morgun',
  Archer: 'Archar',
  // Pakistan
  Afridi: 'Afreedi',
  Akram: 'Ekram',
  Akhtar: 'Aktar',
  Razzaq: 'Razak',
  Babar: 'Baabar',
  Azam: 'Aazam',
  Rizwan: 'Rizwaan',
  Gul: 'Gull',
  Ajmal: 'Ajmaal',
  Hafeez: 'Hafiz',
  Akmal: 'Ekmal',
  // Sri Lanka
  Sangakkara: 'Sangakara',
  Jayawardene: 'Jayawarden',
  Muralitharan: 'Murli',
  Dilshan: 'Dilshaan',
  Malinga: 'Malingah',
  Mathews: 'Mathiews',
  Tharanga: 'Taranga',
  // South Africa
  Kallis: 'Callis',
  Steyn: 'Styne',
  Villiers: 'Villers',
  Amla: 'Amlah',
  Rabada: 'Rabadah',
  Markram: 'Markum',
  Bavuma: 'Bavumah',
  // West Indies, NZ, Ban, Afg
  Lara: 'Lera',
  Gayle: 'Gale',
  Pollard: 'Polard',
  Russell: 'Rusel',
  Bravo: 'Bravoh',
  Williamson: 'Wiliamson',
  Boult: 'Bolt',
  Southee: 'Southy',
  McCullum: 'McCalum',
  Shakib: 'Shaqib',
  Tamim: 'Tameem',
  Rashid: 'Rashed',
}

const RULES = [
  [/ck/gi, 'k'],
  [/ph/gi, 'f'],
  [/ee/gi, 'i'],
  [/oo/gi, 'u'],
  [/ch/gi, 'sh'],
  [/sh/gi, 'ch'],
  [/th/gi, 't'],
  [/ay/gi, 'ei'],
  [/ar/gi, 'er'],
  [/er$/i, 'ar'],
  [/or$/i, 'er'],
  [/son$/i, 'sen'],
  [/ll/gi, 'l'],
  [/tt/gi, 't'],
  [/nn/gi, 'n'],
  [/ss$/i, 's'],
  [/a$/i, 'ah'],
  [/e$/i, 'ey'],
  [/i$/i, 'y'],
  [/o$/i, 'oh'],
]

function matchCase(src, out) {
  if (src === src.toUpperCase()) return out.toUpperCase()
  if (src[0] === src[0].toUpperCase()) return out[0].toUpperCase() + out.slice(1)
  return out
}

function garbleWord(word) {
  if (word.length <= 2) return word
  if (CLASSIC_SURNAMES[word]) return CLASSIC_SURNAMES[word]
  // Preserve exact capital match on lookup
  const cap = word[0].toUpperCase() + word.slice(1).toLowerCase()
  if (CLASSIC_SURNAMES[cap]) return matchCase(word, CLASSIC_SURNAMES[cap])

  for (const [re, rep] of RULES) {
    if (re.test(word)) {
      const next = word.replace(re, (m) => matchCase(m, rep))
      if (next.toLowerCase() !== word.toLowerCase()) return next
    }
  }
  // Guaranteed subtle vowel flip so no surname stays identical!
  const swapped = word
    .replace(/a/, 'e')
    .replace(/e/, 'a')
  if (swapped.toLowerCase() !== word.toLowerCase()) return matchCase(word, swapped)
  return word + 'h'
}

export function parodyName(fullName = '') {
  const s = String(fullName).trim()
  if (!s) return ''
  // Already classic format with single-letter initial or full name
  const parts = s.split(/\s+/)
  if (parts.length === 1) return garbleWord(parts[0])
  // Classic EA Cricket 07 vibe: keep last surname parodied (and initial/first name light)
  const last = parts.pop()
  const prefix = parts.map((p) => (p.length <= 2 ? p : garbleWord(p))).join(' ')
  return prefix + ' ' + garbleWord(last)
}

export function parodyPlayers(list = [], enabled = false) {
  return enabled ? list.map(parodyName) : list
}
