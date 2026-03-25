// KLE (Keyboard Layout Editor) 格式解析器
// 将 VIA 定义中的 keymap 布局解析为可渲染的按键列表

import type { KLERow, KLEKeyProperties, ParsedKey } from '../types/keyboard';

export function parseKLELayout(rows: KLERow[]): ParsedKey[] {
  const keys: ParsedKey[] = [];
  let currentY = 0;
  let currentColor = '#cccccc';

  for (const row of rows) {
    let currentX = 0;
    let props: Partial<KLEKeyProperties> = {};

    for (const item of row) {
      if (typeof item === 'string') {
        // 这是一个按键标签，格式如 "0,0" 或 "1,1" 或 "1,15\n\n\n0,0" 或含 "e0" 编码器
        const width = props.w ?? 1;
        const height = props.h ?? 1;
        const xOffset = props.x ?? 0;
        const yOffset = props.y ?? 0;

        currentX += xOffset;
        currentY += yOffset;

        // 解析矩阵位置和布局选项
        const parsed = parseKeyLabel(item);

        const key: ParsedKey = {
          id: `key-${keys.length}`,
          row: parsed.row,
          col: parsed.col,
          x: currentX,
          y: currentY,
          width,
          height,
          color: currentColor,
          label: '',
          matrixPos: `${parsed.row},${parsed.col}`,
          isEncoder: parsed.isEncoder,
          encoderIndex: parsed.encoderIndex,
          optionIndex: parsed.optionIndex,
          optionChoice: parsed.optionChoice,
        };

        keys.push(key);
        currentX += width;
        // 重置单次属性（保留颜色）
        props = {};
      } else {
        // 这是属性对象
        props = { ...item };
        if (item.c) {
          currentColor = item.c;
        }
      }
    }

    currentY += 1;
  }

  return keys;
}

interface ParsedKeyLabel {
  row: number;
  col: number;
  isEncoder: boolean;
  encoderIndex?: number;
  optionIndex?: number;
  optionChoice?: number;
}

function parseKeyLabel(label: string): ParsedKeyLabel {
  // VIA 键位标签格式:
  // 简单: "0,0" → row=0, col=0
  // 带布局选项: "1,15\n\n\n0,0" → row=1, col=15, optionIndex=0, optionChoice=0
  // 带布局选项: "0,15\n\n\n0,1\n\n\n\n\n\n e0" → row=0, col=15, optionIndex=0, optionChoice=1, encoder=0
  
  const parts = label.split('\n');
  const mainPart = parts[0].trim();
  
  // 解析主矩阵位置
  const mainMatch = mainPart.match(/^(\d+),(\d+)$/);
  let row = 0, col = 0;
  if (mainMatch) {
    row = parseInt(mainMatch[1], 10);
    col = parseInt(mainMatch[2], 10);
  }

  // 检查编码器标记
  let isEncoder = false;
  let encoderIndex: number | undefined;
  const fullLabel = label.toLowerCase();
  const encoderMatch = fullLabel.match(/e(\d+)/);
  if (encoderMatch) {
    isEncoder = true;
    encoderIndex = parseInt(encoderMatch[1], 10);
  }

  // 检查布局选项（在第4和第5个 \n 分隔的部分）
  let optionIndex: number | undefined;
  let optionChoice: number | undefined;
  if (parts.length >= 4) {
    const optPart = parts[3].trim();
    const optMatch = optPart.match(/^(\d+),(\d+)$/);
    if (optMatch) {
      optionIndex = parseInt(optMatch[1], 10);
      optionChoice = parseInt(optMatch[2], 10);
    }
  }

  return { row, col, isEncoder, encoderIndex, optionIndex, optionChoice };
}

// 计算键盘布局的边界框
export function getLayoutBounds(keys: ParsedKey[]): {
  minX: number; minY: number; maxX: number; maxY: number;
  totalWidth: number; totalHeight: number;
} {
  if (keys.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, totalWidth: 0, totalHeight: 0 };
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const key of keys) {
    minX = Math.min(minX, key.x);
    minY = Math.min(minY, key.y);
    maxX = Math.max(maxX, key.x + key.width);
    maxY = Math.max(maxY, key.y + key.height);
  }
  return {
    minX, minY, maxX, maxY,
    totalWidth: maxX - minX,
    totalHeight: maxY - minY,
  };
}
