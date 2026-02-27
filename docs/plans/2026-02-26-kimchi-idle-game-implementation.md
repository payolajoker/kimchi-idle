# 김치명가 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a browser-based idle game where players start by selling kimchi from a jar and progressively unlock deeper production chains, from making kimchi to growing cabbage.

**Architecture:** Single-screen factory layout using Phaser.js with Vite bundler. Production lines stack vertically. Game state managed by dedicated manager classes (Production, Economy, Unlock, Save). Data-driven design with JSON config files for recipes, upgrades, and milestones.

**Tech Stack:** Phaser 3.90, Vite 6, break_infinity.js, ES modules

**Design Doc:** `docs/plans/2026-02-26-kimchi-idle-game-design.md`

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `index.html`
- Create: `src/main.js`
- Create: `.claude/launch.json`
- Create: `.gitignore`

**Step 1: Initialize package.json**

```json
{
  "name": "kimchi-idle",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "phaser": "^3.90.0",
    "break_infinity.js": "^2.2.0"
  },
  "devDependencies": {
    "vite": "^6.0.0"
  }
}
```

**Step 2: Create vite.config.js**

```javascript
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser']
        }
      }
    }
  },
  server: {
    port: 8080
  }
});
```

**Step 3: Create index.html**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>김치명가</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #1a1a2e; display: flex; justify-content: center; align-items: center; min-height: 100vh; overflow: hidden; }
    #game-container { width: 100%; height: 100%; }
  </style>
</head>
<body>
  <div id="game-container"></div>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

**Step 4: Create src/main.js with minimal Phaser config**

```javascript
import { Game, AUTO, Scale } from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { GameScene } from './scenes/GameScene.js';

const config = {
  type: AUTO,
  parent: 'game-container',
  width: 540,
  height: 960,
  backgroundColor: '#1a1a2e',
  scale: {
    mode: Scale.FIT,
    autoCenter: Scale.CENTER_BOTH
  },
  scene: [BootScene, GameScene]
};

new Game(config);
```

**Step 5: Create placeholder scenes**

`src/scenes/BootScene.js`:
```javascript
import { Scene } from 'phaser';

export class BootScene extends Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this.scene.start('GameScene');
  }
}
```

`src/scenes/GameScene.js`:
```javascript
import { Scene } from 'phaser';

export class GameScene extends Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.add.text(270, 480, '김치명가', {
      fontSize: '48px',
      color: '#e94560',
      fontFamily: 'sans-serif'
    }).setOrigin(0.5);
  }
}
```

**Step 6: Create .gitignore**

```
node_modules/
dist/
.DS_Store
```

**Step 7: Create .claude/launch.json**

```json
{
  "version": "0.0.1",
  "configurations": [
    {
      "name": "kimchi-dev",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "dev"],
      "port": 8080
    }
  ]
}
```

**Step 8: Install dependencies and verify**

Run: `npm install`
Expected: node_modules created, no errors

**Step 9: Start dev server and verify**

Run: `npm run dev`
Expected: Vite dev server on http://localhost:8080, Phaser canvas shows "김치명가" text

**Step 10: Commit**

```bash
git init
git add package.json vite.config.js index.html src/ .gitignore .claude/launch.json docs/
git commit -m "feat: scaffold Phaser.js + Vite project for kimchi idle game"
```

---

## Task 2: Game Data Layer

**Files:**
- Create: `src/data/recipes.js`
- Create: `src/data/upgrades.js`
- Create: `src/data/milestones.js`

**Step 1: Create recipes data**

`src/data/recipes.js`:
```javascript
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
```

**Step 2: Create upgrades data**

`src/data/upgrades.js`:
```javascript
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
  auto: {
    name: '자동화',
    icon: '🤖',
    baseCost: new Decimal(200),
    costMultiplier: new Decimal(1),
    maxLevel: 1,
    effect: (level) => level >= 1
  }
};

export function getUpgradeCost(type, currentLevel) {
  const def = UPGRADE_TYPES[type];
  return def.baseCost.times(def.costMultiplier.pow(currentLevel));
}
```

**Step 3: Create milestones data**

