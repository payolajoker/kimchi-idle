import { Scene } from 'phaser';
import Decimal from 'break_infinity.js';
import { GameState } from '../systems/GameState.js';
import { EconomyManager } from '../systems/EconomyManager.js';
import { ProductionManager } from '../systems/ProductionManager.js';
import { MarketManager } from '../systems/MarketManager.js';
import { UnlockManager } from '../systems/UnlockManager.js';
import { SaveManager } from '../systems/SaveManager.js';
import { TIERS, RESOURCES } from '../data/recipes.js';
import { UPGRADE_TYPES, getUpgradeCost } from '../data/upgrades.js';
import { MILESTONES } from '../data/milestones.js';

const C = {
  bg: 0x1a1a2e,
  headerBg: 0x16213e,
  lineBg: 0x0f3460,
  lineStroke: 0x533483,
  accent: 0xe94560,
  button: 0x533483,
  buttonHover: 0x7b2d8e,
  buttonBuy: 0x2d6a4f,
  buttonBuyHover: 0x40916c,
  locked: 0x333333,
  lockedStroke: 0x555555,
  progressBg: 0x222222,
  progressFill: 0xe94560,
  text: '#ffffff',
  textDim: '#aaaaaa',
  gold: '#ffd700',
  fame: '#ff9800',
  lockedText: '#666666',
  panelBg: 0x16213e,
  overlay: 0x000000,
  warning: '#ff6b6b',
  market: 0x1b4332,
  marketHover: 0x2d6a4f
};

const W = 540;
const H = 960;
const HEADER_H = 60;
const LINE_H = 110;
const FOOTER_H = 60;
const LINE_TOP = HEADER_H + 10;
const LINE_W = 520;

export class GameScene extends Scene {
  constructor() {
    super('GameScene');
    this.activePanel = null;
  }

  create() {
    this.gameState = new GameState();
    this.economy = new EconomyManager(this.gameState);
    this.production = new ProductionManager(this.gameState, this.economy);
    this.marketManager = new MarketManager(this.gameState, this.economy);
    this.production.setMarketManager(this.marketManager);
    this.unlocks = new UnlockManager(this.gameState, this.economy);
    this.saveManager = new SaveManager(this.gameState);
    this.production.init();

    const offlineMs = this.saveManager.load();
    if (offlineMs !== null && offlineMs > 60000) {
      this.production.calculateOfflineProgress(offlineMs);
    }

    this.time.addEvent({
      delay: 30000,
      callback: () => this.saveManager.save(),
      loop: true
    });

    this.createHeader();
    this.linesContainer = this.add.container(0, 0);
    this.createProductionLines();
    this.createFooter();

    this.panelOverlay = this.add.rectangle(W / 2, H / 2, W, H, C.overlay, 0)
      .setInteractive()
      .setDepth(10)
      .setVisible(false);
    this.panelOverlay.on('pointerdown', () => this.closePanel());
    this.panelContainer = this.add.container(0, 0).setDepth(11).setVisible(false);
  }

  // ── HEADER ──

  createHeader() {
    this.add.rectangle(W / 2, HEADER_H / 2, W, HEADER_H, C.headerBg).setDepth(1);
    this.add.text(16, 12, '🏺 김치명가', {
      fontSize: '24px', color: C.text, fontFamily: 'sans-serif', fontStyle: 'bold'
    }).setDepth(1);
    this.moneyText = this.add.text(W - 16, 10, '₩0', {
      fontSize: '20px', color: C.gold, fontFamily: 'sans-serif', fontStyle: 'bold'
    }).setOrigin(1, 0).setDepth(1);
    this.fameText = this.add.text(W - 16, 36, '★0', {
      fontSize: '14px', color: C.fame, fontFamily: 'sans-serif'
    }).setOrigin(1, 0).setDepth(1);
  }

  // ── PRODUCTION LINES ──

  createProductionLines() {
    this.linesContainer.removeAll(true);
    this.lineElements = [];

    let y = LINE_TOP;

    for (const tier of TIERS) {
      const isUnlocked = this.gameState.unlockedTiers.includes(tier.id);
      const el = { tierId: tier.id, y };

      if (isUnlocked) {
        this.createUnlockedLine(el, tier, y);
      } else {
        this.createLockedLine(el, tier, y);
      }

      this.lineElements.push(el);
      y += LINE_H;
    }
  }

