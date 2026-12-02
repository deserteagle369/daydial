# 踩坑清单（按踩中概率排序）

## 1. 弹窗点 ✓ 之后不消失

组件**不会自己关**。`confirm` / `close` 回调里必须把 `show` 置 `false`，否则遮罩会一直盖着页面。

```js
onDtConfirm(e) {
  this.setData({ ..., dtShow: false });   // 少这行就是关不掉
},
onDtClose() {
  this.setData({ dtShow: false });
}
```

`close` 在确认后也会触发，所以两个回调都写 `dtShow: false` 最安全。

## 2. npm 装完 usingComponents 路径报「组件找不到」

`node_modules` 不参与小程序编译，必须先在开发者工具里「工具 → 构建 npm」，生成 `miniprogram_npm/` 之后 `daydial/index` 才存在。

若 `package.json` 在项目根、小程序代码在 `miniprogram/` 子目录，默认构建会落到根目录旁边（小程序看不到），必须在 `project.config.json` 打开手动模式：

```json
"setting": {
  "packNpmManually": true,
  "packNpmRelationList": [
    { "packageJsonPath": "./package.json", "miniprogramNpmDistDir": "./miniprogram/" }
  ]
}
```

**分包**项目要注意：每个含 `package.json` 的 `miniprogramRoot` / 分包目录都会各生成一份 `miniprogram_npm`，体积会重复。

## 3. 拷源码（vendored）后上游改了，你这边不知道

拷源码是这类小组件的合理选择（4 个文件、零依赖、逻辑极少变），但代价是**不会自动同步**，而且副本常常被误改后没人发现。

推荐治理三件套：

1. 组件目录里放一份 `README.md`，记录：上游仓库、固化提交 sha、版本号、本地是否改过
2. 用 `sha256`（按 LF 归一化）固化 4 个文件的哈希，写进 `scripts/vendored.json`
3. 一个 30 行的检查脚本，挂到 `pre-push`（只提示不阻断）+ 一个 `--remote` 模式查上游有没有新提交

参考实现：`https://github.com/deserteagle369/mnp-asa-ladder/blob/main/scripts/check-vendored.js`

关键点：**哈希必须按 LF 归一化后再算**，否则 Windows 上 `core.autocrlf=true` 会把每个文件算成"改过"。

## 4. 父级改了 `date-value`，弹窗内容不跟着变

`date-value` / `time-value` 只在 `show` 由 `false` 变 `true` 时读取一次。想在弹窗打开时同步外部变化，只能先 `show=false` 再 `true`。

## 5. 传了越界的日期，以为会报错

`min-date` / `max-date` 是**钳制**语义：传入 `2020-01-01` 而 `min-date` 是今天，组件会静默用今天。不会抛错、也不会有提示。要提示用户请自己在页面里比较。

## 6. 多语言界面里出现中文按钮

不会出现——默认是 `✕` / `✓` 符号，本身跨语言。但如果传了 `cancel-text="取消"` 又忘了翻译，就会在德语/英语界面露中文。多语言项目要么不传（用符号），要么传 `{{t('cancel')}}` 这类译文。

## 7. 说"改好了"但没人验证过渲染

样式改动（按钮尺寸、间距、字号）在代码层面看不出对错，必须编译后肉眼看。最小回归清单：

- [ ] 点 ✓ 能拿到值并关闭
- [ ] 点 ✕ 能关闭，且再次打开时回到 `date-value` / `time-value` 的值（没有残留上次临时选择）
- [ ] 点遮罩能关闭
- [ ] 表头点左边回月历、点右边切表盘，切换后另一半的值还在
- [ ] `min-date` / `max-date` 边界日灰显不可点
- [ ] `mode="date"` 和 `mode="time"` 各试一次，确认按钮与表头都正常
- [ ] 换三种主题色，确认 ✓ 底色和 ✕ 文字色都跟随
- [ ] 多语言界面切换后，星期表头与按钮文案正确