`src/data/milestones.js`:
```javascript
import Decimal from 'break_infinity.js';

export const MILESTONES = [
  { id: 'sell_100', name: '김치 100개 판매', condition: (state) => state.stats.totalSold.gte(100), reward: { fame: new Decimal(1) } },
  { id: 'first_kkakdugi', name: '첫 깍두기 생산', condition: (state) => state.stats.kkakdugiMade.gte(1), reward: { fame: new Decimal(2) } },
  { id: 'self_sufficient', name: '완전 자급자족', condition: (state) => state.unlockedTiers.includes('tier5_mine'), reward: { fame: new Decimal(10) } },
  { id: 'revenue_1m', name: '총 매출 ₩1,000,000', condition: (state) => state.stats.totalRevenue.gte(1000000), reward: { fame: new Decimal(5) } }
];
```

**Step 4: Commit**

```bash
git add src/data/
git commit -m "feat: add game data layer (recipes, upgrades, milestones)"
```

---

## Task 3: Core Game State & Economy Manager

**Files:**
- Create: `src/systems/GameState.js`
- Create: `src/systems/EconomyManager.js`

**Step 1: Create GameState**

`src/systems/GameState.js`:
```javascript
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
```

**Step 2: Create EconomyManager**

`src/systems/EconomyManager.js`:
```javascript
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
```

**Step 3: Commit**

```bash
git add src/systems/
git commit -m "feat: add GameState and EconomyManager"
```

---

## Task 4: Production Manager

**Files:**
- Create: `src/systems/ProductionManager.js`

**Step 1: Create ProductionManager**

`src/systems/ProductionManager.js`:
```javascript
import Decimal from 'break_infinity.js';
import { TIERS } from '../data/recipes.js';
import { UPGRADE_TYPES } from '../data/upgrades.js';

export class ProductionManager {
  constructor(gameState, economyManager) {
    this.state = gameState;
    this.economy = economyManager;
    this.producers = new Map();
  }

  init() {
    for (const tier of TIERS) {
      for (const producer of tier.producers) {
        this.producers.set(producer.id, {
          ...producer,
          tierId: tier.id,
          progress: 0,
          active: true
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

  isAutoEnabled(producerId) {
    const autoLevel = this.state.getUpgradeLevel(producerId, 'auto');
    return UPGRADE_TYPES.auto.effect(autoLevel);
  }

  canProduce(producerId) {
    const producer = this.producers.get(producerId);
    if (!this.state.unlockedTiers.includes(producer.tierId)) return false;
    for (const input of producer.inputs) {
      if (input.buyCost) {
        if (!this.economy.canAfford(input.buyCost.times(input.amount))) return false;
      } else {
        if (this.state.getResource(input.resource).lt(input.amount)) return false;
      }
    }
    return true;
  }

  consumeInputs(producerId) {
    const producer = this.producers.get(producerId);
    for (const input of producer.inputs) {
      if (input.buyCost) {
        this.economy.spend(input.buyCost.times(input.amount));
      } else {
        this.state.removeResource(input.resource, input.amount);
      }
    }
  }

  produceOutput(producerId) {
    const producer = this.producers.get(producerId);
    const batchSize = this.getBatchSize(producerId);
    const amount = producer.output.amount.times(batchSize);
    this.state.addResource(producer.output.resource, amount);

    const sellPrice = this.getSellPrice(producerId);
    if (sellPrice && this.isAutoEnabled(producerId)) {
      this.economy.earn(sellPrice.times(amount));
      this.state.stats.totalSold = this.state.stats.totalSold.plus(amount);
    }
  }

  update(delta) {
    for (const [id, producer] of this.producers) {
      if (!this.state.unlockedTiers.includes(producer.tierId)) continue;
      if (!this.isAutoEnabled(id) && !producer.manualTriggered) continue;

      const effectiveTime = this.getEffectiveTime(id);

      producer.progress += delta;

      while (producer.progress >= effectiveTime) {
        if (!this.canProduce(id)) {
          producer.progress = effectiveTime;
          break;
        }
        this.consumeInputs(id);
        this.produceOutput(id);
        producer.progress -= effectiveTime;
        producer.manualTriggered = false;
      }
    }
  }

  manualClick(producerId) {
    const producer = this.producers.get(producerId);
    if (!producer) return;
    if (this.canProduce(producerId)) {
      this.consumeInputs(producerId);
      this.produceOutput(producerId);
    }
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
    for (let i = 0; i < Math.min(ticks, 36000); i++) {
      this.update(100);
    }
  }
}
```

**Step 2: Commit**

```bash
git add src/systems/ProductionManager.js
git commit -m "feat: add ProductionManager with production, clicking, offline progress"
```

