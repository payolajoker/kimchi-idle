import Decimal from 'break_infinity.js';

export const MILESTONES = [
  {
    id: 'sell_100',
    name: '김치 100개 판매',
    description: '김치를 100개 판매하세요',
    condition: (state) => state.stats.totalSold.gte(100),
    reward: { fame: new Decimal(1) }
  },
  {
    id: 'sell_1000',
    name: '김치 1,000개 판매',
    description: '김치를 1,000개 판매하세요',
    condition: (state) => state.stats.totalSold.gte(1000),
    reward: { fame: new Decimal(3) }
  },
  {
    id: 'unlock_tier2',
    name: '김치 장인',
    description: '김치 제조를 해금하세요',
    condition: (state) => state.unlockedTiers.includes('tier2_making'),
    reward: { fame: new Decimal(2) }
  },
  {
    id: 'unlock_tier3',
    name: '절임의 달인',
    description: '절임을 해금하세요',
    condition: (state) => state.unlockedTiers.includes('tier3_pickling'),
    reward: { fame: new Decimal(3) }
  },
  {
    id: 'self_sufficient',
    name: '완전 자급자족',
    description: '소금광산까지 해금하세요',
    condition: (state) => state.unlockedTiers.includes('tier5_mine'),
    reward: { fame: new Decimal(10) }
  },
  {
    id: 'revenue_10k',
    name: '만원의 행복',
    description: '총 매출 ₩10,000 달성',
    condition: (state) => state.stats.totalRevenue.gte(10000),
    reward: { fame: new Decimal(2) }
  },
  {
    id: 'revenue_1m',
    name: '김치 재벌',
    description: '총 매출 ₩1,000,000 달성',
    condition: (state) => state.stats.totalRevenue.gte(1000000),
    reward: { fame: new Decimal(5) }
  }
];
