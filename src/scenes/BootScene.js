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
  }

  create() {
    this.scene.start('GameScene');
  }
}
