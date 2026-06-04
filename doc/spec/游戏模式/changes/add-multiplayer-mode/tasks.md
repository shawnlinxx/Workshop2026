---
template: tasks
version: "1.0"
---

# Tasks：add-multiplayer-mode

> **关联文档**：
> - proposal.md — 需求背景
> - design.md — 技术方案

---

## 三行审核状态

- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

> ⚠️ `/m-apply` 需要以上三行状态满足：QA✅通过，前后端✅通过或无需审核

---

## 任务清单

### Task 1：数据/定义 — 常量与键位扩展（C1）

> 数据定义任务必须最先执行，代码依赖数据结构

- [x] 1.1 新增 `Tank.Type.PLAYER_2` 常量（值为 `'player2'`），与 `Tank.Type.PLAYER_1` 并列
  - 文件：`src/Tank.js`
  - 说明：标识 2P 坦克类型，精灵帧命名遵循 `tank_player2_*` 格式

- [x] 1.2 新增 2P 键位常量 `Keyboard.Key.W/A/D/J`，删除 `Keyboard.Key.SELECT_2P`
  - 文件：`src/Keyboard.js`
  - 说明：W=87（上）、A=65（左）、D=68（右）、J=74（射击）；S=83 已存在

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 2：核心框架 — Tank 扩展（C2）

> 依赖 Task 1（常量定义）

- [x] 2.1 Tank 新增 `_playerId` 属性及 getter/setter
  - 文件：`src/Tank.js`
  - 依赖：Task 1.1
  - 说明：`_playerId` 默认 0（敌人），1P=1，2P=2；与现有 `_player`（boolean）互补

- [x] 2.2 Tank 新增定身机制：`_stunTimer`、`setStun(frames)`、`update()` 中定身期间跳过移动/射击
  - 文件：`src/Tank.js`
  - 依赖：Task 2.1
  - 说明：定身期间坦克不响应移动和射击指令，但仍参与碰撞检测（可被敌方击杀）

- [x] 2.3 Tank 修改 `notify(event)` — 碰撞命中时在 hit() 调用前记录 `_lastHitBullet = event.initiator`
  - 文件：`src/Tank.js`
  - 依赖：Task 2.1
  - 说明：用于在 destroyHook() 中追溯击杀者（event.initiator 是 Bullet，非 Tank）

- [x] 2.4 Tank 修改 `_bulletCollision()` — 新增友军豁免：`isPlayer() && otherTank.isPlayer()` → return false
  - 文件：`src/Tank.js`
  - 依赖：Task 2.1
  - 说明：友军子弹不触发 Tank.hit()，定身效果由 Bullet 侧处理。**禁区**：必须双侧修改（Bullet + Tank）

- [x] 2.5 Tank 修改 `destroyHook()` — `ENEMY_DESTROYED` 事件新增 `killerTank` 字段
  - 文件：`src/Tank.js`
  - 依赖：Task 2.3
  - 说明：通过 `_lastHitBullet.getTank()` 获取击杀者，携带在事件载荷中供 Player 归属积分。**边界处理**：炸弹道具（Grenade）直接调用 `tank.destroy()` 而非通过子弹，此时 `_lastHitBullet` 为 null，`killerTank` 字段也为 null；Player 在 ENEMY_DESTROYED 中需检查 killerTank 是否存在再归属积分

- [x] 2.6 修改 `TankStateNormal.draw()` — 定身期间闪烁效果（每4帧切换 globalAlpha）
  - 文件：`src/TankStateNormal.js`
  - 依赖：Task 2.2
  - 说明：**源码事实**：Tank 没有 draw() 方法，绘制完全委托给 `this._state.draw(ctx)`。TankStateNormal.draw() 已通过 `this._tank.getType()` 构建精灵帧名（设置 Tank.Type.PLAYER_2 后自动使用 `tank_player2_*` 帧），精灵帧切换无需额外代码。定身闪烁效果应在 TankStateNormal.draw() 中实现：若 `this._tank.getStunTimer() > 0`，用帧计数器切换 globalAlpha

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 3：核心框架 — Controller 键位参数化（C3）

> 依赖 Task 1.2（键位常量）

- [x] 3.1 SpriteController 构造函数新增 `keys` 参数，`keyPressed()` 和 `keyReleased()` 改用 `this._keys` 配置
  - 文件：`src/SpriteController.js`
  - 依赖：Task 1.2
  - 说明：**关键**：keyReleased 也必须参数化，否则 2P 松开 WASD 不会停止移动（rule.md 禁区#2）

- [x] 3.2 TankController 构造函数新增 `keys` 参数，射击键改用 `keys.shoot`
  - 文件：`src/TankController.js`
  - 依赖：Task 3.1
  - 说明：1P 键位作为默认值（向后兼容），2P 传入 WASD+J 配置

