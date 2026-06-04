---
template: design
version: "1.0"
spec_path: "无对应策划文档（需求来自用户）"
---

# Design：add-multiplayer-mode

---

## 一、设计概述

### 变更范围

在 BattleCity 现有单人模式基础上，新增双人合作模式（2 PLAYERS），涉及数据定义层、事件总线层、核心框架层、游戏实体层、状态/控制层、场景/流程层、表现/资源层共 7 层的修改与扩展。

### 关键设计决策

| 决策 | 方案 | 放弃的方案 | 理由 |
|------|------|----------|------|
| 2P 键位映射 | 为每个 TankController 注入独立键位配置对象 | 创建第二个 Keyboard 实例 | 单 Keyboard 实例已支持多键并发，只需在 Controller 层做键位过滤，改动最小 |
| Player 身份标识 | Tank 新增 `_playerId` 字段（1 或 2） | 用 Tank.Type 区分 PLAYER_1/PLAYER_2 | `_playerId` 语义更清晰，Type 仍保留 PLAYER_1 用于兼容性（如子弹碰撞判断），两者互补 |
| 友军伤害 | 子弹击中友军坦克使其定身（暂停 120 帧），不扣命 | 子弹直接穿过友军（无效果）；子弹击杀友军（扣命） | FC 原版行为：友军子弹命中后对方短暂定身，既有惩罚又不过分 |
| 2P 生命/积分 | 创建第二个 Player 实例，独立管理 | 在单 Player 中用数组存双人数据 | Player 类已封装完整的生命/积分/击杀逻辑，复用两实例比改造单实例更安全 |
| PlayerTankFactory 双实例化 | Level 创建两个 PlayerTankFactory，各自监听 PLAYER_TANK_CREATED | 单 Factory 内部管理双出生点 | 双 Factory 各自独立触发重生逻辑，与现有 Factory 模式完全一致，无需改动 Factory 内部逻辑 |
| 2P 坦克颜色 | 新增绿色系精灵帧，通过 Tank._playerId 选择绘制帧集 | 运行时 Canvas 着色替换 | FC 原版使用独立精灵帧，颜色精确且性能好；Canvas 实时着色有性能开销 |
| 关卡结算双人统计 | StageStatisticsScene 接收两个 Player，分左右栏显示 | 仅显示合计统计 | FC 原版分别显示双人战绩，各自积分 |

---

## 二、系统架构与模块关系

```
┌─────────────────────────────────────────────────────────────┐
│                    MainMenuScene                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │1PLAYERMenuItem│  │2PLAYERSMenuItem│ │ConstructionMenuItem│ │
│  └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘  │
└─────────┼─────────────────┼──────────────────┼─────────────┘
          │                 │                   │
          ▼                 ▼                   ▼
     SceneManager.toGameScene(stage, players[])  toConstructionScene()
          │
          ▼
┌─────────────────────────────────────────────────────────────┐
│                      GameScene                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                      Level                           │    │
│  │  ┌─────────────┐  ┌─────────────┐                   │    │
│  │  │PlayerTankFactory│ │PlayerTankFactory│             │    │
│  │  │   (1P)       │  │   (2P)       │                   │    │
│  │  └──────┬──────┘  └──────┬──────┘                   │    │
│  │         │                │                           │    │
│  │  ┌──────▼──────┐  ┌──────▼──────┐                   │    │
│  │  │Player (1P)  │  │Player (2P)  │                   │    │
│  │  │lives/score  │  │lives/score  │                   │    │
│  │  └─────────────┘  └─────────────┘                   │    │
│  │                                                      │    │
│  │  ┌────────────────────────────────┐                  │    │
│  │  │PlayerTankControllerFactory      │                  │    │
│  │  │  → TankController (1P keys)    │                  │    │
│  │  │  → TankController (2P keys)    │                  │    │
│  │  └────────────────────────────────┘                  │    │
│  │                                                      │    │
│  │  ┌────────────┐  ┌──────────────┐  ┌──────────────┐ │    │
│  │  │EnemyFactory │  │CollisionDet. │  │BulletFactory  │ │    │
│  │  └────────────┘  └──────────────┘  └──────────────┘ │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │ LivesView(1P)│  │ LivesView(2P)│   ← 右侧边栏           │
│  └──────────────┘  └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────┐
│              StageStatisticsScene                            │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ 1P Stats Column  │  │ 2P Stats Column  │                │
│  └──────────────────┘  └──────────────────┘                │
└─────────────────────────────────────────────────────────────┘
```

---

## 三、详细设计

### 3.1 数据定义设计（Stages/Constants）