---

## Task 5: Unlock Manager

**Files:**
- Create: `src/systems/UnlockManager.js`

**Step 1: Create UnlockManager**

`src/systems/UnlockManager.js`:
```javascript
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
```

**Step 2: Commit**

```bash
git add src/systems/UnlockManager.js
git commit -m "feat: add UnlockManager for tier unlocking and milestones"
```

---

## Task 6: Save Manager

**Files:**
- Create: `src/systems/SaveManager.js`

**Step 1: Create SaveManager**

`src/systems/SaveManager.js`:
```javascript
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
    localStorage.setItem(SAVE_KEY, this.serialize());
  }

  load() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return this.deserialize(raw);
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
```

**Step 2: Commit**

```bash
git add src/systems/SaveManager.js
git commit -m "feat: add SaveManager with localStorage, export/import"
```

---

## Task 7: Boot Scene with Asset Loading

**Files:**
- Modify: `src/scenes/BootScene.js`

**Step 1: Update BootScene to show loading text**

`src/scenes/BootScene.js`:
```javascript
import { Scene } from 'phaser';

export class BootScene extends Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    const text = this.add.text(270, 480, '로딩중...', {
      fontSize: '32px',
      color: '#e94560',
      fontFamily: 'sans-serif'
    }).setOrigin(0.5);

    this.load.on('progress', (value) => {
      text.setText(`로딩중... ${Math.round(value * 100)}%`);
    });

    // Future: load sprite assets here
    // this.load.image('jangdok', 'assets/sprites/jangdok.png');
  }

  create() {
    this.scene.start('GameScene');
  }
}
```

**Step 2: Commit**

```bash
git add src/scenes/BootScene.js
git commit -m "feat: update BootScene with loading progress"
```

---

## Task 8: Main GameScene - UI Framework

**Files:**
- Modify: `src/scenes/GameScene.js`

This is the largest task. Build the main game UI with header, production lines, and bottom menu.

**Step 1: Implement GameScene with full game loop**

