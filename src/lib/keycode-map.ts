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

// 媒体键 (按 QMK keycodes.h 标准)
const MEDIA_KEYCODES: KeycodeInfo[] = [
  { code: 0x00A8, name: 'KC_MUTE', label: 'Mute', shortLabel: '🔇', category: 'media' },
  { code: 0x00A9, name: 'KC_VOLU', label: 'Vol+', shortLabel: '🔊', category: 'media' },
  { code: 0x00AA, name: 'KC_VOLD', label: 'Vol-', shortLabel: '🔉', category: 'media' },
  { code: 0x00AB, name: 'KC_MNXT', label: 'Next', shortLabel: '⏭', category: 'media' },
  { code: 0x00AC, name: 'KC_MPRV', label: 'Prev', shortLabel: '⏮', category: 'media' },
  { code: 0x00AD, name: 'KC_MSTP', label: 'Stop', shortLabel: '⏹', category: 'media' },
  { code: 0x00AE, name: 'KC_MPLY', label: 'Play', shortLabel: '⏯', category: 'media' },
  { code: 0x00AF, name: 'KC_MSEL', label: 'Select', category: 'media' },
  { code: 0x00B0, name: 'KC_EJCT', label: 'Eject', shortLabel: '⏏', category: 'media' },
  { code: 0x00BD, name: 'KC_BRIU', label: 'Bri+', shortLabel: '🔆', category: 'media' },
  { code: 0x00BE, name: 'KC_BRID', label: 'Bri-', shortLabel: '🔅', category: 'media' },
];

// 层控制键 (按 QMK keycodes.h 标准范围)
const LAYER_KEYCODES: KeycodeInfo[] = [];
for (let i = 0; i < 16; i++) {
  LAYER_KEYCODES.push(
    { code: 0x5220 + i, name: `MO(${i})`, label: `MO(${i})`, shortLabel: `MO${i}`, category: 'layer' },
    { code: 0x5200 + i, name: `TO(${i})`, label: `TO(${i})`, shortLabel: `TO${i}`, category: 'layer' },
    { code: 0x5240 + i, name: `DF(${i})`, label: `DF(${i})`, shortLabel: `DF${i}`, category: 'layer' },
    { code: 0x5260 + i, name: `TG(${i})`, label: `TG(${i})`, shortLabel: `TG${i}`, category: 'layer' },
    { code: 0x52C0 + i, name: `TT(${i})`, label: `TT(${i})`, shortLabel: `TT${i}`, category: 'layer' },
    { code: 0x5280 + i, name: `OSL(${i})`, label: `OSL(${i})`, shortLabel: `OSL${i}`, category: 'layer' },
  );
}

