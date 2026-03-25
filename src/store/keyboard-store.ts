// 全局键盘状态管理 (Zustand)

import { create } from 'zustand';
import type { KeyboardDefinition, ParsedKey, DeviceInfo, PresetMatch } from '../types/keyboard';
import { parseKLELayout } from '../lib/kle-parser';
import { getKeycodeLabel, getCustomKeycodeValue } from '../lib/keycode-map';
import {
  enableMockMode, isMockMode, getMockKeymap, setMockKeycode,
  requestDevice, disconnectDevice, getLayerCount, getFullKeymap,
  setKeycode as hidSetKeycode, isWebHIDSupported, getConnectedDevices,
} from '../lib/hid-device';
import { loadPresetsFromDirectory, findBestPresetMatch, findSimilarPresets } from '../lib/preset-matcher';

export type AppTab = 'configure' | 'lighting' | 'macros' | 'presets';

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
  selectedKey: ParsedKey | null;
  isDirty: boolean;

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
  selectedKey: null,
  isDirty: false,
  presetMatches: [],
  similarPresets: [],

  setActiveTab: (tab) => set({ activeTab: tab }),
  
  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => set({ toastMessage: null }), 3000);
  },

  // 初始化: 加载预设库
  initApp: async () => {
    set({ isLoading: true });
    try {
      await loadPresetsFromDirectory();
      // 检查已授权的设备
      if (isWebHIDSupported()) {
        const devices = await getConnectedDevices();
        if (devices.length > 0) {
          set({ device: devices[0] });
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
          // 精确匹配，自动加载
          get().loadDefinition(matches[0].definition);
          get().showToast(`已自动匹配键盘: ${matches[0].definition.name}`);
        } else if (matches.length > 0) {
          // 有相似匹配，提示用户选择
          get().showToast(`找到 ${matches.length} 个可能匹配的预设`);
        }

        // 读取 keymap
        try {
          const layerCount = await getLayerCount();
          const def = get().definition;
          if (def) {
            const km = await getFullKeymap(layerCount, def.matrix.rows, def.matrix.cols);
            set({ layers: layerCount, keymap: km });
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
    });
  },

  // 加载键盘定义
  loadDefinition: (def) => {
    const parsedKeys = parseKLELayout(def.layouts.keymap);
    
    // 查找相似的预设
    const similar = findSimilarPresets(def);

    set({
      definition: def,
      parsedKeys,
      similarPresets: similar,
      selectedKey: null,
    });

    // 如果在 mock 模式或无 keymap，则初始化 mock 数据
    if (isMockMode() || get().keymap.length === 0) {
      enableMockMode(def, get().layers);
      set({ keymap: getMockKeymap() });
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
    const { selectedKey, currentLayer, definition } = get();
    if (!selectedKey || !definition) return;

    const { row, col } = selectedKey;

    if (isMockMode()) {
      setMockKeycode(currentLayer, row, col, keycode);
      set({ keymap: [...getMockKeymap()], isDirty: true });
    } else {
      try {
        await hidSetKeycode(currentLayer, row, col, keycode);
        // 更新本地 keymap
        const km = [...get().keymap];
        if (km[currentLayer]?.[row]) {
          km[currentLayer][row][col] = keycode;
          set({ keymap: km, isDirty: true });
        }
      } catch (err) {
        console.error('设置 keycode 失败:', err);
        set({ error: '键码设置失败，请检查设备连接' });
      }
    }

    get().showToast(`已设置 ${getKeycodeLabel(keycode)}`);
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
    const { keymap, currentLayer, definition } = get();
    if (!keymap[currentLayer]?.[row]) return '';
    const keycode = keymap[currentLayer][row][col];
    
    // 检查是否是自定义 keycode
    if (definition?.customKeycodes) {
      for (let i = 0; i < definition.customKeycodes.length; i++) {
        if (keycode === getCustomKeycodeValue(i)) {
          return definition.customKeycodes[i].shortName;
        }
      }
    }

    return getKeycodeLabel(keycode);
  },
}));
