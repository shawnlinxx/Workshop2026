// BattleCity 回归测试：HTML 加载顺序修复后的键位映射验证（健壮版）
// 运行: cd d:/AIArttest/Workshop2026/Workshop2026 && node test-regression.js
// 验证范围：
// 1. 加载顺序修复后 Keys1P/Keys2P 正确定义
// 2. 单人模式控制逻辑回归（方向键、射击、停止）
// 3. 双人模式 P1/P2 键位严格隔离

const fs = require('fs');
const vm = require('vm');

function createBrowserContext() {
  const stubs = {
    Image() { this.src = ''; this.onload = null; },
    SoundManager: { play: () => {}, getVolume: () => 1 },
    setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {},
    document: {
      getElementById: () => ({
        getContext: () => ({
          save() {}, restore() {}, drawImage() {}, fillRect() {}, fillText() {},
          fillStyle: '', strokeStyle: '', font: '', globalAlpha: 1,
          strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
          stroke() {}, fill() {}, measureText: () => ({ width: 10 }),
          createImageData: () => ({ data: [] }),
          getImageData: () => ({ data: [] }),
          putImageData: () => {},
          get canvas() { return { width: 512, height: 448 }; }
        })
      }),
      createElement: (tag) => tag === 'canvas'
        ? { width: 512, height: 448, getContext: () => ({}) }
        : {}
    },
    window: {}, console,
  };
  const ctx = vm.createContext(stubs);
  vm.runInContext(`
    function $(sel) {
      return {
        on: function() { return $(sel); },
        keydown: function() { return $(sel); },
        keyup: function() { return $(sel); },
        prependTo: function() { return $(sel); },
        click: function() { return $(sel); },
        dblclick: function() { return $(sel); },
        appendTo: function() { return $(sel); },
        css: function() { return $(sel); }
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
    console.log(`  [LOAD SKIP] ${path}: ${e.name}: ${e.message.split('\\n')[0]}`);
  }
}

const ctx = createBrowserContext();
const files = [
  'src/Utils.js', 'src/Point.js', 'src/Rect.js', 'src/Sprite.js',
  'src/Tank.js', 'src/Wall.js', 'src/SpriteContainer.js',
  'src/CollisionDetector.js', 'src/EventManager.js',
  'src/SpriteController.js', 'src/Keyboard.js', 'src/TankController.js',
  'src/BulletFactory.js', 'src/Bullet.js', 'src/Painter.js', 'src/Updater.js',
  'src/BulletExplosionFactory.js', 'src/Explosion.js', 'src/BulletExplosion.js',
  'src/BrickWall.js', 'src/SteelWall.js', 'src/Globals.js', 'src/Base.js',
  'src/TankStateAppearing.js', 'src/TankStateNormal.js', 'src/TankStateInvincible.js',
  'src/Animation.js', 'src/TankExplosion.js', 'src/TankExplosionFactory.js',
  'src/PointsFactory.js', 'src/Points.js', 'src/PlayerTankFactory.js',
  'src/PlayerTankControllerFactory.js', 'src/PowerUp.js', 'src/PowerUpHandler.js',
  'src/PowerUpFactory.js', 'src/FreezeTimer.js', 'src/BaseWallBuilder.js',
  'src/Pause.js', 'src/PauseListener.js', 'src/BaseExplosion.js',
  'src/BaseExplosionFactory.js', 'src/TankColor.js', 'src/Gamefield.js',
  'src/EnemyFactory.js', 'src/EnemyFactoryView.js', 'src/LivesView.js',
  'src/Curtain.js', 'src/Script.js', 'src/Delay.js', 'src/MoveFn.js',
  'src/StageMessage.js', 'src/Stages.js', 'src/GameOverMessage.js',
  'src/StageStatisticsScene.js', 'src/GameOverScene.js',
  'src/StageStatisticsPoints.js', 'src/Player.js', 'src/Trees.js', 'src/Water.js',
  'src/LoadingScene.js', 'src/SceneManager.js',
  'src/MainMenuItem.js', 'src/MainMenuScene.js', 'src/OnePlayerMenuItem.js',
  'src/TwoPlayersMenuItem.js', 'src/ConstructionMenuItem.js',
  'src/MainMenu.js', 'src/MainMenuController.js', 'src/MainMenuView.js',
  'src/MainMenuCursor.js', 'src/MainMenuCursorView.js',
  'src/GameScene.js', 'src/Level.js',
  'src/AITankController.js', 'src/Random.js', 'src/AITankControllerFactory.js',
  'src/AITankControllerContainer.js', 'src/EnemyFactory.js', 'src/FPSCounter.js',
  'src/Cursor.js', 'src/CursorController.js', 'src/Builder.js',
  'src/StructureManager.js', 'src/BrickWallFactory.js', 'src/SteelWallFactory.js',
  'src/SpriteSerializer.js', 'src/SpriteSerializerController.js', 'src/Construction.js'
];

console.log('=== 加载全部源码（修正后顺序：Keyboard.js 在 TankController.js 之前）===');
files.forEach(f => loadFile(ctx, f));

vm.runInContext(`
  var K = Keyboard.Key;
  var D = Sprite.Direction;
  var pass = 0, fail = 0;
  var total = 0;
  function assert(cond, msg) {
    total++;
    if (cond) { console.log('  PASS: ' + msg); pass++; }
    else { console.log('  FAIL: ' + msg); fail++; }
  }

  console.log('\\n========== A. 加载顺序修复验证 ==========');
  assert(typeof Keys1P !== 'undefined', 'Keys1P 已定义（加载顺序正确）');
  assert(typeof Keys2P !== 'undefined', 'Keys2P 已定义（加载顺序正确）');
  assert(Keys1P.up === K.UP,    'Keys1P.up = UP');
  assert(Keys1P.down === K.DOWN,'Keys1P.down = DOWN');
  assert(Keys1P.left === K.LEFT,'Keys1P.left = LEFT');
  assert(Keys1P.right === K.RIGHT, 'Keys1P.right = RIGHT');
  assert(Keys1P.shoot === K.SPACE, 'Keys1P.shoot = SPACE');
  assert(Keys2P.up === K.W,     'Keys2P.up = W');
  assert(Keys2P.down === K.S,   'Keys2P.down = S');
  assert(Keys2P.left === K.A,   'Keys2P.left = A');
  assert(Keys2P.right === K.D,  'Keys2P.right = D');
  assert(Keys2P.shoot === K.J,  'Keys2P.shoot = J');

  console.log('\\n========== B. 单人模式回归 ==========');
  var em = new EventManager();
  var ft = new PlayerTankControllerFactory(em);
  var t1 = new Tank(em); t1.setPlayerId(1);
  var c1 = ft.create(t1);
  assert(c1._keys.up === K.UP, '1P 上键=UP');
  assert(c1._shootKey === K.SPACE, '1P 射击=SPACE');

  var tank = new Tank(em); tank.setPlayerId(1);
  var ctrl = new TankController(em, tank, Keys1P);
  ctrl.keyPressed(K.UP);    assert(tank.getDirection() === D.UP,    'UP → up');
  ctrl.keyPressed(K.DOWN);  assert(tank.getDirection() === D.DOWN,  'DOWN → down');
  ctrl.keyPressed(K.LEFT);  assert(tank.getDirection() === D.LEFT,  'LEFT → left');
  ctrl.keyPressed(K.RIGHT); assert(tank.getDirection() === D.RIGHT, 'RIGHT → right');
  ctrl.keyReleased(K.RIGHT); assert(tank.getSpeed() === 0, '释放 RIGHT → 停止');

  var t3 = new Tank(em); t3.setPlayerId(1); t3.setState(new TankStateNormal(t3));
  var c3 = new TankController(em, t3, Keys1P);
  c3.keyPressed(K.SPACE);
  assert(t3._bullets === 1, 'SPACE → bullets=1');

  var t4 = new Tank(em); t4.setPlayerId(1);
  var c4 = new TankController(em, t4, Keys1P);
  c4.keyPressed(K.W);
  assert(t4.getSpeed() === 0, '1P 按 W → 不移动');

  console.log('\\n--- C. 暂停时按键无效 ---');
  var emP = new EventManager();
  var tankP = new Tank(emP); tankP.setPlayerId(1);
  var ctrlP = new TankController(emP, tankP, Keys1P);
  emP.fireEvent({ name: Pause.Event.START });
  var speedBefore = tankP.getSpeed();
  ctrlP.notify({ name: Keyboard.Event.KEY_PRESSED, key: K.UP });
  assert(tankP.getSpeed() === speedBefore, '暂停期间 UP 被拦截');
  emP.fireEvent({ name: Pause.Event.END });

  console.log('\\n========== D. P2 键位正确 ==========');
  var em2 = new EventManager();
  var t2 = new Tank(em2); t2.setPlayerId(2);
  var c2 = new TankController(em2, t2, Keys2P);
  assert(c2._keys.up === K.W && c2._keys.left === K.A && c2._keys.shoot === K.J,
         '2P 键位=WASD+J');

  c2.keyPressed(K.W); assert(t2.getDirection() === D.UP,    'W → up');
  c2.keyPressed(K.D); assert(t2.getDirection() === D.RIGHT, 'D → right');
  c2.keyPressed(K.S); assert(t2.getDirection() === D.DOWN,  'S → down');
  c2.keyPressed(K.A); assert(t2.getDirection() === D.LEFT,  'A → left');
  c2.keyReleased(K.A); assert(t2.getSpeed() === 0, '释放 A → 停止');

  var t5 = new Tank(em2); t5.setPlayerId(2);
  var c5 = new TankController(em2, t5, Keys2P);
  c5.keyPressed(K.UP);
  assert(t5.getSpeed() === 0, 'P2 按 UP → 不移动');

  var t6 = new Tank(em2); t6.setPlayerId(2); t6.setState(new TankStateNormal(t6));
  var c6 = new TankController(em2, t6, Keys2P);
  c6.keyPressed(K.J);
  assert(t6._bullets === 1, 'P2 按 J → bullets=1');

  console.log('\\n========== E. 核心：P1/P2 不互相干扰 ==========');
  var emX = new EventManager();
  var tX1 = new Tank(emX); tX1.setPlayerId(1);
  var tX2 = new Tank(emX); tX2.setPlayerId(2);
  tX2.stop();
  var cX1 = new TankController(emX, tX1, Keys1P);
  var cX2 = new TankController(emX, tX2, Keys2P);
  cX1.keyPressed(K.UP);
  assert(tX1.getDirection() === D.UP && tX1.getSpeed() === 2,
         'P1 按 UP → P1 移动');
  assert(tX2.getSpeed() === 0,
         'P1 按 UP → P2 速度=0（!!核心隔离!!）');

  var emY = new EventManager();
  var tY1 = new Tank(emY); tY1.setPlayerId(1);
  tY1.stop();
  var tY2 = new Tank(emY); tY2.setPlayerId(2);
  var cY1 = new TankController(emY, tY1, Keys1P);
  var cY2 = new TankController(emY, tY2, Keys2P);
  cY2.keyPressed(K.W);
  assert(tY2.getDirection() === D.UP && tY2.getSpeed() === 2,
         'P2 按 W → P2 移动');
  assert(tY1.getSpeed() === 0,
         'P2 按 W → P1 速度=0（!!核心隔离!!）');

  console.log('\\n--- E3. EventManager 广播隔离 ---');
  var emB = new EventManager();
  var tB1 = new Tank(emB); tB1.setPlayerId(1);
  var tB2 = new Tank(emB); tB2.setPlayerId(2);
  new TankController(emB, tB1, Keys1P);
  new TankController(emB, tB2, Keys2P);
  emB.fireEvent({ name: Keyboard.Event.KEY_PRESSED, key: K.UP });
  assert(tB1.getDirection() === D.UP && tB1.getSpeed() === 2,
         '广播 UP → P1 移动');
  assert(tB2.getSpeed() === 0,
         '广播 UP → P2 不响应');

  var tB3 = new Tank(emB); tB3.setPlayerId(1);
  var tB4 = new Tank(emB); tB4.setPlayerId(2);
  new TankController(emB, tB3, Keys1P);
  new TankController(emB, tB4, Keys2P);
  emB.fireEvent({ name: Keyboard.Event.KEY_PRESSED, key: K.W });
  assert(tB4.getDirection() === D.UP && tB4.getSpeed() === 2,
         '广播 W → P2 移动');
  assert(tB3.getSpeed() === 0,
         '广播 W → P1 不响应');

  console.log('\\n--- E4. 射击键隔离 ---');
  var emS = new EventManager();
  var s1 = new Tank(emS); s1.setPlayerId(1); s1.setState(new TankStateNormal(s1));
  var s2 = new Tank(emS); s2.setPlayerId(2); s2.setState(new TankStateNormal(s2));
  var sc1 = new TankController(emS, s1, Keys1P);
  var sc2 = new TankController(emS, s2, Keys2P);
  sc1.keyPressed(K.SPACE);
  assert(s1._bullets === 1 && s2._bullets === 0,
         'P1 按 SPACE → 仅 P1 发射');
  sc2.keyPressed(K.J);
  assert(s2._bullets === 1,
         'P2 按 J → P2 发射');

  console.log('\\n========== F. 工厂自动分派 ==========');
  var emF = new EventManager();
  var ff = new PlayerTankControllerFactory(emF);
  var fa1 = new Tank(emF); fa1.setPlayerId(1);
  var fa2 = new Tank(emF); fa2.setPlayerId(2);
  var fc1 = ff.create(fa1);
  var fc2 = ff.create(fa2);
  assert(fc1._keys.up === K.UP && fc2._keys.up === K.W,
         '工厂正确分派 1P(UP)/2P(W) 键位');

  console.log('\\n========== G. 友军碰撞豁免 ==========');
  var emH = new EventManager();
  var pt1 = new Tank(emH); pt1.setPlayerId(1); pt1.setType(Tank.Type.PLAYER_1);
  var pt2 = new Tank(emH); pt2.setPlayerId(2); pt2.setType(Tank.Type.PLAYER_2);
  var bullet1 = new Bullet(emH, pt1);
  var evt = { name: CollisionDetector.Event.COLLISION, initiator: bullet1, sprite: pt2 };
  assert(bullet1._tankCollision(evt) === false,
         '友军子弹 _tankCollision 返回 false（不触发 hit）');
  assert(pt2.getStunTimer() === 120, 'P2 被定身 120 帧');

  console.log('\\n========== H. CursorController 回归 ==========');
  assert(typeof CursorController !== 'undefined',
         'CursorController 类加载成功（kbd 引用正常）');

  console.log('\\n========== I. 工厂交叉干扰隔离 ==========');
  var emJ = new EventManager();
  var f1 = new PlayerTankFactory(emJ, 1);
  var f2 = new PlayerTankFactory(emJ, 2);
  function mockExpl(pid) {
    return { name: TankExplosion.Event.DESTROYED, explosion: {
      getTank: function() {
        var t = new Tank(emJ); t.setPlayerId(pid); t._player = true; return t;
      }
    }};
  }
  assert(f1._tankExplosionDestroyed(mockExpl(1)),
         'Factory1 处理 playerId=1');
  assert(!f1._tankExplosionDestroyed(mockExpl(2)),
         'Factory1 忽略 playerId=2');
  assert(f2._tankExplosionDestroyed(mockExpl(2)),
         'Factory2 处理 playerId=2');
  assert(!f2._tankExplosionDestroyed(mockExpl(1)),
         'Factory2 忽略 playerId=1');

  console.log('\\n========== J. 积分归属 ==========');
  var emK = new EventManager();
  var kpl1 = new Player(1); kpl1.setMultiplayer(true); kpl1.setEventManager(emK);
  var kpl2 = new Player(2); kpl2.setMultiplayer(true); kpl2.setEventManager(emK);
  var et = new Tank(emK); et.setType(Tank.Type.BASIC); et.setValue(100);
  var kk1 = new Tank(emK); kk1.setPlayerId(1);
  emK.fireEvent({ name: Tank.Event.ENEMY_DESTROYED, tank: et, killerTank: kk1 });
  assert(kpl1.getScore() === 100, '1P 击杀 +100');
  assert(kpl2.getScore() === 0,   '2P 积分不变');

  console.log('\\n========== 总结 ==========');
  console.log('总计: ' + total + ' 条检查');
  console.log(pass + ' PASS, ' + fail + ' FAIL');
  if (fail === 0) console.log('所有回归测试通过！');
  else console.log('有失败项需要处理');
`, ctx);
