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

const game = new Game(config);
window.__PHASER_GAME__ = game;
