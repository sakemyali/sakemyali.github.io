export const SPRITE_WIDTH = 16
export const SPRITE_HEIGHT = 22
export const PALM_ROW = 9

const TONE_OF = { o: 1, j: 2, t: 3, s: 4, r: 5, w: 6 }

const CROWN = ['.......ooo......', '......ooooo.....']

const FACE = ['.....oooossos...', '......osssss....', '.......sss......', '......jjsjj.....']

const HEADBANDS = [
  ['.rrr.rrrrrrr....', 'r....ooooosss...'],
  ['..rrrrrrrrrr....', 'rr...ooooosss...'],
  ['rr.rrrrrrrrr....', '..r..ooooosss...'],
  ['...rrrrrrrrr....', '.rr..ooooosss...'],
]

const HEADS = HEADBANDS.map((band) => [...CROWN, ...band, ...FACE])

const RUN_TORSO = [
  '.....jjjjjj.....',
  '...sjjjjjjjj....',
  '..rsjjjjjjjjsr..',
  '....jjjjjjj.rr..',
  '....ooooooo.....',
  '....ttttttt.....',
]

const RUN_LEGS = [
  [
    '...ttttttt......',
    '..tttt.tttt.....',
    '.tttt...tttt....',
    'tttt.....tttt...',
    'ttt.......ttt...',
    'tt.........ttt..',
    'www.........wwww',
    '............ww..',
  ],
  [
    '....ttttttt.....',
    '....tttttttt....',
    '...ttt..tttt....',
    '..ttt...tttt....',
    '.www.....ttt....',
    '.........ttt....',
    '.........wwww...',
    '................',
  ],
  [
    '....ttttttt.....',
    '...ttt..tttt....',
    '...ttt...tttt...',
    '..ttt......ttt..',
    '..ttt.......ttt.',
    '.wwww.......ttt.',
    '............wwww',
    '................',
  ],
  [
    '....ttttttt.....',
    '.....tttttt.....',
    '.....ttt.ttt....',
    '.....ttt..ttt...',
    '.....ttt...wwww.',
    '.....ttt........',
    '....wwww........',
    '................',
  ],
]

const STANCE_LEGS = [
  '...tttt..ttt....',
  '..ttt.....ttt...',
  '..ttt......ttt..',
  '.ttt.......ttt..',
  '.tt.........tt..',
  '.tt.........tt..',
  '.www.........www',
  '................',
]

const GUARD = [
  ...HEADS[1],
  '.....jjjjjjsr...',
  '....jjjjjjjrr...',
  '....jjjjjjjj....',
  '....jjjjjjss....',
  '....ooooooo.....',
  '....ttttttt.....',
  ...STANCE_LEGS,
]

const RECOVER = [
  ...HEADS[3],
  '.....jjjjjj.....',
  '....jjjjjjjjsr..',
  '....jjjjjjj.rr..',
  '....jjjjjjsr....',
  '....ooooooo.....',
  '....ttttttt.....',
  ...STANCE_LEGS,
]

const WIND_UP = [
  '................',
  ...HEADS[2],
  '.....jjjjjj.....',
  '...sjjjjjjjj....',
  '.rrjjjjjjjjj....',
  '.rrooooooooo....',
  '....ttttttttt...',
  '...tttt...tttt..',
  '..tttt.....tttt.',
  '..ttt.......ttt.',
  '.ttt.........tt.',
  '.tt..........tt.',
  '.tt..........tt.',
  '.www.........www',
  '................',
]

const THROW = [
  '................',
  ...HEADS[0],
  '.....jjjjjj.....',
  '....jjjjjjssssrr',
  '....jjjjjjssssrr',
  '....jjjjjjj.....',
  '....ooooooo.....',
  '...ttttttttt....',
  '..tttt...tttt...',
  '.tttt.....tttt..',
  'ttt........ttt..',
  'tt..........ttt.',
  'tt...........tt.',
  'www..........www',
  '................',
]

function parseSprite(lines) {
  const tones = new Uint8Array(SPRITE_WIDTH * SPRITE_HEIGHT)
  lines.forEach((line, row) => {
    for (let col = 0; col < SPRITE_WIDTH; col++) tones[row * SPRITE_WIDTH + col] = TONE_OF[line[col]] || 0
  })
  return tones
}

const RUN_SPRITES = RUN_LEGS.map((legs, frame) => parseSprite([...HEADS[frame], ...RUN_TORSO, ...legs]))
const POSE_SPRITES = {
  windup: parseSprite(WIND_UP),
  throw: parseSprite(THROW),
  recover: parseSprite(RECOVER),
  guard: parseSprite(GUARD),
}

export function spriteFor(fighter) {
  if (fighter.phase === 'run') return RUN_SPRITES[Math.floor(fighter.phaseTime * 10) % RUN_SPRITES.length]
  return POSE_SPRITES[fighter.phase]
}
