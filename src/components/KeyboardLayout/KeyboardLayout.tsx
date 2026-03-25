// 键盘布局渲染组件

import { useMemo } from 'react';
import type { ParsedKey } from '../../types/keyboard';
import { useKeyboardStore } from '../../store/keyboard-store';
import { getLayoutBounds } from '../../lib/kle-parser';

const KEY_UNIT = 54; // 1u = 54px
const KEY_GAP = 3;   // 按键间距

export default function KeyboardLayout() {
  const parsedKeys = useKeyboardStore(s => s.parsedKeys);
  const selectedKey = useKeyboardStore(s => s.selectedKey);
  const selectKey = useKeyboardStore(s => s.selectKey);
  const getKeyLabel = useKeyboardStore(s => s.getKeyLabel);

  const bounds = useMemo(() => getLayoutBounds(parsedKeys), [parsedKeys]);

  // 过滤掉布局选项中未选中的按键（默认使用选项 0）
  const visibleKeys = useMemo(() => {
    return parsedKeys.filter(key => {
      if (key.optionIndex !== undefined && key.optionChoice !== undefined) {
        return key.optionChoice === 0; // 默认选项
      }
      return true;
    });
  }, [parsedKeys]);

  const layoutWidth = bounds.totalWidth * KEY_UNIT + KEY_GAP * 2;
  const layoutHeight = bounds.totalHeight * KEY_UNIT + KEY_GAP * 2;

  // 根据视口动态缩放
  const containerStyle = {
    width: layoutWidth,
    height: layoutHeight,
    position: 'relative' as const,
  };

  return (
    <div className="keyboard-container">
      <div className="keyboard-layout" style={containerStyle}>
        {visibleKeys.map((key) => (
          <KeyCap
            key={key.id}
            keyData={key}
            isSelected={selectedKey?.id === key.id}
            label={getKeyLabel(key.row, key.col)}
            onClick={() => selectKey(key)}
            offsetX={bounds.minX}
            offsetY={bounds.minY}
          />
        ))}
      </div>
    </div>
  );
}

interface KeyCapProps {
  keyData: ParsedKey;
  isSelected: boolean;
  label: string;
  onClick: () => void;
  offsetX: number;
  offsetY: number;
}

function KeyCap({ keyData, isSelected, label, onClick, offsetX, offsetY }: KeyCapProps) {
  const width = keyData.width * KEY_UNIT - KEY_GAP;
  const height = keyData.height * KEY_UNIT - KEY_GAP;
  const left = (keyData.x - offsetX) * KEY_UNIT + KEY_GAP / 2;
  const top = (keyData.y - offsetY) * KEY_UNIT + KEY_GAP / 2;

  // 根据颜色判断按键类型
  const isModifier = keyData.color === '#aaaaaa';
  const isSpecial = keyData.color === '#777777';

  let className = 'key-cap';
  if (isSelected) className += ' selected';
  if (keyData.isEncoder) className += ' encoder';
  if (isModifier) className += ' modifier';
  if (isSpecial) className += ' special';

  // 动态字体大小
  const fontSize = label.length > 6 ? 8 : label.length > 4 ? 9 : 10;

  return (
    <div
      className={className}
      style={{
        left,
        top,
        width,
        height,
        fontSize,
      }}
      onClick={onClick}
      title={`${keyData.matrixPos} → ${label || 'Empty'}`}
    >
      <span className="key-label">{label}</span>
    </div>
  );
}
