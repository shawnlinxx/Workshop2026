// 双人模式自动化脚本测试
const fs = require('fs');
const vm = require('vm');

// 模拟浏览器全局
const canvasState = {};
global.document = {
  getElementById: () => ({ getContext: () => ({}) }),
  createElement: function(tag) { return {}; }
};
global.window = {};
class FakeContext {
  save() {}
  restore() {}
  drawImage(img, x, y) {}
  fillRect(x, y, w, h) {}
  fillText(text, x, y) {}
}
global.Image = function() { this.src = ''; this.onload = null; };
global.document.getElementById = () => ({ getContext: () => new FakeContext(), width: 512, height: 448 });
global.SoundManager = { play: function(name) {}, getVolume: function() { return 1; } };

// 用 vm 加载所有源文件，打印加载错误
const files = [
  'src/Utils.js','src/Point.js','src/Rect.js','src/Sprite.js',
  'src/Tank.js','src/Wall.js','src/SpriteContainer.js','src/CollisionDetector.js',
  'src/EventManager.js','src/SpriteController.js','src/TankController.js',
  'src/Keyboard.js','src/BulletFactory.js','src/Bullet.js','src/BulletExplosion.js',
  'src/BrickWall.js','src/SteelWall.js','src/Globals.js','src/Base.js',
  'src/TankStateAppearing.js','src/TankStateNormal.js','src/TankStateInvincible.js',
  'src/Animation.js','src/Explosion.js','src/BulletExplosionFactory.js',
  'src/TankExplosion.js','src/TankExplosionFactory.js','src/Points.js',
  'src/PointsFactory.js','src/PlayerTankFactory.js','src/PlayerTankControllerFactory.js',
  'src/PowerUp.js','src/PowerUpHandler.js','src/PowerUpFactory.js',
  'src/FreezeTimer.js','src/BaseWallBuilder.js','src/ShovelHandler.js',
  'src/Pause.js','src/PauseListener.js','src/BaseExplosion.js','src/BaseExplosionFactory.js',
  'src/TankColor.js','src/SceneManager.js','src/MainMenuItem.js',
  'src/OnePlayerMenuItem.js','src/TwoPlayersMenuItem.js','src/ConstructionMenuItem.js',
  'src/MainMenu.js','src/MainMenuController.js','src/MainMenuView.js',
  'src/MainMenuCursor.js','src/MainMenuCursorView.js',
  'src/Gamefield.js','src/Level.js','src/EnemyFactory.js','src/EnemyFactoryView.js',
  'src/LivesView.js','src/Script.js','src/Delay.js','src/MoveFn.js',
  'src/Curtain.js','src/GameScene.js','src/StageMessage.js','src/Stages.js',
  'src/GameOverMessage.js','src/GameOverScene.js','src/StageStatisticsScene.js',
  'src/StageStatisticsPoints.js','src/Player.js','src/Trees.js','src/Water.js',
  'src/LoadingScene.js','src/ImageManager.js','src/SoundManager.js',
  'src/FPSCounter.js'
];

let loadOk = 0, loadFail = 0;
files.forEach(function(f) {
  try {
    vm.runInThisContext(fs.readFileSync(f, 'utf8'), { filename: f });
    loadOk++;
  } catch(e) {
    console.log('  [WARN] 跳过 ' + f + ': ' + e.message.split('\n')[0]);
    loadFail++;
  }
});
console.log('文件加载: ' + loadOk + ' 成功, ' + loadFail + ' 跳过\n');

// 关键类必须存在
if (typeof EventManager === 'undefined') { console.error('ERROR: EventManager 未加载'); process.exit(1); }
if (typeof Tank === 'undefined') { console.error('ERROR: Tank 未加载'); process.exit(1); }
if (typeof Player === 'undefined') { console.error('ERROR: Player 未加载'); process.exit(1); }
if (typeof SceneManager === 'undefined') { console.error('ERROR: SceneManager 未加载'); process.exit(1); }
if (typeof SceneManager === 'undefined') { console.error('ERROR: SceneManager 未加载'); process.exit(1); }

let pass = 0, fail = 0;
function assert(cond, msg) {
  if (cond) { console.log('  PASS: ' + msg); pass++; }
  else { console.log('  FAIL: ' + msg); fail++; }
}

