---
template: rule
version: "1.0"
module: "游戏模式/多人模式"
---

# Rule — 游戏模式/多人模式

> 本文件记录该功能模块的开发经验，供所有涉及此模块的 AI 任务使用。
> 位置约定：`doc/spec/游戏模式/changes/add-multiplayer-mode/rule.md`

---

## 第1章 必读清单

> 开始任何开发前，必须先了解以下内容。

- [ ] 键盘输入系统：`Keyboard.js` — 当前仅支持一套按键绑定，需扩展为双键位
- [ ] 玩家坦克工厂：`PlayerTankFactory.js` — 仅创建一个玩家坦克，需支持双玩家
- [ ] 场景管理：`SceneManager.js / Level.js` — 当前仅处理单玩家生命和积分
- [ ] 坦克状态绘制：`TankStateNormal.js` — Tank 没有 draw() 方法，绘制委托给 state.draw()
- [ ] 图片管理：`ImageManager.js` — IIFE 单例闭包，images 字典硬编码在闭包内部
- [ ] 侧边栏 UI：`LivesView.js` — 硬编码 roman_one 图片和固定 y 坐标
- [ ] 结算画面：`StageStatisticsScene.js` — 内部脚本回调传递单个 player，需改为数组

---

## 第2章 术语对照

| 业务术语 | 代码术语 | 说明 |
|---------|---------|------|
| 1P 玩家 | `Tank.Type.PLAYER_1` | 现有的玩家坦克类型 |
| 2P 玩家 | `Tank.Type.PLAYER_2` | 需新增的第二玩家坦克类型 |
| 出生点 | `_appearPosition` | PlayerTankFactory 中坦克出现位置 |
| 精灵帧名 | `TankStateNormal.getImage()` | 通过 `tank_{type}_{direction}_c{color}_t{track}` 格式构建，type=PLAYER_2 自动选择 tank_player2_* 帧 |
| 定身 | `_stunTimer` / `setStun(frames)` | Tank 新增属性，定身期间 updateHook 跳过移动/射击 |

---

## 第3章 禁区/坑点（重要！）

> 以下是历史上踩过的坑，绝对不能重蹈。

| # | 禁止行为 | 正确做法 | 踩坑案例 | 负责人 |
|---|---------|---------|---------|--------|
| 1 | 在 Bullet._tankCollision 中用 event.initiator 当作 Tank | event.initiator 是 Bullet（子弹），event.sprite 是被击中的 Tank。发射者通过 this._tank 获取 | 伪代码错误导致实现时混淆 Bullet 与 Tank 引用 | AI |
| 2 | 只修改 SpriteController.keyPressed 不修改 keyReleased | keyReleased 也必须参数化，否则 2P 松开 WASD 不会停止移动 | 2P 坦克无法停止移动 | AI |
| 3 | 通过 Points.getTank() 过滤积分归属 | Points 对象没有 getTank() 方法！双人模式下改由 ENEMY_DESTROYED 事件中 killerTank 计算积分，单人模式 POINTS_CREATED 不变 | 双人模式下每次击杀两人都加分 | AI |
| 4 | PowerUpHandler.Event.TANK 事件不携带玩家信息 | 原事件载荷仅 {name}，无 tank 属性。需修改 handleTank(playerTank) 将拾取者传入事件 | 任意玩家拾取加命道具，两人都加命 | AI |
| 5 | PlayerTankFactory 监听 TankExplosion 时不按 playerId 过滤 | 每个 Factory 在 notify 中检查 tank.getPlayerId() === this._playerId | 1P 坦克爆炸误触发 2P Factory 重生 | AI |
| 6 | 只修改 Bullet._tankCollision 处理友军伤害 | 必须同时在 Tank._bulletCollision 中返回 false 豁免友军 hit，否则 Tank 侧仍会执行 hit() 扣血 | 友军子弹既定身又扣血 | AI |
| 7 | 在 Tank.hit(bullet) 中记录 _lastHitBullet | hit() 无参数！应在 Tank.notify() 碰撞命中时、hit() 调用前记录 _lastHitBullet = event.initiator | 运行时 hit(undefined) 报错 | AI |
| 8 | Level 收到 OUT_OF_LIVES 即触发 GameOver | 双人模式下需计数 _activePlayers，仅当双方都阵亡才 Game Over | 单方阵亡即 Game Over | AI |
| 9 | 在 Tank.draw() 中实现精灵帧切换或定身闪烁 | Tank 没有 draw() 方法！绘制完全委托给 this._state.draw(ctx)。精灵帧切换由 TankStateNormal.getImage() 通过 getType() 自动完成；定身闪烁应在 TankStateNormal.draw() 中实现 | 修改 Tank.draw() 无效，Tank.prototype.draw 不存在 | AI |
| 10 | 直接添加图片文件但不在 ImageManager.images 字典中注册 | ImageManager 是 IIFE 单例闭包，images 字典硬编码在闭包内部。必须修改闭包内的 images 对象才能预加载 | 新增的 tank_player2_* 和 roman_two 图片不加载，运行时 getImage 返回 null 导致白屏 | AI |
| 11 | Player.OUT_OF_LIVES 事件不携带 player 属性 | 原源码 fireEvent({'name': Player.Event.OUT_OF_LIVES}) 无 player 字段。双人模式下 Level 需据此判断哪个玩家出局，必须新增 player: this | Level 无法区分是 1P 还是 2P 出局，可能停止错误的 Factory | AI |
| 12 | Level 内部脚本回调仍传递 self._player（单个对象） | _gameOverScript 和 _levelTransitionScript 中的 toStageStatisticsScene 调用必须改为传递 self._players（数组），否则双人模式下结算画面只收到 1P 数据 | 双人结算画面丢失 2P 统计数据 | AI |
| 13 | StageStatisticsScene 内部 toGameScene 回调仍传递单个 player | 第34行 sceneManager.toGameScene(stage + 1, player) 必须改为传递 players 数组，否则进入下一关时丢失 2P | 下一关只有 1P，2P 消失 | AI |
| 14 | LivesView 不参数化罗马数字图片 | 2P 侧边栏必须绘制 roman_two 图片替代硬编码的 roman_one。需将图片名作为构造参数 | 2P 侧边栏也显示罗马数字"I" | AI |
| 15 | 炸弹道具击杀时 _lastHitBullet 为 null 不做防护 | PowerUpHandler.handleGrenade() 直接 tank.destroy() 而非通过子弹，_lastHitBullet 为 null。destroyHook 中 _lastHitBullet.getTank() 会 TypeError | 运行时崩溃：Cannot read property 'getTank' of null | AI |
| 16 | 友军子弹命中 Appearing 状态坦克期望触发定身 | TankStateAppearing.isCollidable() 返回 false，CollisionDetector 不为不可碰撞精灵生成碰撞事件，友军子弹直接穿过 | 实现友军定身逻辑时误以为 Appearing 状态也会触发碰撞 | AI |

