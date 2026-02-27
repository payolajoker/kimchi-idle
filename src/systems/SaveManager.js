import Decimal from 'break_infinity.js';

const SAVE_KEY = 'kimchi_idle_save';

export class SaveManager {
  constructor(gameState) {
    this.state = gameState;
  }

  serialize() {
    return JSON.stringify({
      version: 1,
      money: this.state.money.toString(),
      fame: this.state.fame.toString(),
      resources: Object.fromEntries(
        Object.entries(this.state.resources).map(([k, v]) => [k, v.toString()])
      ),
      unlockedTiers: this.state.unlockedTiers,
      upgrades: this.state.upgrades,
      completedMilestones: this.state.completedMilestones,
      stats: {
        totalSold: this.state.stats.totalSold.toString(),
        totalRevenue: this.state.stats.totalRevenue.toString(),
        kkakdugiMade: this.state.stats.kkakdugiMade.toString()
      },
      prestigeMultiplier: this.state.prestigeMultiplier.toString(),
      savedAt: Date.now()
    });
  }

  deserialize(json) {
    const data = JSON.parse(json);
    this.state.money = new Decimal(data.money);
    this.state.fame = new Decimal(data.fame);
    this.state.resources = Object.fromEntries(
      Object.entries(data.resources).map(([k, v]) => [k, new Decimal(v)])
    );
    this.state.unlockedTiers = data.unlockedTiers;
    this.state.upgrades = data.upgrades;
    this.state.completedMilestones = data.completedMilestones;
    this.state.stats = {
      totalSold: new Decimal(data.stats.totalSold),
      totalRevenue: new Decimal(data.stats.totalRevenue),
      kkakdugiMade: new Decimal(data.stats.kkakdugiMade)
    };
    this.state.prestigeMultiplier = new Decimal(data.prestigeMultiplier);
    this.state.lastSaveTime = data.savedAt;
    return Date.now() - data.savedAt;
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, this.serialize());
      return true;
    } catch (e) {
      console.error('Save failed:', e);
      return false;
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return this.deserialize(raw);
    } catch (e) {
      console.error('Load failed:', e);
      return null;
    }
  }

  exportSave() {
    return btoa(this.serialize());
  }

  importSave(base64) {
    const json = atob(base64);
    return this.deserialize(json);
  }

  deleteSave() {
    localStorage.removeItem(SAVE_KEY);
  }
}