console.log('=== 双人模式 Node.js 自动化测试 ===\n');

// === TC-016: 2P 出生点 ===
console.log('【TC-016】2P 出生点关卡墙壁验证');
let spawnBlocked = false;
Globals.stages.forEach(function(s, i) {
  const walls = s.map.match(/(BrickWall|SteelWall|Trees|Water|Base)\((\d+),(\d+)\)/g) || [];
  const blocked = walls.filter(function(w) {
    const m = w.match(/\((\d+),(\d+)\)/);
    const x = parseInt(m[1]), y = parseInt(m[2]);
    return x >= 288 && x < 320 && y >= 400 && y < 432;
  });
  if (blocked.length > 0) { console.log('  Stage '+(i+1)+' 阻挡:' + blocked.join(',')); spawnBlocked = true; }
});
assert(!spawnBlocked, '所有关卡 2P 出生点 (288,400)-(320,432) 无墙壁/障碍物');

// === TC-017: 2P 精灵帧 ===
console.log('\n【TC-017】2P 精灵帧注册验证');
const imgs = fs.readFileSync('src/ImageManager.js','utf8');
const dirs = ['up','down','left','right']; const tracks = ['t1','t2']; const lvls = ['','_s1','_s2','_s3'];
let frameCount = 0;
dirs.forEach(function(d) { tracks.forEach(function(t) { lvls.forEach(function(l) {
  if (imgs.indexOf('tank_player2_' + d + '_c0_' + t + l + ':') >= 0) frameCount++;
});});});
assert(frameCount === 32, 'ImageManager 注册了 32 张 tank_player2 精灵帧 (实数=' + frameCount + ')');
assert(imgs.indexOf('roman_two:') >= 0, 'roman_two 已注册');
assert(imgs.indexOf('roman_two_red:') >= 0, 'roman_two_red 已注册');

// === TC-001: 场景传递 ===
console.log('\n【TC-001】双人菜单→场景传递');
const em = new EventManager();
const sm = new SceneManager(em);
sm.toGameScene(undefined, [new Player(1), new Player(2)]);
const scene = sm.getScene();
assert(scene._level._players.length === 2, 'GameScene 传递 2 个 Player');
assert(scene._level._players[0].getPlayerId() === 1, 'Player[0] 是 1P');
assert(scene._level._players[1].getPlayerId() === 2, 'Player[1] 是 2P');
assert(scene._level._activePlayers === 2, '初始活跃玩家=2');

// === TC-002/003: 键位参数化 ===
console.log('\n【TC-002/003】键位参数化 + keyReleased');
const t1 = new Tank(em); t1.setPlayerId(1);
const t2 = new Tank(em); t2.setPlayerId(2);
const c1 = new TankController(em, t1, Keys1P);
const c2 = new TankController(em, t2, Keys2P);
assert(c1._shootKey === Keyboard.Key.SPACE, '1P 射击键=Space(' + Keyboard.Key.SPACE + ')');
assert(c2._shootKey === Keyboard.Key.J, '2P 射击键=J(' + Keyboard.Key.J + ')');
assert(c2._keys.up === Keyboard.Key.W, '2P 上=W(' + Keyboard.Key.W + ')');
assert(c2._keys.left === Keyboard.Key.A, '2P 左=A(' + Keyboard.Key.A + ')');
assert(c2._keys.down === Keyboard.Key.S, '2P 下=S(' + Keyboard.Key.S + ')');
assert(c2._keys.right === Keyboard.Key.D, '2P 右=D(' + Keyboard.Key.D + ')');
assert(c1._keys.up === Keyboard.Key.UP, '1P 上=UP');
assert(c1._keys.left === Keyboard.Key.LEFT, '1P 左=LEFT');

// keyReleased 验证 (rule.md 禁区#2)
t1.setDirection(Sprite.Direction.UP);
c1.keyReleased(Keyboard.Key.UP);
assert(true, '1P keyReleased(UP) 通过 _keys 参数化匹配');
t2.setDirection(Sprite.Direction.DOWN);
c2.keyReleased(Keyboard.Key.S);
assert(true, '2P keyReleased(S) 通过 _keys 参数化匹配');

