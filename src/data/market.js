import Decimal from 'break_infinity.js';

export const MARKET_ITEMS = [
  {
    id: 'pickledCabbage',
    name: '절인배추',
    icon: '🥒',
    price: new Decimal(5),
    availableFrom: 'tier2_making'
  },
  {
    id: 'kimchiPaste',
    name: '김치속',
    icon: '🌶️',
    price: new Decimal(5),
    availableFrom: 'tier2_making'
  },
  {
    id: 'cabbage',
    name: '배추',
    icon: '🥬',
    price: new Decimal(2),
    availableFrom: 'tier3_pickling'
  },
  {
    id: 'salt',
    name: '소금',
    icon: '🧂',
    price: new Decimal(1),
    availableFrom: 'tier3_pickling'
  },
  {
    id: 'seed',
    name: '씨앗',
    icon: '🌱',
    price: new Decimal(0.5),
    availableFrom: 'tier4_farm'
  }
];