- [x] 3.3 新增键位预设常量 `Keys1P` 和 `Keys2P`
  - 文件：`src/TankController.js`
  - 依赖：Task 1.2、Task 3.2
  - 说明：Keys1P={UP/RIGHT/DOWN/LEFT/SPACE}，Keys2P={W/D/S/A/J}

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 4：核心框架 — Bullet 友军碰撞处理（C4）

> 依赖 Task 2.1（Tank._playerId）、Task 2.2（定身机制）

- [x] 4.1 Bullet 修改 `_tankCollision()` — 新增友军命中判断：玩家子弹命中玩家坦克 → 被击中方定身 120 帧 + 销毁子弹
  - 文件：`src/Bullet.js`
  - 依赖：Task 2.1、Task 2.2
  - 说明：`this._tank.isPlayer() && otherTank.isPlayer()` 时调用 `otherTank.setStun(120)`，fire `FRIENDLY_HIT` 事件，销毁子弹。**禁区**：必须与 Task 2.4 双侧修改（rule.md 禁区#6）

- [x] 4.2 新增 `Tank.Event.FRIENDLY_HIT` 事件常量
  - 文件：`src/Tank.js`
  - 依赖：Task 2.1
  - 说明：友军命中事件常量定义在 Tank.js 中（与 Tank 其他事件常量一致），当前无需外部订阅（Tank 内部处理定身），预留事件名便于后续扩展

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 5：游戏实体 — Player 双实例化（C5）

> 依赖 Task 2.1（Tank._playerId）

- [x] 5.1 Player 构造函数新增 `playerId` 参数，新增 `_multiplayer` 属性
  - 文件：`src/Player.js`
  - 依赖：Task 2.1
  - 说明：`_playerId` 默认 1（向后兼容），`_multiplayer = false` 由 Level 设置

- [x] 5.2 Player 修改 `notify()` — 根据 playerId 过滤事件归属
  - 文件：`src/Player.js`
  - 依赖：Task 5.1、Task 2.5
  - 说明：`PLAYER_DESTROYED` → 按 tank.getPlayerId() 匹配；`ENEMY_DESTROYED` → 按 killerTank.getPlayerId() 匹配（含积分计算），**killerTank 可能为 null**（炸弹道具击杀时无子弹引用），此时跳过积分归属；`POINTS_CREATED` → 双人模式下跳过（rule.md 禁区#3），**Points 弹出动画仍正常显示**（由 PointsFactory 独立处理，不依赖 Player 加分逻辑）；`TANK`（加命道具）→ 按 event.tank.getPlayerId() 匹配；**OUT_OF_LIVES 事件载荷新增 `player: this` 字段**，Level 据此判断哪个玩家出局（当前源码 fireEvent 中无 player 属性）

- [x] 5.3 Player 新增 `setMultiplayer(flag)` 方法
  - 文件：`src/Player.js`
  - 依赖：Task 5.1
  - 说明：由 Level 在双人模式初始化时调用 `setMultiplayer(true)`

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 6：游戏实体 — Factory 双实例化（C6）

> 依赖 Task 2.1、Task 5.1

- [x] 6.1 PlayerTankFactory 构造函数新增 `playerId` 参数，`create()` 中设置 tank 类型与 playerId
  - 文件：`src/PlayerTankFactory.js`
  - 依赖：Task 2.1
  - 说明：`playerId=1` 创建 PLAYER_1 类型，`playerId=2` 创建 PLAYER_2 类型

- [x] 6.2 PlayerTankFactory 修改 `notify()` — 按 playerId 过滤 TankExplosion 事件
  - 文件：`src/PlayerTankFactory.js`
  - 依赖：Task 6.1
  - 说明：仅处理 `tank.getPlayerId() === this._playerId` 的爆炸事件，避免 1P 爆炸触发 2P Factory（rule.md 禁区#5）

- [x] 6.3 PlayerTankControllerFactory 修改 `create(tank)` — 根据 tank.getPlayerId() 注入不同键位配置
  - 文件：`src/PlayerTankControllerFactory.js`
  - 依赖：Task 3.3、Task 6.1
  - 说明：1P 注入 Keys1P，2P 注入 Keys2P

- [x] 6.4 PowerUpHandler 修改 `handleTank()` — 事件载荷新增 `tank` 属性携带拾取者信息
  - 文件：`src/PowerUpHandler.js`
  - 依赖：Task 5.2
  - 说明：原事件仅 `{name}` 无 tank 属性，修改为传入 `powerUp.getPlayerTank()`（rule.md 禁区#4）

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 7：场景/流程 — Level 双人模式适配（C7）

> 依赖 Task 5.1、Task 6.1

