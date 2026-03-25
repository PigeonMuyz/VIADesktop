// 按键选择器组件

import { useState, useMemo } from 'react';
import { useKeyboardStore } from '../../store/keyboard-store';
import {
  getKeycodesByCategory,
  getKeycodeLabel,
  getCustomKeycodeValue,
  type KeycodeCategory,
  type KeycodeInfo,
} from '../../lib/keycode-map';

const CATEGORIES: { id: KeycodeCategory | 'combo' | 'macro'; label: string }[] = [
  { id: 'basic', label: '基础键' },
  { id: 'modifier', label: '修饰键' },
  { id: 'function', label: '功能键' },
  { id: 'media', label: '媒体键' },
  { id: 'layer', label: '层控制' },
  { id: 'combo', label: '组合键' },
  { id: 'macro', label: '宏按键' },
  { id: 'special', label: '特殊键' },
  { id: 'custom', label: '自定义' },
];

// QK_MODS 修饰键位
const MODS = [
  { bit: 0x0100, label: 'Ctrl', short: 'C' },
  { bit: 0x0200, label: 'Shift', short: 'S' },
  { bit: 0x0400, label: 'Alt', short: 'A' },
  { bit: 0x0800, label: 'Win', short: 'W' },
];

// 常用基础键供组合键选择
const COMBO_KEYS = [
  { code: 0x04, label: 'A' }, { code: 0x05, label: 'B' }, { code: 0x06, label: 'C' },
  { code: 0x07, label: 'D' }, { code: 0x08, label: 'E' }, { code: 0x09, label: 'F' },
  { code: 0x0A, label: 'G' }, { code: 0x0B, label: 'H' }, { code: 0x0C, label: 'I' },
  { code: 0x0D, label: 'J' }, { code: 0x0E, label: 'K' }, { code: 0x0F, label: 'L' },
  { code: 0x10, label: 'M' }, { code: 0x11, label: 'N' }, { code: 0x12, label: 'O' },
  { code: 0x13, label: 'P' }, { code: 0x14, label: 'Q' }, { code: 0x15, label: 'R' },
  { code: 0x16, label: 'S' }, { code: 0x17, label: 'T' }, { code: 0x18, label: 'U' },
  { code: 0x19, label: 'V' }, { code: 0x1A, label: 'W' }, { code: 0x1B, label: 'X' },
  { code: 0x1C, label: 'Y' }, { code: 0x1D, label: 'Z' },
  { code: 0x1E, label: '1' }, { code: 0x1F, label: '2' }, { code: 0x20, label: '3' },
  { code: 0x21, label: '4' }, { code: 0x22, label: '5' }, { code: 0x23, label: '6' },
  { code: 0x24, label: '7' }, { code: 0x25, label: '8' }, { code: 0x26, label: '9' },
  { code: 0x27, label: '0' },
  { code: 0x28, label: 'Enter' }, { code: 0x29, label: 'Esc' }, { code: 0x2A, label: 'Bksp' },
  { code: 0x2B, label: 'Tab' }, { code: 0x2C, label: 'Space' },
  { code: 0x2D, label: '-' }, { code: 0x2E, label: '=' },
  { code: 0x4C, label: 'Del' }, { code: 0x49, label: 'Ins' },
  { code: 0x3A, label: 'F1' }, { code: 0x3B, label: 'F2' }, { code: 0x3C, label: 'F3' },
  { code: 0x3D, label: 'F4' }, { code: 0x3E, label: 'F5' }, { code: 0x3F, label: 'F6' },
  { code: 0x40, label: 'F7' }, { code: 0x41, label: 'F8' }, { code: 0x42, label: 'F9' },
  { code: 0x43, label: 'F10' }, { code: 0x44, label: 'F11' }, { code: 0x45, label: 'F12' },
  { code: 0x4F, label: '→' }, { code: 0x50, label: '←' }, { code: 0x51, label: '↓' }, { code: 0x52, label: '↑' },
];

