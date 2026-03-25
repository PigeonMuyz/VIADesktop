// 灯效控制面板 - 通过 VIA 协议读写设备灯效设置 (v2 纯内联样式)

import { useState, useEffect, useCallback, useRef } from 'react';
import { useKeyboardStore } from '../../store/keyboard-store';
import type { MenuSection, MenuControl } from '../../types/keyboard';
import {
  getCustomValue,
  setCustomValue,
  saveCustomValue,
  isMockMode,
} from '../../lib/hid-device';

// ---- 颜色工具 ----
function hidToHex(h: number, s: number): string {
  const hue = (h / 255) * 360;
  const sat = s / 255;
  const c = sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hue < 60) { r = c; g = x; }
  else if (hue < 120) { r = x; g = c; }
  else if (hue < 180) { g = c; b = x; }
  else if (hue < 240) { g = x; b = c; }
  else if (hue < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v: number) => Math.round((v + (1 - c)) * 127.5).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToHid(hex: string): [number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  const s = max === 0 ? 0 : d / max;
  return [Math.round((h / 360) * 255), Math.round(s * 255)];
}

// ---- 样式常量 ----
const S = {
  panel: {
    display: 'flex', flexDirection: 'column' as const, gap: 0,
    padding: '16px 24px', flex: 1, overflowY: 'auto' as const,
  },
  header: {
    display: 'flex', justifyContent: 'flex-end', gap: 8,
    marginBottom: 20,
  },
  grid: {
    display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 20,
  },
  card: {
    background: '#141428', borderRadius: 12,
    border: '1px solid rgba(255,255,255,0.08)',
    padding: 20, display: 'flex', flexDirection: 'column' as const,
  },
  cardTitle: {
    fontSize: 15, fontWeight: 700 as const, color: '#e8e8f0',
    marginBottom: 16, paddingBottom: 12, lineHeight: '24px',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    overflow: 'visible' as const,
  },
  row: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between' as const,
    padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)',
    gap: 12,
  },
  rowLast: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between' as const,
    padding: '10px 0', gap: 12,
  },
  label: {
    fontSize: 13, fontWeight: 600 as const, color: '#c0c0d0',
    whiteSpace: 'nowrap' as const, minWidth: 80,
    lineHeight: '20px', overflow: 'visible' as const,
  },
  valueText: {
    fontSize: 12, color: '#7b7b95', fontFamily: 'monospace',
    minWidth: 36, textAlign: 'right' as const,
  },
  slider: {
    flex: 1, height: 4, cursor: 'pointer',
    accentColor: '#00d2ff',
  },
  select: {
    padding: '4px 8px', background: '#1e1e3a',
    border: '1px solid rgba(255,255,255,0.1)',
    color: '#e8e8f0', borderRadius: 6, fontSize: 13,
    cursor: 'pointer', minWidth: 140,
  },
  colorPicker: {
    width: 36, height: 28, border: 'none', borderRadius: 4,
    cursor: 'pointer', background: 'transparent',
  },
  off: {
    color: '#6a6a80', fontSize: 13, padding: '12px 0',
  },
};

type LightingValues = Record<string, number>;

