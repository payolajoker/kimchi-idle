import { TIERS } from '../data/recipes.js';
import { MILESTONES } from '../data/milestones.js';

export class UnlockManager {
  constructor(gameState, economyManager) {
    this.state = gameState;
    this.economy = economyManager;
  }

  getNextTier() {
    for (const tier of TIERS) {
      if (!this.state.unlockedTiers.includes(tier.id)) {
        return tier;
      }
    }
    return null;
  }

  canUnlockNextTier() {
    const next = this.getNextTier();
    if (!next) return false;
    return this.economy.canAfford(next.unlockCost);
  }

  unlockNextTier() {
    const next = this.getNextTier();
    if (!next || !this.canUnlockNextTier()) return false;
    this.economy.spend(next.unlockCost);
    this.state.unlockedTiers.push(next.id);
    return true;
  }

  checkMilestones() {
    const newlyCompleted = [];
    for (const milestone of MILESTONES) {
      if (this.state.completedMilestones.includes(milestone.id)) continue;
      if (milestone.condition(this.state)) {
        this.state.completedMilestones.push(milestone.id);
        if (milestone.reward.fame) {
          this.state.fame = this.state.fame.plus(milestone.reward.fame);
        }
        newlyCompleted.push(milestone);
      }
    }
    return newlyCompleted;
  }
}