- [x] 7.1 Level 构造函数扩展 `players` 参数（支持 Player 数组），新增 `_activePlayers` 计数
  - 文件：`src/Level.js`
  - 依赖：Task 5.1
  - 说明：`players` 参数向后兼容（单 Player 或 undefined 自动包装为数组）；`_activePlayers` 初始为 players.length；**内部脚本回调修改**：`_gameOverScript` 和 `_levelTransitionScript` 中的 `sceneManager.toStageStatisticsScene(stageNumber, self._player, ...)` 必须改为传递 `self._players`（数组），否则双人模式下结算画面只收到 1P 数据；**所有 Player 都需调用 `setEventManager()`**：SceneManager.removeAllSubscribers() 在场景切换时清除所有订阅，下一关的 Level 重建时必须为每个 Player 重新订阅事件

- [x] 7.2 Level 创建双 PlayerTankFactory（双人模式创建 2P Factory + 2P 出生点）
  - 文件：`src/Level.js`
  - 依赖：Task 6.1、Task 7.1
  - 说明：2P 出生点 `(x + 8*UNIT_SIZE, y + 12*UNIT_SIZE)`；验证所有关卡 stage 数据该位置无墙壁，如有冲突清除

- [x] 7.3 Level 修改 `notify()` — OUT_OF_LIVES 事件按 player 实例判断，仅 `_activePlayers===0` 时 Game Over
  - 文件：`src/Level.js`
  - 依赖：Task 7.1
  - 说明：收到 OUT_OF_LIVES 时停止对应 Factory（`setActive(false)`），递减 `_activePlayers`，仅双方都阵亡才 Game Over（rule.md 禁区#8）

- [x] 7.4 Level 双人模式设置 Player.setMultiplayer(true)
  - 文件：`src/Level.js`
  - 依赖：Task 5.3、Task 7.1
  - 说明：在初始化时对每个 Player 调用 `setMultiplayer(true)`（双人模式下）

- [x] 7.5 Level 创建双 LivesView（双人模式右侧边栏显示 1P 和 2P 生命）
  - 文件：`src/Level.js`
  - 依赖：Task 7.1
  - 说明：1P 标签+生命图标在 (468, 220)，2P 在 (468, 256)，旗帜图标不变 (468, 288)

- [x] 7.6 LivesView 构造函数扩展 — 支持 player、y 坐标和罗马数字图片参数化
  - 文件：`src/LivesView.js`
  - 依赖：Task 5.1
  - 说明：现有 LivesView 硬编码 1P 数据和固定 y 坐标，需改为接收 Player 实例和 y 偏移参数；**2P 必须绘制 `roman_two` 图片替代 `roman_one`**（当前源码第9行 `ctx.drawImage(ImageManager.getImage('roman_one'), 468, 256)` 硬编码了 1P 标识图）；双人模式创建两个实例分别绑定 1P/2P

- [x] 7.7 Level 退出时清理双 Factory、双 LivesView 的 EventManager 订阅
  - 文件：`src/Level.js`、`src/GameScene.js`
  - 依赖：Task 7.2、Task 7.5
  - 说明：编码规范要求 addSubscriber/removeSubscriber 配对。双 Factory 均监听 TankExplosion.Event.DESTROYED，场景切换时必须 removeSubscriber，否则旧订阅残留导致坦克重生两次等 Bug

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 8：场景/流程 — 菜单与场景传递（C8）

> 依赖 Task 7.1

- [x] 8.1 新增 TwoPlayersMenuItem 菜单项
  - 文件：`src/TwoPlayersMenuItem.js`（新建）
  - 依赖：Task 7.1
  - 说明：`execute()` 调用 `sceneManager.toGameScene(undefined, [new Player(1), new Player(2)])`

- [x] 8.2 MainMenuScene 修改菜单项列表 — 在 OnePlayerMenuItem 和 ConstructionMenuItem 之间插入 TwoPlayersMenuItem
  - 文件：`src/MainMenuScene.js`
  - 依赖：Task 8.1
  - 说明：菜单项顺序：1 PLAYER → 2 PLAYERS → CONSTRUCTION

- [x] 8.3 SceneManager 扩展 `toGameScene()` 和 `toStageStatisticsScene()` 签名，支持 Player 数组
  - 文件：`src/SceneManager.js`
  - 依赖：Task 7.1
  - 说明：`players` 参数兼容单个 Player（自动包装为数组）和数组

- [x] 8.4 GameScene 构造函数扩展 `players` 参数（向后兼容）
  - 文件：`src/GameScene.js`
  - 依赖：Task 8.3
  - 说明：传递 players 数组到 Level

- [x] 8.5 StageStatisticsScene 扩展 — 双人模式分左右栏显示 1P/2P 击杀统计和积分
  - 文件：`src/StageStatisticsScene.js`
  - 依赖：Task 8.3
  - 说明：单人模式保持原有布局；双人模式分两栏显示；**内部脚本回调修改**：第34行 `sceneManager.toGameScene(stage + 1, player)` 必须改为传递 players 数组，否则进入下一关时丢失 2P 数据；**2P 标识图片**：需绘制 `roman_two_red` 图片替代 `roman_one_red`

