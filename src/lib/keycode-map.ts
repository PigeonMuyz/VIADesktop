// QMK Keycode 映射表
// 参考: https://docs.qmk.fm/#/keycodes

export interface KeycodeInfo {
  code: number;
  name: string;
  label: string;
  shortLabel?: string;
  category: KeycodeCategory;
}

export type KeycodeCategory =
  | 'basic'
  | 'modifier'
  | 'function'
  | 'media'
  | 'layer'
  | 'special'
  | 'mouse'
  | 'custom';

// 基础 keycode 范围
const KC_NO = 0x0000;
const KC_TRNS = 0x0001;

// 基本键定义
const BASIC_KEYCODES: KeycodeInfo[] = [
  { code: KC_NO, name: 'KC_NO', label: '', shortLabel: '∅', category: 'basic' },
  { code: KC_TRNS, name: 'KC_TRNS', label: '▽', shortLabel: '▽', category: 'basic' },
  // 字母
  { code: 0x04, name: 'KC_A', label: 'A', category: 'basic' },
  { code: 0x05, name: 'KC_B', label: 'B', category: 'basic' },
  { code: 0x06, name: 'KC_C', label: 'C', category: 'basic' },
  { code: 0x07, name: 'KC_D', label: 'D', category: 'basic' },
  { code: 0x08, name: 'KC_E', label: 'E', category: 'basic' },
  { code: 0x09, name: 'KC_F', label: 'F', category: 'basic' },
  { code: 0x0A, name: 'KC_G', label: 'G', category: 'basic' },
  { code: 0x0B, name: 'KC_H', label: 'H', category: 'basic' },
  { code: 0x0C, name: 'KC_I', label: 'I', category: 'basic' },
  { code: 0x0D, name: 'KC_J', label: 'J', category: 'basic' },
  { code: 0x0E, name: 'KC_K', label: 'K', category: 'basic' },
  { code: 0x0F, name: 'KC_L', label: 'L', category: 'basic' },
  { code: 0x10, name: 'KC_M', label: 'M', category: 'basic' },
  { code: 0x11, name: 'KC_N', label: 'N', category: 'basic' },
  { code: 0x12, name: 'KC_O', label: 'O', category: 'basic' },
  { code: 0x13, name: 'KC_P', label: 'P', category: 'basic' },
  { code: 0x14, name: 'KC_Q', label: 'Q', category: 'basic' },
  { code: 0x15, name: 'KC_R', label: 'R', category: 'basic' },
  { code: 0x16, name: 'KC_S', label: 'S', category: 'basic' },
  { code: 0x17, name: 'KC_T', label: 'T', category: 'basic' },
  { code: 0x18, name: 'KC_U', label: 'U', category: 'basic' },
  { code: 0x19, name: 'KC_V', label: 'V', category: 'basic' },
  { code: 0x1A, name: 'KC_W', label: 'W', category: 'basic' },
  { code: 0x1B, name: 'KC_X', label: 'X', category: 'basic' },
  { code: 0x1C, name: 'KC_Y', label: 'Y', category: 'basic' },
  { code: 0x1D, name: 'KC_Z', label: 'Z', category: 'basic' },
  // 数字
  { code: 0x1E, name: 'KC_1', label: '1', category: 'basic' },
  { code: 0x1F, name: 'KC_2', label: '2', category: 'basic' },
  { code: 0x20, name: 'KC_3', label: '3', category: 'basic' },
  { code: 0x21, name: 'KC_4', label: '4', category: 'basic' },
  { code: 0x22, name: 'KC_5', label: '5', category: 'basic' },
  { code: 0x23, name: 'KC_6', label: '6', category: 'basic' },
  { code: 0x24, name: 'KC_7', label: '7', category: 'basic' },
  { code: 0x25, name: 'KC_8', label: '8', category: 'basic' },
  { code: 0x26, name: 'KC_9', label: '9', category: 'basic' },
  { code: 0x27, name: 'KC_0', label: '0', category: 'basic' },
  // 特殊符号
  { code: 0x28, name: 'KC_ENT', label: 'Enter', category: 'basic' },
  { code: 0x29, name: 'KC_ESC', label: 'Esc', category: 'basic' },
  { code: 0x2A, name: 'KC_BSPC', label: 'Bksp', category: 'basic' },
  { code: 0x2B, name: 'KC_TAB', label: 'Tab', category: 'basic' },
  { code: 0x2C, name: 'KC_SPC', label: 'Space', category: 'basic' },
  { code: 0x2D, name: 'KC_MINS', label: '-', category: 'basic' },
  { code: 0x2E, name: 'KC_EQL', label: '=', category: 'basic' },
  { code: 0x2F, name: 'KC_LBRC', label: '[', category: 'basic' },
  { code: 0x30, name: 'KC_RBRC', label: ']', category: 'basic' },
  { code: 0x31, name: 'KC_BSLS', label: '\\', category: 'basic' },
  { code: 0x33, name: 'KC_SCLN', label: ';', category: 'basic' },
  { code: 0x34, name: 'KC_QUOT', label: "'", category: 'basic' },
  { code: 0x35, name: 'KC_GRV', label: '`', category: 'basic' },
  { code: 0x36, name: 'KC_COMM', label: ',', category: 'basic' },
  { code: 0x37, name: 'KC_DOT', label: '.', category: 'basic' },
  { code: 0x38, name: 'KC_SLSH', label: '/', category: 'basic' },
  { code: 0x39, name: 'KC_CAPS', label: 'Caps Lock', category: 'basic' },
  // 方向键
  { code: 0x4F, name: 'KC_RGHT', label: '→', category: 'basic' },
  { code: 0x50, name: 'KC_LEFT', label: '←', category: 'basic' },
  { code: 0x51, name: 'KC_DOWN', label: '↓', category: 'basic' },
  { code: 0x52, name: 'KC_UP', label: '↑', category: 'basic' },
  // 编辑键
  { code: 0x46, name: 'KC_PSCR', label: 'PrtSc', category: 'basic' },
  { code: 0x47, name: 'KC_SCRL', label: 'ScrLk', category: 'basic' },
  { code: 0x48, name: 'KC_PAUS', label: 'Pause', category: 'basic' },
  { code: 0x49, name: 'KC_INS', label: 'Ins', category: 'basic' },
  { code: 0x4A, name: 'KC_HOME', label: 'Home', category: 'basic' },
  { code: 0x4B, name: 'KC_PGUP', label: 'PgUp', category: 'basic' },
  { code: 0x4C, name: 'KC_DEL', label: 'Del', category: 'basic' },
  { code: 0x4D, name: 'KC_END', label: 'End', category: 'basic' },
  { code: 0x4E, name: 'KC_PGDN', label: 'PgDn', category: 'basic' },
];

