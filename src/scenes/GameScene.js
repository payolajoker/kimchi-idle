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
  colHeaderBg: 0x12203a,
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
  expense: '#ff6b6b'
};

const W = 540;
const H = 960;
const HEADER_H = 60;
const COL_HEADER_H = 26;
const LINE_H = 110;
const FOOTER_H = 60;
const LINE_TOP = HEADER_H + COL_HEADER_H + 5;
const LINE_W = 520;
const MID_X = W / 2;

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
    this.createColumnHeaders();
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

  // ── COLUMN HEADERS (복식부기) ──

  createColumnHeaders() {
    const y = HEADER_H;
    const h = COL_HEADER_H;
    this.add.rectangle(W / 2, y + h / 2, W, h, C.colHeaderBg).setDepth(1);
    this.add.text(MID_X / 2, y + h / 2, '💰 수입 (생산·판매)', {
      fontSize: '11px', color: C.gold, fontFamily: 'sans-serif', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(1);
    this.add.text(MID_X + (W - MID_X) / 2, y + h / 2, '💸 지출 (재료 구매)', {
      fontSize: '11px', color: C.expense, fontFamily: 'sans-serif', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(1);
    this.add.rectangle(MID_X, y + h / 2, 1, h - 4, C.lineStroke, 0.6).setDepth(1);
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
    el.buyElements = [];

    // Full background
    const bg = this.add.rectangle(W / 2, y + LINE_H / 2, LINE_W, LINE_H - 8, C.lineBg, 0.85);
    bg.setStrokeStyle(1, C.lineStroke);
    this.linesContainer.add(bg);

    // Vertical divider
    this.linesContainer.add(
      this.add.rectangle(MID_X, y + LINE_H / 2, 1, LINE_H - 14, C.lineStroke, 0.4)
    );

    // ═══ LEFT COLUMN: Income / Production ═══
    const lx = 18;

    // Tier label
    this.linesContainer.add(this.add.text(lx, y + 6, `${tier.icon} ${tier.name}`, {
      fontSize: '15px', color: C.text, fontFamily: 'sans-serif', fontStyle: 'bold'
    }));

    // Info: output count + rate + sell price (dynamic)
    el.infoText = this.add.text(lx, y + 26, '', {
      fontSize: '12px', color: C.textDim, fontFamily: 'sans-serif'
    });
    this.linesContainer.add(el.infoText);

    // Status: auto flags + warning (dynamic)
    el.statusText = this.add.text(lx, y + 42, '', {
      fontSize: '11px', color: C.textDim, fontFamily: 'sans-serif'
    });
    this.linesContainer.add(el.statusText);

    // Progress bar
    const pbW = MID_X - lx - 70;
    const pbY = y + 66;
    this.linesContainer.add(this.add.rectangle(lx + pbW / 2, pbY, pbW, 8, C.progressBg));
    el.progressBar = this.add.rectangle(lx, pbY, 0, 6, C.progressFill).setOrigin(0, 0.5);
    this.linesContainer.add(el.progressBar);
    el.pbWidth = pbW;

    // Make/Sell button (right side of left column)
    const btnX = MID_X - 32;
    const btnY = y + 38;
    const hasSell = producer.sellPrice != null;
    const btn = this.add.rectangle(btnX, btnY, 48, 48, C.button)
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
    this.linesContainer.add(this.add.text(btnX, btnY - (hasSell ? 5 : 0),
      hasSell ? '만들기' : '생산', {
        fontSize: '11px', color: C.text, fontFamily: 'sans-serif'
      }).setOrigin(0.5));
    if (hasSell) {
      this.linesContainer.add(this.add.text(btnX, btnY + 9, '+판매', {
        fontSize: '9px', color: C.gold, fontFamily: 'sans-serif'
      }).setOrigin(0.5));
    }

    // ═══ RIGHT COLUMN: Expenses / Buying ═══
    const rx = MID_X + 10;
    const rEnd = W - 18;

    if (producer.inputs.length === 0) {
      // No materials needed
      return;
    }

    const matGap = producer.inputs.length === 1 ? 0 : 0;
    let iy = y + 8;
    const matH = Math.min(48, (LINE_H - 20) / producer.inputs.length);

    for (const input of producer.inputs) {
      const res = RESOURCES[input.resource];
      const marketPrice = this.marketManager.getItemPrice(input.resource);
      const icon = res?.icon || '?';
      const name = res?.name || input.resource;
      const priceStr = marketPrice ? `₩${this.fmt(marketPrice)}` : '';

      // Material name + price
      this.linesContainer.add(this.add.text(rx, iy, `${icon} ${name} ${priceStr}`, {
        fontSize: '12px', color: C.text, fontFamily: 'sans-serif'
      }));

      // Stock count (dynamic, right-aligned)
      const stockText = this.add.text(rEnd, iy, '', {
        fontSize: '11px', color: C.gold, fontFamily: 'sans-serif'
      }).setOrigin(1, 0);
      this.linesContainer.add(stockText);

      // Buy buttons row
      const btnRowY = iy + 18;
      const amounts = [1, 10, 100];
      const buyBtns = [];
      let bx = rx;

      for (const amt of amounts) {
        const bw = amt >= 100 ? 44 : 38;
        const buyBtn = this.add.rectangle(bx + bw / 2, btnRowY, bw, 17, C.buttonBuy)
          .setInteractive({ useHandCursor: true });
        buyBtn._hovered = false;
        buyBtn.on('pointerover', () => { buyBtn._hovered = true; });
        buyBtn.on('pointerout', () => { buyBtn._hovered = false; });
        const itemId = input.resource;
        buyBtn.on('pointerdown', () => {
          this.marketManager.buy(itemId, amt);
        });
        this.linesContainer.add(buyBtn);
        this.linesContainer.add(this.add.text(bx + bw / 2, btnRowY, `+${amt}`, {
          fontSize: '9px', color: C.text, fontFamily: 'sans-serif'
        }).setOrigin(0.5));

        buyBtns.push({ btn: buyBtn, amt, itemId });
        bx += bw + 4;
      }

      el.buyElements.push({ resource: input.resource, stockText, buyBtns });
      iy += matH;
    }
  }

  createLockedLine(el, tier, y) {
    el.isUnlocked = false;
    el.buyElements = [];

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
      { label: '⚡ 업그레이드', x: 100, action: () => this.openUpgradePanel() },
      { label: '🏆 달성', x: 270, action: () => this.openMilestonePanel() },
      { label: '⚙ 설정', x: 440, action: () => this.openSettingsPanel() }
    ];

    for (const b of buttons) {
      const rect = this.add.rectangle(b.x, fy + FOOTER_H / 2, 150, 38, C.button)
        .setInteractive({ useHandCursor: true }).setDepth(1);
      rect.on('pointerover', () => rect.setFillStyle(C.buttonHover));
      rect.on('pointerout', () => rect.setFillStyle(C.button));
      rect.on('pointerdown', () => b.action());
      this.add.text(b.x, fy + FOOTER_H / 2, b.label, {
        fontSize: '14px', color: C.text, fontFamily: 'sans-serif'
      }).setOrigin(0.5).setDepth(1);
    }
  }

  // ── PANELS ──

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

      const upgradeEntries = Object.entries(UPGRADE_TYPES).filter(([type]) => {
        if (type === 'autoSell' && !producer.sellPrice) return false;
        if (type === 'autoBuy' && producer.inputs.length === 0) return false;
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
              this.openUpgradePanel();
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

    const btns = [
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

    for (const b of btns) {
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

        // Left: info text
        let info = `${resName}: ${this.fmt(resource)} | ${perSec}/s`;
        if (sellPrice) info += ` | ₩${this.fmt(sellPrice)}`;
        el.infoText.setText(info);

        // Left: status (auto flags + warning)
        const flags = [];
        if (this.production.isAutoProduceEnabled(el.producerId)) flags.push('생산');
        if (this.production.isAutoSellEnabled(el.producerId)) flags.push('판매');
        if (this.production.isAutoBuyEnabled(el.producerId)) flags.push('구매');

        let shortage = false;
        for (const input of prod.inputs) {
          if (this.gameState.getResource(input.resource).lt(input.amount)) {
            shortage = true;
            break;
          }
        }

        let status = '';
        if (flags.length > 0) status += `[자동:${flags.join('+')}]`;
        if (shortage) status += (status ? ' ' : '') + '⚠재료부족';
        el.statusText.setText(status);
        el.statusText.setColor(shortage ? C.warning : C.textDim);

        // Left: progress bar
        if (this.production.isAutoProduceEnabled(el.producerId)) {
          const progress = Math.min(prod.progress / effectiveTime, 1);
          el.progressBar.width = el.pbWidth * progress;
        } else {
          el.progressBar.width = 0;
        }

        // Right: stock counts + buy button colors
        if (el.buyElements) {
          for (const buyEl of el.buyElements) {
            const stock = this.gameState.getResource(buyEl.resource);
            buyEl.stockText.setText(`재고:${this.fmt(stock)}`);
            for (const { btn, amt, itemId } of buyEl.buyBtns) {
              const canBuy = this.marketManager.canBuy(itemId, amt);
              const color = canBuy
                ? (btn._hovered ? C.buttonBuyHover : C.buttonBuy)
                : 0x444444;
              btn.setFillStyle(color);
            }
          }
        }
      }

      // Locked lines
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
