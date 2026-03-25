// WebHID 设备通信层
// 在浏览器环境使用 WebHID API，桌面端 (Tauri) 可替换为原生 HID 插件

import type { DeviceInfo, KeyboardDefinition } from '../types/keyboard';

// VIA Raw HID 接口标识
const VIA_USAGE_PAGE = 0xFF60;
const VIA_USAGE = 0x61;
const VIA_REPORT_SIZE = 32;

// VIA 协议命令
export const ViaCommand = {
  GetProtocolVersion: 0x01,
  GetKeyboardValue: 0x02,
  SetKeyboardValue: 0x03,
  DynamicKeymapGetKeycode: 0x04,
  DynamicKeymapSetKeycode: 0x05,
  DynamicKeymapReset: 0x06,
  CustomSetValue: 0x07,
  CustomGetValue: 0x08,
  CustomSave: 0x09,
  EEPROMReset: 0x0A,
  BootloaderJump: 0x0B,
  DynamicKeymapMacroGetCount: 0x0C,
  DynamicKeymapMacroGetBufferSize: 0x0D,
  DynamicKeymapMacroGetBuffer: 0x0E,
  DynamicKeymapMacroSetBuffer: 0x0F,
  DynamicKeymapMacroReset: 0x10,
  DynamicKeymapGetLayerCount: 0x11,
  DynamicKeymapGetBuffer: 0x12,
  DynamicKeymapSetBuffer: 0x13,
  DynamicKeymapGetEncoder: 0x14,
  DynamicKeymapSetEncoder: 0x15,
} as const;

export const KeyboardValue = {
  Uptime: 0x01,
  LayoutOptions: 0x02,
  SwitchMatrixState: 0x03,
  FirmwareVersion: 0x04,
  DeviceIndication: 0x05,
} as const;

let currentDevice: HIDDevice | null = null;

// 检查 WebHID 是否可用
export function isWebHIDSupported(): boolean {
  return 'hid' in navigator;
}

// 请求连接 HID 设备
export async function requestDevice(): Promise<DeviceInfo | null> {
  if (!isWebHIDSupported()) {
    throw new Error('此浏览器不支持 WebHID。请使用 Chrome/Edge 或桌面版应用。');
  }

  try {
    const devices = await navigator.hid.requestDevice({
      filters: [{ usagePage: VIA_USAGE_PAGE, usage: VIA_USAGE }],
    });

    if (devices.length === 0) return null;

    const device = devices[0];
    if (!device.opened) {
      await device.open();
    }
    currentDevice = device;

    return {
      id: `${device.vendorId}-${device.productId}`,
      vendorId: device.vendorId,
      productId: device.productId,
      productName: device.productName || 'Unknown Keyboard',
      connected: true,
    };
  } catch (err) {
    console.error('HID 设备连接失败:', err);
    throw err;
  }
}

// 获取已授权的设备列表
export async function getConnectedDevices(): Promise<DeviceInfo[]> {
  if (!isWebHIDSupported()) return [];

  try {
    const devices = await navigator.hid.getDevices();
    return devices
      .filter(d => {
        return d.collections?.some(
          c => c.usagePage === VIA_USAGE_PAGE && c.usage === VIA_USAGE
        );
      })
      .map(d => ({
        id: `${d.vendorId}-${d.productId}`,
        vendorId: d.vendorId,
        productId: d.productId,
        productName: d.productName || 'Unknown Keyboard',
        connected: d.opened,
      }));
  } catch {
    return [];
  }
}

// 重新连接已授权的设备 (页面刷新后恢复)
export async function reconnectDevice(vendorId: number, productId: number): Promise<boolean> {
  if (!isWebHIDSupported()) return false;

  try {
    const devices = await navigator.hid.getDevices();
    const device = devices.find(d =>
      d.vendorId === vendorId &&
      d.productId === productId &&
      d.collections?.some(c => c.usagePage === VIA_USAGE_PAGE && c.usage === VIA_USAGE)
    );

    if (!device) return false;

    // 如果设备已经 open，直接复用
    if (device.opened) {
      currentDevice = device;
      return true;
    }

    // 尝试 open，如果 InvalidStateError 则等待后重试
    try {
      await device.open();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'InvalidStateError') {
        await new Promise(r => setTimeout(r, 500));
        if (!device.opened) await device.open();
      } else {
        throw err;
      }
    }

    currentDevice = device;
    return true;
  } catch (err) {
    console.error('重新连接设备失败:', err);
    return false;
  }
}