// 功能键 (F1-F12: 0x3A-0x45, F13-F24: 0x68-0x73)
const FUNCTION_KEYCODES: KeycodeInfo[] = [
  ...Array.from({ length: 12 }, (_, i) => ({
    code: 0x3A + i,
    name: `KC_F${i + 1}`,
    label: `F${i + 1}`,
    category: 'function' as const,
  })),
  ...Array.from({ length: 12 }, (_, i) => ({
    code: 0x68 + i,
    name: `KC_F${i + 13}`,
    label: `F${i + 13}`,
    category: 'function' as const,
  })),
];

// 修饰键
const MODIFIER_KEYCODES: KeycodeInfo[] = [
  { code: 0xE0, name: 'KC_LCTL', label: 'LCtrl', category: 'modifier' },
  { code: 0xE1, name: 'KC_LSFT', label: 'LShift', category: 'modifier' },
  { code: 0xE2, name: 'KC_LALT', label: 'LAlt', category: 'modifier' },
  { code: 0xE3, name: 'KC_LGUI', label: 'LWin', category: 'modifier' },
  { code: 0xE4, name: 'KC_RCTL', label: 'RCtrl', category: 'modifier' },
  { code: 0xE5, name: 'KC_RSFT', label: 'RShift', category: 'modifier' },
  { code: 0xE6, name: 'KC_RALT', label: 'RAlt', category: 'modifier' },
  { code: 0xE7, name: 'KC_RGUI', label: 'RWin', category: 'modifier' },
];

