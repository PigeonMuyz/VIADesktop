// 全局键盘状态管理 (Zustand)

import { create } from 'zustand';
import type { KeyboardDefinition, ParsedKey, DeviceInfo, PresetMatch } from '../types/keyboard';
import { parseKLELayout } from '../lib/kle-parser';
import { getKeycodeLabel, registerCustomKeycodes } from '../lib/keycode-map';
import {
  enableMockMode, isMockMode, getMockKeymap, setMockKeycode, disableMockMode,
  requestDevice, disconnectDevice, getLayerCount, getFullKeymap,
  setKeycode as hidSetKeycode, isWebHIDSupported, getConnectedDevices, reconnectDevice,
} from '../lib/hid-device';
import { loadPresetsFromDirectory, findBestPresetMatch, findSimilarPresets } from '../lib/preset-matcher';

export type AppTab = 'configure' | 'lighting' | 'macros' | 'presets' | 'settings';

// HID keycode → 键盘事件 code 的映射 (用于物理按键检测)
const KEY_EVENT_TO_MATRIX: Record<string, number> = {
  'Escape': 0x29,
  'Digit1': 0x1E, 'Digit2': 0x1F, 'Digit3': 0x20, 'Digit4': 0x21,
  'Digit5': 0x22, 'Digit6': 0x23, 'Digit7': 0x24, 'Digit8': 0x25,
  'Digit9': 0x26, 'Digit0': 0x27,
  'Minus': 0x2D, 'Equal': 0x2E, 'Backspace': 0x2A,
  'Tab': 0x2B,
  'KeyQ': 0x14, 'KeyW': 0x1A, 'KeyE': 0x08, 'KeyR': 0x15, 'KeyT': 0x17,
  'KeyY': 0x1C, 'KeyU': 0x18, 'KeyI': 0x0C, 'KeyO': 0x12, 'KeyP': 0x13,
  'BracketLeft': 0x2F, 'BracketRight': 0x30, 'Backslash': 0x31,
  'CapsLock': 0x39,
  'KeyA': 0x04, 'KeyS': 0x16, 'KeyD': 0x07, 'KeyF': 0x09, 'KeyG': 0x0A,
  'KeyH': 0x0B, 'KeyJ': 0x0D, 'KeyK': 0x0E, 'KeyL': 0x0F,
  'Semicolon': 0x33, 'Quote': 0x34, 'Enter': 0x28,
  'ShiftLeft': 0xE1,
  'KeyZ': 0x1D, 'KeyX': 0x1B, 'KeyC': 0x06, 'KeyV': 0x19, 'KeyB': 0x05,
  'KeyN': 0x11, 'KeyM': 0x10, 'Comma': 0x36, 'Period': 0x37, 'Slash': 0x38,
  'ShiftRight': 0xE5,
  'ControlLeft': 0xE0, 'MetaLeft': 0xE3, 'AltLeft': 0xE2,
  'Space': 0x2C,
  'AltRight': 0xE6, 'MetaRight': 0xE7,
  'ControlRight': 0xE4,
  'ArrowUp': 0x52, 'ArrowDown': 0x51, 'ArrowLeft': 0x50, 'ArrowRight': 0x4F,
  'Delete': 0x4C, 'Home': 0x4A, 'End': 0x4D,
  'PageUp': 0x4B, 'PageDown': 0x4E,
  'Insert': 0x49,
  'Backquote': 0x35,
  'F1': 0x3A, 'F2': 0x3B, 'F3': 0x3C, 'F4': 0x3D, 'F5': 0x3E, 'F6': 0x3F,
  'F7': 0x40, 'F8': 0x41, 'F9': 0x42, 'F10': 0x43, 'F11': 0x44, 'F12': 0x45,
};

interface KeyboardStore {
  // App 状态
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  isLoading: boolean;
  error: string | null;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // 设备
  device: DeviceInfo | null;
  isConnecting: boolean;

  // 键盘定义
  definition: KeyboardDefinition | null;
  parsedKeys: ParsedKey[];

