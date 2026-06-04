# 场景/流程管理专家知识

> 本文档为 `/m-*` 命令提供场景/流程管理系统的专家上下文。
> 涉及模块：SceneManager、场景转换、关卡编排、过场动画

---

## 1. SceneManager 转换链

### 场景流程图

```
Loading → MainMenu → Game → StageStats → Game (下一关)
                                       → GameOver → MainMenu
                  → Construction (关卡编辑器)
```

### 场景类一览

| 场景类 | 职责 | 主要交互 |
|--------|------|---------|
| LoadingScene | 预加载图片/音效资源 | 进度显示 → 完成后跳转 MainMenu |
| MainMenuScene | 主菜单 | 选择模式（1P/2P/Construction） |
| GameScene | 游戏主场景 | 包含 Level、所有游戏实体 |
| StageStatsScene | 关卡结算 | 显示击杀统计、分数 → 进入下一关 |
| GameOverScene | 游戏结束 | 显示 GAME OVER → 返回主菜单 |
| Construction | 关卡编辑器 | 放置墙壁/编辑地图 |

---

## 2. 场景转换模式

### 标准转换

```javascript
SceneManager.set(new GameScene(stageNumber));
```

### 转换清理流程

1. `EventManager.removeAllSubscribers()` — 清除所有事件订阅
2. 旧场景对象由 GC 回收（无显式 destroy 调用）
3. 新场景构造函数中初始化所有子系统

### 关键约定

- **场景切换时必须 removeAllSubscribers()**：防止旧场景的回调被触发
- 全局状态（分数、生命数）不存储在场景中，存储在 Game 全局对象
- 场景间传递数据通过构造函数参数或全局对象

---

## 3. Level 关卡编排

### 关卡生命周期

```
1. 读取 Stages.js 关卡数据
2. 创建墙壁/水域/树丛实体
3. 放置玩家坦克、基地
4. 启动敌人刷新计时器
5. 游戏循环（Updater + Painter）
6. 结束条件检测 → StageStats 或 GameOver
```

### 敌人刷新逻辑

- 每关预定义敌人总数和类型配置
- 同时存活敌人数量上限（通常 4 辆）
- 刷新位置：屏幕顶部 3 个固定点（左/中/右）
- 刷新间隔：每隔一定帧数刷新一辆

### 关卡结束条件

| 条件 | 结果 |
|------|------|
| 所有敌人被消灭 | → StageStats → 下一关 |
| 玩家生命耗尽 | → GameOver |
| 基地被摧毁 | → GameOver |

---

## 4. Script/Delay 过场动画系统

### 用途

- 关卡开始时的幕帘动画（Curtain）
- 关卡结束时的过渡效果
- GAME OVER 文字上升动画

### 实现模式

```javascript
// 延迟执行
Script.delay(frames, function() {
  // 延迟后的操作
});

// 序列动画
Script.sequence([
  { delay: 30, action: showCurtain },
  { delay: 60, action: startLevel },
]);
```

### Curtain（幕帘）

- 关卡切换时从上下两侧合拢的黑色幕帘
- 幕帘合拢后显示关卡号
- 然后从中间分开，显示新关卡

---

## 5. Construction 关卡编辑器

### 功能

- 在网格上放置/移除不同类型的墙壁
- 选择墙壁类型：砖墙、钢墙、水域、树丛
- 保存/加载自定义关卡
- 测试自定义关卡

### 数据格式

关卡数据存储在 Stages.js 中，每关为一个字符串序列化：
- 每个字符代表一个网格单元的类型
- 特殊位置标记：玩家出生点、敌人出生点、基地位置

---

## 6. Stages.js 序列化格式

### 结构

```javascript
Stages = [
  "关卡1数据字符串",
  "关卡2数据字符串",
  // ...共 35 关
];
```

### 编码规则

| 字符 | 含义 |
|------|------|
| `0` | 空地 |
| `1` | 砖墙（完整） |
| `2` | 砖墙（半块） |
| `3` | 钢墙 |
| `4` | 水域 |
| `5` | 树丛 |
| `6` | 冰面 |

地图尺寸：26×26 网格（每格 16×16 像素，总 416×416）

---

## 7. 游戏循环

### Updater + Painter 双职责

```javascript
// 主循环（requestAnimationFrame 驱动）
function gameLoop() {
  Updater.update(sprites);   // 更新所有 sprite 状态
  Painter.draw(ctx, sprites); // 绘制所有 sprite
  requestAnimationFrame(gameLoop);
}
```

### 暂停机制

- PauseListener 监听暂停键（P/Esc）
- 暂停时 Updater 停止，Painter 继续（保持画面）
- 暂停状态由全局 flag 控制

---

## 8. 常见 Bug 模式

| 模式 | 原因 | 修复 |
|------|------|------|
| 场景泄漏 | 切换场景时未 removeAllSubscribers | 确保转换前清理 |
| 分数丢失 | 分数存在场景对象而非全局 | 使用全局 Game 对象存储 |
| 敌人不刷新 | 刷新计时器在暂停后未恢复 | 使用帧计数而非 setInterval |
| 幕帘卡死 | Curtain 动画完成回调丢失 | 加超时兜底 |
| 编辑器崩溃 | Construction 场景缺少碰撞初始化 | 编辑器模式禁用碰撞检测 |