// 媒体键
const MEDIA_KEYCODES: KeycodeInfo[] = [
  { code: 0x00A5, name: 'KC_VOLU', label: 'Vol+', shortLabel: '🔊', category: 'media' },
  { code: 0x00A6, name: 'KC_VOLD', label: 'Vol-', shortLabel: '🔉', category: 'media' },
  { code: 0x00A7, name: 'KC_MUTE', label: 'Mute', shortLabel: '🔇', category: 'media' },
  { code: 0x00A8, name: 'KC_MPLY', label: 'Play', shortLabel: '⏯', category: 'media' },
  { code: 0x00A9, name: 'KC_MSTP', label: 'Stop', shortLabel: '⏹', category: 'media' },
  { code: 0x00AA, name: 'KC_MPRV', label: 'Prev', shortLabel: '⏮', category: 'media' },
  { code: 0x00AB, name: 'KC_MNXT', label: 'Next', shortLabel: '⏭', category: 'media' },
];

// 层控制键
const LAYER_KEYCODES: KeycodeInfo[] = [];
for (let i = 0; i < 16; i++) {
  LAYER_KEYCODES.push(
    { code: 0x5100 + i, name: `MO(${i})`, label: `MO(${i})`, shortLabel: `MO${i}`, category: 'layer' },
    { code: 0x5200 + i, name: `TG(${i})`, label: `TG(${i})`, shortLabel: `TG${i}`, category: 'layer' },
    { code: 0x5300 + i, name: `TO(${i})`, label: `TO(${i})`, shortLabel: `TO${i}`, category: 'layer' },
    { code: 0x5400 + i, name: `TT(${i})`, label: `TT(${i})`, shortLabel: `TT${i}`, category: 'layer' },
    { code: 0x5800 + i, name: `OSL(${i})`, label: `OSL(${i})`, shortLabel: `OSL${i}`, category: 'layer' },
  );
}

// QMK 特殊键
const SPECIAL_KEYCODES: KeycodeInfo[] = [
  { code: 0x5C00, name: 'QK_BOOT', label: 'Reset', shortLabel: 'RST', category: 'special' },
  { code: 0x5C01, name: 'QK_RBT', label: 'Reboot', shortLabel: 'RBT', category: 'special' },
  { code: 0x5C10, name: 'DB_TOGG', label: 'Debug', shortLabel: 'DBG', category: 'special' },
  { code: 0x5C11, name: 'EE_CLR', label: 'Clear EEPROM', shortLabel: 'CLR', category: 'special' },
  // RGB
  { code: 0x5CC0, name: 'RGB_TOG', label: 'RGB Toggle', shortLabel: 'RGB', category: 'special' },
  { code: 0x5CC1, name: 'RGB_MOD', label: 'RGB Mode+', shortLabel: 'R M+', category: 'special' },
  { code: 0x5CC2, name: 'RGB_RMOD', label: 'RGB Mode-', shortLabel: 'R M-', category: 'special' },
  { code: 0x5CC3, name: 'RGB_HUI', label: 'RGB Hue+', shortLabel: 'R H+', category: 'special' },
  { code: 0x5CC4, name: 'RGB_HUD', label: 'RGB Hue-', shortLabel: 'R H-', category: 'special' },
  { code: 0x5CC5, name: 'RGB_SAI', label: 'RGB Sat+', shortLabel: 'R S+', category: 'special' },
  { code: 0x5CC6, name: 'RGB_SAD', label: 'RGB Sat-', shortLabel: 'R S-', category: 'special' },
  { code: 0x5CC7, name: 'RGB_VAI', label: 'RGB Val+', shortLabel: 'R V+', category: 'special' },
  { code: 0x5CC8, name: 'RGB_VAD', label: 'RGB Val-', shortLabel: 'R V-', category: 'special' },
  { code: 0x5CC9, name: 'RGB_SPI', label: 'RGB Speed+', shortLabel: 'R SP+', category: 'special' },
  { code: 0x5CCA, name: 'RGB_SPD', label: 'RGB Speed-', shortLabel: 'R SP-', category: 'special' },
];