`src/scenes/GameScene.js`:
```javascript
import { Scene } from 'phaser';
import Decimal from 'break_infinity.js';
import { GameState } from '../systems/GameState.js';
import { EconomyManager } from '../systems/EconomyManager.js';
import { ProductionManager } from '../systems/ProductionManager.js';
import { UnlockManager } from '../systems/UnlockManager.js';
import { SaveManager } from '../systems/SaveManager.js';
import { TIERS } from '../data/recipes.js';

const COLORS = {
  bg: 0x1a1a2e,
  headerBg: 0x16213e,
  lineBg: 0x0f3460,
  accent: 0xe94560,
  text: '#ffffff',
  textDim: '#aaaaaa',
  gold: '#ffd700',
  locked: '#666666',
  button: 0x533483,
  buttonHover: 0x7b2d8e
};

export class GameScene extends Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.gameState = new GameState();
    this.economy = new EconomyManager(this.gameState);
    this.production = new ProductionManager(this.gameState, this.economy);
    this.unlocks = new UnlockManager(this.gameState, this.economy);
    this.saveManager = new SaveManager(this.gameState);

    this.production.init();

    // Load save
    const offlineMs = this.saveManager.load();
    if (offlineMs) {
      this.production.calculateOfflineProgress(offlineMs);
    }

    // Auto-save every 30 seconds
    this.time.addEvent({
      delay: 30000,
      callback: () => this.saveManager.save(),
      loop: true
    });

    this.createUI();
    this.updateUI();
  }

  createUI() {
    // Header
    this.add.rectangle(270, 30, 540, 60, COLORS.headerBg);
    this.add.text(20, 15, '김치명가', {
      fontSize: '28px', color: COLORS.text, fontFamily: 'sans-serif', fontStyle: 'bold'
    });
    this.moneyText = this.add.text(520, 15, '₩0', {
      fontSize: '22px', color: COLORS.gold, fontFamily: 'sans-serif'
    }).setOrigin(1, 0);
    this.fameText = this.add.text(520, 40, '★0', {
      fontSize: '16px', color: '#ff9800', fontFamily: 'sans-serif'
    }).setOrigin(1, 0);

    // Production lines area (scrollable later)
    this.lineContainer = this.add.container(0, 70);
    this.lineElements = [];
    this.createProductionLines();

    // Bottom menu
    this.createBottomMenu();
  }

  createProductionLines() {
    let y = 0;
    const lineHeight = 120;

    for (const tier of TIERS) {
      const isUnlocked = this.gameState.unlockedTiers.includes(tier.id);
      const lineGroup = {};

      // Background
      const bg = this.add.rectangle(270, y + lineHeight / 2, 520, lineHeight - 10, isUnlocked ? COLORS.lineBg : 0x333333, isUnlocked ? 0.8 : 0.3);
      bg.setStrokeStyle(1, isUnlocked ? COLORS.accent : 0x555555);
      this.lineContainer.add(bg);

      if (isUnlocked) {
        const producer = tier.producers[0];

        // Tier icon and name
        const tierLabel = this.add.text(30, y + 15, `${tier.icon} ${tier.name}`, {
          fontSize: '20px', color: COLORS.text, fontFamily: 'sans-serif', fontStyle: 'bold'
        });
        this.lineContainer.add(tierLabel);

        // Production info
        const infoText = this.add.text(30, y + 45, '', {
          fontSize: '14px', color: COLORS.textDim, fontFamily: 'sans-serif'
        });
        this.lineContainer.add(infoText);
        lineGroup.infoText = infoText;

        // Progress bar background
        const progressBg = this.add.rectangle(270, y + 85, 400, 16, 0x222222);
        this.lineContainer.add(progressBg);

        // Progress bar fill
        const progressFill = this.add.rectangle(70, y + 85, 0, 14, COLORS.accent);
        progressFill.setOrigin(0, 0.5);
        this.lineContainer.add(progressFill);
        lineGroup.progressFill = progressFill;

        // Click button
        const clickBtn = this.add.rectangle(490, y + 50, 60, 40, COLORS.button)
          .setInteractive({ useHandCursor: true });
        clickBtn.on('pointerover', () => clickBtn.setFillStyle(COLORS.buttonHover));
        clickBtn.on('pointerout', () => clickBtn.setFillStyle(COLORS.button));
        clickBtn.on('pointerdown', () => {
          this.production.manualClick(producer.id);
          if (producer.sellPrice && !this.production.isAutoEnabled(producer.id)) {
            this.production.sellResource(producer.id);
          }
        });
        this.lineContainer.add(clickBtn);
        const clickLabel = this.add.text(490, 50 + y, '클릭', {
          fontSize: '14px', color: COLORS.text, fontFamily: 'sans-serif'
        }).setOrigin(0.5);
        this.lineContainer.add(clickLabel);

        lineGroup.producerId = producer.id;
      } else {
        // Locked tier
        const lockText = this.add.text(270, y + lineHeight / 2, `🔒 ${tier.name} - ₩${tier.unlockCost.toString()} 필요`, {
          fontSize: '18px', color: COLORS.locked, fontFamily: 'sans-serif'
        }).setOrigin(0.5);
        this.lineContainer.add(lockText);
        lineGroup.lockText = lockText;

        // Unlock button (becomes visible when affordable)
        const unlockBtn = this.add.rectangle(270, y + lineHeight / 2 + 30, 120, 30, COLORS.accent, 0)
          .setInteractive({ useHandCursor: true });
        unlockBtn.on('pointerdown', () => {
          if (this.unlocks.canUnlockNextTier()) {
            this.unlocks.unlockNextTier();
            this.rebuildLines();
          }
        });
        this.lineContainer.add(unlockBtn);
        const unlockLabel = this.add.text(270, y + lineHeight / 2 + 30, '해금하기', {
          fontSize: '14px', color: COLORS.text, fontFamily: 'sans-serif'
        }).setOrigin(0.5).setAlpha(0);
        this.lineContainer.add(unlockLabel);
        lineGroup.unlockBtn = unlockBtn;
        lineGroup.unlockLabel = unlockLabel;
        lineGroup.tierId = tier.id;
      }

      lineGroup.bg = bg;
      this.lineElements.push(lineGroup);
      y += lineHeight;
    }
  }

  rebuildLines() {
    this.lineContainer.removeAll(true);
    this.lineElements = [];
    this.createProductionLines();
  }

  createBottomMenu() {
    const y = 900;
    this.add.rectangle(270, y + 30, 540, 60, COLORS.headerBg);

    const buttons = [
      { label: '업그레이드', x: 90 },
      { label: '마일스톤', x: 270 },
      { label: '설정', x: 450 }
    ];

    for (const btn of buttons) {
      const rect = this.add.rectangle(btn.x, y + 30, 160, 40, COLORS.button)
        .setInteractive({ useHandCursor: true });
      rect.on('pointerover', () => rect.setFillStyle(COLORS.buttonHover));
      rect.on('pointerout', () => rect.setFillStyle(COLORS.button));
      this.add.text(btn.x, y + 30, btn.label, {
        fontSize: '16px', color: COLORS.text, fontFamily: 'sans-serif'
      }).setOrigin(0.5);
    }
  }

  update(time, delta) {
    this.production.update(delta);
    this.unlocks.checkMilestones();
    this.updateUI();
  }

  updateUI() {
    this.moneyText.setText(`₩${this.formatNumber(this.gameState.money)}`);
    this.fameText.setText(`★${this.formatNumber(this.gameState.fame)}`);

    for (const el of this.lineElements) {
      if (el.producerId) {
        const prod = this.production.producers.get(el.producerId);
        const effectiveTime = this.production.getEffectiveTime(el.producerId);
        const perSec = (1000 / effectiveTime).toFixed(1);
        const resource = this.gameState.getResource(prod.output.resource);
        const sellPrice = this.production.getSellPrice(el.producerId);
        const auto = this.production.isAutoEnabled(el.producerId) ? ' [자동]' : '';

        let info = `${perSec}/s | 재고: ${this.formatNumber(resource)}`;
        if (sellPrice) info += ` | ₩${this.formatNumber(sellPrice)}/개${auto}`;
        el.infoText.setText(info);

        // Progress bar
        const progress = Math.min(prod.progress / effectiveTime, 1);
        el.progressFill.width = 400 * progress;
      }

      if (el.unlockBtn) {
        const next = this.unlocks.getNextTier();
        if (next && next.id === el.tierId && this.unlocks.canUnlockNextTier()) {
          el.unlockBtn.setFillStyle(COLORS.accent, 1);
          el.unlockLabel.setAlpha(1);
        } else {
          el.unlockBtn.setFillStyle(COLORS.accent, 0);
          el.unlockLabel.setAlpha(0);
        }
      }
    }
  }

  formatNumber(decimal) {
    if (!(decimal instanceof Decimal)) decimal = new Decimal(decimal);
    if (decimal.lt(1000)) return decimal.toFixed(0);
    if (decimal.lt(1e6)) return (decimal.toNumber() / 1000).toFixed(1) + 'K';
    if (decimal.lt(1e9)) return (decimal.toNumber() / 1e6).toFixed(1) + 'M';
    return decimal.toExponential(2);
  }
}
```