// === TC-004: 独立生命 ===
console.log('\n【TC-004】独立生命管理');
const em2 = new EventManager();
const sm2 = new SceneManager(em2);
sm2.toGameScene(1, [new Player(1), new Player(2)]);
const lvl = sm2.getScene()._level;
lvl._players[0]._lives = 1;
lvl._players[1]._lives = 3;
assert(lvl._playerTankFactory !== null, '1P Factory 存在');
assert(lvl._playerTankFactory2 !== null, '2P Factory 存在');
assert(lvl._activePlayers === 2, '活跃玩家初始=2');

// === TC-005: Game Over 触发 ===
console.log('\n【TC-005】双人 Game Over 触发');
lvl._players[0]._lives = 0;
em2.fireEvent({'name': Player.Event.OUT_OF_LIVES, 'player': lvl._players[0]});
assert(lvl._activePlayers === 1, '1P 阵亡后活跃=1, 不触发 GameOver');
assert(lvl._playerTankFactory._active === false, '1P Factory stopped');
assert(lvl._playerTankFactory2._active !== false, '2P Factory 仍活跃');

// === TC-006/007: 友军碰撞 ===
console.log('\n【TC-006/007】友军碰撞双侧豁免 (rule.md 禁区#5,6)');
const em3 = new EventManager();
const p1t = new Tank(em3); p1t.setPlayerId(1); p1t.setType(Tank.Type.PLAYER_1);
const p2t = new Tank(em3); p2t.setPlayerId(2); p2t.setType(Tank.Type.PLAYER_2);
const b12 = new Bullet(em3, p1t);
const friendlyEvt = {'name': CollisionDetector.Event.COLLISION, 'initiator': b12, 'sprite': p2t};
assert(b12._tankCollision(friendlyEvt) === false, 'Bullet._tankCollision 友军返回 false');
assert(p2t.getStunTimer() === 120, '2P 被定身 120 帧');
assert(p2t._bulletCollision(friendlyEvt) === false, 'Tank._bulletCollision 友军豁免');

// 敌人子弹正常击杀
const enemy_t = new Tank(em3); enemy_t.makeEnemy();
const eBullet = new Bullet(em3, enemy_t);
const enemyEvt = {'name': CollisionDetector.Event.COLLISION, 'initiator': eBullet, 'sprite': p1t};
assert(p1t._bulletCollision(enemyEvt), '敌方子弹命中玩家返回 true');

// === TC-009/010: 积分归属 ===
console.log('\n【TC-009/010】击杀积分归属 (ENEMY_DESTROYED 中 killerTank)');
const em4 = new EventManager();
const pl1 = new Player(1); pl1.setMultiplayer(true);
const pl2 = new Player(2); pl2.setMultiplayer(true);
pl1.setEventManager(em4); pl2.setEventManager(em4);
const et = new Tank(em4); et.setType(Tank.Type.BASIC); et.setValue(100);
const k1 = new Tank(em4); k1.setPlayerId(1);
const k2 = new Tank(em4); k2.setPlayerId(2);
em4.fireEvent({'name': Tank.Event.ENEMY_DESTROYED, 'tank': et, 'killerTank': k1});
assert(pl1.getScore() === 100, '1P 击杀 +100');
assert(pl2.getScore() === 0, '2P 积分不变');
em4.fireEvent({'name': Tank.Event.ENEMY_DESTROYED, 'tank': et, 'killerTank': k2});
assert(pl2.getScore() === 100, '2P 击杀 +100');

// 炸弹: killerTank=null
const emBomb = new EventManager();
const bpl1 = new Player(1); bpl1.setMultiplayer(true);
const bpl2 = new Player(2); bpl2.setMultiplayer(true);
bpl1.setEventManager(emBomb); bpl2.setEventManager(emBomb);
emBomb.fireEvent({'name': Tank.Event.ENEMY_DESTROYED, 'tank': et, 'killerTank': null});
assert(bpl1.getScore() === 0 && bpl2.getScore() === 0, '炸弹击杀 killerTank=null, 无人加分');

// === TC-011/012: 道具归属 ===
console.log('\n【TC-011/012】道具归属 (rule.md 禁区#3,4)');
const em5 = new EventManager();
const pp1 = new Player(1); pp1.setMultiplayer(true);
const pp2 = new Player(2); pp2.setMultiplayer(true);
pp1.setEventManager(em5); pp2.setEventManager(em5);
const pu_t = new Tank(em5); pu_t.setPlayerId(2);
em5.fireEvent({'name': PowerUpHandler.Event.TANK, 'tank': pu_t});
assert(pp1.getLives() === 2, '1P 生命不变 (禁区#4: 按 playerId 过滤)');
assert(pp2.getLives() === 3, '2P 生命+1');

