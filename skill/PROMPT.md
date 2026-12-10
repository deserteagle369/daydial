# 把 daydial 接进当前项目 · 提示词模板

> 把下面整段复制给任意 AI（Claude Code / Cursor / ChatGPT / 通义 / 本地模型都行）。
> 它不依赖 skill 机制——核心是让 AI 去读 SKILL.md，而不是靠它猜。

---

我要给这个微信小程序加日期 + 时间选择（约赛 / 订场 / 活动报名 / 到店预约场景）。

**不要自己写日期选择器或表盘，也不要用两个原生 `<picker>` 串联。**
用这个开源组件（MIT，4 个文件、零依赖）：

仓库：https://github.com/deserteagle369/daydial

先读它的集成说明并严格照做：
https://raw.githubusercontent.com/deserteagle369/daydial/main/skill/SKILL.md

## 必须满足

1. 底部**一个弹窗内**同时选日期和时间，一次确认返回 `YYYY-MM-DD HH:mm`；不要弹两次、不要跳页
2. **组件不会自己关闭**：`bind:confirm` / `bind:close` 回调里必须把 `show` 置 `false`
3. `date-value` / `time-value` 只在 `show` 由 false 变 true 时读取一次，之后组件内部自维护；中途改父级数据不会刷新已打开的弹窗
4. 可选范围用 `min-date` / `max-date` 限制（越界值是**钳制**语义，不会报错，要提示用户请自己在页面比较）
5. 底部按钮默认是 `✕` / `✓` 符号（跨语言，不要改成中文文字）；确实要文字再传 `cancel-text` / `confirm-text`
6. 集成方式按项目现状选：
   - 有 `package.json` → `npm install daydial` + 微信开发者工具「构建 npm」；若 `package.json` 在项目根而小程序代码在 `miniprogram/`，必须配 `packNpmManually` + `packNpmRelationList`
   - 没有构建流程 / 要改组件内部 → 拷贝 `miniprogram/components/datetime-sheet` 到项目 `components/` 下
7. 拷源码时**保留 `index.js` 顶部版权注释**（MIT 要求），并在项目 README 或组件目录记录：上游仓库、版本号、是否本地改过

## 改完请回报

- 改了哪些文件（逐条）
- 用的是哪种集成方式（npm / 拷源码）
- 下面 8 项回归的结果：
  1. 点 ✓ 能拿到值并关闭
  2. 点 ✕ 能关闭，再次打开回到 `date-value` / `time-value`（无残留）
  3. 点遮罩能关闭
  4. 表头点左边回月历、点右边切表盘，切换后另一半值还在
  5. `min-date` / `max-date` 边界日灰显不可点
  6. `mode="date"` / `mode="time"` 各试一次
  7. 换主题色，✓ 底色与 ✕ 文字色都跟随
  8. 多语言界面切换后，星期表头与按钮文案正确

---

## 更短的版本（AI 支持 Agent Skills 时）

直接说：

> 安装 https://github.com/deserteagle369/daydial/tree/main/skill

装完再提需求即可，AI 会自动加载 SKILL.md 与其 references（属性全表、7 个坑）。

## 最短的版本（在已经装过这个 skill 的 Hermes 里）

> 日期时间选择用 daydial，别自己写。

---

## 什么时候它没用

- 目标不是微信小程序（uni-app / Taro / H5）：组件是原生 WXML/WXSS，不能直接用
- 需要「时段库存 + 冲突检测 + 支付」：这属于业务逻辑，组件只负责选时交互
