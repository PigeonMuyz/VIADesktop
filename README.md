# VIA Desktop

> 🎹 开源的 QMK/VIA 协议键盘配置工具

[![Deploy to GitHub Pages](https://github.com/PigeonMuyz/VIADesktop/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/PigeonMuyz/VIADesktop/actions/workflows/deploy-pages.yml)

## ✨ 功能特性

- **⌨️ 按键配置** - 可视化键盘布局编辑，支持基础键、修饰键、功能键、媒体键、层控制
- **🎯 组合键** - 支持 Ctrl/Shift/Alt/Win 修饰键组合（QK_MODS）
- **📝 宏定义** - 类罗技风格的宏编辑器，支持录制/按键/延迟/文本
- **💡 灯效控制** - 46 种 RGB 灯效模式，支持 Hex 颜色输入
- **🎨 灯效主题** - 保存/切换/导入/导出灯效配置主题
- **📤 备份恢复** - Keymap 和宏配置的导入/导出
- **⚡ 批量读取** - DynamicKeymapGetBuffer 批量读取，1-2 秒加载
- **🔄 增量写入** - 只写入修改过的按键，避免设备超时

## 🚀 在线使用

访问 [GitHub Pages](https://pigeonmuyz.github.io/VIADesktop/) 即可使用（需要 Chrome/Edge 浏览器，支持 WebHID）。

## 🖥️ 桌面版

桌面版基于 [Tauri](https://tauri.app/) 构建，支持 Windows / macOS / Linux。

前往 [Releases](https://github.com/PigeonMuyz/VIADesktop/releases) 下载。

## 🛠️ 本地开发

```bash
# 安装依赖
npm install

# 启动 Web 版开发服务器
npm run dev

# 启动 Tauri 桌面版开发
npm run tauri:dev

# 构建 Web 版
npm run build

# 构建 Tauri 桌面版
npm run tauri:build
```

## 📦 技术栈

- **前端**: React 19 + TypeScript + Zustand + Vite
- **桌面**: Tauri 2
- **通信**: WebHID API (Web) / 原生 USB HID (Tauri)
- **协议**: VIA V2 协议

## 📄 License

MIT