  // Keymap
  layers: number;
  currentLayer: number;
  keymap: number[][][];
  savedKeymap: number[][][]; // 设备上的当前状态（用于 diff）
  keymapSource: 'mock' | 'device' | 'none';
  selectedKey: ParsedKey | null;
  isDirty: boolean;

  // 写入配置
  autoWrite: boolean;
  setAutoWrite: (v: boolean) => void;
  isWriting: boolean;
  writeToKeyboard: () => Promise<void>;

  // 物理按键检测
  keyDetectionEnabled: boolean;
  setKeyDetection: (v: boolean) => void;
  handlePhysicalKeyPress: (eventCode: string) => void;

  // UI 缩放
  uiScale: number;
  setUiScale: (v: number) => void;

  // 预设匹配
  presetMatches: PresetMatch[];
  similarPresets: PresetMatch[];

  // Actions
  initApp: () => Promise<void>;
  connectDevice: () => Promise<void>;
  disconnectCurrentDevice: () => Promise<void>;
  loadDefinition: (def: KeyboardDefinition) => void;
  loadDefinitionFromFile: (file: File) => Promise<void>;
  setCurrentLayer: (layer: number) => void;
  selectKey: (key: ParsedKey | null) => void;
  assignKeycode: (keycode: number) => Promise<void>;
  restoreKeymap: (keymap: number[][][]) => void;
  startMockMode: () => void;
  getKeyLabel: (row: number, col: number) => string;
}