| 数据项 | 位置 | 类型 | 说明 |
|--------|------|------|------|
| `Tank.Type.PLAYER_2` | `src/Tank.js` | string 常量 | 值为 `'player2'`，标识 2P 坦克。精灵帧命名遵循 `tank_player2_{direction}_c{color}_t{track}_s{upgrade}` 格式 |
| `Tank._playerId` | `src/Tank.js` | number | 值为 0/1/2，标识玩家归属。与现有 `Tank._player`（boolean）互补：`_player=true` 且 `_playerId>0` 为玩家坦克，`_player=false` 且 `_playerId=0` 为敌方坦克 |
| `Keyboard.Key.W` | `src/Keyboard.js` | number | 87，2P 上移 |
| `Keyboard.Key.A` | `src/Keyboard.js` | number | 65，2P 左移 |
| `Keyboard.Key.S` | `src/Keyboard.js` | number | 已有（83），2P 下移 |
| `Keyboard.Key.D` | `src/Keyboard.js` | number | 68，2P 右移 |
| `Keyboard.Key.J` | `src/Keyboard.js` | number | 74，2P 射击 |
| `Keyboard.Key.SELECT_2P` | `src/Keyboard.js` | — | 删除，双人模式菜单选择复用现有 SELECT 键（Ctrl）|
| 2P 出生点坐标 | `src/Level.js` | Point | `(x + 8*UNIT_SIZE, y + 12*UNIT_SIZE)` 即右下方 |

**2P 出生点验证**：遍历所有 Stages 数据，确认 `(8, 12)` 格位（右下方坦克出生点）无墙壁。如有冲突，在该关卡的 stage 数据中清除该位置（设为 `'0'`）。

**`_playerId` 与 `_player` 关系**：现有 `Tank._player` 是 boolean 字段（`true`=玩家坦克，`false`=敌方坦克）。新增 `_playerId`（0/1/2）与其互补：
- `_playerId > 0` 且 `_player = true` → 玩家坦克（1P 或 2P）
- `_playerId = 0` 且 `_player = false` → 敌方坦克
- `isPlayer()` 方法仍基于 `_player` 返回，无需修改
- `_playerId` 仅用于区分具体是哪个玩家

### 3.2 事件设计（EventManager）

| 事件名 | 发布者 | 订阅者 | 载荷 |
|--------|--------|--------|------|
| `Tank.Event.PLAYER_DESTROYED` | Tank（修改） | Player（修改） | `{name, tank}` — tank 含 `_playerId`，Player 据此判断归属 |
| `Tank.Event.ENEMY_DESTROYED` | Tank（修改） | Player（修改） | `{name, tank, killerTank}` — 新增 killerTank 字段标识击杀者 |
| `PlayerTankFactory.Event.PLAYER_TANK_CREATED` | PlayerTankFactory（修改） | PlayerTankControllerFactory、Level | `{name, tank}` — tank 含 `_playerId` |
| `Player.Event.OUT_OF_LIVES` | Player（不变） | Level（修改） | `{name, player}` — 携带 player 实例，Level 判断哪个玩家出局 |
| `Tank.Event.FRIENDLY_HIT` | Tank（新增） | 无需订阅（Tank 内部处理） | `{name, tank}` — 友军子弹命中，触发定身 |
| `PowerUp.Event.PICK` | PowerUp（不变） | PowerUpHandler（修改） | `{name, powerUp}` — powerUp._playerTank 含 `_playerId` |
| `PowerUpHandler.Event.TANK` | PowerUpHandler（修改） | Player（修改） | `{name, tank}` — **修改**：原事件无 tank 属性，需新增 tank=playerTank 携带拾取者信息 |

**事件归属区分策略**：

现有事件名不变，通过事件载荷中的对象属性区分来源：

- `Tank.Event.PLAYER_DESTROYED` 事件：Tank 在 `destroyHook()` 中 fire 事件时，订阅者 Player 根据 `tank._playerId` 判断是否为自己所属的坦克，仅对应玩家扣减生命
- `Tank.Event.ENEMY_DESTROYED` 事件：击杀者通过子弹链 `bullet._tank._playerId` 追溯，将积分加给对应 Player
- `Player.Event.OUT_OF_LIVES` 事件：Level 收到后检查是哪个 Player 实例发出，仅停止该 Player 的 Factory

### 3.3 Sprite 继承设计

```
Sprite
  └── Tank（修改）
        新增属性：
          _playerId = 0      // 0=非玩家坦克(敌人), 1=1P, 2=2P
                             // 与现有 _player(boolean) 互补：_playerId>0 时 _player=true
          _stunTimer = 0     // 定身倒计时帧数
          _lastHitBullet = null  // 最后命中的子弹引用（在 notify 中记录，非 hit 参数）
        修改方法：
          notify(event)      // 碰撞命中时记录 _lastHitBullet = event.initiator（hit 前记录）
          _bulletCollision() // 新增友军豁免：isPlayer() && otherTank.isPlayer() → return false
          destroyHook()      // ENEMY_DESTROYED 事件携带 killerTank（通过 _lastHitBullet.getTank()）
          update()           // 定身期间跳过移动/射击
          draw(ctx)          // 2P 使用绿色精灵帧；定身期间闪烁效果
```

