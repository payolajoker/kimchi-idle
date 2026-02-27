import Decimal from 'break_infinity.js';

export const UPGRADE_TYPES = {
  speed: {
    name: '생산 속도',
    icon: '⚡',
    baseCost: new Decimal(10),
    costMultiplier: new Decimal(1.5),
    effect: (level) => 1 + level * 0.1
  },
  batch: {
    name: '배치 크기',
    icon: '📦',
    baseCost: new Decimal(25),
    costMultiplier: new Decimal(2),
    effect: (level) => 1 + level
  },
  quality: {
    name: '품질',
    icon: '⭐',
    baseCost: new Decimal(100),
    costMultiplier: new Decimal(3),
    effect: (level) => 1 + level * 0.2
  },
  autoProduce: {
    name: '자동 생산',
    icon: '🤖',
    baseCost: new Decimal(200),
    costMultiplier: new Decimal(1),
    maxLevel: 1,
    effect: (level) => level >= 1
  },
  autoSell: {
    name: '자동 판매',
    icon: '💰',
    baseCost: new Decimal(300),
    costMultiplier: new Decimal(1),
    maxLevel: 1,
    effect: (level) => level >= 1
  },
  autoBuy: {
    name: '자동 구매',
    icon: '🛒',
    baseCost: new Decimal(500),
    costMultiplier: new Decimal(1),
    maxLevel: 1,
    effect: (level) => level >= 1
  }
};

export function getUpgradeCost(type, currentLevel) {
  const def = UPGRADE_TYPES[type];
  return def.baseCost.times(def.costMultiplier.pow(currentLevel));
}
