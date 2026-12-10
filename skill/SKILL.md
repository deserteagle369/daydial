---
name: wechat-miniprogram-datetime-sheet
description: "Use when a WeChat Mini Program needs date+time picking (约赛/订场/报名/预约选时). Integrates the MIT daydial (选时盘) calendar+dial component: one bottom sheet, one confirm."
version: 1.0.3
license: MIT
---

# daydial（选时盘）· 微信小程序日期 + 时间选择器

底部弹出，月历选日期 + 24 小时表盘选时间，**同一个弹窗、一次确认**返回 `YYYY-MM-DD HH:mm`。

## 何时使用

- 小程序要做「约赛 / 订场 / 活动报名 / 到店预约」的选时功能
- 现有代码用两个原生 `<picker>` 串起来选日期 + 时间（弹两次、确认两次、上下文丢失）
- 需要限制可选日期范围（最早 / 最晚）

**不要从零手写月历或表盘**，也不要用 `<picker mode="multiSelector">` 五列滚轮顶替 —— 这个组件已经解决，且只有 4 个文件、零依赖。

## 安装（二选一）

### A. npm（项目里有 package.json 时优先）

```bash
npm install daydial
```

然后微信开发者工具 →「工具 → 构建 npm」。

若 `package.json` 在项目根、小程序代码在 `miniprogram/` 子目录，需在 `project.config.json` 的 `setting` 中：

```json
"packNpmManually": true,
"packNpmRelationList": [
  { "packageJsonPath": "./package.json", "miniprogramNpmDistDir": "./miniprogram/" }
]
```

页面 json：

```json
{ "usingComponents": { "datetime-sheet": "daydial/index" } }
```

### B. 拷源码（没有构建流程、要改组件内部、或想让组件代码出现在自己的 git 历史里）

```bash
git clone --depth 1 https://github.com/deserteagle369/daydial /tmp/daydial
cp -r /tmp/daydial/miniprogram/components/datetime-sheet 你的项目/miniprogram/components/
```

页面 json：

```json
{ "usingComponents": { "datetime-sheet": "/components/datetime-sheet/index" } }
```

拷源码时必须**保留 `index.js` 顶部版权注释**（MIT 硬性要求），并在自己仓库里记录来源仓库 + 固化提交（做法见 `references/pitfalls.md` 的 vendored 章节）。

## 最小可运行集成

page.json

```json
{ "usingComponents": { "datetime-sheet": "daydial/index" } }
```

page.wxml

```html
<view bindtap="openPicker">{{datetimeText || '选择时间'}}</view>

<datetime-sheet
  show="{{dtShow}}"
  mode="datetime"
  date-value="{{date}}"
  time-value="{{time}}"
  min-date="{{minDate}}"
  bind:confirm="onDtConfirm"
  bind:close="onDtClose"
/>
```

page.js

```js
Page({
  data: { dtShow: false, date: '', time: '19:00', datetimeText: '', minDate: '' },

  openPicker() {
    this.setData({ dtShow: true });
  },

  onDtConfirm(e) {
    // e.detail = { date: 'YYYY-MM-DD', time: 'HH:mm', datetime: 'YYYY-MM-DD HH:mm' }
    this.setData({
      date: e.detail.date,
      time: e.detail.time,
      datetimeText: e.detail.datetime,
      dtShow: false          // ← 组件不会自己关，必须由页面置 false
    });
  },

  onDtClose() {
    this.setData({ dtShow: false });
  }
});
```

## mode 三态

| mode | 表头 | 返回内容 |
|---|---|---|
| `datetime`（默认） | 日期 + 时间两个都可点 | date + time 都给 |
| `date` | 只有日期 | 只给 date；time 沿用传入的 `time-value` |
| `time` | 只有时间 | 只给 time；date 沿用传入的 `date-value` |

表头两个值是并排的：点左边回月历、点右边切表盘，切换不丢另一半已选值。

## 必须记住的四条约定

1. **组件不自动关闭** —— 收到 `confirm` / `close` 后，页面自己把 `show` 置 `false`。
2. **`date-value` / `time-value` 只在 `show` 变为 `true` 时读取一次**，之后组件内部自维护；父级中途改这两个值不会实时刷新已打开的弹窗。
3. **取消（✕ 或点遮罩）不返回数据，也不修改外部值**；下次打开会按 `date-value` / `time-value` 重新初始化，所以用户放弃后看不到上次的临时选择。
4. **`✕` / `✓` 是默认符号，本身就是跨语言方案，不要为此加翻译**。确实要文字时传 `cancel-text` / `confirm-text`。

## 属性

完整表见 `references/api.md`。最常用的：

| 属性 | 默认 | 说明 |
|---|---|---|
| `mode` | `datetime` | `datetime` / `date` / `time` |
| `date-value` | 今天 | `YYYY-MM-DD` |
| `time-value` | `19:00` | `HH:mm` |
| `min-date` / `max-date` | 空 | 越界值会被**钳制**，不是报错 |
| `step-minutes` | 5 | 分钟刻度 |
| `week-start` | 1 | `0`=周日，`1`=周一 |
| `weekdays` | 日一二三四五六 | 7 项数组，多语言表头传它 |
| `theme-color` | `#6B37E5` | 主色：选中日期/小时、表针、✓ 底色、✕ 文字 |
| `theme-color-soft` | `#f4f1fa` | 表盘圆底、✕ 底色 |
| `cancel-text` / `confirm-text` | `✕` / `✓` | 底部按钮内容 |

## 事件

| 事件 | 载荷 |
|---|---|
| `bind:confirm` | `{ date, time, datetime }` |
| `bind:close` | —（确认后也会触发） |
| `bind:cancel` | —（点 ✕ 或遮罩触发） |

## 主题色

单页用属性：

```html
<datetime-sheet theme-color="#1677FF" theme-color-soft="#EAF2FF" ... />
```

全局用 CSS 变量（写在 `app.wxss` 的 `page` 上）：

```css
page {
  --dt-primary: #1677FF;
  --dt-primary-soft: #EAF2FF;
  --dt-sunday: #e24b4b;
}
```

属性优先于变量；都不设时用默认紫色。

## 踩坑

集成前先看 `references/pitfalls.md` —— npm 构建路径、vendored 副本漂移、`show` 不自动关这三处最容易踩。

改了交互或样式后要重拍 `docs/screenshots/` 的 8 张图，流程见 `references/screenshots.md`（PrintWindow 后台截图 + 5 个已知坑）。

## 来源

- 仓库：https://github.com/deserteagle369/daydial
- npm：https://www.npmjs.com/package/daydial
- 许可：MIT · Copyright (c) 2026 deserteagle369