> **Bullet._tankCollision() 同步修改**：友军定身效果在 Bullet 侧处理（Bullet 销毁 + Tank 定身），Tank 侧仅做豁免（return false 防止 hit）。两侧必须同时修改，详见 3.5.2 节。

**不新增子类**：2P 坦克复用 PlayerTank 构造流程，通过 `_playerId` 和 `_type` 区分，无需创建 PlayerTank2 子类。理由：1P 和 2P 坦克行为完全一致，仅键位、颜色、出生点不同，这些差异通过参数化注入即可实现。

### 3.4 Factory 模式设计

| Factory | 产出类型 | 创建时机 | 对象池 | 变更 |
|---------|---------|---------|--------|------|
| PlayerTankFactory (1P) | Tank (player1) | Level 初始化 + 重生 | 否 | 修改：设置 tank._playerId=1；监听 TankExplosion 时按 tank.getPlayerId() 过滤仅处理 1P 坦克爆炸 |
| PlayerTankFactory (2P) | Tank (player2) | Level 初始化 + 重生 | 否 | 新增：设置 tank._playerId=2；2P 出生点；监听 TankExplosion 时按 tank.getPlayerId() 过滤仅处理 2P 坦克爆炸 |
| PlayerTankControllerFactory | TankController | PLAYER_TANK_CREATED 事件 | 否 | 修改：根据 tank._playerId 注入不同键位配置 |
| BulletFactory | Bullet | Tank.shoot() | 否 | 不变 |
| EnemyFactory | EnemyTank | Level 刷新 | 否 | 不变 |

**PlayerTankFactory 修改细节**：

```javascript
// 构造函数新增参数
function PlayerTankFactory(eventManager, playerId) {
  this._playerId = playerId;  // 1 或 2
  // ...原有逻辑不变
}

PlayerTankFactory.prototype.create = function() {
  var tank = new Tank(this._eventManager);
  tank.setType(this._playerId === 1 ? Tank.Type.PLAYER_1 : Tank.Type.PLAYER_2);
  tank.setPlayerId(this._playerId);
  // ...其余逻辑不变
};

// 关键修改：TankExplosion 过滤
// 原有逻辑中 PlayerTankFactory 监听 TankExplosion.Event.DESTROYED，
// 收到事件后无条件重生玩家坦克。双人模式下两个 Factory 都会收到事件，
// 必须按 playerId 过滤，仅处理自己所属玩家的坦克爆炸：
PlayerTankFactory.prototype.notify = function(event) {
  if (event.name == TankExplosion.Event.DESTROYED) {
    var tank = event.explosion.getTank();
    if (tank.isPlayer() && tank.getPlayerId() === this._playerId) {
      // 仅处理自己玩家的坦克爆炸
      this.create();
    }
  }
};
```

**PlayerTankControllerFactory 修改细节**：

```javascript
// 根据坦克所属玩家选择键位
PlayerTankControllerFactory.prototype.create = function(tank) {
  var keys;
  if (tank.getPlayerId() === 1) {
    keys = {
      up: Keyboard.Key.UP,
      right: Keyboard.Key.RIGHT,
      down: Keyboard.Key.DOWN,
      left: Keyboard.Key.LEFT,
      shoot: Keyboard.Key.SPACE
    };
  } else {
    keys = {
      up: Keyboard.Key.W,
      right: Keyboard.Key.D,
      down: Keyboard.Key.S,
      left: Keyboard.Key.A,
      shoot: Keyboard.Key.J
    };
  }
  var controller = new TankController(this._eventManager, tank, keys);
  return controller;
};
```

### 3.5 核心框架扩展设计

#### 3.5.1 TankController 键位参数化

当前 `SpriteController` 和 `TankController` 硬编码键位常量。修改为接受 `keys` 配置对象：

```javascript
// SpriteController 修改
function SpriteController(eventManager, sprite, keys) {
  this._keys = keys || SpriteController.DefaultKeys;
  // ...
}

SpriteController.DefaultKeys = {
  up: Keyboard.Key.UP,
  right: Keyboard.Key.RIGHT,
  down: Keyboard.Key.DOWN,
  left: Keyboard.Key.LEFT
};

SpriteController.prototype.keyPressed = function(key) {
  if (key == this._keys.left)  { this._sprite.setDirection(Sprite.Direction.LEFT); ... }
  else if (key == this._keys.right) { ... }
  else if (key == this._keys.up)    { ... }
  else if (key == this._keys.down)  { ... }
};

// TankController 修改
function TankController(eventManager, tank, keys) {
  SpriteController.call(this, eventManager, tank, keys);
  this._shootKey = (keys && keys.shoot) || Keyboard.Key.SPACE;
}

TankController.prototype.keyPressed = function(key) {
  // ...原有方向键逻辑
  if (key == this._shootKey) {
    this._sprite.shoot();
  }
};
```

