// 键盘布局渲染组件

import { useMemo, useRef, useState, useEffect } from 'react';
import type { ParsedKey } from '../../types/keyboard';
import { useKeyboardStore } from '../../store/keyboard-store';
import { getLayoutBounds } from '../../lib/kle-parser';
import { getKeycodeInfo } from '../../lib/keycode-map';

const KEY_UNIT = 54; // 1u = 54px
const KEY_GAP = 3;   // 按键间距

// 特殊键位的详细描述
const KEY_DESCRIPTIONS: Record<string, string> = {
  // 层控制
  'MO': '瞬时激活层 - 按住时切换到指定层，松开恢复',
  'TG': '切换层 - 点击后锁定切换到指定层',
  'TO': '转到层 - 直接切换到指定层',
  'TT': '点触层 - 按住临时切换,连击锁定',
  'OSL': '单次层 - 激活后只对下一个按键生效',
  'LT': '层+按键 - 按住激活层,点击发送按键',
  // 修饰键
  'LCtrl': '左 Control 修饰键',
  'RCtrl': '右 Control 修饰键',
  'LShift': '左 Shift 修饰键',
  'RShift': '右 Shift 修饰键',
  'LAlt': '左 Alt (Option) 修饰键',
  'RAlt': '右 Alt (Option) 修饰键',
  'LWin': '左 Windows / Command ⌘ 键',
  'RWin': '右 Windows / Command ⌘ 键',
  // RGB 灯效
  'RGB Toggle': 'RGB 背光总开关',
  'RGB Mode+': 'RGB 灯效模式 - 下一个',
  'RGB Mode-': 'RGB 灯效模式 - 上一个',
  'RGB Hue+': 'RGB 色相增加',
  'RGB Hue-': 'RGB 色相减少',
  'RGB Sat+': 'RGB 饱和度增加',
  'RGB Sat-': 'RGB 饱和度减少',
  'RGB Val+': 'RGB 亮度增加',
  'RGB Val-': 'RGB 亮度减少',
  'RGB Speed+': 'RGB 动画速度加快',
  'RGB Speed-': 'RGB 动画速度减慢',
  // 特殊
  'Reset': '进入 Bootloader 模式 (刷固件)',
  'Reboot': '重启键盘',
  'Debug': '切换调试模式',
  'Clear EEPROM': '清除 EEPROM 存储 (恢复出厂)',
  'Caps Lock': '大写锁定',
  // 自定义键 (Jeet65)
  '2.4G': '切换到 2.4G 无线连接模式',
  'BLE1': '切换到蓝牙设备 1',
  'BLE2': '切换到蓝牙设备 2',
  'BLE3': '切换到蓝牙设备 3',
  'USB': '切换到 USB 有线连接模式',
  'BAT': '查询电池电量 (灯光闪烁指示)',
  'WLO': '无线锁定/解锁',
  'SIX_N': '6键无冲/全键无冲切换',
  'CHAG_K': '长按复位键盘',
  'LG_TOG': '键盘背光开关 (带记忆)',
  'LG_MOD': '键盘背光灯效模式 - 下一个 (共19种)',
  'LG_RMOD': '键盘背光灯效模式 - 上一个',
  'LG_HUI': '键盘背光颜色切换 (七彩/红/橙/黄/绿/青/蓝/紫/白)',
  'LG_HUD': '键盘背光色相 - 减少',
  'LG_SAI': '键盘背光饱和度 - 增加',
  'LG_SAD': '键盘背光饱和度 - 减少',
  'LG_VAI': '键盘背光亮度 - 增加 (FN+↑)',
  'LG_VAD': '键盘背光亮度 - 减少 (FN+↓)',
  'LG_SPI': '键盘背光速度 - 加快 (FN+→)',
  'LG_SPD': '键盘背光速度 - 减慢 (FN+←)',
  'SI_TOG': '侧灯 / LOGO 灯开关',
  'SI_MOD': '侧灯灯效模式切换 (光波/渐亮/关闭/恒亮/呼吸/霓虹)',
  'SI_RMOD': '侧灯灯效模式 - 上一个',
  'SI_HUI': '侧灯色相 - 增加',
  'SI_HUD': '侧灯色相 - 减少',
  'SI_SAI': '侧灯饱和度 - 增加',
  'SI_SAD': '侧灯饱和度 - 减少',
  'SI_VAI': '侧灯亮度 - 增加',
  'SI_VAD': '侧灯亮度 - 减少',
  'SI_SPI': '侧灯速度 - 加快',
  'SI_SPD': '侧灯速度 - 减慢',
};