  createUnlockedLine(el, tier, y) {
    const producer = tier.producers[0];
    el.producerId = producer.id;
    el.isUnlocked = true;

    const bg = this.add.rectangle(W / 2, y + LINE_H / 2, LINE_W, LINE_H - 8, C.lineBg, 0.85);
    bg.setStrokeStyle(1, C.lineStroke);
    this.linesContainer.add(bg);

    // Tier icon + name
    const label = this.add.text(24, y + 8, `${tier.icon} ${tier.name}`, {
      fontSize: '18px', color: C.text, fontFamily: 'sans-serif', fontStyle: 'bold'
    });
    this.linesContainer.add(label);

    // Output info text
    el.infoText = this.add.text(24, y + 32, '', {
      fontSize: '13px', color: C.textDim, fontFamily: 'sans-serif'
    });
    this.linesContainer.add(el.infoText);

    // Inventory / inputs text (for producers with inputs)
    el.inventoryText = this.add.text(24, y + 50, '', {
      fontSize: '12px', color: C.textDim, fontFamily: 'sans-serif'
    });
    this.linesContainer.add(el.inventoryText);

    // Progress bar
    const pbY = y + LINE_H - 18;
    const pbW = LINE_W - 120;
    const pbBg = this.add.rectangle(W / 2, pbY, pbW, 10, C.progressBg);
    this.linesContainer.add(pbBg);
    el.progressBar = this.add.rectangle(
      W / 2 - pbW / 2, pbY, 0, 8, C.progressFill
    ).setOrigin(0, 0.5);
    this.linesContainer.add(el.progressBar);

    // Action button
    const btnX = W - 50;
    const btnY = y + 38;
    const btn = this.add.rectangle(btnX, btnY, 70, 50, C.button)
      .setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setFillStyle(C.buttonHover));
    btn.on('pointerout', () => btn.setFillStyle(C.button));
    btn.on('pointerdown', () => {
      const clicked = this.production.manualClick(producer.id);
      if (clicked && producer.sellPrice && !this.production.isAutoSellEnabled(producer.id)) {
        this.production.sellResource(producer.id);
      }
    });
    this.linesContainer.add(btn);

    const hasSell = producer.sellPrice != null;
    const btnLabel = this.add.text(btnX, btnY - 6, hasSell ? '만들기' : '생산', {
      fontSize: '12px', color: C.text, fontFamily: 'sans-serif'
    }).setOrigin(0.5);
    this.linesContainer.add(btnLabel);