**向后兼容**：1P 键位作为默认值，所有现有调用（不传 keys 参数）行为不变。

**keyReleased 参数化（关键！）**：`SpriteController.keyReleased()` 同样硬编码了方向键常量，必须同步修改为使用 `this._keys` 配置：

```javascript
SpriteController.prototype.keyReleased = function(key) {
  if (this._sprite.getDirection() == Sprite.Direction.LEFT && key == this._keys.left ||
      this._sprite.getDirection() == Sprite.Direction.RIGHT && key == this._keys.right ||
      this._sprite.getDirection() == Sprite.Direction.UP && key == this._keys.up ||
      this._sprite.getDirection() == Sprite.Direction.DOWN && key == this._keys.down) {
    this._sprite.stop();
  }
};
```

若不修改 `keyReleased()`，2P 坦克松开 WASD 键后不会停止移动（因为 keyReleased 仍检查方向键常量），这是功能性 Bug。

#### 3.5.2 CollisionDetector 友军伤害逻辑

> **源码事实**：子弹-坦克碰撞检测在 `Bullet._tankCollision()` 和 `Tank._bulletCollision()` 两个方法中**独立执行**。CollisionDetector 发出 COLLISION 事件后，Bullet 和 Tank 各自收到事件并独立判断。如果不两侧都处理友军逻辑，会导致：Bullet 侧定身+销毁子弹，但 Tank 侧仍执行 `hit()` 扣血/击杀。

**修改点1 — Bullet._tankCollision() 中新增友军判断**：

```javascript
// Bullet.prototype._tankCollision 修改
// 现有逻辑：
//   var otherTank = event.sprite;           // 被击中的坦克
//   if (otherTank === this._tank) return false;      // 不能打自己
//   if (otherTank.isEnemy() && this._tank.isEnemy()) return false;  // 敌人不互伤

// 新增：在上述判断之后、return true 之前插入
if (this._tank.isPlayer() && otherTank.isPlayer()) {
  // 友军命中：被击中方定身 120 帧
  otherTank.setStun(120);
  this._eventManager.fireEvent({'name': Tank.Event.FRIENDLY_HIT, 'tank': otherTank});
  this.destroy();   // 销毁子弹
  return true;
}
```

**修改点2 — Tank._bulletCollision() 中豁免友军伤害**（防止友军子弹触发 hit）：

```javascript
// Tank.prototype._bulletCollision 修改
// 现有逻辑：
//   var otherTank = event.initiator.getTank();  // 发射子弹的坦克
//   if (otherTank === this) return false;
//   if (this.isEnemy() && otherTank.isEnemy()) return false;

// 新增：在上述判断之后、return true 之前插入
if (this.isPlayer() && otherTank.isPlayer()) {
  return false;  // 友军子弹不触发 Tank 的 hit 逻辑，定身由 Bullet 侧处理
}
```

**必须双侧修改的原因**：如果只修改 Bullet 侧，Tank 侧的 `_bulletCollision` 仍返回 true，导致 `Tank.notify()` 中执行 `this.hit()` 对友军坦克扣血。必须在 Tank 侧也返回 false 才能完全豁免。

**定身机制**：Tank 新增 `_stunTimer` 属性：

```javascript
Tank.prototype.setStun = function(frames) {
  this._stunTimer = frames;
};

Tank.prototype.update = function() {
  if (this._stunTimer > 0) {
    this._stunTimer--;
    return;  // 定身期间不移动、不射击
  }
  // ...原有 update 逻辑
};
```

### 3.6 游戏实体设计

#### 3.6.1 Tank 扩展

```
Tank（修改）：
  构造函数新增参数：无（通过 setter 注入 playerId）
  新增属性：
    _playerId = 0          // 0=敌人, 1=1P, 2=2P
    _stunTimer = 0         // 定身倒计时（帧数）
    _lastHitBullet = null  // 最后命中的子弹引用，用于追溯击杀者
  新增方法：
    setPlayerId(id)        // 设置玩家标识
    getPlayerId()          // 获取玩家标识
    setStun(frames)        // 设置定身时长
  修改方法：
    _bulletCollision()     // 新增友军豁免：isPlayer() && otherTank.isPlayer() → return false
    notify(event)          // 碰撞命中时在 hit() 前记录 _lastHitBullet = event.initiator
    update()               // 定身期间跳过移动/射击
    draw(ctx)              // 2P 使用绿色精灵帧；定身期间闪烁效果
    destroyHook()          // ENEMY_DESTROYED 事件携带 killerTank（通过 _lastHitBullet.getTank()）
```

