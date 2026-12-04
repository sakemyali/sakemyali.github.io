export const SPRITE_WIDTH = 37
export const SPRITE_HEIGHT = 24
export const BODY_LEFT = 3
export const BODY_WIDTH = 22
export const CHARGE_POINT = { col: 2.5, row: 15.5 }
export const PALM_POINT = { col: 36, row: 14 }
export const BALL_WIDTH = 17
export const BALL_HEIGHT = 9

const TONE_OF = { k: 1, r: 2, s: 3, h: 4, w: 5, g: 6, d: 7, n: 8, b: 9, c: 10, y: 11 }

const GUARD = [
  '............kkkkkkk..................',
  '...........khhhhhhhk.................',
  '..........khhhhhhhhhk................',
  '..........khhhhhhhhhk................',
  '.........krhrhrhrhrhk................',
  '....kkkkkrsrrrrrrrrrk................',
  '...krrrrrkshskkkssskk................',
  '....kkkrkkssswwkkskwk................',
  '.....krk..ksswwkkskwk................',
  '......k..kksssssssssk................',
  '........kwwksskkkkskk................',
  '.......kswwwkssssskwsk...............',
  '......kssswwwkkkkkwsssk..............',
  '.....krrsskwwgssgwkssrrk.............',
  '.....krrkkkwwwgsgwkkkrrk.............',
  '.....krsskkwwwwgwwkkssrk.............',
  '.....krrskkkkkkkkkkksrrk.............',
  '......kkkkkwkwkwwwkkkkk..............',
  '.........kwwkwwwwwwk.................',
  '........kwwwwwkwwwwwk................',
  '.......kkwwwwk.kwwwwkk...............',
  '.....kkssswsk...kwswsskk.............',
  '....ksssssssk...ksssssssk............',
  '....kkkkkkkkk...kkkkkkkkk............',
]

const RUN_A = [
  '............kkkkkkk..................',
  '...........khhhhhhhk.................',
  '..........khhhhhhhhhk................',
  '..........khhhhhhhhhk................',
  '.........krhrhrhrhrhk................',
  '....kkkkkrsrrrrrrrrrk................',
  '...krrrrrkshskkkssskk................',
  '....kkkrkkssswwkkskwk................',
  '.....krk..ksswwkkskwk................',
  '......k..kksssssssssk................',
  '........kwwksskkkkskk................',
  '.......kswwwkssssskwsk...............',
  '......kssswwwkkkkkwsssk..............',
  '.....krrsskwwgssgwkssrrk.............',
  '.....krrkkkwwwgsgwkkkrrk.............',
  '.....krsskkwwwwgwwkkssrk.............',
  '.....krrskkkkkkkkkkksrrk.............',
  '......kkkkkwkwkwwwkkkkk..............',
  '.........kwwkwwwwwwk.................',
  '.......kkwwwwwkwwwwwk................',
  '.....kkssswwwk.kwwwwkk...............',
  '....kssssssk....kwswsskk.............',
  '....kkkkkkkk....ksssssssk............',
  '................kkkkkkkkk............',
]

const RUN_B = [
  '............kkkkkkk..................',
  '...........khhhhhhhk.................',
  '..........khhhhhhhhhk................',
  '..........khhhhhhhhhk................',
  '.........krhrhrhrhrhk................',
  '....kkkkkrsrrrrrrrrrk................',
  '...krrrrrkshskkkssskk................',
  '....kkkrkkssswwkkskwk................',
  '.....krk..ksswwkkskwk................',
  '......k..kksssssssssk................',
  '........kwwksskkkkskk................',
  '.......kswwwkssssskwsk...............',
  '......kssswwwkkkkkwsssk..............',
  '.....krrsskwwgssgwkssrrk.............',
  '.....krrkkkwwwgsgwkkkrrk.............',
  '.....krsskkwwwwgwwkkssrk.............',
  '.....krrskkkkkkkkkkksrrk.............',
  '......kkkkkwkwkwwwkkkkk..............',
  '.........kwwkwwwwwwk.................',
  '..........kwwwkwwwwk.................',
  '..........kwwwkwwwk..................',
  '.........kkswskwswkk.................',
  '.........ksssskssssk.................',
  '.........kkkkkkkkkkk.................',
]

