import Decimal from 'break_infinity.js';

export class GameState {
  constructor() {
    this.money = new Decimal(0);
    this.fame = new Decimal(0);
    this.resources = {};
    this.unlockedTiers = ['tier1_jangdok'];
    this.upgrades = {};
    this.completedMilestones = [];
    this.stats = {
      totalSold: new Decimal(0),
      totalRevenue: new Decimal(0),
      kkakdugiMade: new Decimal(0)
    };
    this.lastSaveTime = Date.now();
    this.prestigeMultiplier = new Decimal(1);
  }

  getResource(id) {
    if (!this.resources[id]) {
      this.resources[id] = new Decimal(0);
    }
    return this.resources[id];
  }

  addResource(id, amount) {
    this.resources[id] = this.getResource(id).plus(amount);
  }

  removeResource(id, amount) {
    this.resources[id] = this.getResource(id).minus(amount);
  }

  getUpgradeLevel(producerId, upgradeType) {
    const key = `${producerId}_${upgradeType}`;
    return this.upgrades[key] || 0;
  }

  setUpgradeLevel(producerId, upgradeType, level) {
    const key = `${producerId}_${upgradeType}`;
    this.upgrades[key] = level;
  }
}
