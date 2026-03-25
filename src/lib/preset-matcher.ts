// 近似键盘预设匹配器
// 当用户连接的键盘没有精确匹配的定义时，通过多维度特征匹配推荐最相似的预设

import type { KeyboardDefinition, PresetMatch } from '../types/keyboard';
import { parseKLELayout, getLayoutBounds } from './kle-parser';

// 已加载的预设库
let presetLibrary: { definition: KeyboardDefinition; filename: string }[] = [];

export function setPresetLibrary(presets: { definition: KeyboardDefinition; filename: string }[]) {
  presetLibrary = presets;
}

export function getPresetLibrary() {
  return presetLibrary;
}

// 主匹配函数：根据设备信息查找最佳匹配
export function findBestPresetMatch(
  vendorId: number,
  productId: number,
  productName?: string
): PresetMatch[] {
  const results: PresetMatch[] = [];

  for (const preset of presetLibrary) {
    const { definition, filename } = preset;
    let score = 0;
    const matchReasons: string[] = [];

    // 1. 精确 VID/PID 匹配 → 最高优先级
    const defVid = parseInt(definition.vendorId, 16);
    const defPid = parseInt(definition.productId, 16);

    if (defVid === vendorId && defPid === productId) {
      score += 100;
      matchReasons.push('VID/PID 完全匹配');
    } else if (defVid === vendorId) {
      score += 30;
      matchReasons.push('供应商 ID 匹配（同厂商）');
    }

    // 2. 名称相似度
    if (productName && definition.name) {
      const nameSim = calculateNameSimilarity(productName, definition.name);
      if (nameSim > 0.3) {
        score += nameSim * 40;
        matchReasons.push(`名称相似度 ${Math.round(nameSim * 100)}%`);
      }
    }

    // 3. 矩阵尺寸匹配（用于推断键盘尺寸类别）
    // 不需要设备的矩阵信息，这里用定义的矩阵推算键盘类别

    if (score > 0) {
      results.push({ definition, filename, score, matchReasons });
    }
  }

  // 按得分降序排列
  results.sort((a, b) => b.score - a.score);

  return results;
}