export const useKeyboardStore = create<KeyboardStore>((set, get) => ({
  // 初始状态
  activeTab: 'configure',
  isLoading: true,
  error: null,
  toastMessage: null,
  device: null,
  isConnecting: false,
  definition: null,
  parsedKeys: [],
  layers: 4,
  currentLayer: 0,
  keymap: [],
  savedKeymap: [],
  keymapSource: 'none',
  selectedKey: null,
  isDirty: false,
  autoWrite: localStorage.getItem('via-auto-write') !== 'false',
  isWriting: false,
  keyDetectionEnabled: localStorage.getItem('via-key-detection') === 'true',
  uiScale: parseFloat(localStorage.getItem('via-ui-scale') || '1'),
  presetMatches: [],
  similarPresets: [],

  setActiveTab: (tab) => set({ activeTab: tab }),
  setAutoWrite: (v) => { localStorage.setItem('via-auto-write', String(v)); set({ autoWrite: v }); },
  setKeyDetection: (v) => { localStorage.setItem('via-key-detection', String(v)); set({ keyDetectionEnabled: v }); },
  setUiScale: (v) => {
    document.documentElement.style.setProperty('--ui-scale', String(v));
    localStorage.setItem('via-ui-scale', String(v));
    set({ uiScale: v });
  },
  
  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => set({ toastMessage: null }), 3000);
  },

  // 初始化: 加载预设库 + 恢复已连接设备
  initApp: async () => {
    set({ isLoading: true });
    try {
      await loadPresetsFromDirectory();
      // 检查已授权的设备，自动恢复连接
      if (isWebHIDSupported()) {
        const devices = await getConnectedDevices();
        if (devices.length > 0) {
          const deviceInfo = devices[0];
          set({ device: deviceInfo });

          // 自动匹配预设
          const matches = findBestPresetMatch(
            deviceInfo.vendorId,
            deviceInfo.productId,
            deviceInfo.productName
          );
          set({ presetMatches: matches });

          if (matches.length > 0 && matches[0].score >= 100) {
            get().loadDefinition(matches[0].definition);
          }

          // 重新 open HID 设备连接
          const reconnected = await reconnectDevice(deviceInfo.vendorId, deviceInfo.productId);
          if (!reconnected) {
            console.warn('设备已授权但无法重新连接 HID');
          }

          // 读取 keymap (仅在重连成功后)
          if (reconnected) {
            try {
              const layerCount = await getLayerCount();
            const def = get().definition;
            if (def) {
              disableMockMode();
              const km = await getFullKeymap(layerCount, def.matrix.rows, def.matrix.cols);
              set({ layers: layerCount, keymap: km, savedKeymap: JSON.parse(JSON.stringify(km)), keymapSource: 'device' });
            }
            } catch (e) {
              console.warn('恢复 keymap 失败:', e);
            }
          }
        }
      }
    } catch (err) {
      console.error('初始化失败:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  // 连接设备
  connectDevice: async () => {
    set({ isConnecting: true, error: null });
    try {
      const deviceInfo = await requestDevice();
      if (deviceInfo) {
        set({ device: deviceInfo });
        
        // 尝试匹配预设
        const matches = findBestPresetMatch(
          deviceInfo.vendorId,
          deviceInfo.productId,
          deviceInfo.productName
        );
        set({ presetMatches: matches });

        if (matches.length > 0 && matches[0].score >= 100) {
          get().loadDefinition(matches[0].definition);
          get().showToast(`已自动匹配键盘: ${matches[0].definition.name}`);
        } else if (matches.length > 0) {
          get().showToast(`找到 ${matches.length} 个可能匹配的预设`);
        }

        // 读取 keymap
        try {
          const layerCount = await getLayerCount();
          const def = get().definition;
          if (def) {
            disableMockMode(); // 真实设备已连接，关闭 mock
            const km = await getFullKeymap(layerCount, def.matrix.rows, def.matrix.cols);
            set({ layers: layerCount, keymap: km, savedKeymap: JSON.parse(JSON.stringify(km)), keymapSource: 'device' });
          }
        } catch (e) {
          console.warn('读取 keymap 失败, 可能需要先加载定义:', e);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '连接设备失败';
      set({ error: msg });
    } finally {
      set({ isConnecting: false });
    }
  },

  disconnectCurrentDevice: async () => {
    await disconnectDevice();
    set({
      device: null,
      definition: null,
      parsedKeys: [],
      keymap: [],
      selectedKey: null,
      presetMatches: [],
      similarPresets: [],
      isDirty: false,
    });
  },

  // 加载键盘定义
  loadDefinition: (def) => {
    const parsedKeys = parseKLELayout(def.layouts.keymap);
    
    // 注册自定义 keycode 标签
    registerCustomKeycodes(def.customKeycodes);

    // 查找相似的预设
    const similar = findSimilarPresets(def);

    set({
      definition: def,
      parsedKeys,
      similarPresets: similar,
      selectedKey: null,
    });

    // 仅在没有真实设备 keymap 时设置 mock 占位数据
    if (get().keymapSource !== 'device') {
      enableMockMode(def, get().layers);
      set({ keymap: getMockKeymap(), keymapSource: 'mock' });
    }
  },

  loadDefinitionFromFile: async (file) => {
    try {
      const text = await file.text();
      const def: KeyboardDefinition = JSON.parse(text);
      if (!def.name || !def.matrix || !def.layouts?.keymap) {
        throw new Error('无效的键盘定义文件');
      }
      get().loadDefinition(def);
      get().showToast(`已加载键盘定义: ${def.name}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '文件解析失败';
      set({ error: msg });
    }
  },

  setCurrentLayer: (layer) => set({ currentLayer: layer, selectedKey: null }),

  selectKey: (key) => set({ selectedKey: key }),

  // 分配 keycode 到选中的按键
  assignKeycode: async (keycode) => {
    const { selectedKey, currentLayer, definition, autoWrite } = get();
    if (!selectedKey || !definition) return;

    const { row, col } = selectedKey;

    // 检测层切换 keycode，提取目标层
    // MO(x)=0x5220+x, TO(x)=0x5200+x, TG(x)=0x5260+x, TT(x)=0x52C0+x, DF(x)=0x5240+x, OSL(x)=0x5280+x
    let targetLayer = -1;
    if (keycode >= 0x5220 && keycode <= 0x522F) targetLayer = keycode - 0x5220; // MO
    else if (keycode >= 0x5200 && keycode <= 0x520F) targetLayer = keycode - 0x5200; // TO
    else if (keycode >= 0x5260 && keycode <= 0x526F) targetLayer = keycode - 0x5260; // TG
    else if (keycode >= 0x52C0 && keycode <= 0x52CF) targetLayer = keycode - 0x52C0; // TT

    if (isMockMode()) {
      setMockKeycode(currentLayer, row, col, keycode);
      set({ keymap: [...getMockKeymap()], isDirty: true });
    } else {
      try {
        if (autoWrite) {
          await hidSetKeycode(currentLayer, row, col, keycode);
        }
        const km = [...get().keymap];
        if (km[currentLayer]?.[row]) {
          km[currentLayer][row][col] = keycode;

          // 自动将目标层同位置设为透传
          if (targetLayer >= 0 && targetLayer < km.length && targetLayer !== currentLayer) {
            if (km[targetLayer]?.[row]) {
              km[targetLayer][row][col] = 0x0001; // KC_TRNS
              if (autoWrite) {
                await hidSetKeycode(targetLayer, row, col, 0x0001);
              }
            }
          }

          set({ keymap: km, isDirty: !autoWrite });
        }
      } catch (err) {
        console.error('设置 keycode 失败:', err);
        set({ error: '键码设置失败，请检查设备连接' });
      }
    }

    let toastMsg = `已设置 ${getKeycodeLabel(keycode)}`;
    if (targetLayer >= 0 && targetLayer < get().keymap.length && targetLayer !== currentLayer) {
      toastMsg += ` (Layer ${targetLayer} 同位置已自动设为透传)`;
    }
    get().showToast(toastMsg);
  },

  // 写入全部修改到键盘
  writeToKeyboard: async () => {
    const { keymap, definition, device } = get();
    if (!definition || !device) return;

    if (isMockMode()) {
      set({ isDirty: false });
      get().showToast('模拟模式：配置已保存到本地');
      return;
    }

    set({ isWriting: true });
    try {
      // 只写入修改过的键（对比 savedKeymap）
      const savedKm = get().savedKeymap;
      let writeCount = 0;
      for (let layer = 0; layer < keymap.length; layer++) {
        for (let row = 0; row < keymap[layer].length; row++) {
          for (let col = 0; col < keymap[layer][row].length; col++) {
            const current = keymap[layer][row][col];
            const saved = savedKm?.[layer]?.[row]?.[col];
            if (current !== saved) {
              await hidSetKeycode(layer, row, col, current);
              writeCount++;
            }
          }
        }
      }
      set({ isDirty: false, savedKeymap: JSON.parse(JSON.stringify(keymap)) });
      get().showToast(`✅ 已写入 ${writeCount} 个修改的按键`);
    } catch (err) {
      console.error('写入键盘失败:', err);
      get().showToast('❌ 写入失败，请检查设备连接');
    } finally {
      set({ isWriting: false });
    }
  },

  // 物理按键检测：通过键盘事件的 code 找到对应的 parsedKey 并选中
  handlePhysicalKeyPress: (eventCode) => {
    const { parsedKeys, keymap, currentLayer, keyDetectionEnabled } = get();
    if (!keyDetectionEnabled) return;

    const hidKeycode = KEY_EVENT_TO_MATRIX[eventCode];
    if (hidKeycode === undefined) return;

    // 在当前层的 keymap 中找到匹配这个 keycode 的按键
    const matched = parsedKeys.find(pk => {
      const kc = keymap[currentLayer]?.[pk.row]?.[pk.col];
      return kc === hidKeycode;
    });

    if (matched) {
      set({ selectedKey: matched });
    }
  },

  restoreKeymap: (km) => {
    set({ keymap: km, isDirty: true });
    get().showToast('按键配置已从备份恢复（需点击"写入键盘"保存到设备）');
  },

  startMockMode: () => {
    const def = get().definition;
    if (!def) return;
    enableMockMode(def, 4);
    set({
      keymap: getMockKeymap(),
      layers: 4,
      device: {
        id: 'mock-device',
        vendorId: parseInt(def.vendorId, 16),
        productId: parseInt(def.productId, 16),
        productName: `${def.name} (模拟)`,
        connected: true,
      },
    });
  },

  getKeyLabel: (row, col) => {
    const { keymap, currentLayer } = get();
    if (!keymap[currentLayer]?.[row]) return '';
    const keycode = keymap[currentLayer][row][col];
    return getKeycodeLabel(keycode);
  },
}));
