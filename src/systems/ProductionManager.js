import Decimal from 'break_infinity.js';
import { TIERS } from '../data/recipes.js';
import { UPGRADE_TYPES } from '../data/upgrades.js';

export class ProductionManager {
  constructor(gameState, economyManager) {
    this.state = gameState;
    this.economy = economyManager;
    this.market = null;
    this.producers = new Map();
  }

  setMarketManager(marketManager) {
    this.market = marketManager;
  }

  init() {
    for (const tier of TIERS) {
      for (const producer of tier.producers) {
        this.producers.set(producer.id, {
          ...producer,
          tierId: tier.id,
          progress: 0
        });
      }
    }
  }

  getEffectiveTime(producerId) {
    const speedLevel = this.state.getUpgradeLevel(producerId, 'speed');
    const speedMult = UPGRADE_TYPES.speed.effect(speedLevel);
    const producer = this.producers.get(producerId);
    return producer.baseTime / speedMult;
  }

  getBatchSize(producerId) {
    const batchLevel = this.state.getUpgradeLevel(producerId, 'batch');
    return new Decimal(UPGRADE_TYPES.batch.effect(batchLevel));
  }

  getSellPrice(producerId) {
    const qualityLevel = this.state.getUpgradeLevel(producerId, 'quality');
    const qualityMult = UPGRADE_TYPES.quality.effect(qualityLevel);
    const producer = this.producers.get(producerId);
    if (!producer.sellPrice) return null;
    return producer.sellPrice.times(qualityMult);
  }

  isAutoProduceEnabled(producerId) {
    const level = this.state.getUpgradeLevel(producerId, 'autoProduce');
    return UPGRADE_TYPES.autoProduce.effect(level);
  }

  isAutoSellEnabled(producerId) {
    const level = this.state.getUpgradeLevel(producerId, 'autoSell');
    return UPGRADE_TYPES.autoSell.effect(level);
  }

  isAutoBuyEnabled(producerId) {
    const level = this.state.getUpgradeLevel(producerId, 'autoBuy');
    return UPGRADE_TYPES.autoBuy.effect(level);
  }

  canProduce(producerId) {
    const producer = this.producers.get(producerId);
    if (!this.state.unlockedTiers.includes(producer.tierId)) return false;
    for (const input of producer.inputs) {
      if (this.state.getResource(input.resource).lt(input.amount)) return false;
    }
    return true;
  }

  consumeInputs(producerId) {
    const producer = this.producers.get(producerId);
    for (const input of producer.inputs) {
      this.state.removeResource(input.resource, input.amount);
    }
  }

  produceOutput(producerId) {
    const producer = this.producers.get(producerId);
    const batchSize = this.getBatchSize(producerId);
    const amount = producer.output.amount.times(batchSize);
    this.state.addResource(producer.output.resource, amount);

    const sellPrice = this.getSellPrice(producerId);
    if (sellPrice && this.isAutoSellEnabled(producerId)) {
      this.economy.earn(sellPrice.times(amount));
      this.state.stats.totalSold = this.state.stats.totalSold.plus(amount);
    }
  }

  update(delta) {
    for (const [id, producer] of this.producers) {
      if (!this.state.unlockedTiers.includes(producer.tierId)) continue;

      const isAuto = this.isAutoProduceEnabled(id);
      if (!isAuto) continue;

      const effectiveTime = this.getEffectiveTime(id);
      producer.progress += delta;

      while (producer.progress >= effectiveTime) {
        // Auto-buy materials if enabled
        if (this.isAutoBuyEnabled(id) && this.market) {
          this.market.autoBuyForProducer(producer);
        }

        if (!this.canProduce(id)) {
          producer.progress = Math.min(producer.progress, effectiveTime);
          break;
        }
        this.consumeInputs(id);
        this.produceOutput(id);
        producer.progress -= effectiveTime;
      }
    }
  }

  manualClick(producerId) {
    const producer = this.producers.get(producerId);
    if (!producer) return false;
    if (!this.state.unlockedTiers.includes(producer.tierId)) return false;
    if (this.canProduce(producerId)) {
      this.consumeInputs(producerId);
      this.produceOutput(producerId);
      return true;
    }
    return false;
  }

  sellResource(producerId) {
    const producer = this.producers.get(producerId);
    const sellPrice = this.getSellPrice(producerId);
    if (!sellPrice) return;

    const resource = producer.output.resource;
    const amount = this.state.getResource(resource);
    if (amount.lte(0)) return;

    this.economy.earn(sellPrice.times(amount));
    this.state.stats.totalSold = this.state.stats.totalSold.plus(amount);
    this.state.resources[resource] = new Decimal(0);
  }

  calculateOfflineProgress(elapsedMs) {
    const ticks = Math.floor(elapsedMs / 100);
    const maxTicks = 36000; // max 1 hour of offline
    for (let i = 0; i < Math.min(ticks, maxTicks); i++) {
      this.update(100);
    }
  }
}
