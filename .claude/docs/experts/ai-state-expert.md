# AI/状态控制专家知识

> 本文档为 `/m-*` 命令提供 AI/状态控制系统的专家上下文。
> 涉及模块：TankState 状态机、AITankController、玩家输入、冰冻道具

---

## 1. TankState 状态机

### 状态转换链

```
Appearing → Normal
Appearing → Invincible → Normal（玩家坦克复活）
Normal → Exploding → Destroyed
Any → Frozen（冰冻道具触发）→ 恢复原状态
```

### 状态接口

每个 TankState 子类实现：

| 方法 | 说明 |
|------|------|
| `canShoot()` | 该状态下能否发射子弹 |
| `canMove()` | 该状态下能否移动 |
| `canBeDestroyed()` | 该状态下能否被击毁 |
| `isCollidable()` | 该状态下是否参与碰撞检测 |
| `draw(ctx)` | 该状态的特殊绘制（如闪烁、无敌光圈） |

### 状态类一览

| 类名 | canShoot | canMove | canBeDestroyed | isCollidable |
|------|----------|---------|----------------|--------------|
| TankStateAppearing | ✗ | ✗ | ✗ | ✗ |
| TankStateInvincible | ✓ | ✓ | ✗ | ✓ |
| TankStateNormal | ✓ | ✓ | ✓ | ✓ |
| TankStateExploding | ✗ | ✗ | ✗ | ✗ |

### 状态切换约定

```javascript
tank.setState(new TankStateNormal(tank));
```

- 新状态通过构造函数接收 tank 引用
- 旧状态无需手动清理（GC 回收）
- 状态切换不触发事件，由调用方负责时序

---

## 2. AITankController 行为逻辑

### 决策循环

```
每帧 update():
  1. 检查是否需要改变方向（定时器/碰墙/随机）
  2. 检查是否需要射击（定时器/对准玩家）
  3. 执行移动
```

### AI 行为参数

| 参数 | 说明 | 典型值 |
|------|------|--------|
| directionChangeInterval | 改方向间隔(帧) | 60~120 |
| shootInterval | 射击间隔(帧) | 30~60 |
| aggressiveness | 追踪玩家倾向 | 0.0~1.0 |

### AI 类型与难度

不同 EnemyTank 类型对应不同 AI 参数组合：
- 普通坦克：低速、低射频、随机方向
- 快速坦克：高速、中等射频
- 强力坦克：需多次命中才能摧毁
- 装甲坦克：高速 + 高射频 + 高 HP

---

## 3. 玩家输入映射

### Keyboard 模块

```javascript
Keyboard.pressed(key) → boolean
```

### 按键映射

| 按键 | 动作 | 说明 |
|------|------|------|
| ↑/W | DIRECTION_UP | 向上移动 |
| ↓/S | DIRECTION_DOWN | 向下移动 |
| ←/A | DIRECTION_LEFT | 向左移动 |
| →/D | DIRECTION_RIGHT | 向右移动 |
| Space/Enter | Shoot | 发射子弹 |

### TankController

```javascript
// 玩家控制器
TankController.prototype.update = function() {
  if (Keyboard.pressed(this.keys.up))    tank.setDirection(DIRECTION_UP);
  if (Keyboard.pressed(this.keys.shoot)) tank.shoot();
};
```

- 支持双人模式（Player1: 方向键+Enter, Player2: WASD+Space）
- Controller 在坦克被摧毁后暂停，复活后恢复

---

## 4. FreezeTimer 冰冻道具效果

### 触发流程

1. 玩家收集冰冻道具（PowerUp）
2. EventManager 广播 `'freeze'` 事件
3. 所有 EnemyTank 停止移动和射击
4. FreezeTimer 倒计时（约 10 秒）
5. 倒计时结束，恢复所有敌人正常行为

### 实现要点

```javascript
// 冰冻：禁止 AI 控制器更新
enemy.frozen = true;

// 解冻
enemy.frozen = false;
```

- 冰冻期间 AI 的 update() 直接 return
- 冰冻不影响碰撞检测（子弹仍可击毁冰冻敌人）
- 新刷新的敌人也受冰冻影响（检查全局冰冻状态）

---

## 5. 常见 Bug 模式

| 模式 | 原因 | 修复 |
|------|------|------|
| 状态不一致 | 状态切换后旧状态残留逻辑执行 | setState 时清除旧状态定时器 |
| AI 卡墙 | 方向改变判断条件缺失 | 碰墙时强制随机新方向 |
| 冰冻残留 | 场景切换后冰冻计时器未清除 | 场景 destroy 时清除全局计时器 |
| 双人冲突 | 两个玩家 Controller 读取同一帧输入 | 独立键位映射，互不干扰 |
| 复活闪烁 | Appearing 状态时间不正确 | 使用帧计数而非 setTimeout |