function getKeyDescription(label: string, keycode: number): string | null {
  // 直接匹配
  if (KEY_DESCRIPTIONS[label]) return KEY_DESCRIPTIONS[label];
  // MO/TG/TO/TT/OSL/LT 匹配
  for (const prefix of ['MO', 'TG', 'TO', 'TT', 'OSL', 'LT']) {
    if (label.startsWith(prefix)) return KEY_DESCRIPTIONS[prefix];
  }
  // 通过 keycodeInfo 的 name 匹配
  const info = getKeycodeInfo(keycode);
  if (info?.name && KEY_DESCRIPTIONS[info.name]) return KEY_DESCRIPTIONS[info.name];
  if (info?.shortLabel && KEY_DESCRIPTIONS[info.shortLabel]) return KEY_DESCRIPTIONS[info.shortLabel];
  return null;
}

export default function KeyboardLayout() {
  const parsedKeys = useKeyboardStore(s => s.parsedKeys);
  const selectedKey = useKeyboardStore(s => s.selectedKey);
  const selectKey = useKeyboardStore(s => s.selectKey);
  const getKeyLabel = useKeyboardStore(s => s.getKeyLabel);
  const keymap = useKeyboardStore(s => s.keymap);
  const currentLayer = useKeyboardStore(s => s.currentLayer);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const bounds = useMemo(() => getLayoutBounds(parsedKeys), [parsedKeys]);

  const visibleKeys = useMemo(() => {
    return parsedKeys.filter(key => {
      if (key.optionIndex !== undefined && key.optionChoice !== undefined) {
        return key.optionChoice === 0;
      }
      return true;
    });
  }, [parsedKeys]);

  const layoutWidth = bounds.totalWidth * KEY_UNIT + KEY_GAP * 2;
  const layoutHeight = bounds.totalHeight * KEY_UNIT + KEY_GAP * 2;

  // 自动缩放：根据容器大小计算 scale
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateScale = () => {
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw <= 0 || ch <= 0 || layoutWidth <= 0 || layoutHeight <= 0) return;
      const sx = cw / layoutWidth;
      const sy = ch / layoutHeight;
      setScale(Math.min(sx, sy, 1.2)); // 最大 1.2x，不要太大
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(container);
    return () => observer.disconnect();
  }, [layoutWidth, layoutHeight]);

  return (
    <div className="keyboard-container" ref={containerRef}>
      <div
        className="keyboard-layout"
        style={{
          width: layoutWidth,
          height: layoutHeight,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {visibleKeys.map((key) => {
          const label = getKeyLabel(key.row, key.col);
          const keycode = keymap[currentLayer]?.[key.row]?.[key.col] ?? 0;
          return (
            <KeyCap
              key={key.id}
              keyData={key}
              isSelected={selectedKey?.id === key.id}
              label={label}
              keycode={keycode}
              onClick={() => selectKey(key)}
              offsetX={bounds.minX}
              offsetY={bounds.minY}
            />
          );
        })}
      </div>
    </div>
  );
}

interface KeyCapProps {
  keyData: ParsedKey;
  isSelected: boolean;
  label: string;
  keycode: number;
  onClick: () => void;
  offsetX: number;
  offsetY: number;
}

function KeyCap({ keyData, isSelected, label, keycode, onClick, offsetX, offsetY }: KeyCapProps) {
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

  // 获取按键描述（用于 tooltip）
  const description = getKeyDescription(label, keycode);
  const keycodeInfo = getKeycodeInfo(keycode);
  const hasTooltip = description || (keycodeInfo && keycodeInfo.category !== 'basic');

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
    >
      <span className="key-label">{label}</span>
      {hasTooltip && (
        <div className="key-tooltip">
          <div className="key-tooltip-name">
            {keycodeInfo?.name || label}
          </div>
          {description && (
            <div className="key-tooltip-desc">{description}</div>
          )}
          <div className="key-tooltip-code">
            [{keyData.row},{keyData.col}] Layer {useKeyboardStore.getState().currentLayer}
            {keycode > 0 && ` · 0x${keycode.toString(16).toUpperCase()}`}
          </div>
        </div>
      )}
    </div>
  );
}