// QMK 特殊键 (按 QMK keycodes.h 标准)
const SPECIAL_KEYCODES: KeycodeInfo[] = [
  // 系统
  { code: 0x7C00, name: 'QK_BOOT', label: 'Bootloader', shortLabel: 'Boot', category: 'special' },
  { code: 0x7C01, name: 'QK_RBT', label: 'Reboot', shortLabel: 'RBT', category: 'special' },
  { code: 0x7C02, name: 'DB_TOGG', label: 'Debug', shortLabel: 'DBG', category: 'special' },
  { code: 0x7C03, name: 'EE_CLR', label: 'Clear EEPROM', shortLabel: 'CLR', category: 'special' },
  // Grave Escape
  { code: 0x7C16, name: 'QK_GESC', label: 'Esc/~', shortLabel: 'Esc/~', category: 'special' },
  // RGB（QK_UNDERGLOW 范围 0x7820）
  { code: 0x7820, name: 'RGB_TOG', label: 'RGB Toggle', shortLabel: 'RGB', category: 'special' },
  { code: 0x7821, name: 'RGB_MOD', label: 'RGB Mode+', shortLabel: 'R M+', category: 'special' },
  { code: 0x7822, name: 'RGB_RMOD', label: 'RGB Mode-', shortLabel: 'R M-', category: 'special' },
  { code: 0x7823, name: 'RGB_HUI', label: 'Hue+', shortLabel: 'R H+', category: 'special' },
  { code: 0x7824, name: 'RGB_HUD', label: 'Hue-', shortLabel: 'R H-', category: 'special' },
  { code: 0x7825, name: 'RGB_SAI', label: 'Sat+', shortLabel: 'R S+', category: 'special' },
  { code: 0x7826, name: 'RGB_SAD', label: 'Sat-', shortLabel: 'R S-', category: 'special' },
  { code: 0x7827, name: 'RGB_VAI', label: 'Val+', shortLabel: 'R V+', category: 'special' },
  { code: 0x7828, name: 'RGB_VAD', label: 'Val-', shortLabel: 'R V-', category: 'special' },
  { code: 0x7829, name: 'RGB_SPI', label: 'Speed+', shortLabel: 'R SP+', category: 'special' },
  { code: 0x782A, name: 'RGB_SPD', label: 'Speed-', shortLabel: 'R SP-', category: 'special' },
  // RGB Matrix (0x7840)
  { code: 0x7842, name: 'RM_TOGG', label: 'RGB MTX Toggle', shortLabel: 'RM', category: 'special' },
  { code: 0x7843, name: 'RM_NEXT', label: 'RGB MTX Mode+', shortLabel: 'RM M+', category: 'special' },
  { code: 0x7844, name: 'RM_PREV', label: 'RGB MTX Mode-', shortLabel: 'RM M-', category: 'special' },
  { code: 0x7849, name: 'RM_VALU', label: 'RGB MTX Val+', shortLabel: 'RM V+', category: 'special' },
  { code: 0x784A, name: 'RM_VALD', label: 'RGB MTX Val-', shortLabel: 'RM V-', category: 'special' },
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
  // 1. 已注册的 keycode（基础键/自定义键等）
  const info = keycodeByCode.get(code);
  if (info) return info.label;

  if (code === 0) return '';

  // 2. QK_MODS: 修饰键 + 基础键组合 (0x0100-0x1FFF)
  if (code >= 0x0100 && code < 0x2000) {
    const mod = (code >> 8) & 0x1F;
    const base = code & 0xFF;
    const baseInfo = keycodeByCode.get(base);
    const modNames: string[] = [];
    if (mod & 0x01) modNames.push('Ctrl');
    if (mod & 0x02) modNames.push('Shift');
    if (mod & 0x04) modNames.push('Alt');
    if (mod & 0x08) modNames.push('GUI');
    // 右侧修饰键
    if (mod & 0x10) modNames[modNames.length - 1] = 'R' + modNames[modNames.length - 1];
    return `${modNames.join('+')}+${baseInfo?.label || '?'}`;
  }

  // 3. QK_MOD_TAP (0x2000-0x3FFF): 点击=按键, 按住=修饰
  if (code >= 0x2000 && code < 0x4000) {
    const mod = (code >> 8) & 0x1F;
    const kc = code & 0xFF;
    const kcInfo = keycodeByCode.get(kc);
    const modName = ['Ctrl', 'Shift', 'Alt', 'GUI']
      .filter((_, i) => mod & (1 << i)).join('+') || 'Mod';
    return `MT(${modName},${kcInfo?.label || '?'})`;
  }

  // 4. QK_LAYER_TAP (0x4000-0x4FFF): 点击=按键, 按住=激活层
  if (code >= 0x4000 && code < 0x5000) {
    const layer = (code >> 8) & 0x0F;
    const kc = code & 0xFF;
    const kcInfo = keycodeByCode.get(kc);
    return `LT${layer}(${kcInfo?.label || '?'})`;
  }

  // 5. QK_LAYER_MOD (0x5000-0x51FF): 按住=激活层+修饰
  if (code >= 0x5000 && code < 0x5200) {
    const layer = (code >> 5) & 0x0F;
    const mod = code & 0x1F;
    return `LM(${layer},${mod})`;
  }

  // 6. QK_TO (0x5200-0x521F): 直接切换到层
  if (code >= 0x5200 && code < 0x5220) {
    return `TO(${code & 0x1F})`;
  }

  // 7. QK_MOMENTARY (0x5220-0x523F): 按住激活层
  if (code >= 0x5220 && code < 0x5240) {
    return `MO(${code & 0x1F})`;
  }

  // 8. QK_DEF_LAYER (0x5240-0x525F): 设置默认层
  if (code >= 0x5240 && code < 0x5260) {
    return `DF(${code & 0x1F})`;
  }

  // 9. QK_TOGGLE_LAYER (0x5260-0x527F): 切换层
  if (code >= 0x5260 && code < 0x5280) {
    return `TG(${code & 0x1F})`;
  }

  // 10. QK_ONE_SHOT_LAYER (0x5280-0x529F): 单次层
  if (code >= 0x5280 && code < 0x52A0) {
    return `OSL(${code & 0x1F})`;
  }

  // 11. QK_ONE_SHOT_MOD (0x52A0-0x52BF): 单次修饰
  if (code >= 0x52A0 && code < 0x52C0) {
    return `OSM(${code & 0x1F})`;
  }

  // 12. QK_LAYER_TAP_TOGGLE (0x52C0-0x52DF): TT
  if (code >= 0x52C0 && code < 0x52E0) {
    return `TT(${code & 0x1F})`;
  }

  // 13. QK_PERSISTENT_DEF_LAYER (0x52E0-0x52FF)
  if (code >= 0x52E0 && code < 0x5300) {
    return `PDF(${code & 0x1F})`;
  }

  // 14. QK_SWAP_HANDS (0x5600-0x56FF)
  if (code >= 0x5600 && code < 0x5700) {
    return `SH(${code & 0xFF})`;
  }

  // 15. QK_TAP_DANCE (0x5700-0x57FF)
  if (code >= 0x5700 && code < 0x5800) {
    return `TD(${code & 0xFF})`;
  }

  // 16. QK_MAGIC (0x7000-0x70FF)
  if (code >= 0x7000 && code < 0x7100) {
    const magicLabels: Record<number, string> = {
      0x7013: 'NKRO',
      0x700B: 'GUI',
    };
    return magicLabels[code] || `Magic`;
  }

  // 17. QK_MACRO (0x7700-0x777F)
  if (code >= 0x7700 && code < 0x7780) {
    return `Macro${code - 0x7700}`;
  }

  // 18. QK_CONNECTION (0x7780-0x77BF): 连接模式切换
  if (code >= 0x7780 && code < 0x77C0) {
    const connLabels: Record<number, string> = {
      0x7780: 'Auto',
      0x7781: 'Out Next',
      0x7782: 'Out Prev',
      0x7784: 'USB',
      0x7785: '2.4G',
      0x7786: 'BT',
      0x7790: 'BT Next',
      0x7791: 'BT Prev',
      0x7792: 'BT Unpair',
      0x7793: 'BT1',
      0x7794: 'BT2',
      0x7795: 'BT3',
      0x7796: 'BT4',
      0x7797: 'BT5',
    };
    return connLabels[code] || `Conn`;
  }

  // 19. QK_LIGHTING (0x7800-0x78FF): RGB/背光控制
  if (code >= 0x7800 && code < 0x7900) {
    const lightLabels: Record<number, string> = {
      0x7800: 'BL On', 0x7801: 'BL Off', 0x7802: 'BL Tog',
      0x7803: 'BL-', 0x7804: 'BL+', 0x7805: 'BL Step',
      0x7820: 'RGB Tog', 0x7821: 'RGB M+', 0x7822: 'RGB M-',
      0x7823: 'RGB H+', 0x7824: 'RGB H-',
      0x7825: 'RGB S+', 0x7826: 'RGB S-',
      0x7827: 'RGB V+', 0x7828: 'RGB V-',
      0x7829: 'RGB SP+', 0x782A: 'RGB SP-',
      0x7840: 'RM On', 0x7841: 'RM Off', 0x7842: 'RM Tog',
      0x7843: 'RM M+', 0x7844: 'RM M-',
      0x7845: 'RM H+', 0x7846: 'RM H-',
      0x7847: 'RM S+', 0x7848: 'RM S-',
      0x7849: 'RM V+', 0x784A: 'RM V-',
      0x784B: 'RM SP+', 0x784C: 'RM SP-',
    };
    return lightLabels[code] || `Light`;
  }

  // 20. QK_QUANTUM (0x7C00-0x7DFF): 系统控制键
  if (code >= 0x7C00 && code < 0x7E00) {
    const qLabels: Record<number, string> = {
      0x7C00: 'Boot', 0x7C01: 'Reboot', 0x7C02: 'Debug',
      0x7C03: 'EE_CLR', 0x7C04: 'Make',
      0x7C16: 'Esc/~',  // QK_GRAVE_ESCAPE
      0x7C30: 'UC Next', 0x7C31: 'UC Prev',
      0x7C32: 'UC Mac', 0x7C33: 'UC Linux',
      0x7C34: 'UC Win', 0x7C35: 'UC BSD',
      0x7C36: 'UC WC',  // QK_UNICODE_MODE_WINCOMPOSE
      0x7C37: 'UC Emacs',
      0x7C53: 'DM Rec1', 0x7C54: 'DM Rec2', 0x7C55: 'DM Stop',
      0x7C56: 'DM Play1', 0x7C57: 'DM Play2',
      0x7C58: 'Leader', 0x7C59: 'Lock',
      0x7C73: 'CW Tog',  // Caps Word
      0x7C77: 'TL Lower', 0x7C78: 'TL Upper',
      0x7C79: 'Repeat', 0x7C7A: 'Alt Rep',
      0x7C7B: 'LY Lock',
    };
    return qLabels[code] || `QK(${(code - 0x7C00).toString(16)})`;
  }

  // 21. QK_KB (0x7E00-0x7E3F): 键盘特定键
  if (code >= 0x7E00 && code < 0x7E40) {
    return `KB${code - 0x7E00}`;
  }

  // 22. QK_USER (0x7E40-0x7FFF): 用户自定义键
  if (code >= 0x7E40 && code < 0x8000) {
    return `User${code - 0x7E40}`;
  }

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
