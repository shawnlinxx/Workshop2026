// 验证浏览器加载顺序bug：Keyboard.js 在 TankController.js 之后加载
// 运行: node test-loading-order-bug.js

const fs = require('fs');
const vm = require('vm');

function buildBrowserEnv() {
  const env = {
    document: {
      getElementById: () => ({ getContext: () => ({}) }),
      createElement: () => ({ getContext: () => ({}) })
    },
    window: {},
    Image: function () { this.src = ''; this.onload = null; },
    SoundManager: { play: () => {}, getVolume: () => 1 },
    console: console,
  };
  return vm.createContext(env);
}

// 按 BattleCity.html 的实际顺序加载 (TankController 在 Keyboard 之前)
function loadInOrder(ctx, files) {
  files.forEach(f => {
    const path = `BattleCity-master/BattleCity-master/${f}`;
    try {
      vm.runInContext(fs.readFileSync(path, 'utf8'), ctx, { filename: f });
    } catch (e) {
      console.log(`  [LOAD ERROR] ${f}: ${e.name}: ${e.message.split('\\n')[0]}`);
    }
  });
}

console.log('========== 测试 A: 浏览器加载顺序 (TankController 在 Keyboard 之前) ==========\n');

const ctxA = buildBrowserEnv();
const browserOrder = [
  'src/Utils.js', 'src/Point.js', 'src/Rect.js', 'src/Sprite.js', 'src/Tank.js', 'src/Wall.js',
  'src/SpriteContainer.js', 'src/CollisionDetector.js', 'src/EventManager.js',
  'src/SpriteController.js', 'src/TankController.js', 'src/Keyboard.js'
];
loadInOrder(ctxA, browserOrder);

function check(ctx, label) {
  let pass = 0, fail = 0;
  function assert(c, m) { if (c) { pass++; } else { console.log(`  FAIL [${label}]: ${m}`); fail++; } }

  const K = ctx.Keyboard ? ctx.Keyboard.Key : {};

  // 1. Keys1P 和 Keys2P 是否存在并正确
  console.log(`\n--- ${label} ---`);
  console.log(`Keys1P defined: ${typeof ctx.Keys1P !== 'undefined'}`);
  console.log(`Keys2P defined: ${typeof ctx.Keys2P !== 'undefined'}`);

  if (typeof ctx.Keys2P !== 'undefined') {
    console.log(`Keys2P.up = ${ctx.Keys2P.up} (expect ${K.W || 87})`);
    console.log(`Keys2P.left = ${ctx.Keys2P.left} (expect ${K.A || 65})`);
    console.log(`Keys2P.down = ${ctx.Keys2P.down} (expect ${K.S || 83})`);
    console.log(`Keys2P.right = ${ctx.Keys2P.right} (expect ${K.D || 68})`);
    console.log(`Keys2P.shoot = ${ctx.Keys2P.shoot} (expect ${K.J || 74})`);
  }

  // 2. 创建双人控制器
  if (typeof ctx.EventManager !== 'undefined' && typeof ctx.Tank !== 'undefined') {
    const em = new ctx.EventManager();
    const t1 = new ctx.Tank(em); t1.setPlayerId(1);
    const t2 = new ctx.Tank(em); t2.setPlayerId(2);

    // 使用正确的顺序重新加载 Keyboard.js（模拟浏览器中的真实状态）
    // 注意：在浏览器中，由于加载顺序错误，Keys1P/Keys2P 已经先执行了

    let c1, c2;
    try {
      const factory = new ctx.PlayerTankControllerFactory(em);
      c1 = factory.create(t1);
      c2 = factory.create(t2);
    } catch(e) {
      console.log(`  FAIL [${label}]: 创建控制器失败: ${e.message}`);
      return;
    }

    console.log(`\nc1._keys.up = ${c1._keys ? c1._keys.up : 'undefined'}`);
    console.log(`c2._keys.up = ${c2._keys ? c2._keys.up : 'undefined'}`);
    console.log(`c1._shootKey = ${c1._shootKey}`);
    console.log(`c2._shootKey = ${c2._shootKey}`);

    // 关键验证：P1 按方向键是否会影响 P2
    console.log(`\n--- 输入干扰测试 ---`);
    c1.notify({ name: ctx.Keyboard.Event.KEY_PRESSED, key: K.UP });
    console.log(`P1 按 UP: P1 dir=${t1.getDirection()}, speed=${t1.getSpeed()}`);

    const t2BeforeDir = t2.getDirection();
    const t2BeforeSpeed = t2.getSpeed();
    c2.notify({ name: ctx.Keyboard.Event.KEY_PRESSED, key: K.UP });
    console.log(`P2 按 UP: P2 dir=${t2.getDirection()}, speed=${t2.getSpeed()} (before: dir=${t2BeforeDir}, speed=${t2BeforeSpeed})`);

    // 如果 P1 和 P2 的 _keys 都是默认值（箭头键），那么 P1 按 UP 时两个都会响应
    // 为了测试交叉控制，重新创建
    const em2 = new ctx.EventManager();
    const tt1 = new ctx.Tank(em2); tt1.setPlayerId(1);
    const tt2 = new ctx.Tank(em2); tt2.setPlayerId(2);
    const factory2 = new ctx.PlayerTankControllerFactory(em2);
    const cc1 = factory2.create(tt1);
    const cc2 = factory2.create(tt2);

    // 只让 P1 接收 UP 事件，看 P2 是否也被影响
    const p2DirBefore = tt2.getDirection();
    const p2SpeedBefore = tt2.getSpeed();
    cc1.keyPressed(K.UP);
    console.log(`只有 cc1 处理 UP: P2 dir=${tt2.getDirection()} (before=${p2DirBefore}), speed=${tt2.getSpeed()} (before=${p2SpeedBefore})`);

    // P2 按 WASD
    cc2.keyPressed(K.W);
    console.log(`P2 按 W: P2 dir=${tt2.getDirection()}, speed=${tt2.getSpeed()}`);
    cc2.keyPressed(K.A);
    console.log(`P2 按 A: P2 dir=${tt2.getDirection()}, speed=${tt2.getSpeed()}`);
    cc2.keyPressed(K.S);
    console.log(`P2 按 S: P2 dir=${tt2.getDirection()}, speed=${tt2.getSpeed()}`);
    cc2.keyPressed(K.D);
    console.log(`P2 按 D: P2 dir=${tt2.getDirection()}, speed=${tt2.getSpeed()}`);

    // 断言
    if (typeof ctx.Keys2P !== 'undefined') {
      assert(ctx.Keys2P.up === K.W, 'Keys2P.up = W');
    }
    if (c2._keys && c2._keys.up !== undefined) {
      assert(c2._keys.up === K.W, 'P2 控制器上键 = W');
      assert(c2._keys.left === K.A, 'P2 控制器左键 = A');
      assert(c2._keys.shoot === K.J, 'P2 控制器射击键 = J');
    }
  }
}

check(ctxA, '浏览器错误加载顺序');

console.log('\n\n========== 测试 B: 修正顺序 (Keyboard 在 TankController 之前) ==========\n');

const ctxB = buildBrowserEnv();
const fixedOrder = [
  'src/Utils.js', 'src/Point.js', 'src/Rect.js', 'src/Sprite.js', 'src/Tank.js', 'src/Wall.js',
  'src/SpriteContainer.js', 'src/CollisionDetector.js', 'src/EventManager.js',
  'src/SpriteController.js', 'src/Keyboard.js', 'src/TankController.js' // 修正：Keyboard 先
];
loadInOrder(ctxB, fixedOrder);

check(ctxB, '修正加载顺序');
