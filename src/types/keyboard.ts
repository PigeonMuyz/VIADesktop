// VIA 键盘定义格式类型

export interface KeyboardDefinition {
  name: string;
  vendorId: string;
  productId: string;
  keycodes?: string[];
  menus?: Menu[];
  customKeycodes?: CustomKeycode[];
  matrix: { rows: number; cols: number };
  layouts: {
    labels?: string[];
    keymap: KLERow[];
  };
}

export interface Menu {
  label: string;
  content: MenuSection[];
}

export interface MenuSection {
  label: string;
  content: MenuControl[];
}

export interface MenuControl {
  showIf?: string;
  label: string;
  type: 'range' | 'dropdown' | 'color' | 'toggle';
  options?: (number | [string, number])[] | number[];
  content: [string, number, number];
}

export interface CustomKeycode {
  name: string;
  title: string;
  shortName: string;
}

// KLE (Keyboard Layout Editor) 格式
export type KLERow = (KLEKeyProperties | string)[];

export interface KLEKeyProperties {
  c?: string;   // 颜色
  w?: number;   // 宽度（单位 u）
  h?: number;   // 高度
  x?: number;   // x 偏移
  y?: number;   // y 偏移
  r?: number;   // 旋转角度
  rx?: number;  // 旋转中心x
  ry?: number;  // 旋转中心y
  fa?: number[]; // 字体大小
}

// 解析后的按键
export interface ParsedKey {
  id: string;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  label: string;         // 当前绑定的 keycode 名称
  matrixPos: string;     // "row,col"
  isEncoder?: boolean;
  encoderIndex?: number;
  optionIndex?: number;  // 布局选项索引
  optionChoice?: number; // 布局选项值
}

// 设备信息
export interface DeviceInfo {
  id: string;
  vendorId: number;
  productId: number;
  productName: string;
  manufacturer?: string;
  connected: boolean;
}

// 键盘状态
export interface KeyboardState {
  device: DeviceInfo | null;
  definition: KeyboardDefinition | null;
  layers: number;
  currentLayer: number;
  keymap: number[][][];  // [layer][row][col] = keycode
  selectedKey: ParsedKey | null;
  isDirty: boolean;
}

// 预设匹配得分
export interface PresetMatch {
  definition: KeyboardDefinition;
  filename: string;
  score: number;
  matchReasons: string[];
}