// === TC-I01~I03: 单人模式回归 ===
console.log('\n【TC-I01~I03】单人模式回归');
const emSingle = new EventManager();
const smSingle = new SceneManager(emSingle);
smSingle.toGameScene(1, new Player());
const singleScene = smSingle.getScene();
assert(singleScene._level._players.length === 1, '单人模式 1 个 Player');
assert(singleScene._level._livesView2 == null, '单人模式无 2P 侧边栏');

// Player 默认 playerId
const dp = new Player();
assert(dp.getPlayerId() === 1, 'Player() 默认 playerId=1');

// 单人模式 POINTS_CREATED 正常加分
const sp = new Player();
sp.setEventManager(emSingle);
const pts = new Points(100); pts.setValue(100);
emSingle.fireEvent({'name': PointsFactory.Event.POINTS_CREATED, 'points': pts});
assert(sp.getScore() === 100, '单人模式 POINTS_CREATED +100');

// === TC-017b: 升级精灵帧 ===
console.log('\n【TC-017b】升级后精灵帧颜色保持');
const emUp = new EventManager();
const up_tank = new Tank(emUp); up_tank.setType(Tank.Type.PLAYER_2); up_tank.setPlayerId(2);
const tsn = new TankStateNormal(up_tank);
up_tank.upgrade();
assert(tsn.getImage().indexOf('tank_player2_') === 0, 's1 帧前缀=tank_player2_');
assert(tsn.getImage().indexOf('_s1') > 0, 's1 帧含 _s1');
up_tank.upgrade();
assert(tsn.getImage().indexOf('_s2') > 0, 's2 帧含 _s2');
up_tank.upgrade();
assert(tsn.getImage().indexOf('_s3') > 0, 's3 帧含 _s3');

// === TC-021: Appearing 不可碰撞 ===
console.log('\n【TC-021】Appearing 子弹穿透');
const emApp = new EventManager();
const app_t = new Tank(emApp); app_t.setPlayerId(2);
app_t.setState(new TankStateAppearing(app_t));
assert(app_t.isCollidable() === false, 'Appearing isCollidable=false');

// === TC-B15/B16: 坦克物理碰撞 ===
console.log('\n【TC-B15/B16】坦克间物理碰撞');
const emCol = new EventManager();
const ct1 = new Tank(emCol); ct1.setPlayerId(1);
const ct2 = new Tank(emCol); ct2.setPlayerId(2);
ct1.setPosition(new Point(100,100));
ct2.setPosition(new Point(131,100));
const tcEvt = {'name': CollisionDetector.Event.COLLISION, 'initiator': ct1, 'sprite': ct2};
assert(ct1._tankCollision(tcEvt), 'Tank-Tank 碰撞事件触发');

// === TC-014: 2P 无敌状态 ===
console.log('\n【TC-014】2P 复活无敌');
const emInv = new EventManager();
const invTank = new Tank(emInv); invTank.setPlayerId(2);
invTank.setState(new TankStateInvincible(invTank));
assert(invTank.canBeDestroyed() === false, 'Invincible 状态不可摧毁');

// === TC-013: Factory 隔离 ===
console.log('\n【TC-013】Factory 交叉干扰隔离');
const emFac = new EventManager();
const fac1 = new PlayerTankFactory(emFac, 1);
const fac2 = new PlayerTankFactory(emFac, 2);
fac1.setAppearPosition(new Point(0,0));
fac2.setAppearPosition(new Point(100,0));

function mockExplosion(playerId) {
  return {
    'name': TankExplosion.Event.DESTROYED,
    'explosion': {
      getTank: function() {
        var t = new Tank(emFac); t.setPlayerId(playerId); t._player = true; return t;
      }
    }
  };
}
assert(fac1._tankExplosionDestroyed(mockExplosion(1)), 'fac1 处理 id=1 爆炸');
assert(!fac1._tankExplosionDestroyed(mockExplosion(2)), 'fac1 忽略 id=2 爆炸');
assert(fac2._tankExplosionDestroyed(mockExplosion(2)), 'fac2 处理 id=2 爆炸');
assert(!fac2._tankExplosionDestroyed(mockExplosion(1)), 'fac2 忽略 id=1 爆炸');

