import type { AnimalKind } from '@ttg/core';

export type AnimalFrame = 'egg' | 'idle' | 'blink' | 'move' | 'action' | 'peck' | 'nibble';

// Crisp pixel palette for the seven meadow animals and their eggs.
export const ANIMAL_PALETTE: Record<string, string> = {
  '0': '#221e18',
  W: '#ffffff',

  g: '#d8ee9a',
  G: '#88cc52',
  f: '#64a840',
  F: '#3d742c',

  c: '#fffdf2',
  C: '#f5ecd4',
  m: '#d8c5a8',
  M: '#a88c6c',
  r: '#e24c3f',
  R: '#a83028',
  o: '#f2a438',
  O: '#c87620',

  y: '#ffea78',
  Y: '#ffd448',
  d: '#e8ae30',

  t: '#f0d4b2',
  T: '#d8ae82',
  b: '#b48458',
  p: '#f4a8a4',

  l: '#90dec0',
  L: '#58b896',
  e: '#368870',
  E: '#225e50',

  u: '#e8ccff',
  U: '#c496f4',
  v: '#9462cc',
  V: '#683ea0',

  h: '#9c6c46',
  H: '#764c2e',
  k: '#4e301c',

  s: '#dff4ff',
  S: '#9ed4f8',
  z: '#629cc8',
  P: '#f8ccc0',
  q: '#c47c6e',
  a: '#fce6b8',
  A: '#ebd09e',
};

