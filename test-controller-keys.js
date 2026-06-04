// 验证双人模式控制器键位映射的专门测试
// 运行方式: 在项目根目录下 node test-controller-keys.js

const fs = require('fs');
const vm = require('vm');

// ====== 构建浏览器全局模拟环境 ======
const context = {
  document: {
    getElementById: () => ({
      getContext: () => ({
        save: () => {}, restore: () => {}, drawImage: () => {},
        fillRect: () => {}, fillText: () => {}, clearRect: () => {},
        getImageData: () => ({ data: [] }),
        putImageData: () => {}, strokeRect: () => {},
        measureText: () => ({ width: 10 }),
        beginPath: () => {}, moveTo: () => {}, lineTo: () => {},
        stroke: () => {}, fill: () => {},
        get canvas() { return { width: 512, height: 448 }; },
      })
    }),
    createElement: (tag) => {
      if (tag === 'canvas') return {
        width: 512, height: 448,
        getContext: () => context.document.getElementById().getContext(),
      };
      return {};
    }
  },
  window: {},
  Image: function () {
    this.src = '';
    this.onload = null;
  },
  SoundManager: {
    play: () => {}, getVolume: () => 1
  },
  setTimeout: () => {},
  clearTimeout: () => {},
  console: console,
};

vm.createContext(context);

function loadJS(filepath) {
  const fullPath = `BattleCity-master/BattleCity-master/${filepath}`;
  try {
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInContext(code, context, { filename: filepath });
  } catch (e) {
    console.error(`  [LOAD ERROR] ${filepath}: ${e.message}`);
  }
}

// ====== 加载全部源文件（按 HTML 中的加载顺序） ======
const files = [
  'src/Utils.js', 'src/Point.js', 'src/Rect.js', 'src/Sprite.js', 'src/Tank.js',
  'src/Wall.js', 'src/SpriteContainer.js', 'src/CollisionDetector.js', 'src/EventManager.js',
  'src/SpriteController.js', 'src/TankController.js', 'src/Keyboard.js',
  'src/BulletFactory.js', 'src/Bullet.js', 'src/BulletExplosion.js',
  'src/BrickWall.js', 'src/SteelWall.js', 'src/Globals.js', 'src/Base.js',
  'src/TankStateAppearing.js', 'src/TankStateNormal.js', 'src/TankStateInvincible.js',
  'src/Animation.js', 'src/Explosion.js', 'src/BulletExplosionFactory.js',
  'src/TankExplosion.js', 'src/TankExplosionFactory.js', 'src/Points.js',
  'src/PointsFactory.js', 'src/PlayerTankFactory.js', 'src/PlayerTankControllerFactory.js',
  'src/PowerUp.js', 'src/PowerUpHandler.js', 'src/PowerUpFactory.js',
  'src/FreezeTimer.js', 'src/BaseWallBuilder.js', 'src/ShovelHandler.js',
  'src/Pause.js', 'src/PauseListener.js', 'src/BaseExplosion.js', 'src/BaseExplosionFactory.js',
  'src/TankColor.js', 'src/SceneManager.js', 'src/Gamefield.js', 'src/Level.js',
  'src/EnemyFactory.js', 'src/EnemyFactoryView.js', 'src/LivesView.js',
  'src/Script.js', 'src/Delay.js', 'src/MoveFn.js',
  'src/Curtain.js', 'src/GameScene.js', 'src/StageMessage.js', 'src/Stages.js',
  'src/GameOverMessage.js', 'src/GameOverScene.js', 'src/StageStatisticsScene.js',
  'src/StageStatisticsPoints.js', 'src/Player.js', 'src/Trees.js', 'src/Water.js',
  'src/LoadingScene.js', 'src/ImageManager.js', 'src/FPSCounter.js'
];

console.log('=== 加载游戏源码 ===');
files.forEach(loadJS);
console.log('=== 加载完成，开始控制器键位测试 ===\n');

// ====== 测试 ======
const K = context.Keyboard.Key;
const D = context.Sprite.Direction;

let pass = 0, fail = 0;
function assert(cond, msg) {
  if (cond) { console.log('  PASS: ' + msg); pass++; }
  else { console.log('  FAIL: ' + msg); fail++; }
}

// 1. 双人模式下创建两个控制器并验证键位
console.log('【测试 1】PlayerTankControllerFactory 对 P1/P2 分派正确键位');
const em = new context.EventManager();
const factory = new context.PlayerTankControllerFactory(em);

const tank1 = new context.Tank(em); tank1.setPlayerId(1);
const tank2 = new context.Tank(em); tank2.setPlayerId(2);

const c1 = factory.create(tank1);
const c2 = factory.create(tank2);

assert(c1._shootKey === K.SPACE, '1P 控制器射击键 = SPACE');
assert(c2._shootKey === K.J,     '2P 控制器射击键 = J');
assert(c1._keys.up === K.UP && c1._keys.down === K.DOWN,
       '1P 方向键 = 上下左右 (箭头)');
assert(c2._keys.up === K.W && c2._keys.down === K.S && c2._keys.left === K.A && c2._keys.right === K.D,
       '2P 方向键 = WASD');

// 2. 验证 P2 控制器响应 WASD 按键事件
console.log('\n【测试 2】P2 控制器正确响应 WASD 按键');
const em2 = new context.EventManager();
const tank2b = new context.Tank(em2); tank2b.setPlayerId(2);
const c2b = new context.TankController(em2, tank2b, context.Keys2P);

// 2b. 模拟按下 D 键（右）
c2b.notify({ name: context.Keyboard.Event.KEY_PRESSED, key: K.D });
assert(tank2b.getDirection() === D.RIGHT,
       '2P 按 D 后坦克方向 = RIGHT (实际=' + tank2b.getDirection() + ')');
