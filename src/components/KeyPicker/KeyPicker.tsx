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

const CATEGORIES: { id: KeycodeCategory; label: string }[] = [
  { id: 'basic', label: '基础键' },
  { id: 'modifier', label: '修饰键' },
  { id: 'function', label: '功能键' },
  { id: 'media', label: '媒体键' },
  { id: 'layer', label: '层控制' },
  { id: 'special', label: '特殊键' },
  { id: 'custom', label: '自定义' },
];

export default function KeyPicker() {
  const [activeCategory, setActiveCategory] = useState<KeycodeCategory>('basic');
  const selectedKey = useKeyboardStore(s => s.selectedKey);
  const assignKeycode = useKeyboardStore(s => s.assignKeycode);
  const definition = useKeyboardStore(s => s.definition);
  const keymap = useKeyboardStore(s => s.keymap);
  const currentLayer = useKeyboardStore(s => s.currentLayer);

  // 获取当前分类的 keycodes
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
    return getKeycodesByCategory(activeCategory);
  }, [activeCategory, definition]);

  // 获取选中按键的当前 keycode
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

  return (
    <div className="keypicker-panel">
      <div className="keypicker-header">
        <span className="keypicker-title">按键映射</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => assignKeycode(0x0000)}
            title="清空此键位 (KC_NO) - 按下无任何响应"
            style={{ padding: '3px 10px', fontSize: 11 }}
          >
            ✕ 清空
          </button>
          <button
            className="btn btn-sm"
            onClick={() => assignKeycode(0x0001)}
            title="设为透传 (KC_TRNS) - 穿透到下层"
            style={{ padding: '3px 10px', fontSize: 11 }}
          >
            ▽ 透传
          </button>
          <span className="keypicker-selected-info">
            [{selectedKey.matrixPos}] L{currentLayer}
            {currentKeycode !== null && ` → ${getKeycodeLabel(currentKeycode)}`}
          </span>
        </div>
      </div>

      <div className="keypicker-categories">
        {CATEGORIES.map(cat => {
          // 如果没有自定义 keycode 则隐藏该分类
          if (cat.id === 'custom' && !definition?.customKeycodes?.length) return null;
          return (
            <button
              key={cat.id}
              className={`keypicker-cat-btn ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="keypicker-grid">
        {keycodes.map(kc => (
          <button
            key={kc.code}
            className={`keypicker-key ${currentKeycode === kc.code ? 'assigned' : ''}`}
            onClick={() => assignKeycode(kc.code)}
            title={`${kc.name} (0x${kc.code.toString(16).toUpperCase()})`}
          >
            {kc.shortLabel || kc.label}
          </button>
        ))}
      </div>
    </div>
  );
}