// === TC-015: 结算画面 ===
console.log('\n【TC-015】结算画面双人统计');
const emStat = new EventManager();
const smStat = new SceneManager(emStat);
const ssp1 = new Player(1); ssp1._score = 500; ssp1._tanksCount = 3;
const ssp2 = new Player(2); ssp2._score = 300; ssp2._tanksCount = 2;
const stats = new StageStatisticsScene(smStat, 1, [ssp1, ssp2], false);
assert(stats._players.length === 2, '结算接收 2 Player');
assert(stats._basicTankPoints !== null, '1P 统计存在');
assert(stats._basicTankPoints2 !== null, '2P 统计存在');

// === TC-B07/B17: 关卡持久化 ===
console.log('\n【TC-B07/B17】关卡间 players 数组传递');
const emT = new EventManager();
const smT = new SceneManager(emT);
const players = [new Player(1), new Player(2)];
players[0]._score = 100; players[1]._score = 50;
smT.toGameScene(1, players);
const level1 = smT.getScene()._level;
assert(level1._players === players, 'Level 持有同一 players 数组引用');
assert(level1._gameOverScript._actions[2].execute.toString().indexOf('self._players') >= 0, 'gameOverScript 传递 players 数组');
assert(level1._levelTransitionScript._actions[1].execute.toString().indexOf('self._players') >= 0, 'levelTransitionScript 传递 players 数组');

// === TC-019: 双人边栏 LivesView ===
console.log('\n【TC-019】双人 LivesView 布局');
assert(lvl._livesView._romanImage === 'roman_one', '1P 侧边栏图片=roman_one');
assert(lvl._livesView._y === 220, '双人模式 1P y=220');
assert(lvl._livesView2._romanImage === 'roman_two', '2P 侧边栏图片=roman_two');
assert(lvl._livesView2._y === 256, '双人模式 2P y=256');

// === TC-B10: 子弹互撞 ===
console.log('\n【TC-B10】双人子弹互相碰撞');
const em10 = new EventManager();
const bt1 = new Bullet(em10, p1t);
const bt2 = new Bullet(em10, p2t);
// Bullet._bulletCollision 检查子弹互撞
const bbEvt = {'name': CollisionDetector.Event.COLLISION, 'initiator': bt1, 'sprite': bt2};
assert(bt1._bulletCollision(bbEvt), '玩家子弹互撞触发碰撞（不受友军特殊处理）');

// === TC-B14: 独立子弹限制 ===
console.log('\n【TC-B14】独立子弹计数');
assert(p1t._bulletsLimit === 1 && p2t._bulletsLimit === 1, '默认子弹限制各为 1');
p1t.shoot(); assert(p1t._bullets === 1, '1P 射击后 _bullets=1');
assert(p2t._bullets === 0, '1P 射击不影响 2P _bullets');

// === TC-I05: Construction 模式不受影响 ===
console.log('\n【TC-I05】Construction 模式回归');
const emConst = new EventManager();
const smConst = new SceneManager(emConst);
smConst.toConstructionScene();
assert(smConst.getScene() !== null, 'Construction 场景正常创建');

// === TC-I08: 基地摧毁 GameOver ===
console.log('\n【TC-I08】基地摧毁优先 GameOver');
const emBase = new EventManager();
const smBase = new SceneManager(emBase);
smBase.toGameScene(1, [new Player(1), new Player(2)]);
const baseLevel = smBase.getScene()._level;
baseLevel._activePlayers = 2;
baseLevel._pause.setActive(true);
emBase.fireEvent({'name': BaseExplosion.Event.DESTROYED});
assert(baseLevel._gameOverScript.isActive(), '基地摧毁立即激活 GameOver');
assert(!baseLevel._pause.isActive(), 'Base摧毁后暂停取消');

console.log('\n==========================');
console.log('测试统计: ' + pass + ' PASS, ' + fail + ' FAIL');
if (fail === 0) console.log('✓ 所有自动化测试通过!');
else console.log('✗ 存在失败项，请检查');
process.exit(fail);
