import Decimal from 'break_infinity.js';
import { MARKET_ITEMS } from '../data/market.js';

export class MarketManager {
  constructor(gameState, economyManager) {
    this.state = gameState;
    this.economy = economyManager;
  }

  getAvailableItems() {
    return MARKET_ITEMS.filter(item =>
      this.state.unlockedTiers.includes(item.availableFrom)
    );
  }

  isMarketOpen() {
    return this.getAvailableItems().length > 0;
  }

  getItemPrice(itemId) {
    const item = MARKET_ITEMS.find(i => i.id === itemId);
    return item ? item.price : null;
  }

  canBuy(itemId, quantity = 1) {
    const item = MARKET_ITEMS.find(i => i.id === itemId);
    if (!item) return false;
    if (!this.state.unlockedTiers.includes(item.availableFrom)) return false;
    const totalCost = item.price.times(quantity);
    return this.economy.canAfford(totalCost);
  }

  buy(itemId, quantity = 1) {
    const item = MARKET_ITEMS.find(i => i.id === itemId);
    if (!item) return false;
    if (!this.state.unlockedTiers.includes(item.availableFrom)) return false;
    const totalCost = item.price.times(quantity);
    if (!this.economy.canAfford(totalCost)) return false;
    this.economy.spend(totalCost);
    this.state.addResource(itemId, quantity);
    return true;
  }

  autoBuyForProducer(producer) {
    for (const input of producer.inputs) {
      const current = this.state.getResource(input.resource);
      if (current.lt(input.amount)) {
        const needed = input.amount.minus(current).ceil();
        this.buy(input.resource, needed.toNumber());
      }
    }
  }
}