// Grids per animal: egg, idle, blink/ear_twitch/wave, move (hop/walk/waddle/glide), action (crouch/flap/hide/curl).
export const ANIMAL_SPRITES: Record<AnimalKind, Record<Exclude<AnimalFrame, 'peck' | 'nibble'>, string[]>> = {
  frog: {
    egg: ['.FF.', 'FWGF', 'FGGF', 'FGfF', '.FF.'],
    idle: ['.FF.FF..', 'FW0FW0F.', 'FGGGGGGF', 'FGGFFFFF', 'FgFggggF', 'FF.FF.FF'],
    blink: ['.FF.FF..', 'F00F00F.', 'FGGGGGGF', 'FGGFFFFF', 'FgFggggF', 'FF.FF.FF'],
    move: ['...FF.FF.', '..FW0FW0F', '..FGGGGGF', '.FGGFFFFF', 'FGFggggF.', 'FF..FF.FF'],
    action: ['.FF.FF..', 'FW0FW0F.', 'FGGFFFFF', 'FgFggggF', 'FF.FF.FF'],
  },
  chicken: {
    egg: ['.MM.', 'MaAM', 'MAAM', 'MAmM', '.MM.'],
    idle: [
      '...rr...',
      '..MccM..',
      'M.Mc0oo.',
      'McMccrM.',
      'McccccM.',
      'McmccCM.',
      '.McccCM.',
      '..MMMM..',
      '..o..o..',
    ],
    blink: [
      '...rr...',
      '..MccM..',
      'M.McMoo.',
      'McMccrM.',
      'McccccM.',
      'McmccCM.',
      '.McccCM.',
      '..MMMM..',
      '..o..o..',
    ],
    move: [
      '...rr...',
      '..MccM..',
      'M.Mc0oo.',
      'McMccrM.',
      'McccccM.',
      'McmccCM.',
      '.McccCM.',
      '..MMMM..',
      '.o....o.',
    ],
    action: [
      '...rr...',
      'M.MccM..',
      'McMc0oo.',
      'McmccrM.',
      '.MmcccM.',
      '.MmccCM.',
      '.McccCM.',
      '..MMMM..',
      '..o..o..',
    ],
  },
  duckling: {
    egg: ['.zz.', 'zsSz', 'zSSz', 'zSSz', '.zz.'],
    idle: [
      '...ddd...',
      '..dyyYd..',
      '..dYY0d..',
      '..dYYYooo',
      'd..dYYd..',
      'dyYYYYYd.',
      '.dYYdYYd.',
      '..ddddd..',
      '...o.o...',
    ],
    blink: [
      '...ddd...',
      '..dyyYd..',
      '..dYYdd..',
      '..dYYYooo',
      'd..dYYd..',
      'dyYYYYYd.',
      '.dYYdYYd.',
      '..ddddd..',
      '...o.o...',
    ],
    move: [
      '...ddd...',
      '..dyyYd..',
      '..dYY0d..',
      '..dYYYooo',
      'd..dYYd..',
      'dyYYYYYd.',
      '.dYYdYYd.',
      '..ddddd..',
      '..o...o..',
    ],
    action: [
      '...ddd...',
      '..dyyYd..',
      'd.dYY0d..',
      'dydYYYooo',
      'dYydYYd..',
      '.dYYYYYd.',
      '.dYYYYYd.',
      '..ddddd..',
      '...o.o...',
    ],
  },
  rabbit: {
    egg: ['.qq.', 'qWPq', 'qPPq', 'qPpq', '.qq.'],
    idle: ['..b..b.', '..pb.Tb', '..pb.Tb', '..bTTb.', '..bT0Tb', '.btTTTp', 'WbTTTTb', '.bTTbTb', '..bbbb.'],
    blink: [
      '..b....',
      '..pb.bb',
      '..pb..b',
      '..bTTb.',
      '..bT0Tb',
      '.btTTTp',
      'WbTTTTb',
      '.bTTbTb',
      '..bbbb.',
    ],
    move: [
      '...bb.....',
      '...bpbbb..',
      '....bTpTbb',
      '.....bTT0b',
      'W..btTTTTp',
      '.WbtTTTTb.',
      '..bTTbTTb.',
      '.bb.....bb',
    ],
    action: ['...bbb....', '..bTpTb...', '.btTTT0Tb.', 'WbTTTTTTp.', '.bTTbTTb..', '..bbbbbb..'],
  },
  turtle: {
    egg: ['.EE.', 'ElLE', 'ELLE', 'ELeE', '.EE.'],
    idle: ['..EEEE....', '.ElLLLE.FF', 'ELLeLLEFG0', 'ELLLLLLFGF', '.EEEEEEEEE', '..F...F...'],
    blink: ['..EEEE....', '.ElLLLE.FF', 'ELLeLLEFGG', 'ELLLLLLFGF', '.EEEEEEEEE', '..F...F...'],
    move: ['..EEEE....', '.ElLLLE.FF', 'ELLeLLEFG0', 'ELLLLLLFGF', '.EEEEEEEEE', '...F...F..'],
    action: ['..EEEE..', '.ElLLLE.', 'ELLeLLLE', 'ELLLLLLE', '.EEEEEE.'],
  },
  snail: {
    egg: ['.VV.', 'VuUV', 'VUUV', 'VUvV', '.VV.'],
    idle: ['..VVV..0.0', '.VuUUV.T.T', 'VUVvUV.TTT', 'VUvVUV.TTb', '.VVVV.TTTb', 'bttttTTTTb', '.bbbbbbbb.'],
    blink: ['..VVV.....', '.VuUUV.0.0', 'VUVvUV.TTT', 'VUvVUV.TTb', '.VVVV.TTTb', 'bttttTTTTb', '.bbbbbbbb.'],
    move: ['..VVV.....', '.VuUUV.0.0', 'VUVvUV.T.T', 'VUvVUV.TTT', '.VVVV..TTb', 'bttttTTTTb', '.bbbbbbbbb'],
    action: ['.VVVV.', 'VuUUUV', 'VUVvUV', 'VUvVUV', '.VVVV.', '.bbbb.'],
  },
  hedgehog: {
    egg: ['.bb.', 'btTb', 'bTTb', 'bTbb', '.bb.'],
    idle: ['..k.k.k...', '.khkhkhk..', 'khHhHhHTb.', 'kHHkHHtT0b', 'khHhHHtTT0', '.kHHhHTbb.', '..b...b...'],
    blink: ['..k.k.k...', '.khkhkhk..', 'khHhHhHTb.', 'kHHkHHtTTb', 'khHhHHtTT0', '.kHHhHTbb.', '..b...b...'],
    move: ['..k.k.k...', '.khkhkhk..', 'khHhHhHTb.', 'kHHkHHtT0b', 'khHhHHtTT0', '.kHHhHTbb.', '.b.....b..'],
    action: ['..k.k.k.', '.khkhkhk', 'khHhHhHk', '.kHHkHHk', 'khHhHhtk', '.kHHhHHk', '..kkkk..'],
  },
};

// Lowered heads for pecking birds and nibbling turtles.
export const ANIMAL_INTERACTION_SPRITES: Partial<Record<AnimalKind, Partial<Record<AnimalFrame, string[]>>>> =
  {
    chicken: {
      peck: ['M...rr...', 'Mc.MccM..', 'MccMc0oo.', 'McmcccrM.', '.MccccCM.', '..MMMMMM.', '...o..o..'],
    },
    duckling: {
      peck: [
        'd.........',
        'd....ddd..',
        'dy..dyyYd.',
        'dyYYdYY0d.',
        '.dYYYYYYoo',
        '..dYYYYYd.',
        '...ddddd..',
        '....o..o..',
      ],
    },
    turtle: {
      nibble: ['..EEEE....', '.ElLLLE...', 'ELLeLLE...', 'ELLLLLLFF.', '.EEEEEEFG0', '..F...F.FF'],
    },
  };
