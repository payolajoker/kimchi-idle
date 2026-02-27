import Decimal from 'break_infinity.js';
import { getUpgradeCost, UPGRADE_TYPES } from '../data/upgrades.js';

export class EconomyManager {
  constructor(gameState) {
    this.state = gameState;
  }

  canAfford(cost) {
    return this.state.money.gte(cost);
  }

  spend(amount) {
    this.state.money = this.state.money.minus(amount);
  }

  earn(amount) {
    const boosted = amount.times(this.state.prestigeMultiplier);
    this.state.money = this.state.money.plus(boosted);
    this.state.stats.totalRevenue = this.state.stats.totalRevenue.plus(boosted);
  }

  canBuyUpgrade(producerId, upgradeType) {
    const level = this.state.getUpgradeLevel(producerId, upgradeType);
    const def = UPGRADE_TYPES[upgradeType];
    if (def.maxLevel && level >= def.maxLevel) return false;
    const cost = getUpgradeCost(upgradeType, level);
    return this.canAfford(cost);
  }

  buyUpgrade(producerId, upgradeType) {
    if (!this.canBuyUpgrade(producerId, upgradeType)) return false;
    const level = this.state.getUpgradeLevel(producerId, upgradeType);
    const cost = getUpgradeCost(upgradeType, level);
    this.spend(cost);
    this.state.setUpgradeLevel(producerId, upgradeType, level + 1);
    return true;
  }
}
