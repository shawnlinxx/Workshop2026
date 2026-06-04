// 验证双人模式控制器键位映射 —— 修正加载顺序版
// 运行: node test-controller-keys-fixed.js

const fs = require('fs');
const vm = require('vm');

function createBrowserContext() {
  const env = {
    Image: function() { this.src = ''; this.onload = null; },
    SoundManager: { play() {}, getVolume() { return 1; } },
    setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {},
    document: {
      getElementById: () => ({
        getContext: () => ({
          save() {}, restore() {}, drawImage() {}, fillRect() {}, fillText() {},
          strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
          stroke() {}, fill() {}, measureText: () => ({ width: 10 }),
          get canvas() { return { width: 512, height: 448 }; }
        })
      }),
      createElement: (tag) => {
        if (tag === 'canvas') return { width: 512, height: 448, getContext: () => ({}) };
        return {};
      }
    },
    window: {}, console,
  };
  const ctx = vm.createContext(env);
  // jQuery stub
  vm.runInContext(`
    function $(sel) {
      return {
        on: function() { return $(sel); },
        keydown: function() { return $(sel); },
        keyup: function() { return $(sel); },
        prependTo: function() { return $(sel); },
        dblclick: function() { return $(sel); },
        click: function() { return $(sel); }
      };
    }
    var jQuery = $;
  `, ctx);
  return ctx;
}

function loadFile(ctx, path) {
  const fullPath = 'BattleCity-master/BattleCity-master/' + path;
  try {
    vm.runInContext(fs.readFileSync(fullPath, 'utf8'), ctx, { filename: path });
  } catch (e) {
    console.log(`  [LOAD ERROR] ${path}: ${e.name}: ${e.message.split('\\n')[0]}`);
  }
}

const ctx = createBrowserContext();

// 与修正后的 BattleCity.html 完全一致：Keyboard.js 在 TankController.js 之前
const files = [
  'src/Utils.js', 'src/Point.js', 'src/Rect.js', 'src/Sprite.js', 'src/Tank.js', 'src/Wall.js',
  'src/SpriteContainer.js', 'src/CollisionDetector.js', 'src/EventManager.js',
  'src/SpriteController.js', 'src/Keyboard.js', 'src/TankController.js',
  'src/BulletFactory.js', 'src/Bullet.js', 'src/Painter.js', 'src/Updater.js',
  'src/BulletExplosionFactory.js', 'src/Explosion.js', 'src/BulletExplosion.js',
  'src/BrickWall.js', 'src/SteelWall.js', 'src/Globals.js', 'src/Base.js',
  'src/TankStateAppearing.js', 'src/TankStateNormal.js', 'src/TankStateInvincible.js',
  'src/Animation.js', 'src/TankExplosion.js', 'src/TankExplosionFactory.js',
  'src/PointsFactory.js', 'src/Points.js', 'src/PlayerTankFactory.js',
  'src/PlayerTankControllerFactory.js', 'src/PowerUp.js', 'src/PowerUpHandler.js',
  'src/PowerUpFactory.js', 'src/FreezeTimer.js',
  'src/Pause.js', 'src/PauseListener.js', 'src/BaseExplosion.js',
  'src/BaseExplosionFactory.js', 'src/TankColor.js', 'src/Gamefield.js', 'src/Level.js',
  'src/EnemyFactory.js', 'src/EnemyFactoryView.js', 'src/LivesView.js',
  'src/Curtain.js', 'src/Script.js', 'src/Delay.js', 'src/MoveFn.js',
  'src/StageMessage.js', 'src/Stages.js', 'src/GameOverMessage.js',
  'src/StageStatisticsScene.js', 'src/GameOverScene.js',
  'src/StageStatisticsPoints.js', 'src/Player.js', 'src/Trees.js', 'src/Water.js',
  'src/LoadingScene.js', 'src/FPSCounter.js'
];

console.log('=== 加载全部源码（修正顺序：Keyboard 在 TankController 之前）===');
files.forEach(f => loadFile(ctx, f));