**Step 2: Verify the game runs**

Run: `npm run dev`
Expected: Game shows header with ₩0, Tier 1 production line with click button, locked tiers below

**Step 3: Commit**

```bash
git add src/scenes/GameScene.js
git commit -m "feat: implement main GameScene with full UI and game loop"
```

---

## Task 9: Polish & Integration Testing

**Files:**
- Modify: various files for bug fixes found during testing

**Step 1: Manual test checklist**

- [ ] Game loads and shows "김치명가" header
- [ ] Clicking the Tier 1 button produces kimchi and earns ₩
- [ ] Money counter updates in real-time
- [ ] After earning ₩500, Tier 2 unlock button appears
- [ ] Unlocking Tier 2 rebuilds the UI and shows the new production line
- [ ] Auto-production works after buying auto upgrade
- [ ] Saving works (refresh browser, progress persists)
- [ ] Offline progress calculates on reload

**Step 2: Fix any issues found during testing**

**Step 3: Final commit**

```bash
git add -A
git commit -m "feat: complete MVP with Tier 1-5 production chain, upgrades, and save system"
```

---

---

## Task 10: Market Data Layer

**Goal:** 재료 시장 데이터를 분리하고, 기존 recipes.js에서 자동 구매(buyCost) 제거.

**Files:**
- Create: `src/data/market.js`
- Modify: `src/data/recipes.js` — producer.inputs에서 buyCost 제거, 순수 재고 소모로 변경

**Step 1: Create market.js**

`src/data/market.js`:
```javascript
import Decimal from 'break_infinity.js';

// 시장 품목: Tier 해금에 따라 등장
export const MARKET_ITEMS = [
  {
    id: 'pickledCabbage',
    name: '절인배추',
    icon: '🥒',
    price: new Decimal(5),
    availableFrom: 'tier2_making'     // Tier 2 해금 시 시장에 등장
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
```