- [x] 8.6 StageStatisticsPoints 无需修改（确认不改）
  - 文件：`src/StageStatisticsPoints.js`
  - 依赖：无
  - 说明：**源码事实**：StageStatisticsPoints 构造函数为 `(value, count, listener)`，只接收分值和击杀数，不接收 Player 对象。StageStatisticsScene 在构造时从 `this._player.getTanks()` 提取 count 传入。双人模式只需 StageStatisticsScene 创建两组 StageStatisticsPoints 实例（分别从 player1/player2 提取数据），StageStatisticsPoints 本身无需修改

- [x] 8.7 确认 OnePlayerMenuItem.js 无需修改（toGameScene 向后兼容）
  - 文件：`src/OnePlayerMenuItem.js`
  - 依赖：Task 8.3
  - 说明：toGameScene(undefined) 触发 players=[new Player()] 默认分支，Player 默认 playerId=1；需验证 OnePlayerMenuItem 的调用方式与扩展后签名兼容

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 9：表现/资源 — 2P 精灵帧与 ImageManager 扩展（C9）

> 依赖 Task 1.1

- [x] 9.1 ImageManager 的 `images` 字典添加 2P 绿色系精灵帧和 2P UI 图片条目
  - 文件：`src/ImageManager.js`
  - 依赖：Task 1.1
  - 说明：**源码事实**：ImageManager 是 IIFE 单例闭包，`images` 字典硬编码在闭包内部。需在字典中添加所有 `tank_player2_*` 条目（帧名格式同 player1：4方向 × 2履带 × 4升级等级 = 32 条目）以及 `roman_two` 和 `roman_two_red` 条目

- [x] 9.2 创建 2P 坦克绿色系精灵图和 2P UI 图片资源文件
  - 文件：`images/` 目录（新建精灵图和 UI 图片）
  - 依赖：Task 9.1
  - 说明：绿色系 2P 坦克精灵图，帧结构与 1P 黄色系一致（4方向 × 2履带 × 4升级等级 = 32 张 PNG）；**额外需创建**：`roman_two.png`（2P 侧边栏罗马数字"II"标识）和 `roman_two_red.png`（2P 结算画面罗马数字"II"标识）

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

### Task 10：集成/联调 — 端到端验证（C10）

> 依赖 Task 2~9 全部完成

- [x] 10.1 单人模式回归验证 — 确认所有单人模式行为不变
  - 文件：全量测试
  - 依赖：Task 2~9
  - 说明：生命/积分/击杀/道具/重生/POINTS_CREATED 加分路径均不受影响

- [x] 10.2 双人模式端到端验证 — 从主菜单选择 2 PLAYERS 到关卡结算完整流程
  - 文件：全量测试
  - 依赖：Task 10.1
  - 说明：双人出生→双人控制→友军定身→道具归属→积分归属→死亡/重生→Game Over/关卡结算；验证场景切换时 Factory/Controller/LivesView 订阅正确清理

- [x] 10.3 键盘 N-Key Rollover 验证 — 1P 方向键 + 2P WASD + Space + J 同时按下无冲突
  - 文件：全量测试
  - 依赖：Task 3.3
  - 说明：确认标准键盘布局下 4+键同时按下无丢失

**审核状态**：
- 前端审核：✅ 通过
- 后端审核：无需审核
- QA审核：✅ 通过

---

## 审核记录

### 审核点C - Task 审核

- **审核人**：xujingjian（客户端）___（策划）
- **审核日期**：2026-06-03
- 前端**状态**：✅ 通过
- 后端**状态**：无需审核
- QA**状态**：✅ 通过

#### 检查项

- [x] 任务拆分粒度合理（每个任务 0.5~2 天工作量）
- [x] 与现有代码框架一致
- [x] 依赖关系清晰无循环
- [x] 所有任务指定了具体文件路径
- [x] 数据定义任务在代码任务之前
- [x] **客户端/服务端任务分开标注负责方**
- [x] **Sprite 生命周期完整（destroy/destroyHook 配对）**
- [x] **EventManager 订阅/解绑配对**
- [x] 工作量评估合理

#### 发现的问题

1. 经三轮审核（前端视角、游戏测试视角）已全部修正：TankStateNormal.draw 修正、LivesView/StageStatisticsScene 图片参数化、ImageManager IIFE 闭包说明、炸弹道具 killerTank null 防护、Level/StageStatisticsScene 脚本回调传 players 数组、OUT_OF_LIVES 事件 player 字段等

#### 批准意见

- 是否审核通过：
	- 前端：Yes
	- 后端：无需审核
	- QA：Yes
- 额外建议：