// 断开设备
export async function disconnectDevice(): Promise<void> {
  if (currentDevice?.opened) {
    await currentDevice.close();
  }
  currentDevice = null;
}

// 发送 VIA 命令并接收响应
async function sendCommand(data: number[]): Promise<Uint8Array> {
  if (!currentDevice?.opened) {
    throw new Error('设备未连接');
  }

  const buffer = new Uint8Array(VIA_REPORT_SIZE);
  for (let i = 0; i < Math.min(data.length, VIA_REPORT_SIZE); i++) {
    buffer[i] = data[i];
  }

  await currentDevice.sendReport(0, buffer);

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      currentDevice?.removeEventListener('inputreport', handler);
      reject(new Error('设备响应超时'));
    }, 3000);

    const handler = (event: HIDInputReportEvent) => {
      clearTimeout(timeout);
      currentDevice?.removeEventListener('inputreport', handler);
      resolve(new Uint8Array(event.data.buffer));
    };

    currentDevice!.addEventListener('inputreport', handler);
  });
}

// --- VIA 协议高层 API ---

export async function getProtocolVersion(): Promise<number> {
  const response = await sendCommand([ViaCommand.GetProtocolVersion]);
  return (response[1] << 8) | response[2];
}

export async function getLayerCount(): Promise<number> {
  const response = await sendCommand([ViaCommand.DynamicKeymapGetLayerCount]);
  return response[1];
}

export async function getKeycode(layer: number, row: number, col: number): Promise<number> {
  const response = await sendCommand([
    ViaCommand.DynamicKeymapGetKeycode,
    layer, row, col,
  ]);
  return (response[4] << 8) | response[5];
}

export async function setKeycode(layer: number, row: number, col: number, keycode: number): Promise<void> {
  await sendCommand([
    ViaCommand.DynamicKeymapSetKeycode,
    layer, row, col,
    (keycode >> 8) & 0xFF,
    keycode & 0xFF,
  ]);
}

export async function resetKeymap(): Promise<void> {
  await sendCommand([ViaCommand.DynamicKeymapReset]);
}

// 批量获取整层 keymap (使用 DynamicKeymapGetBuffer 高性能读取)
export async function getFullKeymap(
  layerCount: number,
  rows: number,
  cols: number
): Promise<number[][][]> {
  // 每个 keycode 2 字节，总共 layerCount * rows * cols * 2 字节
  const totalBytes = layerCount * rows * cols * 2;

  try {
    // 使用 DynamicKeymapGetBuffer 批量读取（约14次 HID 请求 vs 384次逐键读取）
    const buffer: number[] = [];
    const chunkSize = 28; // VIA_REPORT_SIZE(32) - 4 bytes header
    for (let offset = 0; offset < totalBytes; offset += chunkSize) {
      const size = Math.min(chunkSize, totalBytes - offset);
      const response = await sendCommand([
        ViaCommand.DynamicKeymapGetBuffer,
        (offset >> 8) & 0xFF,
        offset & 0xFF,
        size,
      ]);
      for (let i = 0; i < size; i++) {
        buffer.push(response[4 + i]);
      }
    }

    // 解析 buffer 为 [layer][row][col] 结构
    const keymap: number[][][] = [];
    let byteIdx = 0;
    for (let layer = 0; layer < layerCount; layer++) {
      const layerData: number[][] = [];
      for (let row = 0; row < rows; row++) {
        const rowData: number[] = [];
        for (let col = 0; col < cols; col++) {
          const hi = buffer[byteIdx++] ?? 0;
          const lo = buffer[byteIdx++] ?? 0;
          rowData.push((hi << 8) | lo);
        }
        layerData.push(rowData);
      }
      keymap.push(layerData);
    }
    return keymap;
  } catch (err) {
    // 回退到逐键读取（老固件可能不支持 GetBuffer）
    console.warn('Buffer 读取失败,回退到逐键读取:', err);
    const keymap: number[][][] = [];
    for (let layer = 0; layer < layerCount; layer++) {
      const layerData: number[][] = [];
      for (let row = 0; row < rows; row++) {
        const rowData: number[] = [];
        for (let col = 0; col < cols; col++) {
          try {
            const kc = await getKeycode(layer, row, col);
            rowData.push(kc);
          } catch {
            rowData.push(0);
          }
        }
        layerData.push(rowData);
      }
      keymap.push(layerData);
    }
    return keymap;
  }
}