export default function KeyPicker() {
  const [activeCategory, setActiveCategory] = useState<KeycodeCategory | 'combo' | 'macro'>('basic');
  const selectedKey = useKeyboardStore(s => s.selectedKey);
  const assignKeycode = useKeyboardStore(s => s.assignKeycode);
  const definition = useKeyboardStore(s => s.definition);
  const keymap = useKeyboardStore(s => s.keymap);
  const currentLayer = useKeyboardStore(s => s.currentLayer);
  const [comboMods, setComboMods] = useState(0);

  const keycodes = useMemo(() => {
    if (activeCategory === 'custom' && definition?.customKeycodes) {
      return definition.customKeycodes.map((ck, i): KeycodeInfo => ({
        code: getCustomKeycodeValue(i),
        name: ck.name,
        label: ck.shortName,
        shortLabel: ck.shortName,
        category: 'custom',
      }));
    }
    if (activeCategory === 'combo' || activeCategory === 'macro') return [];
    return getKeycodesByCategory(activeCategory);
  }, [activeCategory, definition]);

  const currentKeycode = useMemo(() => {
    if (!selectedKey || !keymap[currentLayer]) return null;
    return keymap[currentLayer][selectedKey.row]?.[selectedKey.col] ?? null;
  }, [selectedKey, keymap, currentLayer]);

  if (!selectedKey) {
    return (
      <div className="keypicker-panel">
        <div className="keypicker-header">
          <span className="keypicker-title">点击键盘上的按键开始编辑</span>
        </div>
      </div>
    );
  }

  const comboPreview = comboMods > 0
    ? MODS.filter(m => comboMods & m.bit).map(m => m.label).join('+') + '+'
    : '';

  return (
    <div className="keypicker-panel">
      <div className="keypicker-header">
        <span className="keypicker-title">按键映射</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="btn btn-sm btn-danger" onClick={() => assignKeycode(0x0000)}
            title="清空此键位 (KC_NO)" style={{ padding: '3px 10px', fontSize: 11 }}>✕ 清空</button>
          <button className="btn btn-sm" onClick={() => assignKeycode(0x0001)}
            title="设为透传 (KC_TRNS)" style={{ padding: '3px 10px', fontSize: 11 }}>▽ 透传</button>
          <span className="keypicker-selected-info">
            [{selectedKey.matrixPos}] L{currentLayer}
            {currentKeycode !== null && ` → ${getKeycodeLabel(currentKeycode)}`}
          </span>
        </div>
      </div>

      <div className="keypicker-categories">
        {CATEGORIES.map(cat => {
          if (cat.id === 'custom' && !definition?.customKeycodes?.length) return null;
          return (
            <button key={cat.id}
              className={`keypicker-cat-btn ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}>
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* 组合键面板 */}
      {activeCategory === 'combo' && (
        <div style={{ padding: '8px 0' }}>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: '#8888aa', marginBottom: 6 }}>选择修饰键（可多选）:</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {MODS.map(m => (
                <button key={m.bit} onClick={() => setComboMods(prev => prev ^ m.bit)}
                  style={{
                    padding: '6px 14px', borderRadius: 6, border: 'none', fontSize: 13,
                    fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s',
                    background: comboMods & m.bit ? '#00d2ff' : '#1e1e3a',
                    color: comboMods & m.bit ? '#0d0d1a' : '#a0a0b8',
                  }}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {comboMods > 0 && (
            <div style={{
              fontSize: 13, color: '#00d2ff', marginBottom: 8,
              padding: '6px 10px', background: 'rgba(0,210,255,0.08)', borderRadius: 6,
            }}>
              🎯 {comboPreview}_ — 点击下方按键完成组合
            </div>
          )}

          <div className="keypicker-grid">
            {COMBO_KEYS.map(k => {
              const comboCode = comboMods | k.code;
              return (
                <button key={k.code}
                  className={`keypicker-key ${currentKeycode === comboCode ? 'assigned' : ''}`}
                  onClick={() => assignKeycode(comboMods === 0 ? k.code : comboCode)}
                  title={comboMods > 0
                    ? `${comboPreview}${k.label} (0x${comboCode.toString(16).toUpperCase()})`
                    : `${k.label} (0x${k.code.toString(16).toUpperCase()})`}
                  style={comboMods > 0 ? { borderColor: 'rgba(0,210,255,0.3)' } : {}}>
                  {comboMods > 0
                    ? `${MODS.filter(m => comboMods & m.bit).map(m => m.short).join('')}+${k.label}`
                    : k.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 宏按键面板 */}
      {activeCategory === 'macro' && (
        <div style={{ padding: '8px 0' }}>
          <div style={{ fontSize: 12, color: '#8888aa', marginBottom: 8 }}>
            将宏分配到按键。先在「宏定义」页面编辑宏内容。
          </div>
          <div className="keypicker-grid">
            {Array.from({ length: 16 }, (_, i) => {
              const macroCode = 0x7700 + i;
              return (
                <button key={i}
                  className={`keypicker-key ${currentKeycode === macroCode ? 'assigned' : ''}`}
                  onClick={() => assignKeycode(macroCode)}
                  title={`宏 ${i} (0x${macroCode.toString(16).toUpperCase()})`}>
                  M{i}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 普通键码网格 */}
      {activeCategory !== 'combo' && activeCategory !== 'macro' && (
        <div className="keypicker-grid">
          {keycodes.map(kc => (
            <button key={kc.code}
              className={`keypicker-key ${currentKeycode === kc.code ? 'assigned' : ''}`}
              onClick={() => assignKeycode(kc.code)}
              title={`${kc.name} (0x${kc.code.toString(16).toUpperCase()})`}>
              {kc.shortLabel || kc.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