// 在预设库内部查找与给定定义相似的键盘
export function findSimilarPresets(
  targetDef: KeyboardDefinition,
  maxResults = 5
): PresetMatch[] {
  const targetKeys = parseKLELayout(targetDef.layouts.keymap);
  const targetBounds = getLayoutBounds(targetKeys);
  const targetKeyCount = targetKeys.filter(k => !k.isEncoder).length;
  const targetCategory = classifyKeyboard(targetDef.matrix, targetKeyCount);

  const results: PresetMatch[] = [];

  for (const preset of presetLibrary) {
    const { definition, filename } = preset;
    if (definition.name === targetDef.name) continue; // 跳过自己

    let score = 0;
    const matchReasons: string[] = [];

    // 1. 键盘尺寸类别匹配
    const presetKeys = parseKLELayout(definition.layouts.keymap);
    const presetKeyCount = presetKeys.filter(k => !k.isEncoder).length;
    const presetCategory = classifyKeyboard(definition.matrix, presetKeyCount);

    if (targetCategory === presetCategory) {
      score += 40;
      matchReasons.push(`同为 ${presetCategory} 布局`);
    } else if (
      areSimilarCategories(targetCategory, presetCategory)
    ) {
      score += 20;
      matchReasons.push(`相近布局 (${presetCategory})`);
    }

    // 2. 按键数量接近程度
    const keyDiff = Math.abs(targetKeyCount - presetKeyCount);
    if (keyDiff === 0) {
      score += 30;
      matchReasons.push('按键数量完全一致');
    } else if (keyDiff <= 3) {
      score += 20;
      matchReasons.push(`按键数量差 ${keyDiff}`);
    } else if (keyDiff <= 6) {
      score += 10;
      matchReasons.push(`按键数量差 ${keyDiff}`);
    }

    // 3. 矩阵行列相近
    const rowDiff = Math.abs(targetDef.matrix.rows - definition.matrix.rows);
    const colDiff = Math.abs(targetDef.matrix.cols - definition.matrix.cols);
    if (rowDiff === 0 && colDiff === 0) {
      score += 20;
      matchReasons.push('矩阵尺寸完全一致');
    } else if (rowDiff <= 1 && colDiff <= 2) {
      score += 10;
      matchReasons.push('矩阵尺寸相近');
    }

    // 4. 编码器支持
    const targetHasEncoder = targetKeys.some(k => k.isEncoder);
    const presetHasEncoder = presetKeys.some(k => k.isEncoder);
    if (targetHasEncoder === presetHasEncoder) {
      score += 5;
      if (targetHasEncoder) matchReasons.push('均支持编码器');
    }

    // 5. 物理尺寸比例相近
    const presetBounds = getLayoutBounds(presetKeys);
    const widthRatio = targetBounds.totalWidth / presetBounds.totalWidth;
    const heightRatio = targetBounds.totalHeight / presetBounds.totalHeight;
    if (widthRatio > 0.9 && widthRatio < 1.1 && heightRatio > 0.9 && heightRatio < 1.1) {
      score += 15;
      matchReasons.push('物理尺寸比例相近');
    }

    // 6. 自定义功能相似度
    if (definition.customKeycodes && targetDef.customKeycodes) {
      const overlap = countCustomKeycodeOverlap(targetDef.customKeycodes, definition.customKeycodes);
      if (overlap > 0) {
        score += Math.min(overlap * 3, 15);
        matchReasons.push(`${overlap} 个相同的自定义按键`);
      }
    }

    // 7. 同厂商
    const targetVid = parseInt(targetDef.vendorId, 16);
    const presetVid = parseInt(definition.vendorId, 16);
    if (targetVid === presetVid) {
      score += 10;
      matchReasons.push('同一厂商');
    }

    if (score > 0) {
      results.push({ definition, filename, score, matchReasons });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, maxResults);
}

// 根据矩阵和按键数量分类键盘尺寸
function classifyKeyboard(_matrix: { rows: number; cols: number }, keyCount: number): string {
  if (keyCount >= 100) return 'Full-Size (100%)';
  if (keyCount >= 90) return '96%';
  if (keyCount >= 82) return 'TKL (80%)';
  if (keyCount >= 72) return '75%';
  if (keyCount >= 65) return '65%';
  if (keyCount >= 60) return '60%';
  if (keyCount >= 44) return '40%';
  if (keyCount >= 20) return 'Numpad';
  return 'Macro Pad';
}

function areSimilarCategories(a: string, b: string): boolean {
  const sizeOrder = ['Macro Pad', 'Numpad', '40%', '60%', '65%', '75%', 'TKL (80%)', '96%', 'Full-Size (100%)'];
  const idxA = sizeOrder.indexOf(a);
  const idxB = sizeOrder.indexOf(b);
  if (idxA === -1 || idxB === -1) return false;
  return Math.abs(idxA - idxB) <= 1;
}

// 名称相似度计算（Jaccard 相似系数 + 连续子串匹配）
function calculateNameSimilarity(a: string, b: string): number {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const na = normalize(a);
  const nb = normalize(b);

  if (na === nb) return 1;
  if (na.length === 0 || nb.length === 0) return 0;

  // Jaccard on character bigrams
  const bigramsA = new Set<string>();
  const bigramsB = new Set<string>();
  for (let i = 0; i < na.length - 1; i++) bigramsA.add(na.slice(i, i + 2));
  for (let i = 0; i < nb.length - 1; i++) bigramsB.add(nb.slice(i, i + 2));

  let intersection = 0;
  for (const bg of bigramsA) {
    if (bigramsB.has(bg)) intersection++;
  }
  const union = bigramsA.size + bigramsB.size - intersection;
  const jaccard = union > 0 ? intersection / union : 0;

  // 子串包含奖励
  let substringBonus = 0;
  if (na.includes(nb) || nb.includes(na)) {
    substringBonus = 0.3;
  }

  // 数字系列匹配 (例如 65, 68, 75 等键盘尺寸标识)
  const numA: string[] = na.match(/\d+/g) || [];
  const numB: string[] = nb.match(/\d+/g) || [];
  let numBonus = 0;
  for (const n of numA) {
    if (numB.includes(n)) numBonus += 0.1;
  }

  return Math.min(jaccard + substringBonus + numBonus, 1);
}

function countCustomKeycodeOverlap(
  a: { shortName: string }[],
  b: { shortName: string }[]
): number {
  const setA = new Set(a.map(k => k.shortName));
  let count = 0;
  for (const k of b) {
    if (setA.has(k.shortName)) count++;
  }
  return count;
}

// 从 public/presets 目录加载所有预设
export async function loadPresetsFromDirectory(): Promise<void> {
  try {
    const response = await fetch('/presets/index.json');
    if (!response.ok) {
      // 如果没有 index.json，尝试加载已知的预设
      await loadKnownPresets();
      return;
    }
    const files: string[] = await response.json();
    const presets = await Promise.all(
      files.map(async (filename) => {
        const res = await fetch(`/presets/${filename}`);
        const definition: KeyboardDefinition = await res.json();
        return { definition, filename };
      })
    );
    setPresetLibrary(presets);
  } catch {
    await loadKnownPresets();
  }
}

async function loadKnownPresets(): Promise<void> {
  const knownPresets = ['Jeet65-QMK2.json'];
  const presets: { definition: KeyboardDefinition; filename: string }[] = [];

  for (const filename of knownPresets) {
    try {
      const res = await fetch(`/presets/${filename}`);
      if (res.ok) {
        const definition: KeyboardDefinition = await res.json();
        presets.push({ definition, filename });
      }
    } catch {
      // 忽略加载失败的预设
    }
  }

  setPresetLibrary(presets);
}