**Step 2: Modify recipes.js — inputs에서 buyCost 제거**

변경 전:
```javascript
inputs: [
  { resource: 'pickledCabbage', amount: new Decimal(1), buyCost: new Decimal(5) },
  { resource: 'kimchiPaste', amount: new Decimal(1), buyCost: new Decimal(5) }
]
```

변경 후:
```javascript
inputs: [
  { resource: 'pickledCabbage', amount: new Decimal(1) },
  { resource: 'kimchiPaste', amount: new Decimal(1) }
]
```

모든 Tier의 inputs에서 buyCost를 제거. 이제 inputs는 순수하게 "재고에서 이만큼 소모"만 의미.

**Step 3: 판매가 밸런스 조정**

기존 ₩3 → ₩15로 상향 (재료를 직접 사야 하므로 마진 확보 필요).

**Step 4: Commit**

```bash
git add src/data/market.js src/data/recipes.js
git commit -m "feat: add market data layer, remove buyCost from recipes"
```

---

## Task 11: MarketManager 시스템

**Goal:** 재료 구매 로직을 전담하는 MarketManager 생성.

**Files:**
- Create: `src/systems/MarketManager.js`

**Step 1: Create MarketManager**

`src/systems/MarketManager.js`:
```javascript
import Decimal from 'break_infinity.js';
import { MARKET_ITEMS } from '../data/market.js';

export class MarketManager {
  constructor(gameState, economyManager) {
    this.state = gameState;
    this.economy = economyManager;
  }

  // 현재 해금된 Tier에서 구매 가능한 품목 반환
  getAvailableItems() {
    return MARKET_ITEMS.filter(item =>
      this.state.unlockedTiers.includes(item.availableFrom)
    );
  }

  // 특정 재료의 구매 가격 (할인 적용 가능)
  getPrice(itemId, quantity) {
    const item = MARKET_ITEMS.find(i => i.id === itemId);
    if (!item) return null;
    return item.price.times(quantity);
  }

  // 구매 가능 여부
  canBuy(itemId, quantity) {
    const cost = this.getPrice(itemId, quantity);
    if (!cost) return false;
    const item = MARKET_ITEMS.find(i => i.id === itemId);
    if (!this.state.unlockedTiers.includes(item.availableFrom)) return false;
    return this.economy.canAfford(cost);
  }

  // 구매 실행
  buy(itemId, quantity) {
    if (!this.canBuy(itemId, quantity)) return false;
    const cost = this.getPrice(itemId, quantity);
    this.economy.spend(cost);
    this.state.addResource(itemId, new Decimal(quantity));
    return true;
  }

  // 자동 구매: 재고가 threshold 이하이면 자동으로 구매
  autoBuy(itemId, threshold, batchSize) {
    const current = this.state.getResource(itemId);
    if (current.lte(threshold)) {
      this.buy(itemId, batchSize);
    }
  }
}
```

**Step 2: Commit**

```bash
git add src/systems/MarketManager.js
git commit -m "feat: add MarketManager for material purchasing"
```

---

## Task 12: ProductionManager 리팩토링

**Goal:** 자동 구매(buyCost) 로직을 제거하고, 순수 재고 소모 방식으로 전환.

**Files:**
- Modify: `src/systems/ProductionManager.js`

**Step 1: canProduce에서 buyCost 분기 제거**

변경 전:
```javascript
for (const input of producer.inputs) {
  if (input.buyCost) {
    if (!this.economy.canAfford(input.buyCost.times(input.amount))) return false;
  } else {
    if (this.state.getResource(input.resource).lt(input.amount)) return false;
  }
}
```

변경 후:
```javascript
for (const input of producer.inputs) {
  if (this.state.getResource(input.resource).lt(input.amount)) return false;
}
```

**Step 2: consumeInputs에서 buyCost 분기 제거**

변경 전:
```javascript
for (const input of producer.inputs) {
  if (input.buyCost) {
    this.economy.spend(input.buyCost.times(input.amount));
  } else {
    this.state.removeResource(input.resource, input.amount);
  }
}
```

변경 후:
```javascript
for (const input of producer.inputs) {
  this.state.removeResource(input.resource, input.amount);
}
```

**Step 3: 자동 구매 업그레이드 연동 (update 루프에서)**

자동 구매 업그레이드가 있는 생산 라인은, 생산 전 MarketManager를 통해 재고 보충.