// --- VIA 宏协议 API ---

// 宏动作类型
export const MacroActionType = {
  End: 0x00,       // 宏结束标记
  Tap: 0x01,       // 按下并释放一个键
  Down: 0x02,      // 按下一个键
  Up: 0x03,        // 释放一个键
  Wait: 0x04,      // 延迟 (毫秒)
} as const;

export interface MacroAction {
  type: 'tap' | 'down' | 'up' | 'wait' | 'text';
  keycode?: number;   // tap/down/up
  delay?: number;     // wait (ms)
  text?: string;      // text (自动展开为 tap 序列)
}

export async function getMacroCount(): Promise<number> {
  const response = await sendCommand([ViaCommand.DynamicKeymapMacroGetCount]);
  return response[1];
}

export async function getMacroBufferSize(): Promise<number> {
  const response = await sendCommand([ViaCommand.DynamicKeymapMacroGetBufferSize]);
  return (response[1] << 8) | response[2];
}

export async function getMacroBuffer(offset: number, size: number): Promise<number[]> {
  const response = await sendCommand([
    ViaCommand.DynamicKeymapMacroGetBuffer,
    (offset >> 8) & 0xFF, offset & 0xFF, size,
  ]);
  return Array.from(response.slice(4, 4 + size));
}

export async function setMacroBuffer(offset: number, data: number[]): Promise<void> {
  await sendCommand([
    ViaCommand.DynamicKeymapMacroSetBuffer,
    (offset >> 8) & 0xFF, offset & 0xFF, data.length,
    ...data,
  ]);
}

export async function resetMacros(): Promise<void> {
  await sendCommand([ViaCommand.DynamicKeymapMacroReset]);
}

// 读取全部宏 buffer
export async function readFullMacroBuffer(): Promise<number[]> {
  const bufferSize = await getMacroBufferSize();
  const buffer: number[] = [];
  const chunkSize = 28;
  for (let offset = 0; offset < bufferSize; offset += chunkSize) {
    const size = Math.min(chunkSize, bufferSize - offset);
    const chunk = await getMacroBuffer(offset, size);
    buffer.push(...chunk);
  }
  return buffer;
}

// 写入全部宏 buffer
export async function writeFullMacroBuffer(buffer: number[]): Promise<void> {
  const chunkSize = 28;
  for (let offset = 0; offset < buffer.length; offset += chunkSize) {
    const chunk = buffer.slice(offset, offset + chunkSize);
    await setMacroBuffer(offset, chunk);
  }
}

// 将 buffer 解析为多个宏字符串
// VIA V2 宏格式: 每个宏是 null-terminated ASCII 字符串
// 特殊序列: SS_TAP(X) SS_DOWN(X) SS_UP(X) SS_DELAY(ms)
export function parseMacroBuffer(buffer: number[], macroCount: number): string[] {
  const macros: string[] = [];
  let idx = 0;
  for (let i = 0; i < macroCount; i++) {
    let macro = '';
    while (idx < buffer.length && buffer[idx] !== 0x00) {
      macro += String.fromCharCode(buffer[idx]);
      idx++;
    }
    macros.push(macro);
    idx++; // skip null terminator
  }
  return macros;
}

// 将宏字符串列表编码为 buffer
export function encodeMacroBuffer(macros: string[], bufferSize: number): number[] {
  const buffer: number[] = [];
  for (const macro of macros) {
    for (let i = 0; i < macro.length; i++) {
      buffer.push(macro.charCodeAt(i));
    }
    buffer.push(0x00); // null terminator
  }
  // 填充剩余空间
  while (buffer.length < bufferSize) {
    buffer.push(0x00);
  }
  return buffer.slice(0, bufferSize);
}