#### 3.6.2 Player 扩展

```
Player（修改）：
  构造函数新增参数：playerId
  新增属性：
    _playerId = 1          // 1P 或 2P
    _multiplayer = false   // 是否双人模式（由 Level 设置）
  修改方法：
    notify()               // 根据 playerId 过滤事件归属：
                           //   POINTS_CREATED → 双人模式下跳过（积分改由 ENEMY_DESTROYED 计算）
                           //   PLAYER_DESTROYED → tank.getPlayerId() 匹配
                           //   ENEMY_DESTROYED → killerTank.getPlayerId() 匹配（击杀数+积分）
                           //   TANK（加命道具）→ event.tank.getPlayerId() 匹配
    setMultiplayer(flag)   // 由 Level 在双人模式下调用 setMultiplayer(true)
```

**事件归属过滤**：

> **源码事实**：Player.notify() 中 `ENEMY_DESTROYED` 仅做击杀计数（`_tanks[type]++`），不加分；加分通过 `PointsFactory.Event.POINTS_CREATED` 单独完成。`Points` 对象不持有击杀者坦克引用（无 `getTank()` 方法），因此无法通过 `POINTS_CREATED` 事件区分积分归属。

**方案**：双人模式下，Player 在 `ENEMY_DESTROYED` 事件中同时完成击杀计数和积分计算，不再依赖 `POINTS_CREATED` 做归属过滤。单人模式下 `POINTS_CREATED` 仍正常工作（无需改动）。

```javascript
Player.prototype.notify = function(event) {
  if (event.name == PointsFactory.Event.POINTS_CREATED) {
    // 单人模式：直接加分（无歧义）
    // 双人模式：此事件无法区分归属，积分改由 ENEMY_DESTROYED 计算
    //   因此双人模式下跳过此事件的加分逻辑
    if (!this._multiplayer) {
      this._score += event.points.getValue();
    }
    return;
  }
  if (event.name == Tank.Event.PLAYER_DESTROYED) {
    if (event.tank.getPlayerId() === this._playerId) {
      if (this._lives == 0) {
        this._eventManager.fireEvent({'name': Player.Event.OUT_OF_LIVES, 'player': this});
      } else {
        this._lives--;
      }
    }
    return;
  }
  if (event.name == PowerUpHandler.Event.TANK) {
    // 加命道具归属：检查拾取者坦克的 playerId
    if (event.tank && event.tank.getPlayerId() === this._playerId) {
      this._lives++;
    }
    return;
  }
  if (event.name == Tank.Event.ENEMY_DESTROYED) {
    // 击杀者通过事件载荷中的 killerTank 字段追溯
    if (event.killerTank && event.killerTank.getPlayerId() === this._playerId) {
      var enemyTank = event.tank;
      if (enemyTank.getValue() > 0) {
        this._tanks[enemyTank.getType()]++;
        this._tanksCount++;
        this._score += enemyTank.getValue();  // 双人模式积分在此计算
      }
    }
    return;
  }
};
```

**Player 新增属性**：`_multiplayer = false`，由 Level 初始化时设置为 `true`。用于区分单人/双人模式下 `POINTS_CREATED` 的处理逻辑。

**PowerUpHandler.Event.TANK 修复**：现有源码中 `handleTank()` 发出的事件不携带玩家信息（`{'name': PowerUpHandler.Event.TANK}`），需修改为传入拾取者坦克：

```javascript
// PowerUpHandler.prototype.handle 修改
PowerUpHandler.prototype.handle = function(powerUp) {
  // ...其他类型不变...
  else if (powerUp.getType() == PowerUp.Type.TANK) {
    this.handleTank(powerUp.getPlayerTank());  // 传入拾取者坦克
  }
};

// handleTank 修改
PowerUpHandler.prototype.handleTank = function(playerTank) {
  this._eventManager.fireEvent({
    'name': PowerUpHandler.Event.TANK,
    'tank': playerTank  // 新增：携带拾取者坦克信息
  });
};
```

### 3.7 Canvas 渲染 / HTML UI 设计

```
Canvas 渲染：
  - 绘制层次不变：背景 → 墙壁/水域 → 坦克/子弹 → 树丛 → UI
  - 2P 坦克绘制：根据 tank._playerId 选择不同精灵帧
    - 1P：黄色系（现有），帧名 `tank_player1_*`
    - 2P：绿色系（新增），帧名 `tank_player2_*`，需在 ImageManager 中预加载
  - 定身效果：被定身坦克每 4 帧闪烁一次（半透明绘制）

HTML UI（右侧边栏）：
  现有布局（LivesView）：
    - 1P 生命图标位于 (468, 256)
    - 旗帜图标位于 (468, 288)

  双人模式布局调整：
    - 1P 标签 + 生命图标：(468, 220)
    - 2P 标签 + 生命图标：(468, 256)
    - 旗帜图标：(468, 288)  — 不变
    - 总宽度：512px（无需扩展 Canvas）
```