    if (hasSell) {
      const sellLabel = this.add.text(btnX, btnY + 10, '+ 판매', {
        fontSize: '10px', color: C.gold, fontFamily: 'sans-serif'
      }).setOrigin(0.5);
      this.linesContainer.add(sellLabel);
    }
  }

  createLockedLine(el, tier, y) {
    el.isUnlocked = false;

    const bg = this.add.rectangle(W / 2, y + LINE_H / 2, LINE_W, LINE_H - 8, C.locked, 0.4);
    bg.setStrokeStyle(1, C.lockedStroke);
    this.linesContainer.add(bg);

    el.lockText = this.add.text(W / 2, y + LINE_H / 2 - 12,
      `🔒 ${tier.name} — ₩${this.fmt(tier.unlockCost)} 필요`, {
        fontSize: '16px', color: C.lockedText, fontFamily: 'sans-serif'
      }).setOrigin(0.5);
    this.linesContainer.add(el.lockText);

    el.unlockBtn = this.add.rectangle(W / 2, y + LINE_H / 2 + 18, 110, 28, C.accent, 0)
      .setInteractive({ useHandCursor: true });
    el.unlockBtn.on('pointerdown', () => {
      if (this.unlocks.canUnlockNextTier()) {
        this.unlocks.unlockNextTier();
        this.createProductionLines();
        this.showNotification(`${tier.icon} ${tier.name} 해금!`);
        if (this.marketManager.isMarketOpen()) {
          this.showNotification('🏪 재료 시장이 열렸습니다!');
        }
      }
    });
    this.linesContainer.add(el.unlockBtn);

    el.unlockLabel = this.add.text(W / 2, y + LINE_H / 2 + 18, '해금하기', {
      fontSize: '13px', color: C.text, fontFamily: 'sans-serif'
    }).setOrigin(0.5).setAlpha(0);
    this.linesContainer.add(el.unlockLabel);
  }

  // ── FOOTER ──

  createFooter() {
    const fy = H - FOOTER_H;
    this.add.rectangle(W / 2, fy + FOOTER_H / 2, W, FOOTER_H, C.headerBg).setDepth(1);

    const buttons = [
      { label: '🏪 시장', x: 70, action: () => this.openMarketPanel() },
      { label: '⚡ 업그레이드', x: 205, action: () => this.openUpgradePanel() },
      { label: '🏆 달성', x: 340, action: () => this.openMilestonePanel() },
      { label: '⚙ 설정', x: 475, action: () => this.openSettingsPanel() }
    ];

    this.footerButtons = [];
    for (const b of buttons) {
      const rect = this.add.rectangle(b.x, fy + FOOTER_H / 2, 120, 38, C.button)
        .setInteractive({ useHandCursor: true }).setDepth(1);
      rect.on('pointerover', () => rect.setFillStyle(C.buttonHover));
      rect.on('pointerout', () => rect.setFillStyle(C.button));
      rect.on('pointerdown', () => b.action());
      const text = this.add.text(b.x, fy + FOOTER_H / 2, b.label, {
        fontSize: '13px', color: C.text, fontFamily: 'sans-serif'
      }).setOrigin(0.5).setDepth(1);
      this.footerButtons.push({ rect, text, label: b.label });
    }
  }

  // ── PANELS ──

  openMarketPanel() {
    this.closePanel();
    this.activePanel = 'market';
    this.panelOverlay.setVisible(true).setAlpha(0.6);
    this.panelContainer.removeAll(true).setVisible(true);

    const pw = W - 60, py = 80;
    this.panelContainer.add(
      this.add.rectangle(W / 2, H / 2, pw, H - 160, C.panelBg).setStrokeStyle(2, C.market)
    );
    this.panelContainer.add(
      this.add.text(W / 2, py, '🏪 재료 시장', {
        fontSize: '22px', color: C.text, fontFamily: 'sans-serif', fontStyle: 'bold'
      }).setOrigin(0.5)
    );

    const items = this.marketManager.getAvailableItems();

    if (items.length === 0) {
      this.panelContainer.add(
        this.add.text(W / 2, py + 80, 'Tier 2를 해금하면\n재료 시장이 열립니다', {
          fontSize: '16px', color: C.textDim, fontFamily: 'sans-serif', align: 'center'
        }).setOrigin(0.5)
      );
      return;
    }

    let y = py + 44;
    for (const item of items) {
      const stock = this.gameState.getResource(item.id);

      // Item header: icon name price stock
      this.panelContainer.add(
        this.add.text(50, y, `${item.icon} ${item.name}`, {
          fontSize: '16px', color: C.text, fontFamily: 'sans-serif', fontStyle: 'bold'
        })
      );
      this.panelContainer.add(
        this.add.text(pw - 20, y, `재고: ${this.fmt(stock)}`, {
          fontSize: '13px', color: C.gold, fontFamily: 'sans-serif'
        }).setOrigin(1, 0)
      );
      this.panelContainer.add(
        this.add.text(50, y + 22, `₩${this.fmt(item.price)}/개`, {
          fontSize: '13px', color: C.textDim, fontFamily: 'sans-serif'
        })
      );

      // Buy buttons: 1, 10, 100
      const amounts = [1, 10, 100];
      const btnY = y + 22;
      let btnX = 200;
      for (const amt of amounts) {
        const totalCost = item.price.times(amt);
        const canBuy = this.economy.canAfford(totalCost);

        const buyBtn = this.add.rectangle(btnX, btnY + 6, 65, 24,
          canBuy ? C.buttonBuy : 0x444444
        ).setInteractive({ useHandCursor: true });

        if (canBuy) {
          buyBtn.on('pointerover', () => buyBtn.setFillStyle(C.buttonBuyHover));
          buyBtn.on('pointerout', () => buyBtn.setFillStyle(C.buttonBuy));
        }

        const itemId = item.id;
        buyBtn.on('pointerdown', () => {
          if (this.marketManager.buy(itemId, amt)) {
            this.openMarketPanel(); // refresh
          }
        });
        this.panelContainer.add(buyBtn);

        this.panelContainer.add(
          this.add.text(btnX, btnY + 6, `${amt}개`, {
            fontSize: '11px', color: C.text, fontFamily: 'sans-serif'
          }).setOrigin(0.5)
        );

        btnX += 75;
      }

      y += 60;
    }
  }

  openUpgradePanel() {
    this.closePanel();
    this.activePanel = 'upgrade';
    this.panelOverlay.setVisible(true).setAlpha(0.6);
    this.panelContainer.removeAll(true).setVisible(true);

    const px = 30, pw = W - 60, py = 80;
    this.panelContainer.add(
      this.add.rectangle(W / 2, H / 2, pw, H - 160, C.panelBg).setStrokeStyle(2, C.accent)
    );
    this.panelContainer.add(
      this.add.text(W / 2, py, '⚡ 업그레이드', {
        fontSize: '22px', color: C.text, fontFamily: 'sans-serif', fontStyle: 'bold'
      }).setOrigin(0.5)
    );

    let y = py + 40;
    for (const tier of TIERS) {
      if (!this.gameState.unlockedTiers.includes(tier.id)) continue;
      const producer = tier.producers[0];

      this.panelContainer.add(
        this.add.text(px + 10, y, `${tier.icon} ${tier.name}`, {
          fontSize: '16px', color: C.gold, fontFamily: 'sans-serif', fontStyle: 'bold'
        })
      );
      y += 28;

      // Filter upgrades relevant to this producer
      const upgradeEntries = Object.entries(UPGRADE_TYPES).filter(([type]) => {
        // autoSell only for producers with sellPrice
        if (type === 'autoSell' && !producer.sellPrice) return false;
        // autoBuy only for producers with inputs
        if (type === 'autoBuy' && producer.inputs.length === 0) return false;
        // quality only for producers with sellPrice
        if (type === 'quality' && !producer.sellPrice) return false;
        return true;
      });

      for (const [type, def] of upgradeEntries) {
        const level = this.gameState.getUpgradeLevel(producer.id, type);
        const maxed = def.maxLevel && level >= def.maxLevel;
        const cost = maxed ? null : getUpgradeCost(type, level);
        const canBuy = !maxed && this.economy.canAfford(cost);

        const label = maxed
          ? `${def.icon} ${def.name} MAX`
          : `${def.icon} ${def.name} Lv.${level} → ₩${this.fmt(cost)}`;

        this.panelContainer.add(
          this.add.text(px + 20, y, label, {
            fontSize: '13px', color: maxed ? '#888888' : C.text, fontFamily: 'sans-serif'
          })
        );

        if (!maxed) {
          const buyBtn = this.add.rectangle(pw - 10, y + 8, 60, 22,
            canBuy ? C.buttonBuy : 0x444444
          ).setInteractive({ useHandCursor: true });
          if (canBuy) {
            buyBtn.on('pointerover', () => buyBtn.setFillStyle(C.buttonBuyHover));
            buyBtn.on('pointerout', () => buyBtn.setFillStyle(C.buttonBuy));
          }
          buyBtn.on('pointerdown', () => {
            if (this.economy.buyUpgrade(producer.id, type)) {
              this.openUpgradePanel(); // refresh
            }
          });
          this.panelContainer.add(buyBtn);
          this.panelContainer.add(
            this.add.text(pw - 10, y + 8, '구매', {
              fontSize: '11px', color: C.text, fontFamily: 'sans-serif'
            }).setOrigin(0.5)
          );
        }

        y += 26;
      }
      y += 10;
    }
  }

  openMilestonePanel() {
    this.closePanel();
    this.activePanel = 'milestone';
    this.panelOverlay.setVisible(true).setAlpha(0.6);
    this.panelContainer.removeAll(true).setVisible(true);

    const pw = W - 60, py = 80;
    this.panelContainer.add(
      this.add.rectangle(W / 2, H / 2, pw, H - 160, C.panelBg).setStrokeStyle(2, C.accent)
    );
    this.panelContainer.add(
      this.add.text(W / 2, py, '🏆 마일스톤', {
        fontSize: '22px', color: C.text, fontFamily: 'sans-serif', fontStyle: 'bold'
      }).setOrigin(0.5)
    );

    let y = py + 40;
    for (const m of MILESTONES) {
      const done = this.gameState.completedMilestones.includes(m.id);
      const icon = done ? '✅' : '⬜';
      const color = done ? '#4caf50' : C.textDim;

      this.panelContainer.add(
        this.add.text(50, y, `${icon} ${m.name}`, {
          fontSize: '15px', color, fontFamily: 'sans-serif'
        })
      );
      this.panelContainer.add(
        this.add.text(50, y + 20, `   ${m.description}  →  ★${m.reward.fame}`, {
          fontSize: '12px', color: done ? '#81c784' : '#777777', fontFamily: 'sans-serif'
        })
      );
      y += 50;
    }
  }

  openSettingsPanel() {
    this.closePanel();
    this.activePanel = 'settings';
    this.panelOverlay.setVisible(true).setAlpha(0.6);
    this.panelContainer.removeAll(true).setVisible(true);

    const pw = W - 60, py = 80;
    this.panelContainer.add(
      this.add.rectangle(W / 2, H / 2, pw, H - 160, C.panelBg).setStrokeStyle(2, C.accent)
    );
    this.panelContainer.add(
      this.add.text(W / 2, py, '⚙️ 설정', {
        fontSize: '22px', color: C.text, fontFamily: 'sans-serif', fontStyle: 'bold'
      }).setOrigin(0.5)
    );

    const buttons = [
      { label: '💾 저장하기', y: py + 60, action: () => { this.saveManager.save(); this.showNotification('저장 완료!'); } },
      { label: '📤 내보내기', y: py + 110, action: () => {
        const data = this.saveManager.exportSave();
        navigator.clipboard.writeText(data).then(() => this.showNotification('클립보드에 복사됨!'));
      }},
      { label: '📥 불러오기', y: py + 160, action: () => {
        const data = prompt('세이브 데이터를 붙여넣으세요:');
        if (data) {
          try {
            this.saveManager.importSave(data);
            this.production.init();
            this.production.setMarketManager(this.marketManager);
            this.createProductionLines();
            this.closePanel();
            this.showNotification('불러오기 완료!');
          } catch (e) {
            this.showNotification('잘못된 세이브 데이터');
          }
        }
      }},
      { label: '🗑️ 초기화', y: py + 210, action: () => {
        if (confirm('정말 초기화하시겠습니까? 모든 진행이 삭제됩니다.')) {
          this.saveManager.deleteSave();
          this.gameState = new GameState();
          this.economy = new EconomyManager(this.gameState);
          this.production = new ProductionManager(this.gameState, this.economy);
          this.marketManager = new MarketManager(this.gameState, this.economy);
          this.production.setMarketManager(this.marketManager);
          this.unlocks = new UnlockManager(this.gameState, this.economy);
          this.saveManager = new SaveManager(this.gameState);
          this.production.init();
          this.createProductionLines();
          this.closePanel();
          this.showNotification('초기화 완료');
        }
      }}
    ];

    for (const b of buttons) {
      const btn = this.add.rectangle(W / 2, b.y, 200, 36, C.button)
        .setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setFillStyle(C.buttonHover));
      btn.on('pointerout', () => btn.setFillStyle(C.button));
      btn.on('pointerdown', () => b.action());
      this.panelContainer.add(btn);
      this.panelContainer.add(
        this.add.text(W / 2, b.y, b.label, {
          fontSize: '15px', color: C.text, fontFamily: 'sans-serif'
        }).setOrigin(0.5)
      );
    }
  }

  closePanel() {
    this.activePanel = null;
    this.panelOverlay.setVisible(false);
    this.panelContainer.setVisible(false);
    this.panelContainer.removeAll(true);
  }

  // ── NOTIFICATIONS ──

  showNotification(text) {
    const t = this.add.text(W / 2, 80, text, {
      fontSize: '18px', color: C.text, fontFamily: 'sans-serif',
      backgroundColor: '#e94560', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setDepth(20);

    this.tweens.add({
      targets: t,
      y: 60,
      alpha: 0,
      duration: 2000,
      ease: 'Power2',
      onComplete: () => t.destroy()
    });
  }

  // ── UPDATE LOOP ──

  update(time, delta) {
    this.production.update(delta);

    const newMilestones = this.unlocks.checkMilestones();
    for (const m of newMilestones) {
      this.showNotification(`🏆 ${m.name} 달성! ★+${m.reward.fame}`);
    }

    this.updateUI();
  }

  updateUI() {
    this.moneyText.setText(`₩${this.fmt(this.gameState.money)}`);
    this.fameText.setText(`★${this.fmt(this.gameState.fame)}`);

    for (const el of this.lineElements) {
      if (el.isUnlocked && el.producerId) {
        const prod = this.production.producers.get(el.producerId);
        const effectiveTime = this.production.getEffectiveTime(el.producerId);
        const perSec = (1000 / effectiveTime).toFixed(1);
        const resource = this.gameState.getResource(prod.output.resource);
        const sellPrice = this.production.getSellPrice(el.producerId);
        const resName = RESOURCES[prod.output.resource]?.name || prod.output.resource;

        // Auto status
        const flags = [];
        if (this.production.isAutoProduceEnabled(el.producerId)) flags.push('생산');
        if (this.production.isAutoSellEnabled(el.producerId)) flags.push('판매');
        if (this.production.isAutoBuyEnabled(el.producerId)) flags.push('구매');
        const autoStr = flags.length > 0 ? ` [자동:${flags.join('+')}]` : '';

        let info = `${resName}: ${this.fmt(resource)} | ${perSec}/s`;
        if (sellPrice) info += ` | ₩${this.fmt(sellPrice)}/개`;
        info += autoStr;
        el.infoText.setText(info);

        // Inventory display for producers with inputs
        if (prod.inputs.length > 0) {
          const parts = [];
          let shortage = false;
          for (const input of prod.inputs) {
            const stock = this.gameState.getResource(input.resource);
            const name = RESOURCES[input.resource]?.icon || input.resource;
            parts.push(`${name}${this.fmt(stock)}`);
            if (stock.lt(input.amount)) shortage = true;
          }
          let invText = parts.join('  ');
          if (shortage) invText += '  ⚠재료부족';
          el.inventoryText.setText(invText);
          el.inventoryText.setColor(shortage ? C.warning : C.textDim);
        } else {
          el.inventoryText.setText('');
        }

        // Progress bar
        if (this.production.isAutoProduceEnabled(el.producerId)) {
          const progress = Math.min(prod.progress / effectiveTime, 1);
          el.progressBar.width = (LINE_W - 120) * progress;
        } else {
          el.progressBar.width = 0;
        }
      }

      if (!el.isUnlocked && el.unlockBtn) {
        const next = this.unlocks.getNextTier();
        if (next && next.id === el.tierId && this.unlocks.canUnlockNextTier()) {
          el.unlockBtn.setFillStyle(C.accent, 1);
          el.unlockLabel.setAlpha(1);
        } else {
          el.unlockBtn.setFillStyle(C.accent, 0);
          el.unlockLabel.setAlpha(0);
        }
      }
    }
  }

  // ── UTIL ──

  fmt(decimal) {
    if (!(decimal instanceof Decimal)) decimal = new Decimal(decimal);
    if (decimal.lt(1000)) return decimal.toFixed(0);
    if (decimal.lt(1e6)) return (decimal.toNumber() / 1000).toFixed(1) + 'K';
    if (decimal.lt(1e9)) return (decimal.toNumber() / 1e6).toFixed(1) + 'M';
    if (decimal.lt(1e12)) return (decimal.toNumber() / 1e9).toFixed(1) + 'B';
    return decimal.toExponential(2);
  }
}