// 获取自定义值 (用于灯效等菜单控制)
export async function getCustomValue(channel: number, id: number): Promise<number[]> {
  const response = await sendCommand([
    ViaCommand.CustomGetValue,
    channel, id,
  ]);
  return Array.from(response.slice(3));
}

export async function setCustomValue(channel: number, id: number, ...values: number[]): Promise<void> {
  await sendCommand([
    ViaCommand.CustomSetValue,
    channel, id,
    ...values,
  ]);
}

export async function saveCustomValue(): Promise<void> {
  await sendCommand([ViaCommand.CustomSave]);
}

// 获取设备固件版本
export async function getFirmwareVersion(): Promise<number> {
  const response = await sendCommand([
    ViaCommand.GetKeyboardValue,
    KeyboardValue.FirmwareVersion,
  ]);
  return (response[2] << 24) | (response[3] << 16) | (response[4] << 8) | response[5];
}

// --- Mock 模式 (无实体设备时的模拟) ---

let mockMode = false;
let mockKeymap: number[][][] = [];

export function enableMockMode(definition: KeyboardDefinition, layers = 4): void {
  mockMode = true;
  const { rows, cols } = definition.matrix;
  mockKeymap = [];

  // 自定义 keycode 基础值 (0x7E40 + index)
  const CK = (i: number) => 0x7E40 + i;

  // === Layer 0: 标准 65% ANSI 键盘布局 ===
  // 行映射基于 Jeet65 的矩阵定义 (6 rows x 16 cols)
  const layer0: Record<number, Record<number, number>> = {
    0: { 0: 0x29 }, // Esc (编码器行)
    // 数字行: Esc 1 2 3 4 5 6 7 8 9 0 - = Bksp Del PgUp
    1: {
      1: 0x1E, 2: 0x1F, 3: 0x20, 4: 0x21, 5: 0x22,
      6: 0x23, 7: 0x24, 8: 0x25, 9: 0x26, 10: 0x27,
      11: 0x2D, 12: 0x2E, 13: 0x2A, 14: 0x4C, 15: 0x4B
    },
    // Tab Q W E R T Y U I O P [ ] \ PgDn Home
    2: {
      0: 0x2B,
      1: 0x14, 2: 0x1A, 3: 0x08, 4: 0x15, 5: 0x17,
      6: 0x1C, 7: 0x18, 8: 0x0C, 9: 0x12, 10: 0x13,
      11: 0x2F, 12: 0x30, 13: 0x31, 14: 0x4E, 15: 0x4A
    },
    // Caps A S D F G H J K L ; ' Enter
    3: {
      0: 0x39,
      1: 0x04, 2: 0x16, 3: 0x07, 4: 0x09, 5: 0x0A,
      6: 0x0B, 7: 0x0D, 8: 0x0E, 9: 0x0F, 10: 0x33,
      11: 0x34, 13: 0x28
    },
    // LShift Z X C V B N M , . / RShift Up
    4: {
      0: 0xE1,
      2: 0x1D, 3: 0x1B, 4: 0x06, 5: 0x19, 6: 0x05,
      7: 0x11, 8: 0x10, 9: 0x36, 10: 0x37, 11: 0x38,
      13: 0xE5, 14: 0x52
    },
    // LCtrl LWin LAlt Space RAlt RWin MO(1) Left Down Right
    5: {
      0: 0xE0, 1: 0xE3, 2: 0xE2,
      5: 0x2C,
      9: 0xE6, 10: 0xE7,
      12: 0x5221, 13: 0x50, 14: 0x51, 15: 0x4F  // MO(1) Left Down Right
    }
  };

  // === Layer 1: FN层 (按 Jeet65 官方说明书) ===
  // FN+1~= → F1-F12, FN+T → 背光开关, FN+\ → 颜色切换
  // FN+Enter → 灯效切换, FN+RShift → 侧灯切换
  // FN+S → Mac模式, FN+A → Win模式
  // FN+↑↓ → 亮度调节, FN+←→ → 速度调节
  // FN+Bksp → 长按复位
  const layer1: Record<number, Record<number, number>> = {
    0: {},
    // FN+1=F1(亮度减) FN+2=F2(亮度加) ... FN+0=F10(静音) FN+-=F11(音量减) FN+==F12(音量加)
    1: {
      1: 0x3A, 2: 0x3B, 3: 0x3C, 4: 0x3D, 5: 0x3E,     // F1-F5
      6: 0x3F, 7: 0x40, 8: 0x41, 9: 0x42, 10: 0x43,     // F6-F10
      11: 0x44, 12: 0x45,                                 // F11, F12
      13: CK(8),                                           // FN+Bksp → CHAG_K (复位)
    },
    // FN+T → LG_TOG(背光开关), FN+\ → 颜色切换(LG_HUI)
    2: {
      5: CK(9),                                            // FN+T → LG_TOG(背光开关)
      13: CK(12),                                          // FN+\ → LG_HUI(颜色切换)
    },
    // FN+S → Mac模式, FN+A → Win模式, FN+Enter → LG_MOD(灯效切换)
    3: {
      1: CK(4),                                            // FN+A → USB模式 (Win模式)
      2: CK(4),                                            // FN+S → Mac模式 (实际对应切换)
      13: CK(10),                                          // FN+Enter → LG_MOD(灯效模式切换)
    },
    // FN+RShift → SI_MOD(侧灯切换), FN+/ → LOGO灯效
    4: {
      11: CK(20),                                          // FN+/ → SI_TOG(LOGO灯效)
      13: CK(21),                                          // FN+RShift → SI_MOD(侧灯模式)
      14: CK(16),                                          // FN+Up → LG_VAI(亮度+)
    },
    // FN+Left → 速度减, FN+Right → 速度加, FN+Down → 亮度减
    5: {
      13: CK(19),                                          // FN+Left → LG_SPD(速度减)
      14: CK(17),                                          // FN+Down → LG_VAD(亮度-)
      15: CK(18),                                          // FN+Right → LG_SPI(速度加)
    }
  };

  // === Layer 2: 蓝牙/无线管理层 ===
  const layer2: Record<number, Record<number, number>> = {
    0: {},
    1: {
      1: CK(1),   // BLE1
      2: CK(2),   // BLE2
      3: CK(3),   // BLE3
      4: CK(0),   // 2.4G
      5: CK(4),   // USB
    },
    2: {},
    3: {
      5: CK(5),   // BAT (电量查询)
    },
    4: {
      13: CK(6),  // WLO (无线锁定)
    },
    5: {}
  };

  // 生成各层 keymap
  const layerMaps = [layer0, layer1, layer2];

  for (let layer = 0; layer < layers; layer++) {
    const layerData: number[][] = [];
    const mapping = layerMaps[layer]; // layer >= 3 时为 undefined
    for (let r = 0; r < rows; r++) {
      const rowData: number[] = [];
      for (let c = 0; c < cols; c++) {
        if (mapping) {
          rowData.push(mapping[r]?.[c] ?? (layer === 0 ? 0 : 0x0001));
        } else {
          rowData.push(0x0001); // KC_TRNS
        }
      }
      layerData.push(rowData);
    }
    mockKeymap.push(layerData);
  }
}

