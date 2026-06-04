// 直接验证浏览器加载顺序 bug
// 模拟 HTML 中 <script> 按顺序同步加载执行
const fs = require('fs');
const vm = require('vm');

// 创建浏览器全局上下文
function createBrowserContext() {
  const stubs = {
    Image: function() { this.src = ''; },
    SoundManager: { play() {}, getVolume() { return 1; } },
    setTimeout() {}, clearTimeout() {},
    setInterval() {}, clearInterval() {},
    document: {
      getElementById: () => ({
        getContext: () => ({
          save() {}, restore() {}, drawImage() {},
          fillRect() {}, fillText() {}, strokeRect() {},
          beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {},
          measureText: () => ({ width: 10 }),
          get canvas() { return { width: 512, height: 448 }; }
        })
      }),
      createElement: (tag) => tag === 'canvas'
        ? { width: 512, height: 448, getContext: () => ({}) }
        : {}
    },
    window: {},
    console,
  };
  const ctx = vm.createContext(stubs);

  // jQuery stub
  vm.runInContext(`
    var $ = function(sel) {
      return { on: function() { return $(sel); },
               keydown: function() { return $(sel); },
               keyup: function() { return $(sel); },
               prependTo: function() { return $(sel); },
               appendTo: function() { return $(sel); } };
    };
  `, ctx);
  return ctx;
}

function loadFile(ctx, path) {
  const full = 'BattleCity-master/BattleCity-master/' + path;
  vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: path });
}

console.log('=== 关键点验证: BattleCity.html 的 script 加载顺序 ===\n');

// HTML 中的实际顺序 (TankController.js 在 Keyboard.js 之前)
const actualOrder = [
  'src/Utils.js',
  'src/Point.js',
  'src/Rect.js',
  'src/Sprite.js',
  'src/Tank.js',
  'src/Wall.js',
  'src/SpriteContainer.js',
  'src/CollisionDetector.js',
  'src/EventManager.js',
  'src/SpriteController.js',
  'src/TankController.js',  // <-- Keyboard 还没加载!
  'src/Keyboard.js',
];

const ctx = createBrowserContext();
let errorAtLine = null;

for (const f of actualOrder) {
  try {
    loadFile(ctx, f);
    console.log(`  OK   ${f}`);
  } catch (e) {
    console.log(`  ERR  ${f}  →  ${e.name}: ${e.message}`);
    errorAtLine = { file: f, error: e };
    break; // 浏览器会在这里终止后续执行
  }
}

console.log('\n--- 验证 Keys1P/Keys2P 的定义状态 ---');
vm.runInContext(`
  var keys1pDefined = typeof Keys1P !== 'undefined';
  var keys2pDefined = typeof Keys2P !== 'undefined';
  var keyboardKeyUp = typeof Keyboard !== 'undefined' ? Keyboard.Key.UP : 'undefined';
  console.log('Keys1P defined: ' + keys1pDefined + '  (expected: true)');
  console.log('Keys2P defined: ' + keys2pDefined + '  (expected: true)');
  console.log('Keyboard.Key.UP: ' + keyboardKeyUp + '  (expected: 38)');
`, ctx);

console.log('\n--- 如果继续加载执行下去 (浏览器会停，但模拟如果忽略错误) ---');
vm.runInContext(`
  // 这是后续代码: PlayerTankControllerFactory.create() 执行时的场景
  var factoryWorks = true;
  try {
    var em = new EventManager();
    var factory = new PlayerTankControllerFactory(em);
    var t1 = new Tank(em); t1.setPlayerId(1);
    var t2 = new Tank(em); t2.setPlayerId(2);
  } catch(e) {
    factoryWorks = false;
    console.log('Factory 创建异常: ' + e.message);
  }

  if (factoryWorks) {
    try {
      var c1 = factory.create(t1);
      console.log('1P 控制器创建 OK, _keys.up=' + c1._keys.up + ', _shootKey=' + c1._shootKey);
    } catch(e) {
      console.log('1P 控制器异常: ' + e.message);
    }
    try {
      var c2 = factory.create(t2);
      console.log('2P 控制器创建 OK, _keys.up=' + c2._keys.up + ', _shootKey=' + c2._shootKey);
    } catch(e) {
      console.log('2P 控制器异常: ' + e.message);
    }
  }
`, ctx);