---

## 四、数据结构定义

```javascript
// Tank 玩家标识
Tank.prototype.setPlayerId = function(id) {
  this._playerId = id;
};
Tank.prototype.getPlayerId = function() {
  return this._playerId;
};

// Tank 定身计时
Tank.prototype.setStun = function(frames) {
  this._stunTimer = frames;
};

// Player 玩家标识
function Player(playerId) {
  this._playerId = playerId || 1;
  this._lives = 2;
  this._score = 0;
  this.resetTanks();
}

// TankController 键位配置
function TankController(eventManager, tank, keys) {
  SpriteController.call(this, eventManager, tank, keys);
  this._shootKey = (keys && keys.shoot) || Keyboard.Key.SPACE;
}

// 键位预设
var Keys1P = {
  up: Keyboard.Key.UP,
  right: Keyboard.Key.RIGHT,
  down: Keyboard.Key.DOWN,
  left: Keyboard.Key.LEFT,
  shoot: Keyboard.Key.SPACE
};

var Keys2P = {
  up: Keyboard.Key.W,
  right: Keyboard.Key.D,
  down: Keyboard.Key.S,
  left: Keyboard.Key.A,
  shoot: Keyboard.Key.J
};
```

---

## 五、接口定义

```javascript
// Tank - 玩家标识接口
// @param {number} id - 1=1P, 2=2P, 0=非玩家
Tank.prototype.setPlayerId = function(id) {};
// @returns {number} playerId
Tank.prototype.getPlayerId = function() {};

// Tank - 定身接口
// @param {number} frames - 定身持续帧数
Tank.prototype.setStun = function(frames) {};

// Tank - 击杀者追溯（在 notify 中记录，非 hit 参数）
// 源码：Tank.hit() 无参数，Bullet 引用在 event.initiator 中
// 修改 Tank.notify()：碰撞命中时在 hit() 调用前记录 _lastHitBullet = event.initiator
// 修改 Tank.destroyHook()：ENEMY_DESTROYED 事件增加 killerTank 字段

// Player - 构造函数扩展
// @param {number} playerId - 1 或 2（默认 1，向后兼容）
function Player(playerId) {}

// PlayerTankFactory - 构造函数扩展
// @param {EventManager} eventManager
// @param {number} playerId - 1 或 2
function PlayerTankFactory(eventManager, playerId) {}

// PlayerTankControllerFactory - 修改
// @param {Tank} tank - 新创建的玩家坦克（含 _playerId）
// @returns {TankController} 绑定对应键位的控制器
PlayerTankControllerFactory.prototype.create = function(tank) {};

// SpriteController - 键位参数化
// @param {EventManager} eventManager
// @param {Sprite} sprite
// @param {Object} keys - {up, right, down, left} 可选，默认为方向键
function SpriteController(eventManager, sprite, keys) {}
// keyReleased 也必须参数化，否则 2P 坦克松开键不会停止

// TankController - 键位参数化
// @param {EventManager} eventManager
// @param {Tank} tank
// @param {Object} keys - {up, right, down, left, shoot} 可选
function TankController(eventManager, tank, keys) {}

// TwoPlayersMenuItem - 新增菜单项
// @param {SceneManager} sceneManager
function TwoPlayersMenuItem(sceneManager) {}
TwoPlayersMenuItem.prototype.execute = function() {
  this._sceneManager.toGameScene(undefined, [new Player(1), new Player(2)]);
};

// MainMenuScene - 修改菜单项列表
// 在 OnePlayerMenuItem 和 ConstructionMenuItem 之间插入 TwoPlayersMenuItem
MainMenuScene.prototype._initMenu = function() {
  this._mainMenu.setItems([
    new OnePlayerMenuItem(this._sceneManager),
    new TwoPlayersMenuItem(this._sceneManager),
    new ConstructionMenuItem(this._sceneManager)
  ]);
};

// SceneManager - 扩展签名（向后兼容）
// @param {number} stage - 关卡号
// @param {Player|Array} players - Player 实例或 Player 数组
SceneManager.prototype.toGameScene = function(stage, players) {
  // 向后兼容：单个 Player 对象自动包装为数组
  if (players instanceof Player) { players = [players]; }
  if (players === undefined) { players = [new Player()]; }
  // ...
};
// @param {number} stage - 关卡号
// @param {Player|Array} players - Player 实例或 Player 数组
// @param {boolean} gameOver - 是否 Game Over
SceneManager.prototype.toStageStatisticsScene = function(stage, players, gameOver) {
  if (players instanceof Player) { players = [players]; }
  // ...
};

// Level - 构造函数扩展（向后兼容）
// @param {SceneManager} sceneManager
// @param {number} stageNumber - 关卡号
// @param {Player|Array} players - Player 实例或 Player 数组
function Level(sceneManager, stageNumber, players) {
  // 向后兼容：单个 Player 或 undefined 自动处理
  if (players instanceof Player) { players = [players]; }
  if (players === undefined) { players = [new Player()]; }
  // ...
}

// GameScene - 构造函数扩展（向后兼容）
// @param {SceneManager} sceneManager
// @param {number} stage - 关卡号
// @param {Player|Array} players - Player 实例或 Player 数组
function GameScene(sceneManager, stage, players) {}

// StageStatisticsScene - 扩展（向后兼容）
// @param {SceneManager} sceneManager
// @param {number} stage - 关卡号
// @param {Player|Array} players - Player 实例或 Player 数组
// @param {boolean} gameOver - 是否 Game Over
function StageStatisticsScene(sceneManager, stage, players, gameOver) {}

// LivesView - 扩展（双人模式使用两个实例）
// @param {Player} player - 对应的 Player 实例
// @param {number} y - Y 坐标偏移（1P 和 2P 显示位置不同）
function LivesView(player, y) {}
```

