// 灯效控制面板 - 通过 VIA 协议读写设备灯效设置

import { useState, useEffect, useCallback, useRef } from 'react';
import { useKeyboardStore } from '../../store/keyboard-store';
import type { MenuSection, MenuControl } from '../../types/keyboard';
import {
  getCustomValue,
  setCustomValue,
  saveCustomValue,
  isMockMode,
} from '../../lib/hid-device';

// 将 2 字节 HID 值解析为 HSV 颜色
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

type LightingValues = Record<string, number>;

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
                if (response.length > 1) {
                  vals[key] = (response[0] << 8) | response[1];
                }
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
      <div style={{ padding: 24, color: 'var(--text-muted)', textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
        <span style={{ fontSize: 48 }}>💡</span>
        <p>当前键盘定义未包含灯效菜单配置。</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ padding: 24, color: 'var(--text-muted)', textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        <div className="loading-spinner" />
        <p>正在读取设备灯效设置...</p>
      </div>
    );
  }

  return (
    <div className="lighting-panel">
      {/* Header */}
      <div className="lighting-header">
        <h2>💡 灯效控制</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-sm" onClick={loadValues}>🔄 重新读取</button>
          <button className="btn btn-sm btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? '⏳ 保存中...' : '💾 保存到键盘'}
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="lighting-grid">
        {definition.menus.map((menu, mi) =>
          menu.content.map((section, si) => (
            <LightingCard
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

// --- 灯效卡片 ---
const SECTION_ICONS: Record<string, string> = {
  'logo': '🏷️',
  'rgb matrix': '🌈',
  'encoder': '🎛️',
};

const SECTION_LABELS: Record<string, string> = {
  'logo': 'Logo 灯',
  'rgb matrix': 'RGB 矩阵灯',
  'encoder': '编码器灯 / 旋钮灯',
};

function LightingCard({
  section, values, updateValue, writeValue, evaluateShowIf,
}: {
  section: MenuSection;
  values: LightingValues;
  updateValue: (key: string, value: number) => void;
  writeValue: (channel: number, id: number, ...data: number[]) => void;
  evaluateShowIf: (cond?: string) => boolean;
}) {
  const icon = SECTION_ICONS[section.label] || '💡';
  const label = SECTION_LABELS[section.label] || section.label;
  const visibleControls = section.content.filter(c => evaluateShowIf(c.showIf));

  return (
    <div className="lighting-card">
      <div className="lighting-card-title">{icon} {label}</div>
      {visibleControls.map((control, ci) => (
        <LightingControlView
          key={ci}
          control={control}
          values={values}
          updateValue={updateValue}
          writeValue={writeValue}
        />
      ))}
      {visibleControls.length === 0 && (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '8px 0' }}>
          灯效已关闭，无可调节项
        </div>
      )}
    </div>
  );
}

// --- 灯效控件 ---
const LABEL_MAP: Record<string, string> = {
  'Brightness': '亮度',
  'Effect': '灯效模式',
  'Effect Speed': '灯效速度',
  'Color': '颜色',
};

function LightingControlView({
  control, values, updateValue, writeValue,
}: {
  control: MenuControl;
  values: LightingValues;
  updateValue: (key: string, value: number) => void;
  writeValue: (channel: number, id: number, ...data: number[]) => void;
}) {
  const [, channel, id] = control.content;
  const key = `${channel}_${id}`;
  const value = values[key] ?? 0;
  const displayLabel = LABEL_MAP[control.label] || control.label;

  const handleChange = (newValue: number) => {
    updateValue(key, newValue);
    writeValue(channel, id, newValue);
  };

  switch (control.type) {
    case 'range': {
      const [min, max] = (control.options as number[]) || [0, 255];
      return (
        <div className="lighting-control">
          <span className="lighting-control-label">{displayLabel}</span>
          <input
            type="range"
            min={min}
            max={max}
            value={value}
            onChange={(e) => handleChange(parseInt(e.target.value))}
          />
          <span className="lighting-value">{value}</span>
        </div>
      );
    }

    case 'dropdown': {
      const options = (control.options as [string, number][]) || [];
      return (
        <div className="lighting-control">
          <span className="lighting-control-label">{displayLabel}</span>
          <select value={value} onChange={(e) => handleChange(parseInt(e.target.value))}>
            {options.map(([label, val]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
        </div>
      );
    }

    case 'color': {
      const h = values[key + '_h'] ?? 0;
      const s = values[key + '_s'] ?? 255;
      const hexColor = hidToHex(h, s);
      return (
        <div className="lighting-control">
          <span className="lighting-control-label">{displayLabel}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="color"
              value={hexColor}
              onChange={(e) => {
                const [newH, newS] = hexToHid(e.target.value);
                updateValue(key + '_h', newH);
                updateValue(key + '_s', newS);
                writeValue(channel, id, newH, newS);
              }}
            />
            <span className="lighting-value">H:{h} S:{s}</span>
          </div>
        </div>
      );
    }

    default:
      return null;
  }
}
