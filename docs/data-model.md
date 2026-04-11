# 数据模型说明

本文档描述 Bmob 数据表的字段、索引与典型使用场景，供开发与排查时对照。**表名（Class）须与 Bmob 控制台及代码中 `wx.Bmob.Query('ClassName')` 完全一致。**

通用 Bmob 数据库 API 与示例见 [bmob-database-operations.md](bmob-database-operations.md)。

---

<a id="like-table"></a>

## Like（点赞表）

### 字段定义

| 字段 | 类型 | 说明 |
|------|------|------|
| `objectId` | String | 点赞记录 ID |
| `user` | Pointer → `_User`（或用户表） | 点赞用户 |
| `note` | Pointer → 笔记表（如 `note`） | 被点赞的笔记 |
| `createdAt` | Date | 创建时间（系统字段） |
| `updatedAt` | Date | 更新时间（系统字段） |

等价结构（便于与控制台对照）：

```text
{
  objectId: String,   // 点赞ID
  user: Pointer,      // 点赞用户
  note: Pointer,      // 点赞的笔记
  createdAt: Date,    // 创建时间
  updatedAt: Date     // 更新时间
}
```

### 索引设计

| 索引名 | 用途 |
|--------|------|
| `user_target_idx` | 用户点赞记录查询（复合索引） |
| `target_createAt_idx` | 目标（笔记）收到的点赞查询 |

> 索引字段组合须与 Bmob 控制台中实际配置一致；若控制台字段命名与文档不同（如 `note` vs `target`），以控制台为准并同步更新本文档。

### 使用场景

1. **快速判断用户是否点赞**：按当前用户 + 目标笔记查询是否存在对应 `Like` 行（可利用 `user_target_idx`）。
2. **统计目标获得的点赞数**：按笔记 Pointer 条件 `count` 或维护冗余计数字段（视业务选型而定）。
3. **获取点赞用户列表**：按笔记查询 `Like`，`include('user')` 或再查用户表。
4. **点赞 / 取消点赞**：存在则删除该条 `Like`（取消）；不存在则 `save` 新建（点赞），注意并发与唯一性（必要时用云函数或唯一约束策略）。

### 开发提示

- 关联查询：`query.include('user')`、`query.include('note')` 可减少往返次数。
- 条件写法遵循项目约定：`query.equalTo(field, operator, value)`。
- 用户能力相关操作前应先判断登录状态（见 `.cursor/rules/miniapp-bmob-and-auth.mdc`）。

---

## 修订记录

| 日期 | 说明 |
|------|------|
| 2026-04-11 | 新增 Like（点赞表）字段、索引与使用场景说明 |