---

## 六、状态机 / 流程图

### 双人模式游戏流程

```
MainMenuScene
  │
  ├── "1 PLAYER" ──→ toGameScene(stage, [player1])
  │
  ├── "2 PLAYERS" ──→ toGameScene(stage, [player1, player2])
  │
  └── "CONSTRUCTION" ──→ toConstructionScene()

GameScene
  │
  ▼
Level(players[])
  │
  ├── 创建 PlayerTankFactory(1P) → spawn at (4*UNIT, 12*UNIT)
  ├── 创建 PlayerTankFactory(2P) → spawn at (8*UNIT, 12*UNIT)  [仅双人]
  ├── 创建 PlayerTankControllerFactory（监听所有 PLAYER_TANK_CREATED）
  ├── 创建 EnemyFactory、BulletFactory 等（不变）
  │
  ├── 游戏循环...
  │
  ├── Player(1P) OUT_OF_LIVES → 停止 1P Factory，_activePlayers--；仅当 _activePlayers===0 时 GameOver
  ├── Player(2P) OUT_OF_LIVES → 停止 2P Factory，_activePlayers--；仅当 _activePlayers===0 时 GameOver
  │
  ├── 双方都 OUT_OF_LIVES（_activePlayers===0） → GameOver
  ├── 基地被摧毁 → GameOver
  ├── 所有敌人消灭 → StageStatistics(players[], gameOver=false)
  │
  ▼
StageStatisticsScene
  │
  ├── 显示 1P 击杀统计 + 积分
  ├── 显示 2P 击杀统计 + 积分  [仅双人]
  │
  ▼
下一关 GameScene(stage+1, players)
```

### 友军伤害定身状态

```
Tank(正常) ──[友军子弹命中]──→ Tank(定身)
  ↑                                │
  │          120帧倒计时结束         │
  └────────────────────────────────┘

定身期间：
  - 不响应移动指令
  - 不响应射击指令
  - 仍参与碰撞检测（可被敌方子弹击杀）
  - 闪烁视觉效果（每4帧切换透明度）
```

---

## 七、依赖与约束

- **ES5 语法约束**：所有新增代码必须兼容 ES5，禁止使用 let/const/箭头函数/模板字符串/class
- **键盘 N-Key Rollover**：1P 和 2P 的按键组合（方向键+WASD）需在标准键盘上可同时触发。选定的键位组合（方向键+WASD+Space+J）在标准键盘布局下无硬件冲突
- **2P 出生点坐标**：`(x + 8*UNIT_SIZE, y + 12*UNIT_SIZE)` — 需验证所有关卡 stage 数据该位置为空地
- **Canvas 尺寸**：512×448，右侧边栏宽度足够容纳双人生命显示（每行约 16px 高度）
- **EventManager 事件量**：双人模式事件量翻倍，但 EventManager 基于简单字典分发，性能无瓶颈
- **向后兼容**：单人模式所有现有行为不变，所有新增参数均有默认值

---

## 八、非功能性考量

### 8.1 性能考量

- 双人模式仅增加 1 个坦克实体 + 最多 1 颗额外子弹，碰撞检测增量 O(n) 极小
- 定身闪烁效果使用简单的帧计数器 + alpha 切换，无额外渲染开销
- 2P 精灵帧预加载（在 ImageManager 中），运行时仅做帧索引切换

