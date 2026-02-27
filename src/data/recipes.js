import Decimal from 'break_infinity.js';

export const RESOURCES = {
  kimchi: { name: '배추김치', icon: '🥬' },
  kkakdugi: { name: '깍두기', icon: '🟧' },
  pickledCabbage: { name: '절인배추', icon: '🥒' },
  kimchiPaste: { name: '김치속', icon: '🌶️' },
  cabbage: { name: '배추', icon: '🥬' },
  salt: { name: '소금', icon: '🧂' },
  radish: { name: '무', icon: '⬜' },
  seed: { name: '씨앗', icon: '🌱' }
};

export const TIERS = [
  {
    id: 'tier1_jangdok',
    name: '장독대',
    icon: '🏺',
    unlockCost: new Decimal(0),
    producers: [
      {
        id: 'jangdok_kimchi',
        name: '장독대 배추김치',
        inputs: [],
        output: { resource: 'kimchi', amount: new Decimal(1) },
        baseTime: 3000,
        sellPrice: new Decimal(1)
      }
    ]
  },
  {
    id: 'tier2_making',
    name: '김치 제조',
    icon: '🧑‍🍳',
    unlockCost: new Decimal(500),
    producers: [
      {
        id: 'make_kimchi',
        name: '김치 담그기',
        inputs: [
          { resource: 'pickledCabbage', amount: new Decimal(1), buyCost: new Decimal(5) },
          { resource: 'kimchiPaste', amount: new Decimal(1), buyCost: new Decimal(5) }
        ],
        output: { resource: 'kimchi', amount: new Decimal(1) },
        baseTime: 2000,
        sellPrice: new Decimal(3)
      }
    ]
  },
  {
    id: 'tier3_pickling',
    name: '절임',
    icon: '🫙',
    unlockCost: new Decimal(5000),
    producers: [
      {
        id: 'pickle_cabbage',
        name: '배추 절이기',
        inputs: [
          { resource: 'cabbage', amount: new Decimal(1), buyCost: new Decimal(2) },
          { resource: 'salt', amount: new Decimal(1), buyCost: new Decimal(1) }
        ],
        output: { resource: 'pickledCabbage', amount: new Decimal(1) },
        baseTime: 5000,
        sellPrice: null
      }
    ]
  },
  {
    id: 'tier4_farm',
    name: '농장',
    icon: '🌾',
    unlockCost: new Decimal(50000),
    producers: [
      {
        id: 'grow_cabbage',
        name: '배추 재배',
        inputs: [
          { resource: 'seed', amount: new Decimal(1), buyCost: new Decimal(0.5) }
        ],
        output: { resource: 'cabbage', amount: new Decimal(1) },
        baseTime: 8000,
        sellPrice: null
      }
    ]
  },
  {
    id: 'tier5_mine',
    name: '소금광산',
    icon: '⛏️',
    unlockCost: new Decimal(200000),
    producers: [
      {
        id: 'mine_salt',
        name: '소금 채굴',
        inputs: [],
        output: { resource: 'salt', amount: new Decimal(1) },
        baseTime: 4000,
        sellPrice: null
      }
    ]
  }
];