// ================== 修正顺序验证 ==================
console.log('\n\n=== 验证: 修正顺序 (Keyboard.js 在 TankController.js 之前) ===\n');

const ctxFixed = createBrowserContext();
const fixedOrder = [
  'src/Utils.js', 'src/Point.js', 'src/Rect.js', 'src/Sprite.js',
  'src/Tank.js', 'src/Wall.js', 'src/SpriteContainer.js',
  'src/CollisionDetector.js', 'src/EventManager.js',
  'src/SpriteController.js',
  'src/Keyboard.js',           // <-- 移到前面
  'src/TankController.js',      // <-- Keyboard 已经存在
];

for (const f of fixedOrder) {
  try {
    loadFile(ctxFixed, f);
    console.log(`  OK   ${f}`);
  } catch (e) {
    console.log(`  ERR  ${f}  →  ${e.name}: ${e.message}`);
    break;
  }
}

vm.runInContext(`
  var k1 = typeof Keys1P !== 'undefined';
  var k2 = typeof Keys2P !== 'undefined';
  var em = new EventManager();
  var factory = new PlayerTankControllerFactory(em);
  var t1 = new Tank(em); t1.setPlayerId(1);
  var t2 = new Tank(em); t2.setPlayerId(2);
  var c1 = factory.create(t1);
  var c2 = factory.create(t2);

  console.log('\\n--- 修正后验证 ---');
  console.log('Keys1P defined: ' + k1);
  console.log('Keys2P defined: ' + k2);
  console.log('1P _keys.up=' + c1._keys.up + ' (expect ' + Keyboard.Key.UP + ')');
  console.log('2P _keys.up=' + c2._keys.up + ' (expect ' + Keyboard.Key.W + ')');
  console.log('1P _shootKey=' + c1._shootKey + ' (expect ' + Keyboard.Key.SPACE + ')');
  console.log('2P _shootKey=' + c2._shootKey + ' (expect ' + Keyboard.Key.J + ')');

  // 控制隔离测试
  var pass = 0, fail = 0;
  var em2 = new EventManager();
  var tt1 = new Tank(em2); tt1.setPlayerId(1);
  var tt2 = new Tank(em2); tt2.setPlayerId(2);
  var cc1 = new TankController(em2, tt1, Keys1P);
  var cc2 = new TankController(em2, tt2, Keys2P);

  // P1 按 UP
  cc1.keyPressed(Keyboard.Key.UP);
  if (tt1.getDirection() === 'up' && tt2.getSpeed() === 0) pass++; else fail++;
  console.log('P1 按 UP → P1 移动, P2 不动: ' + (tt1.getDirection()==='up' && tt2.getSpeed()===0 ? 'PASS' : 'FAIL'));

  // P2 按 W
  cc2.keyPressed(Keyboard.Key.W);
  if (tt2.getDirection() === 'up') pass++; else fail++;
  console.log('P2 按 W → P2 上移: ' + (tt2.getDirection()==='up' ? 'PASS' : 'FAIL'));

  // P2 按 RIGHT 箭头不响应
  var oldDir = tt2.getDirection();
  cc2.keyPressed(Keyboard.Key.RIGHT);
  if (tt2.getDirection() === oldDir) pass++; else fail++;
  console.log('P2 按 RIGHT → P2 不响应: ' + (tt2.getDirection()===oldDir ? 'PASS' : 'FAIL'));

  console.log('\\n结果: ' + pass + ' PASS, ' + fail + ' FAIL');
`, ctxFixed);