### 8.2 浏览器兼容性

- 目标浏览器：Chrome / Firefox / Safari / IE9+
- Canvas API：仅使用 drawImage + globalAlpha，全部兼容 IE9+
- jQuery 兼容性：jQuery 1.7.2 兼容 IE9+
- 键盘事件：keydown/keyup 事件所有目标浏览器均支持

### 8.3 错误处理

- 2P 出生点被墙壁占据 → 检查并清除该位置墙壁（Level 初始化时自动处理）
- 1P 阵亡后 2P 仍存活 → 1P Factory 设为 inactive，不再重生；2P 继续游戏
- 双人模式中 1P 独自继续（2P 已阵亡）→ 游戏不结束，等待 1P 也阵亡或通关

### 8.3.1 Game Over 双人触发逻辑

> **源码事实**：当前 Level 收到一次 `Player.Event.OUT_OF_LIVES` 即跳转 GameOver。双人模式下需改为双方都阵亡才 Game Over。

Level 新增属性 `_activePlayers`（活跃玩家计数），初始化为 players 数组长度。收到 `Player.Event.OUT_OF_LIVES` 时：
1. 停止对应 Player 的 PlayerTankFactory（`setActive(false)`）
2. `_activePlayers--`
3. 仅当 `_activePlayers === 0` 时触发 GameOver 流程

```javascript
// Level.prototype.notify 修改
if (event.name == Player.Event.OUT_OF_LIVES) {
  var deadPlayer = event.player;
  if (deadPlayer === this._players[0]) { this._playerTankFactory1.setActive(false); }
  if (this._players.length > 1 && deadPlayer === this._players[1]) {
    this._playerTankFactory2.setActive(false);
  }
  this._activePlayers--;
  if (this._activePlayers <= 0) {
    // 所有玩家阵亡 → Game Over
    // ...原有 Game Over 脚本
  }
}
```

### 8.4 测试覆盖策略

根据测试用例模板识别的关键测试场景：

- **核心功能**：双人模式菜单选择、2P 坦克创建与控制、双人独立生命/积分
- **边界条件**：2P 出生点墙壁冲突、1P/2P 同时阵亡顺序、双方生命同时耗尽
- **状态路径**：1P 阵亡→2P 继续→通关；2P 阵亡→1P 继续→通关；双方阵亡→Game Over
- **快速重复操作**：1P 和 2P 同时射击、同时移动、友军子弹快速命中
- **碰撞逻辑**：1P 子弹命中 2P→定身；2P 子弹命中 1P→定身；敌弹命中 1P/2P→正常击杀
- **道具归属**：1P 拾取道具→1P 升级/加命；2P 拾取道具→2P 升级/加命；Tank 道具→对应玩家加命（PowerUpHandler.Event.TANK 按 playerId 过滤）
- **积分归属**：1P 击杀→1P 加分（通过 ENEMY_DESTROYED 事件中 killerTank 归属，双人模式不依赖 POINTS_CREATED）；2P 击杀→2P 加分；单人模式 POINTS_CREATED 正常工作不变
- **跨场景持久化**：双人 Player 实例在关卡间传递，积分/生命累积
- **键盘冲突**：1P 方向键 + 2P WASD + Space + J 同时按下，无按键丢失
- **浏览器兼容**：Canvas globalAlpha 定身闪烁效果在各浏览器表现一致
- **单人模式回归**：确认单人模式所有现有行为不变（生命/积分/击杀/道具/重生），特别是 POINTS_CREATED 加分路径不受影响
- **Factory 交叉干扰**：1P 坦克爆炸仅触发 1P Factory 重生，不会误触发 2P Factory
- **2P 无敌状态**：2P 坦克复活后 TankStateInvincible 正常生效
- **Game Over 触发**：双人模式下仅当双方都 OUT_OF_LIVES 才触发 Game Over（非单方阵亡即触发）
- **PlayerTankController 重生绑定**：玩家坦克被摧毁后重生时，新 PLAYER_TANK_CREATED 事件自动创建新 Controller，键位绑定自动正确

---

## 审核记录

### 审核点B - Design 审核

- **审核人**：策划 / 制作人 / 主程序
- **审核日期**：2026-06-02
- **状态**：✅ 通过

#### 检查项

- [x] design 与策划需求一致
- [x] 技术方案合理
- [x] 系统关联点清晰
- [x] 无明显设计漏洞
- [x] 主程序确认可行

#### 发现的问题

1. 5个HIGH级+3个MEDIUM级缺陷已在审核前修复（积分归属、加命道具、友军双侧、hit参数、ENEMY_DESTROYED逻辑、参数兼容、Game Over触发）

#### 批准意见

- 是否可进入任务阶段：Yes
- 是否需要重新调用 AI 修改：No
- 额外建议：