export function disableMockMode(): void {
  mockMode = false;
}

export function isMockMode(): boolean {
  return mockMode;
}

export function getMockKeymap(): number[][][] {
  return mockKeymap;
}

export function setMockKeycode(layer: number, row: number, col: number, keycode: number): void {
  if (mockKeymap[layer]?.[row]) {
    mockKeymap[layer][row][col] = keycode;
  }
}

// --- 设备数据全量导出 ---

export interface DeviceDump {
  timestamp: string;
  protocolVersion: number;
  firmwareVersion: number;
  firmwareVersionHex: string;
  layerCount: number;
  matrixRows: number;
  matrixCols: number;
  keymap: {
    layer: number;
    keys: { row: number; col: number; keycode: number; keycodeHex: string }[];
  }[];
  customValues: {
    name: string;
    channel: number;
    id: number;
    rawBytes: number[];
  }[];
  rawKeymapBuffer?: number[];
}

/**
 * 从设备读取全部数据并返回结构化对象
 */
export async function dumpDeviceData(
  definition: KeyboardDefinition,
  onProgress?: (msg: string) => void,
): Promise<DeviceDump> {
  const log = (msg: string) => {
    console.log(`[DeviceDump] ${msg}`);
    onProgress?.(msg);
  };

  log('📡 读取协议版本...');
  const protocolVersion = await getProtocolVersion();
  log(`协议版本: ${protocolVersion}`);

  log('📡 读取固件版本...');
  const firmwareVersion = await getFirmwareVersion();
  log(`固件版本: 0x${firmwareVersion.toString(16)}`);

  log('📡 读取层数...');
  const layerCount = await getLayerCount();
  log(`层数: ${layerCount}`);

  const { rows, cols } = definition.matrix;

  // 读取全部 keymap
  log(`📡 读取完整 keymap (${layerCount}层 × ${rows}行 × ${cols}列)...`);
  const keymap: DeviceDump['keymap'] = [];

  for (let layer = 0; layer < layerCount; layer++) {
    log(`  Layer ${layer}...`);
    const keys: { row: number; col: number; keycode: number; keycodeHex: string }[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        try {
          const kc = await getKeycode(layer, row, col);
          keys.push({
            row, col,
            keycode: kc,
            keycodeHex: `0x${kc.toString(16).toUpperCase().padStart(4, '0')}`,
          });
        } catch {
          keys.push({ row, col, keycode: -1, keycodeHex: 'ERROR' });
        }
      }
    }
    keymap.push({ layer, keys });
  }

  // 尝试批量读取 keymap buffer (用于原始分析)
  let rawKeymapBuffer: number[] | undefined;
  try {
    log('📡 读取原始 keymap buffer...');
    const totalBytes = layerCount * rows * cols * 2;
    rawKeymapBuffer = [];
    const chunkSize = 28; // VIA_REPORT_SIZE(32) - 4 bytes header
    for (let offset = 0; offset < totalBytes; offset += chunkSize) {
      const size = Math.min(chunkSize, totalBytes - offset);
      const response = await sendCommand([
        ViaCommand.DynamicKeymapGetBuffer,
        (offset >> 8) & 0xFF,
        offset & 0xFF,
        size,
      ]);
      for (let i = 0; i < size; i++) {
        rawKeymapBuffer.push(response[4 + i]);
      }
    }
    log(`原始 buffer 读取完成: ${rawKeymapBuffer.length} bytes`);
  } catch (err) {
    log('⚠️ 原始 buffer 读取失败（可能固件不支持）');
    rawKeymapBuffer = undefined;
  }

  // 读取所有灯效自定义值
  log('📡 读取灯效自定义值...');
  const customValues: DeviceDump['customValues'] = [];

  if (definition.menus) {
    for (const menu of definition.menus) {
      for (const section of menu.content) {
        for (const control of section.content) {
          const [nameId, channel, id] = control.content;
          try {
            const response = await getCustomValue(channel, id);
            customValues.push({
              name: nameId,
              channel,
              id,
              rawBytes: Array.from(response),
            });
            log(`  ${nameId}: [${response.join(', ')}]`);
          } catch {
            log(`  ${nameId}: 读取失败`);
            customValues.push({ name: nameId, channel, id, rawBytes: [] });
          }
        }
      }
    }
  }

  log('✅ 数据读取完成！');

  return {
    timestamp: new Date().toISOString(),
    protocolVersion,
    firmwareVersion,
    firmwareVersionHex: `0x${firmwareVersion.toString(16).toUpperCase()}`,
    layerCount,
    matrixRows: rows,
    matrixCols: cols,
    keymap,
    customValues,
    rawKeymapBuffer,
  };
}

/**
 * Dump 数据并下载为 JSON 文件
 */
export async function exportDeviceData(
  definition: KeyboardDefinition,
  onProgress?: (msg: string) => void,
): Promise<void> {
  const dump = await dumpDeviceData(definition, onProgress);

  const blob = new Blob(
    [JSON.stringify(dump, null, 2)],
    { type: 'application/json' },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${definition.name}_dump_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

