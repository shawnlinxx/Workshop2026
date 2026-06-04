# 精灵/碰撞系统专家知识

> 本文档为 `/m-*` 命令提供精灵/碰撞系统的专家上下文。
> 涉及模块：Sprite、碰撞检测、Factory 模式、SpriteContainer 生命周期

---

## 1. 继承体系

```
Rect (基础矩形，位置/尺寸)
  └── Sprite (可绘制、可更新、可碰撞的基本单元)
        ├── Tank (坦克基类)
        │     ├── PlayerTank
        │     └── EnemyTank (含 bonus 标记)
        ├── Bullet (子弹)
        ├── Wall (墙壁基类)
        │     ├── BrickWall
        │     └── SteelWall
        ├── Base (基地/老鹰)
        ├── PowerUp (道具)
        ├── Water (水域)
        └── Trees (树丛)
```

### subclass() 原型继承模式

```javascript
function subclass(constructor, superConstructor) {
  function SurrogateConstructor() {}
  SurrogateConstructor.prototype = superConstructor.prototype;
  var prototypeObject = new SurrogateConstructor();
  prototypeObject.constructor = constructor;
  constructor.prototype = prototypeObject;
}
```

所有实体类通过 `subclass(ChildClass, ParentClass)` 建立原型链。

---

## 2. Sprite 生命周期

### 创建
1. 构造函数设置属性（position, size, direction, speed 等）
2. 通过 Factory 模式创建或直接 new
3. 加入 SpriteContainer（由 Level/Scene 管理）

### 更新循环
```
update() → move() + updateHook()
draw(ctx) → 子类重写绘制逻辑
```

### 销毁
```
destroy() → doDestroy() + destroyHook()
```

- `destroy()`: 调用 doDestroy() 执行通用清理（从容器移除、触发 destroyed 事件）
- `destroyHook()`: 子类重写，执行特定清理逻辑
- **关键约定**：自定义清理逻辑放在 destroyHook()，不要直接重写 destroy()

---

## 3. EventManager 发布/订阅机制

```javascript
// 订阅
EventManager.addSubscriber(sprite, ['destroyed', 'fired']);

// 发布
EventManager.fireEvent({'name': 'destroyed', 'sprite': this});

// 解绑
EventManager.removeSubscriber(sprite);
```

### 事件类型
| 事件名 | 触发时机 | 载荷 |
|--------|---------|------|
| `destroyed` | Sprite 销毁时 | `{name, sprite}` |
| `fired` | 坦克发射子弹时 | `{name, sprite, bullet}` |
| `hit` | 子弹命中目标时 | `{name, sprite, target}` |

### 关键约定
- **订阅/解绑必须配对**：在 destroyHook() 或场景切换时 removeSubscriber
- 避免在事件回调中直接销毁订阅者（可能导致迭代异常）

---

## 4. CollisionDetector 事件驱动碰撞检测

```javascript
CollisionDetector.detect(sprites) → 遍历 sprite 对检测碰撞
```

- 基于 Rect 重叠检测（AABB）
- 只检测 `isCollidable()` 返回 true 的 sprite
- 碰撞结果通过 EventManager 分发
- 碰撞分组：Tank-Wall, Bullet-Wall, Bullet-Tank, Tank-Tank, Tank-PowerUp

---

## 5. SpriteContainer 管理

- 统一管理所有活动 Sprite 的容器
- 提供 add/remove/getAll/getByType 等查询方法
- Level 持有 SpriteContainer，场景切换时清空

---

## 6. Factory 模式

| Factory | 产出 | 调用时机 |
|---------|------|---------|
| BulletFactory | Bullet | Tank.shoot() |
| EnemyFactory | EnemyTank | Level 刷新敌人 |
| PowerUpFactory | PowerUp | 击毁 bonus 坦克 |
| WallFactory | BrickWall/SteelWall | 关卡加载 |

### Factory 约定
- Factory 负责创建并注册到 SpriteContainer
- Factory 不负责销毁，销毁由 Sprite.destroy() 自行处理
- Factory 可能持有对象池（性能优化）

---

## 7. 常见 Bug 模式

| 模式 | 原因 | 修复 |
|------|------|------|
| EventManager 内存泄漏 | 订阅后未在 destroyHook 中 removeSubscriber | 确保配对 |
| 碰撞穿透 | 高速移动的 Bullet 跳过碰撞检测 | 细分移动步长 |
| 销毁后访问 | 引用已 destroy 的 Sprite | 检查 destroyed 标记 |
| 双重销毁 | destroy() 被调用两次 | 加 destroyed 守卫 |