// 所有 keycode 合并
export const ALL_KEYCODES: KeycodeInfo[] = [
  ...BASIC_KEYCODES,
  ...FUNCTION_KEYCODES,
  ...MODIFIER_KEYCODES,
  ...MEDIA_KEYCODES,
  ...LAYER_KEYCODES,
  ...SPECIAL_KEYCODES,
];

// 按 code 索引
const keycodeByCode = new Map<number, KeycodeInfo>();
ALL_KEYCODES.forEach(kc => keycodeByCode.set(kc.code, kc));

// 按名称索引
const keycodeByName = new Map<string, KeycodeInfo>();
ALL_KEYCODES.forEach(kc => keycodeByName.set(kc.name, kc));

export function getKeycodeInfo(code: number): KeycodeInfo | undefined {
  return keycodeByCode.get(code);
}

export function getKeycodeByName(name: string): KeycodeInfo | undefined {
  return keycodeByName.get(name);
}

export function getKeycodeLabel(code: number): string {
  const info = keycodeByCode.get(code);
  if (info) return info.label;
  // 处理组合键 (modifier + keycode)
  if (code >= 0x0100 && code < 0x2000) {
    const mod = (code >> 8) & 0x1F;
    const base = code & 0xFF;
    const baseInfo = keycodeByCode.get(base);
    const modNames: string[] = [];
    if (mod & 0x01) modNames.push('⌃');
    if (mod & 0x02) modNames.push('⇧');
    if (mod & 0x04) modNames.push('⌥');
    if (mod & 0x08) modNames.push('⌘');
    return `${modNames.join('')}+${baseInfo?.label || `0x${base.toString(16)}`}`;
  }
  // LT(layer, kc) 的范围
  if (code >= 0x4000 && code < 0x5000) {
    const layer = (code >> 8) & 0x0F;
    const kc = code & 0xFF;
    const kcInfo = keycodeByCode.get(kc);
    return `LT${layer}(${kcInfo?.label || '?'})`;
  }
  if (code === 0) return '';
  return `0x${code.toString(16).toUpperCase()}`;
}

export function getKeycodesByCategory(category: KeycodeCategory): KeycodeInfo[] {
  return ALL_KEYCODES.filter(kc => kc.category === category);
}

// 用于自定义 keycode（从键盘定义中获取）
export const CUSTOM_KEYCODE_BASE = 0x7E40;

export function getCustomKeycodeValue(index: number): number {
  return CUSTOM_KEYCODE_BASE + index;
}

// 从键盘定义注册自定义 keycode（调用后会生效于 getKeycodeLabel 等函数）
export function registerCustomKeycodes(
  customKeycodes: Array<{ name: string; title: string; shortName: string }> | undefined
): void {
  if (!customKeycodes) return;
  customKeycodes.forEach((kc, i) => {
    const code = CUSTOM_KEYCODE_BASE + i;
    // 只有不存在时才注册
    if (!keycodeByCode.has(code)) {
      const info: KeycodeInfo = {
        code,
        name: kc.shortName || kc.name,
        label: kc.name,
        shortLabel: kc.shortName,
        category: 'custom',
      };
      ALL_KEYCODES.push(info);
      keycodeByCode.set(code, info);
      keycodeByName.set(info.name, info);
    }
  });
}