assert(tank2b.getSpeed() === tank2b._normalSpeed,
       '2P 按 D 后坦克启动移动 speed=' + tank2b.getSpeed());

// 向左
const tank2c = new context.Tank(em2); tank2c.setPlayerId(2);
const c2c = new context.TankController(em2, tank2c, context.Keys2P);
c2c.notify({ name: context.Keyboard.Event.KEY_PRESSED, key: K.A });
assert(tank2c.getDirection() === D.LEFT,
       '2P 按 A 后坦克方向 = LEFT (实际=' + tank2c.getDirection() + ')');

// 向上
const tank2d = new context.Tank(em2); tank2d.setPlayerId(2);
const c2d = new context.TankController(em2, tank2d, context.Keys2P);
c2d.notify({ name: context.Keyboard.Event.KEY_PRESSED, key: K.W });
assert(tank2d.getDirection() === D.UP,
       '2P 按 W 后坦克方向 = UP (实际=' + tank2d.getDirection() + ')');

// 3. 验证 P2 控制器不响应箭头键
console.log('\n【测试 3】P2 控制器不响应箭头键（防止 P1 键控 P2）');
const tank2e = new context.Tank(em2); tank2e.setPlayerId(2); tank2e.setDirection(D.UP);
const c2e = new context.TankController(em2, tank2e, context.Keys2P);
const origDir = tank2e.getDirection();
c2e.notify({ name: context.Keyboard.Event.KEY_PRESSED, key: K.RIGHT });
assert(tank2e.getDirection() === origDir && tank2e.getSpeed() === 0,
       '2P 按 RIGHT 箭头后保持原方向且速度=0 (dir=' + tank2e.getDirection() + ', speed=' + tank2e.getSpeed() + ')');

c2e.notify({ name: context.Keyboard.Event.KEY_PRESSED, key: K.LEFT });
assert(tank2e.getDirection() === origDir && tank2e.getSpeed() === 0,
       '2P 按 LEFT 箭头后保持原方向且速度=0');

// 4. 验证 P1 控制器不响应 WASD
console.log('\n【测试 4】P1 控制器不响应 WASD 键（防止串控）');
const em3 = new context.EventManager();
const tank1b = new context.Tank(em3); tank1b.setPlayerId(1);
const c1b = new context.TankController(em3, tank1b, context.Keys1P);
const origDir1b = tank1b.getDirection();
c1b.notify({ name: context.Keyboard.Event.KEY_PRESSED, key: K.W });
assert(tank1b.getDirection() === origDir1b && tank1b.getSpeed() === 0,
       '1P 按 W 后保持原方向且速度=0 (dir=' + tank1b.getDirection() + ', speed=' + tank1b.getSpeed() + ')');

// 5. 验证 P2 射击键 J 触发 shoot()
console.log('\n【测试 5】P2 射击键 J 触发 shoot()');
const em5 = new context.EventManager();
const tank2shoot = new context.Tank(em5); tank2shoot.setPlayerId(2);
const c2shoot = new context.TankController(em5, tank2shoot, context.Keys2P);
// 需要把 tank 状态初始化到可以射击
const tsn = new context.TankStateNormal(tank2shoot);
tank2shoot.setState(tsn);
tank2shoot.upgrade();
c2shoot.notify({ name: context.Keyboard.Event.KEY_PRESSED, key: K.J });
assert(tank2shoot._bullets === 1,
       '2P 按 J 后 bullets=1 (实际=' + tank2shoot._bullets + ')');

// 6. 验证 P1 和 P2 同时接收键盘事件时不互相干扰
console.log('\n【测试 6】EventManager 广播模式下双方互不干扰');
const em6 = new context.EventManager();
const t1 = new context.Tank(em6); t1.setPlayerId(1);
const t2 = new context.Tank(em6); t2.setPlayerId(2);
const ctrl1 = new context.TankController(em6, t1, context.Keys1P);
const ctrl2 = new context.TankController(em6, t2, context.Keys2P);

// 同时发送 UP(W) 按键事件
em6.fireEvent({ name: context.Keyboard.Event.KEY_PRESSED, key: K.UP });
em6.fireEvent({ name: context.Keyboard.Event.KEY_PRESSED, key: K.W });
assert(t1.getDirection() === D.UP,
       '同时按下 UP/W 后，1P 方向=UP (实际=' + t1.getDirection() + ')');
assert(t2.getDirection() === D.UP,
       '同时按下 UP/W 后，2P 方向=UP (实际=' + t2.getDirection() + ')');

// 7. 验证 P2 keyReleased 正确工作
console.log('\n【测试 7】P2 释放 S 停止移动');
const em7 = new context.EventManager();
const t2stop = new context.Tank(em7); t2stop.setPlayerId(2);
const c2stop = new context.TankController(em7, t2stop, context.Keys2P);
c2stop.notify({ name: context.Keyboard.Event.KEY_PRESSED, key: K.S });
assert(t2stop.getDirection() === D.DOWN && t2stop.getSpeed() > 0, 'P2 按 S 后向下移动');
c2stop.notify({ name: context.Keyboard.Event.KEY_RELEASED, key: K.S });
assert(t2stop.getSpeed() === 0,
       'P2 释放 S 后停止 (speed=' + t2stop.getSpeed() + ')');

// 报告
console.log('\n==========================');
console.log(`结果: ${pass} PASS, ${fail} FAIL`);
if (fail === 0) console.log('所有控制器键位验证通过！');
else console.log('FAIL 数 > 0，需要修复');
process.exit(fail > 0 ? 1 : 0);
