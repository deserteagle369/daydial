# 属性与事件全表

## 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `show` | Boolean | `false` | 是否显示弹层（受控，由页面维护） |
| `mode` | String | `datetime` | `datetime` / `date` / `time` |
| `date-value` | String | 今天 | `YYYY-MM-DD`；仅在 `show` 变 true 时读取 |
| `time-value` | String | `19:00` | `HH:mm`；仅在 `show` 变 true 时读取 |
| `min-date` | String | 空 | `YYYY-MM-DD`，更早的日期灰显不可点 |
| `max-date` | String | 空 | `YYYY-MM-DD`，更晚的日期灰显不可点 |
| `step-minutes` | Number | `5` | 分钟刻度，可设 1 / 5 / 10 / 15 / 30 |
| `week-start` | Number | `1` | `0`=周日，`1`=周一 … `6`=周六 |
| `weekdays` | Array | `['日','一','二','三','四','五','六']` | 必须 7 项、从周日开始；长度不对会回退默认值 |
| `theme-color` | String | `#6B37E5` | 主色：选中日期/小时、表针、✓ 按钮底色、✕ 按钮文字 |
| `theme-color-soft` | String | `#f4f1fa` | 表盘圆形底色、✕ 按钮底色 |
| `cancel-text` | String | `✕` | 取消按钮内容；符号跨语言，要文字传 `取消` |
| `confirm-text` | String | `✓` | 确认按钮内容；要文字传 `确定` |

## 事件

| 事件 | 载荷 | 触发时机 |
|---|---|---|
| `bind:confirm` | `{ date, time, datetime }` | 点 ✓ |
| `bind:close` | — | 确认后、点 ✕、点遮罩，都会触发 |
| `bind:cancel` | — | 点 ✕ 或点遮罩 |

`datetime` 字段就是 `date + ' ' + time`，可直接存库或展示。

## CSS 变量

| 变量 | 默认 | 用途 |
|---|---|---|
| `--dt-primary` | `#6B37E5` | 主色（选中、表针、✓ 按钮） |
| `--dt-primary-soft` | `#f4f1fa` | 表盘圆底、✕ 按钮底色 |
| `--dt-sunday` | `#e24b4b` | 周日列文字色 |

优先级：属性 > CSS 变量 > 组件默认值。

## 数值约定

- 日期输出始终 `YYYY-MM-DD`（补零）；输入较宽松，`2026-1-5` 也能解析成 `2026-01-05`
- 时间一律 `HH:mm`（24 小时制，两位补零）
- `selectedMinute` 会按 `step-minutes` **就近吸附**（step=5 时 19:07 → 19:05，19:08 → 19:10）
- `mode="date"` 仍会返回 `time`（取传入的 `time-value`），`mode="time"` 仍会返回 `date`（取传入的 `date-value` 或今天）

## 状态重置规则

| 场景 | 内部状态 |
|---|---|
| `show` 由 false → true | 重读 `date-value` / `time-value`，tab 回到日期（`mode="time"` 则直接时间页），表盘指针复位到小时圈 |
| 点 ✓ | 触发 `confirm` + `close`，不改外部数据（页面自己 setData） |
| 点 ✕ / 遮罩 | 触发 `cancel` + `close`，丢弃本次选择 |
| 父级中途改 `date-value` / `time-value` | 无影响，弹窗内容不变（下次打开才生效） |