---

## 第4章 AI 对话要点

### 4.1 常用代码路径

| 功能 | 文件路径 | 说明 |
|------|---------|------|
| 键盘输入 | `src/Keyboard.js` | 按键常量和事件 |
| 玩家控制器 | `src/TankController.js`, `src/SpriteController.js` | 方向+射击控制（keyReleased 必须参数化，见禁区#2） |
| 玩家坦克工厂 | `src/PlayerTankFactory.js` | 坦克创建和重生（必须按 playerId 过滤，见禁区#5） |
| 玩家状态 | `src/Player.js` | 生命值、分数、击杀统计（OUT_OF_LIVES 必须携带 player 属性，见禁区#11） |
| 关卡 | `src/Level.js` | 游戏场景逻辑（脚本回调必须传递 players 数组，见禁区#12） |
| 主菜单 | `src/MainMenuScene.js` | 菜单项管理 |
| 坦克状态绘制 | `src/TankStateNormal.js` | 精灵帧构建和绘制（非 Tank.draw()，见禁区#9） |
| 友军碰撞 | `src/Bullet.js`, `src/Tank.js` | 双侧修改（禁区#6） |
| 道具处理 | `src/PowerUpHandler.js` | handleTank 必须携带拾取者（禁区#4）；handleGrenade 直接 destroy 导致 _lastHitBullet 为 null（禁区#15） |
| 图片管理 | `src/ImageManager.js` | IIFE 闭包，images 字典硬编码（禁区#10） |
| 侧边栏 | `src/LivesView.js` | 硬编码 roman_one 和 y 坐标（禁区#14） |
| 结算画面 | `src/StageStatisticsScene.js` | 内部 toGameScene 回调需传 players 数组（禁区#13） |

### 4.2 特殊约定

> AI 在处理此模块时，必须遵守以下约定：

- EventManager 事件需区分 Player1/Player2 来源，避免两个玩家共享同一事件导致冲突
- 子弹碰撞检测需考虑友军伤害（是否允许 PVP 误伤）
- SceneManager.removeAllSubscribers() 在场景切换时清除所有订阅，下一关的 Level 重建时必须为每个 Player 调用 setEventManager() 重新订阅
- 双人模式下 POINTS_CREATED 事件被 Player 跳过（不加积分），但 PointsFactory 创建的 Points 弹出动画仍正常显示（由 Points 独立处理）
- 所有内部脚本回调（Level._gameOverScript、Level._levelTransitionScript、StageStatisticsScene 内部 toGameScene）都必须传递 players 数组而非单个 player

---

## 第5章 本次开发总结

> ⚠️ 每次变更归档前（/m-archive 会检查），必须填写本章。

### 5.1 关键决策记录

> 说明本次开发中做出的重要技术决策及理由

- 待填写

### 5.2 新增的经验/教训

> 记录本次发现的新坑点或好的实践，用于更新第3章

- 待填写

### 5.3 待优化事项

> 本次未完成或已知可以改进的点

- [ ] 待填写
