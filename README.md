# VIA Desktop

开源键盘改键工具桌面端应用，支持 QMK/VIA 兼容键盘的实时按键映射、灯效控制和智能预设匹配。

## 功能特性

- ⌨️ **按键配置** - 可视化键盘布局，点击式按键重映射
- 💡 **灯效控制** - RGB 灯光效果、亮度、速度、颜色调节
- 📦 **预设管理** - 键盘定义文件导入/管理
- 🔍 **智能匹配** - 自动识别键盘型号，推荐相似键盘预设
- 🔌 **WebHID 通信** - 原生 USB HID 协议通信（Chrome/Edge）
- 🎭 **模拟模式** - 无实体键盘时可加载定义文件体验完整功能

## 技术栈

- **前端**: React 19 + TypeScript + Vite
- **状态管理**: Zustand
- **USB 通信**: WebHID API
- **VIA 协议**: 自研实现（Raw HID 32 字节报文）

## 开发

```bash
npm install
npm run dev     # 启动开发服务器 http://localhost:5173
npm run build   # 构建生产版本
```

## 添加键盘预设

将键盘定义 JSON 文件放入 `public/presets/` 目录，格式兼容 VIA 标准键盘定义格式。

## 协议

MIT