const WINDUP = [
  '.....................................',
  '.....................................',
  '..........kkkkkkk....................',
  '.........khhhhhhhk...................',
  '........khhhhhhhhhk..................',
  '........khhhhhhhhhk..................',
  '.......krhrhrhrhrhk..................',
  '..kkkkkrsrrrrrrrrrk..................',
  '.krrrrrkshskkkssskk..................',
  '..kkkrkkssswwkkskwk..................',
  '...krk..ksswwkkskwk..................',
  '.kkkkkkkksssssssssk..................',
  'krrrrsswkksskkkkskk..................',
  'krrsskwwwwgsswwwkssk.................',
  'ncccnkwwwwwgskkksssk.................',
  'ncycnkwwkkkkkssssssk.................',
  'ncccnkkkssssssssssk..................',
  'krrsssssssssskkkkk...................',
  'krrrrssskkkkkwwwwwk..................',
  '.kkkkkkkwwwwwkwwwwwwwk...............',
  '.......kwwwwkkkkwwwwkk...............',
  '.....kkssswsk...kwswsskk.............',
  '....ksssssssk...ksssssssk............',
  '....kkkkkkkkk...kkkkkkkkk............',
]

const RELEASE = [
  '.....................................',
  '...............kkkkkkk...............',
  '..............khhhhhhhk..............',
  '.............khhhhhhhhhk.............',
  '.............khhhhhhhhhk.............',
  '............krhrhrhrhrhk.............',
  '.......kkkkkrsrrrrrrrrrk.............',
  '......krrrrrkshskkkssskk.............',
  '......krrkkkkssswwkkskwk.............',
  '......kkk....ksswwkkskwk.............',
  '............kksssssssssk.....kkk.....',
  '..............ksskkkkskk....krssk....',
  '...........kwwwksssskskkkkkkkrsskccc.',
  '..........kwwwwwgsswksssssssssssccycb',
  '..........kwwwwwwgswkkddddddddddccycb',
  '..........kwwwwwwwgwkkkkkkkkkrddkccc.',
  '..........kkkkkkkkkkk.......krddk....',
  '..........kwwkwwwwwwk........kkk.....',
  '........kwwwwwwwwwwwwwk..............',
  '......kkwwwwwwkkkkwwwwwk.............',
  '....kkwwwwwwkk.....kwwwwk............',
  '.kkkwwwwwwkk.......kwwwwkkkk.........',
  'kssssssskk.........ksssssssk.........',
  'kkkkkkkkk.........kkkkkkkkk..........',
]

const BALL_A = [
  '.........nnnnn...',
  '..nnbbbbnbbbbbnn.',
  '........nbcccccbn',
  'nnbbbcccbccyyyccn',
  '.......nbcyyyyycn',
  'nnbbbcccbccyyyccn',
  '........nbcccccbn',
  '..nnbbbbnbbbbbnn.',
  '.........nnnnn...',
]

const BALL_B = [
  '.........nnnnn...',
  '....nnbbnbbbbbnn.',
  '........nbcccccbn',
  '..nbbcccbccyyyccn',
  '.......nbcyyyyycn',
  'nbbbbcccbccyyyccn',
  '........nbcccccbn',
  '.....nbbnbbbbbnn.',
  '.........nnnnn...',
]

function parse(lines, width) {
  const tones = new Uint8Array(width * lines.length)
  lines.forEach((line, row) => {
    for (let col = 0; col < width; col++) tones[row * width + col] = TONE_OF[line[col]] || 0
  })
  return tones
}

const parseSprite = (lines) => parse(lines, SPRITE_WIDTH)

const RUN_SPRITES = [RUN_A, RUN_B].map(parseSprite)
const GUARD_SPRITE = parseSprite(GUARD)
const POSE_SPRITES = {
  windup: parseSprite(WINDUP),
  throw: parseSprite(RELEASE),
  recover: GUARD_SPRITE,
  guard: GUARD_SPRITE,
}

export const BALL_SPRITES = [BALL_A, BALL_B].map((lines) => parse(lines, BALL_WIDTH))
const WALK_FRAMES_PER_SECOND = 5

export function spriteFor(fighter) {
  if (fighter.phase === 'walk') return RUN_SPRITES[Math.floor(fighter.phaseTime * WALK_FRAMES_PER_SECOND) % RUN_SPRITES.length]
  if (fighter.phase === 'appear') return GUARD_SPRITE
  return POSE_SPRITES[fighter.phase]
}