// 运行测试
vm.runInContext(`
  var K = Keyboard.Key;
  var D = Sprite.Direction;
  var pass = 0, fail = 0;

  function assert(cond, msg) {
    if (cond) { console.log('  PASS: ' + msg); pass++; }
    else { console.log('  FAIL: ' + msg); fail++; }
  }

  console.log('\\n========== 控制器键位隔离验证 ==========');

  // 1. 创建两个控制器
  var em = new EventManager();
  var t1 = new Tank(em); t1.setPlayerId(1);
  var t2 = new Tank(em); t2.setPlayerId(2);
  var c1 = new TankController(em, t1, Keys1P);
  var c2 = new TankController(em, t2, Keys2P);

  console.log('\\n【1】静态键位绑定');
  assert(c1._keys.up === K.UP && c1._keys.down === K.DOWN && c1._keys.left === K.LEFT && c1._keys.right === K.RIGHT,
         '1P 控制器方向键 = 箭头键');
  assert(c2._keys.up === K.W && c2._keys.down === K.S && c2._keys.left === K.A && c2._keys.right === K.D,
         '2P 控制器方向键 = WASD');
  assert(c1._shootKey === K.SPACE, '1P 控制器射击键 = SPACE');
  assert(c2._shootKey === K.J,     '2P 控制器射击键 = J');

  // 2. P1 方向键只控制 P1
  console.log('\\n【2】P1 方向键只控制 P1');
  var t1 = new Tank(em); t1.setPlayerId(1);
  var t2 = new Tank(em); t2.setPlayerId(2);
  var c1 = new TankController(em, t1, Keys1P);
  var c2 = new TankController(em, t2, Keys2P);
  c1.keyPressed(K.UP);
  assert(t1.getDirection() === D.UP && t1.getSpeed() === 2, 'P1 按 UP → P1 上移动');
  assert(t2.getSpeed() === 0, 'P1 按 UP → P2 保持静止');

  // 3. P2 WASD 只控制 P2
  console.log('\\n【3】P2 WASD 只控制 P2');
  var t1 = new Tank(em); t1.setPlayerId(1);
  var t2 = new Tank(em); t2.setPlayerId(2);
  var c1 = new TankController(em, t1, Keys1P);
  var c2 = new TankController(em, t2, Keys2P);
  c2.keyPressed(K.W);
  assert(t2.getDirection() === D.UP && t2.getSpeed() === 2, 'P2 按 W → P2 上移动');
  assert(t1.getSpeed() === 0, 'P2 按 W → P1 保持静止');

  c2.keyPressed(K.D);
  assert(t2.getDirection() === D.RIGHT && t2.getSpeed() === 2, 'P2 按 D → P2 右移');

  c2.keyPressed(K.S);
  assert(t2.getDirection() === D.DOWN && t2.getSpeed() === 2, 'P2 按 S → P2 下移');

  c2.keyPressed(K.A);
  assert(t2.getDirection() === D.LEFT && t2.getSpeed() === 2, 'P2 按 A → P2 左移');

  // 4. P2 不响应箭头键
  console.log('\\n【4】P2 不响应箭头键');
  var t2 = new Tank(em); t2.setPlayerId(2); t2.setDirection(D.UP);
  var c2 = new TankController(em, t2, Keys2P);
  c2.keyPressed(K.RIGHT);
  assert(t2.getDirection() === D.UP && t2.getSpeed() === 0, 'P2 按 RIGHT → P2 保持不动');
  c2.keyPressed(K.DOWN);
  assert(t2.getDirection() === D.UP && t2.getSpeed() === 0, 'P2 按 DOWN → P2 保持不动');

  // 5. P1 不响应 WASD
  console.log('\\n【5】P1 不响应 WASD');
  var t1 = new Tank(em); t1.setPlayerId(1); t1.setDirection(D.UP);
  var c1 = new TankController(em, t1, Keys1P);
  c1.keyPressed(K.W);
  assert(t1.getDirection() === D.UP && t1.getSpeed() === 0, 'P1 按 W → P1 保持不动');
  c1.keyPressed(K.D);
  assert(t1.getDirection() === D.UP && t1.getSpeed() === 0, 'P1 按 D → P1 保持不动');

  // 6. 射击隔离
  console.log('\\n【6】射击键隔离');
  var t1 = new Tank(em); t1.setPlayerId(1); t1.setState(new TankStateNormal(t1));
  var t2 = new Tank(em); t2.setPlayerId(2); t2.setState(new TankStateNormal(t2));
  var c1 = new TankController(em, t1, Keys1P);
  var c2 = new TankController(em, t2, Keys2P);
  c1.keyPressed(K.SPACE);
  assert(t1._bullets === 1, 'P1 按 SPACE → P1 bullets=1');
  assert(t2._bullets === 0, 'P1 按 SPACE → P2 bullets=0');

  c2.keyPressed(K.J);
  assert(t2._bullets === 1, 'P2 按 J → P2 bullets=1');

  // 7. EventManager 广播到两个独立订阅者
  console.log('\\n【7】EventManager 广播模式：双方接收但不互相干扰');
  var em2 = new EventManager();
  var t1 = new Tank(em2); t1.setPlayerId(1);
  var t2 = new Tank(em2); t2.setPlayerId(2);
  var c1 = new TankController(em2, t1, Keys1P);
  var c2 = new TankController(em2, t2, Keys2P);
  // 同时广播 UP 和 W
  em2.fireEvent({ name: Keyboard.Event.KEY_PRESSED, key: K.UP });
  assert(t1.getDirection() === D.UP && t1.getSpeed() === 2, '广播 UP 后 P1 上移动');
  assert(t2.getSpeed() === 0,        '广播 UP 后 P2 不响应');

  var t1b = new Tank(em2); t1b.setPlayerId(1);
  var t2b = new Tank(em2); t2b.setPlayerId(2);
  var c1b = new TankController(em2, t1b, Keys1P);
  var c2b = new TankController(em2, t2b, Keys2P);
  em2.fireEvent({ name: Keyboard.Event.KEY_PRESSED, key: K.W });
  assert(t2b.getDirection() === D.UP && t2b.getSpeed() === 2, '广播 W 后 P2 上移动');
  assert(t1b.getSpeed() === 0, '广播 W 后 P1 不响应');

  // 8. keyReleased 正确工作
  console.log('\\n【8】keyReleased 隔离');
  var t2 = new Tank(em2); t2.setPlayerId(2); t2.setDirection(D.DOWN); t2.toNormalSpeed();
  var c2 = new TankController(em2, t2, Keys2P);
  c2.keyReleased(K.S);
  assert(t2.getSpeed() === 0, 'P2 释放 S → P2 停止');

  // 9. PlayerTankControllerFactory 正确分派
  console.log('\\n【9】PlayerTankControllerFactory 自动分派键位');
  var em3 = new EventManager();
  var factory = new PlayerTankControllerFactory(em3);
  var t1 = new Tank(em3); t1.setPlayerId(1);
  var t2 = new Tank(em3); t2.setPlayerId(2);
  var fc1 = factory.create(t1);
  var fc2 = factory.create(t2);
  assert(fc1._keys.up === K.UP, '工厂创建 1P → 上键=UP');
  assert(fc2._keys.up === K.W,  '工厂创建 2P → 上键=W');

  console.log('\\n==========================');
  console.log('结果: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (fail === 0) console.log('所有控制器键位验证通过！');
  else console.log('FAIL 数 > 0，需要修复');
`, ctx);
