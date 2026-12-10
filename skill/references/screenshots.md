# 重拍截图（Windows · 微信开发者工具）

改动交互或样式后，`docs/screenshots/` 里的 8 张图就会过期。本文是实现路径，按顺序试。

## 目标规格

| 项 | 值 |
|---|---|
| 数量 | 8 张（01/02 datetime 两态、03–06 四主题色、07 仅日期、08 仅时间） |
| 尺寸 | 351 × 820（等比放大到 351 宽即可，与原图一致） |
| 内容 | 只截**模拟器区域**，含状态栏、导航栏、home 条 |
| 关键点 | 底部必须是「✕ + ✓」两个按钮（v1.0.3 后的形态） |

## 路线 A：官方 CLI（优先试）

```bash
"<安装目录>/cli.bat" open --project "D:\Develope\mp-datetime-sheet"
"<安装目录>/cli.bat" auto --project ... --auto-port 9420   # 配合 miniprogram-automator
```

`cli.bat` 需要工具安装完整（存在 `js/common/cli/index.js`）。若报 `Cannot find module .../js/common/cli/index.js`，说明该安装不带 CLI，直接走路线 B。

## 路线 B：PrintWindow（CLI 不可用时，已实测可行）

三步：**改数据摆状态 → 热重载 → 后台截窗口**。

### B1. 用数据摆状态，不要靠点击

模拟器的 `bindtap` 在自动化手里**点不动**（`mouse_event`、`WScript.Shell SendKeys`、`PostMessage` 都试过：事件送不到小程序层）。所以不要试图点卡片或点表头切 tab，直接改 `miniprogram/pages/demo/index.js` 的 data：

```js
data: {
  dtShow: true,            // 打开弹窗（截完必须改回 false）
  dtMode: 'datetime',      // 'datetime' / 'date' / 'time'
  themeColor: '#1677FF'    // 主题色
}
```

`project.private.config.json` 里 `compileHotReLoad: true` 时，保存文件即重新编译，等 5–7 秒截图。

**切 tab（日期 ↔ 表盘）例外**：`tab` 是组件内部状态，外部改不了。临时把这行改成固定值，截完立刻还原：

```js
// components/datetime-sheet/index.js · openSheet()
tab: 'time',   // TEMP-FOR-SCREENSHOT   ← 截图后必须改回 mode === 'time' ? 'time' : 'date'
```

### B2. 后台截窗口（不抢用户焦点）

`ImageGrab.grab(bbox=窗口矩形)` 要求窗口在屏幕内且在最前；`PrintWindow` + `PW_RENDERFULLCONTENT(2)` 不需要——被遮挡、甚至被移到屏幕外都能拿到内容。

```python
# 关键片段：PrintWindow -> GetDIBits -> PIL
hdc  = user32.GetWindowDC(hwnd)
mdc  = gdi32.CreateCompatibleDC(hdc)
bmp  = gdi32.CreateCompatibleBitmap(hdc, w, h)
gdi32.SelectObject(mdc, bmp)
user32.PrintWindow(hwnd, mdc, 2)          # 2 = PW_RENDERFULLCONTENT

bi.bmiHeader.biBitCount = 32
bi.bmiHeader.biHeight = -h                 # 负数 = 自上而下，否则图会上下颠倒
buf = ctypes.create_string_buffer(w * h * 4)
gdi32.GetDIBits(mdc, bmp, 0, h, buf, ctypes.byref(bi), 0)
img = Image.frombuffer("RGBA", (w, h), buf, "raw", "BGRA", 0, 1).convert("RGB")
```

### B3. 裁模拟器区域

工具窗口拖到 `1520 × 832` 时，模拟器可视区固定为：

```python
CROP = (1207, 88, 1487, 742)   # left, top, right, bottom（窗口坐标）
# 裁完等比放大到 351 宽：ratio = 351 / 280 = 1.2536
```

窗口尺寸变了就要重新量这个矩形：先截全窗口，看模拟器边框的左右上下像素。

## 五个已知坑

| 现象 | 原因与处理 |
|---|---|
| 首次打开报 `app.json: is not found in the project root directory`，左侧资源管理器空白 | 工具没读到 `miniprogramRoot`。在 `project.private.config.json` 里**显式**补 `"miniprogramRoot": "miniprogram/"`，然后**完全退出工具重启**（只重启项目不够） |
| 窗口矩形 y 是负数（如 `-1051`），截不到 | 窗口被移到了屏幕上方之外。`MoveWindow(hwnd, 0, 0, W, H, True)` 拉回 |
| `MoveWindow` 传 1400 实际得到 1120 | 系统 DPI 缩放 125%。想要 1520 实际宽，传 1900 |
| `SetForegroundWindow` 返回 True 但截图是别的程序 | 焦点被抢。别纠结前台——改用 PrintWindow（B2），它不依赖 z-order |
| 模拟器面板消失，只剩编辑器 | 面板被切换掉了。点工具栏左侧图标区（1520 宽窗口下约 `103, 72`）可切回；点错会改变布局，截完确认布局正常再走 |

## 八张图与状态的对应

| 文件 | dtMode | themeColor | tab |
|---|---|---|---|
| `01_date-time_date.png` | `datetime` | `#6B37E5` | 日期（默认） |
| `02_date-time_time.png` | `datetime` | `#6B37E5` | 时间（临时改代码） |
| `03_date-time_blue.png` | `datetime` | `#1677FF` | 日期 |
| `04_date-time_green.png` | `datetime` | `#07C160` | 日期 |
| `05_date-time_orange.png` | `datetime` | `#FF8F1F` | 日期 |
| `06_date-time_red.png` | `datetime` | `#FA5151` | 日期 |
| `07_date_only.png` | `date` | `#6B37E5` | 日期 |
| `08_time_only.png` | `time` | `#6B37E5` | 时间（默认） |

批量做法：写个脚本循环「改 data → sleep 6 → 截图」，比手工点快且不会错。

## 收尾检查（每次必做）

- [ ] `git diff miniprogram/pages/demo/index.js` **为空**（`dtShow` 已改回 `false`、`dtMode`/`themeColor` 已复原）
- [ ] `git diff miniprogram/components/` **为空**（临时的 `tab: 'time'` 已还原）
- [ ] 8 张图尺寸都是 351 宽，且底部都能看到 ✕ 和 ✓
- [ ] 更新 `docs/screenshots/README.md` 的文件说明（若新增/改名）
- [ ] 动图（GIF）需要录屏，本流程拍不了；改了按钮形态时要记得处理 GIF 是否过期