// ---- 主组件 ----
export default function LightingPanel() {
  const definition = useKeyboardStore(s => s.definition);
  const device = useKeyboardStore(s => s.device);
  const showToast = useKeyboardStore(s => s.showToast);
  const [values, setValues] = useState<LightingValues>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const debounceRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const loadValues = useCallback(async () => {
    if (!definition?.menus?.length || !device) return;
    setLoading(true);
    const vals: LightingValues = {};

    for (const menu of definition.menus) {
      for (const section of menu.content) {
        for (const control of section.content) {
          const [nameId, channel, id] = control.content;
          const key = `${channel}_${id}`;
          try {
            if (isMockMode()) {
              if (control.type === 'range') {
                const [min, max] = (control.options as number[]) || [0, 255];
                vals[key] = Math.round((min + max) / 2);
              } else if (control.type === 'dropdown') {
                vals[key] = 1;
              } else if (control.type === 'color') {
                vals[key + '_h'] = 128;
                vals[key + '_s'] = 200;
              }
            } else {
              const response = await getCustomValue(channel, id);
              if (control.type === 'color') {
                vals[key + '_h'] = response[0] ?? 0;
                vals[key + '_s'] = response[1] ?? 0;
              } else {
                vals[key] = response[0] ?? 0;
              }
            }
          } catch (err) {
            console.warn(`读取灯效值失败 [${nameId}]:`, err);
            vals[key] = 0;
          }
        }
      }
    }

    setValues(vals);
    setLoading(false);
  }, [definition, device]);

  useEffect(() => { loadValues(); }, [loadValues]);

  const writeValue = useCallback(async (channel: number, id: number, ...data: number[]) => {
    const key = `${channel}_${id}`;
    if (debounceRef.current[key]) clearTimeout(debounceRef.current[key]);
    debounceRef.current[key] = setTimeout(async () => {
      try {
        if (!isMockMode()) await setCustomValue(channel, id, ...data);
      } catch (err) {
        console.warn('写入灯效值失败:', err);
      }
    }, 100);
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      if (!isMockMode()) await saveCustomValue();
      showToast('灯效设置已保存到键盘');
    } catch { showToast('保存失败'); }
    setSaving(false);
  }, [showToast]);

  const updateValue = useCallback((key: string, value: number) => {
    setValues(prev => ({ ...prev, [key]: value }));
  }, []);

  const evaluateShowIf = useCallback((showIf: string | undefined): boolean => {
    if (!showIf) return true;
    try {
      const expr = showIf.replace(/\{(\w+)\}/g, (_, id) => {
        for (const menu of definition?.menus || []) {
          for (const section of menu.content) {
            for (const control of section.content) {
              if (control.content[0] === id) {
                const key = `${control.content[1]}_${control.content[2]}`;
                return String(values[key] ?? 0);
              }
            }
          }
        }
        return '0';
      });
      return Boolean(new Function('return ' + expr)());
    } catch { return true; }
  }, [definition, values]);

  if (!definition?.menus?.length) {
    return (
      <div style={{ padding: 40, color: '#6a6a80', textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
        <span style={{ fontSize: 48 }}>💡</span>
        <p>当前键盘定义未包含灯效菜单配置。</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ padding: 40, color: '#6a6a80', textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        <div className="loading-spinner" />
        <p>正在读取设备灯效设置...</p>
      </div>
    );
  }

  return (
    <div style={S.panel}>
      <div style={S.header}>
        <button className="btn btn-sm" onClick={loadValues}>🔄 重新读取</button>
        <button className="btn btn-sm btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? '⏳ 保存中...' : '💾 保存到键盘'}
        </button>
      </div>

      <div style={S.grid}>
        {definition.menus.map((menu, mi) =>
          menu.content.map((section, si) => (
            <CardView
              key={`${mi}-${si}`}
              section={section}
              values={values}
              updateValue={updateValue}
              writeValue={writeValue}
              evaluateShowIf={evaluateShowIf}
            />
          ))
        )}
      </div>
    </div>
  );
}

// ---- 卡片标题映射 ----
const TITLES: Record<string, string> = {
  'logo': '🏷️ Logo 灯',
  'rgb matrix': '🌈 RGB 矩阵灯',
  'encoder': '🎛️ 编码器灯',
};

const LABELS: Record<string, string> = {
  'Brightness': '亮度',
  'Effect': '灯效模式',
  'Effect Speed': '灯效速度',
  'Color': '颜色',
};

// ---- 卡片组件 ----
function CardView({
  section, values, updateValue, writeValue, evaluateShowIf,
}: {
  section: MenuSection;
  values: LightingValues;
  updateValue: (key: string, value: number) => void;
  writeValue: (channel: number, id: number, ...data: number[]) => void;
  evaluateShowIf: (cond?: string) => boolean;
}) {
  const title = TITLES[section.label] || `💡 ${section.label}`;
  const controls = section.content.filter(c => evaluateShowIf(c.showIf));

  return (
    <div style={S.card}>
      <div style={S.cardTitle}>{title}</div>
      {controls.length === 0 ? (
        <div style={S.off}>灯效已关闭，仅显示模式选择</div>
      ) : null}
      {/* 始终渲染 Effect dropdown（不受 showIf 限制） */}
      {section.content.map((ctrl, i) => {
        // showIf 控制的非 dropdown 控件
        if (ctrl.showIf && !evaluateShowIf(ctrl.showIf)) return null;

        const isLast = i === section.content.length - 1 ||
          section.content.slice(i + 1).every(c => c.showIf && !evaluateShowIf(c.showIf));

        return (
          <ControlRow
            key={i}
            control={ctrl}
            values={values}
            updateValue={updateValue}
            writeValue={writeValue}
            isLast={isLast}
          />
        );
      })}
    </div>
  );
}

// ---- 控件行 ----
function ControlRow({
  control, values, updateValue, writeValue, isLast,
}: {
  control: MenuControl;
  values: LightingValues;
  updateValue: (key: string, value: number) => void;
  writeValue: (channel: number, id: number, ...data: number[]) => void;
  isLast: boolean;
}) {
  const [, channel, id] = control.content;
  const key = `${channel}_${id}`;
  const value = values[key] ?? 0;
  const labelText = LABELS[control.label] || control.label;

  const handleChange = (v: number) => {
    updateValue(key, v);
    writeValue(channel, id, v);
  };

  const rowStyle = isLast ? S.rowLast : S.row;

  if (control.type === 'range') {
    const [min, max] = (control.options as number[]) || [0, 255];
    return (
      <div style={rowStyle}>
        <span style={S.label}>{labelText}</span>
        <input type="range" min={min} max={max} value={value}
          style={S.slider} onChange={e => handleChange(parseInt(e.target.value))} />
        <span style={S.valueText}>{value}</span>
      </div>
    );
  }

  if (control.type === 'dropdown') {
    const options = (control.options as [string, number][]) || [];
    return (
      <div style={rowStyle}>
        <span style={S.label}>{labelText}</span>
        <select value={value} style={S.select}
          onChange={e => handleChange(parseInt(e.target.value))}>
          {options.map(([label, val]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
      </div>
    );
  }

  if (control.type === 'color') {
    const h = values[key + '_h'] ?? 0;
    const s = values[key + '_s'] ?? 255;
    const hexColor = hidToHex(h, s);
    return (
      <div style={rowStyle}>
        <span style={S.label}>{labelText}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'flex-end' }}>
          <span style={S.valueText}>H:{h} S:{s}</span>
          <input type="color" value={hexColor} style={S.colorPicker}
            onChange={e => {
              const [newH, newS] = hexToHid(e.target.value);
              updateValue(key + '_h', newH);
              updateValue(key + '_s', newS);
              writeValue(channel, id, newH, newS);
            }} />
        </div>
      </div>
    );
  }

  return null;
}