**Step 4: Commit**

```bash
git add src/systems/ProductionManager.js
git commit -m "refactor: remove buyCost from production, use inventory-only consumption"
```

---

## Task 13: 업그레이드 데이터 수정

**Goal:** 자동화를 3단계(자동생산, 자동구매, 자동판매)로 분리.

**Files:**
- Modify: `src/data/upgrades.js`

**Step 1: 기존 auto → autoProduce, autoBuy, autoSell로 분리**

```javascript
autoProduce: {
  name: '자동 생산',
  icon: '⚙️',
  baseCost: new Decimal(150),
  costMultiplier: new Decimal(1),
  maxLevel: 1,
  effect: (level) => level >= 1
},
autoBuy: {
  name: '자동 구매',
  icon: '🛒',
  baseCost: new Decimal(300),
  costMultiplier: new Decimal(1),
  maxLevel: 1,
  effect: (level) => level >= 1
},
autoSell: {
  name: '자동 판매',
  icon: '💰',
  baseCost: new Decimal(250),
  costMultiplier: new Decimal(1),
  maxLevel: 1,
  effect: (level) => level >= 1
}
```

**Step 2: Commit**

```bash
git add src/data/upgrades.js
git commit -m "feat: split auto upgrade into autoProduce, autoBuy, autoSell"
```

---

## Task 14: GameScene UI — 시장 패널 & 재고 표시

**Goal:** 하단 메뉴에 시장 버튼 추가, 시장 패널 구현, 생산 라인에 재고 현황 및 재료부족 경고 표시.

**Files:**
- Modify: `src/scenes/GameScene.js`

**주요 변경:**
1. 하단 메뉴에 🏪시장 버튼 추가 (Tier 2 이전에는 비활성)
2. `openMarketPanel()` 메서드 추가 — 구매 가능 품목 표시, 1/10/100개 구매 버튼
3. 생산 라인에 입력 재료 재고 표시 (예: "절인배추:3 김치속:7")
4. 재고 부족 시 "⚠재료부족" 경고 텍스트
5. 기존 자동화 관련 UI를 3단계(자동생산/자동구매/자동판매)로 분리
6. GameScene.create()에서 MarketManager 초기화

**Step 1: Commit**

```bash
git add src/scenes/GameScene.js
git commit -m "feat: add market panel UI, inventory display, material shortage warning"
```

---

## Task 15: 통합 테스트 (이중 경제)

**Manual test checklist:**
- [ ] Tier 1: 기존처럼 장독대 클릭 → 김치 생산 → 판매 (시장 없음)
- [ ] Tier 2 해금 시: 시장 버튼 활성화, 절인배추/김치속 구매 가능
- [ ] 재료 없이 김치 제조 클릭 → "재료부족" 표시, 생산 안됨
- [ ] 시장에서 절인배추 10개 + 김치속 10개 구매 → 재고 증가, 돈 감소
- [ ] 김치 제조 클릭 → 재고 소모, 배추김치 생산
- [ ] 자동구매 업그레이드 → 재고 부족 시 자동으로 시장 구매
- [ ] 자동판매 업그레이드 → 완제품 자동 판매
- [ ] Tier 3 해금 시: 시장에 배추/소금 추가, 절인배추를 직접 생산 가능
- [ ] 세이브/로드 후 재고 유지

---

## Summary of Tasks

| Task | Description | Status |
|------|-------------|--------|
| 1 | Project scaffolding (Vite + Phaser + launch.json) | ✅ Done |
| 2 | Game data layer (recipes, upgrades, milestones) | ✅ Done |
| 3 | Core game state & economy manager | ✅ Done |
| 4 | Production manager | ✅ Done |
| 5 | Unlock manager | ✅ Done |
| 6 | Save manager | ✅ Done |
| 7 | Boot scene | ✅ Done |
| 8 | Main GameScene - full UI | ✅ Done |
| 9 | Polish & integration testing | ✅ Done |
| 10 | Market data layer + recipes refactor | 🔲 New |
| 11 | MarketManager system | 🔲 New |
| 12 | ProductionManager refactor (inventory-only) | 🔲 New |
| 13 | Upgrade data split (autoProduce/autoBuy/autoSell) | 🔲 New |
| 14 | GameScene UI — market panel & inventory display | 🔲 New |
| 15 | Integration testing (dual economy) | 🔲 New |
