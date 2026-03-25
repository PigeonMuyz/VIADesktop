// 灯效控制面板 - VIA 协议读写 + 中文翻译 + 导入导出 (v3)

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

// ---- 灯效模式中文翻译 ----
const EFFECT_CN: Record<string, string> = {
  // 通用
  'none': '关闭',
  'wave': '波浪',
  'fixed wave': '固定波浪',
  'spectrum': '光谱循环',
  'breathe': '呼吸',
  'light': '常亮',
  'shutdown': '关机灯',
  // RGB 矩阵
  'solid_color': '纯色',
  'alphas_mods': '字母/修饰分区',
  'gradient_up_down': '上下渐变',
  'gradient_left_right': '左右渐变',
  'breathing': '呼吸',
  'band_sat': '色带-饱和度',
  'band_val': '色带-亮度',
  'band_pinwheel_sat': '风车色带-饱和度',
  'band_pinwheel_val': '风车色带-亮度',
  'band_spiral_sat': '螺旋色带-饱和度',
  'band_spiral_val': '螺旋色带-亮度',
  'cycle_all': '全键循环',
  'cycle_left_right': '左右循环',
  'cycle_up_down': '上下循环',
  'cycle_out_in': '由外向内循环',
  'cycle_out_in_dual': '双向由外向内',
  'rainbow_moving_chevron': '彩虹箭头',
  'cycle_pinwheel': '风车循环',
  'cycle_spiral': '螺旋循环',
  'dual_beacon': '双灯塔',
  'rainbow_beacon': '彩虹灯塔',
  'rainbow_pinwheels': '彩虹风车',
  'flower_blooming': '花开绽放',
  'raindrops': '雨滴',
  'jellybean_raindrops': '彩色雨滴',
  'hue_breathing': '色相呼吸',
  'hue_pendulum': '色相钟摆',
  'hue_wave': '色相波浪',
  'pixel_flow': '像素流',
  'digital_rain': '数字雨(黑客帝国)',
  'solid_reactive': '触发-纯色',
  'solid_reactive_wide': '触发-宽范围',
  'solid_reactive_multiwide': '触发-多点宽范围',
  'solid_reactive_cross': '触发-十字',
  'solid_reactive_multicross': '触发-多十字',
  'solid_reactive_nexus': '触发-光环',
  'solid_reactive_multinexus': '触发-多光环',
  'splash': '水波纹',
  'multisplash': '多点水波纹',
  'solid_splash': '纯色水波纹',
  'solid_multisplash': '纯色多点水波纹',
  'starlight': '星光闪烁',
  'starlight_dual_hue': '双色星光',
  'starlight_dual_sat': '双饱和度星光',
  'riverflow': '河流',
};

// ---- 灯区说明 ----
const ZONE_DESC: Record<string, string> = {
  'logo': '键盘背面或侧面的品牌 Logo 指示灯，通常为单颗或少量 LED',
  'rgb matrix': '键盘主体的按键背光（Per-Key RGB），每个键位下方都有独立 LED',
  'encoder': '键盘底部的装饰灯（如 Jeet65 底部RGB灯带），用于桌面氛围照明',
};

// ---- 样式常量 ----
const S = {
  panel: {
    display: 'flex', flexDirection: 'column' as const,
    padding: '16px 24px', flex: 1, overflowY: 'auto' as const,
  },
  header: {
    display: 'flex', justifyContent: 'space-between' as const,
    alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' as const, gap: 8,
  },
  headerLeft: {
    display: 'flex', gap: 8, alignItems: 'center',
  },
  headerRight: {
    display: 'flex', gap: 8, alignItems: 'center',
  },
  hint: {
    fontSize: 12, color: '#6a6a80', lineHeight: '18px',
    padding: '8px 12px', background: 'rgba(255,255,255,0.03)',
    borderRadius: 6, marginBottom: 16,
  },
  grid: {
    display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20,
  },
  card: {
    background: '#141428', borderRadius: 12,
    border: '1px solid rgba(255,255,255,0.08)',
    padding: '20px 20px 12px', display: 'flex', flexDirection: 'column' as const,
  },
  cardTitle: {
    fontSize: 15, fontWeight: 700 as const, color: '#e8e8f0',
    marginBottom: 4, lineHeight: '24px', overflow: 'visible' as const,
  },
  cardDesc: {
    fontSize: 12, color: '#7b7b95', lineHeight: '18px',
    marginBottom: 14, paddingBottom: 12,
    borderBottom: '1px solid rgba(255,255,255,0.06)',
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
  slider: { flex: 1, height: 4, cursor: 'pointer', accentColor: '#00d2ff' },
  select: {
    padding: '5px 8px', background: '#1e1e3a',
    border: '1px solid rgba(255,255,255,0.1)',
    color: '#e8e8f0', borderRadius: 6, fontSize: 13,
    cursor: 'pointer', minWidth: 160,
  },
  colorPicker: {
    width: 36, height: 28, border: 'none', borderRadius: 4,
    cursor: 'pointer', background: 'transparent',
  },
  off: { color: '#6a6a80', fontSize: 13, padding: '8px 0' },
  btn: {
    padding: '5px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)',
    background: '#1e1e3a', color: '#c0c0d0', fontSize: 12, cursor: 'pointer',
    transition: 'all 0.15s',
  },
} as const;

type LightingValues = Record<string, number>;

// ---- 主组件 ----
export default function LightingPanel() {
  const definition = useKeyboardStore(s => s.definition);
  const device = useKeyboardStore(s => s.device);
  const showToast = useKeyboardStore(s => s.showToast);
  const [values, setValues] = useState<LightingValues>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [themeName, setThemeName] = useState('');
  const [showThemeInput, setShowThemeInput] = useState(false);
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
              } else if (control.type === 'dropdown') vals[key] = 1;
              else if (control.type === 'color') {
                vals[key + '_h'] = 128; vals[key + '_s'] = 200;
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
      } catch (err) { console.warn('写入灯效值失败:', err); }
    }, 100);
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      if (!isMockMode()) await saveCustomValue();
      showToast('灯效设置已保存到键盘 EEPROM（断电不丢失）');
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

  // ---- 导出灯效配置 ----
  const handleExport = useCallback(() => {
    const config: Record<string, Record<string, number>> = {};
    for (const menu of definition?.menus || []) {
      for (const section of menu.content) {
        const sectionData: Record<string, number> = {};
        for (const control of section.content) {
          const [nameId, channel, id] = control.content;
          const key = `${channel}_${id}`;
          if (control.type === 'color') {
            sectionData[nameId + '_h'] = values[key + '_h'] ?? 0;
            sectionData[nameId + '_s'] = values[key + '_s'] ?? 0;
          } else {
            sectionData[nameId] = values[key] ?? 0;
          }
        }
        config[section.label] = sectionData;
      }
    }
    const json = JSON.stringify(config, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lighting-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('灯效配置已导出');
  }, [definition, values, showToast]);

  // ---- 导入灯效配置 ----
  const handleImport = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const config = JSON.parse(text) as Record<string, Record<string, number>>;
        const newValues = { ...values };
        for (const menu of definition?.menus || []) {
          for (const section of menu.content) {
            const sectionData = config[section.label];
            if (!sectionData) continue;
            for (const control of section.content) {
              const [nameId, channel, id] = control.content;
              const key = `${channel}_${id}`;
              if (control.type === 'color') {
                const h = sectionData[nameId + '_h'];
                const s = sectionData[nameId + '_s'];
                if (h !== undefined) { newValues[key + '_h'] = h; }
                if (s !== undefined) { newValues[key + '_s'] = s; }
                if (h !== undefined || s !== undefined) {
                  writeValue(channel, id, h ?? 0, s ?? 0);
                }
              } else {
                const v = sectionData[nameId];
                if (v !== undefined) {
                  newValues[key] = v;
                  writeValue(channel, id, v);
                }
              }
            }
          }
        }
        setValues(newValues);
        showToast('灯效配置已导入并应用（预览中，需点击"保存到键盘"写入 EEPROM）');
      } catch { showToast('导入失败：文件格式错误'); }
    };
    input.click();
  }, [definition, values, writeValue, showToast]);

  // ---- 主题管理 (localStorage) ----
  const THEMES_KEY = 'via-lighting-themes';
  const getThemes = (): Record<string, { name: string; values: LightingValues; createdAt: string }> => {
    try { return JSON.parse(localStorage.getItem(THEMES_KEY) || '{}'); } catch { return {}; }
  };
  const [themes, setThemesState] = useState(getThemes);
  const setThemes = (t: typeof themes) => { setThemesState(t); localStorage.setItem(THEMES_KEY, JSON.stringify(t)); };

  const handleSaveTheme = () => {
    if (!themeName.trim()) return;
    const id = Date.now().toString();
    setThemes({ ...themes, [id]: { name: themeName.trim(), values: { ...values }, createdAt: new Date().toISOString() } });
    showToast(`主题「${themeName.trim()}」已保存`);
    setThemeName('');
    setShowThemeInput(false);
  };

  const handleLoadTheme = (id: string) => {
    const theme = themes[id];
    if (!theme) return;
    setValues(theme.values);
    // 写入到键盘 RAM
    for (const menu of definition?.menus || []) {
      for (const section of menu.content) {
        for (const control of section.content) {
          const [, channel, cid] = control.content;
          const key = `${channel}_${cid}`;
          if (control.type === 'color') {
            const h = theme.values[key + '_h'] ?? 0;
            const s = theme.values[key + '_s'] ?? 0;
            writeValue(channel, cid, h, s);
          } else {
            const v = theme.values[key] ?? 0;
            writeValue(channel, cid, v);
          }
        }
      }
    }
    showToast(`已应用主题「${theme.name}」（预览中，需保存到键盘写入 EEPROM）`);
  };

  const handleDeleteTheme = (id: string) => {
    const t = { ...themes };
    const name = t[id]?.name;
    delete t[id];
    setThemes(t);
    showToast(`主题「${name}」已删除`);
  };

  const handleExportThemes = () => {
    const json = JSON.stringify(themes, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lighting-themes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('主题库已导出');
  };

  const handleImportThemes = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = JSON.parse(text);
        const merged = { ...themes, ...imported };
        setThemes(merged);
        showToast(`已导入 ${Object.keys(imported).length} 个主题`);
      } catch { showToast('导入失败：文件格式错误'); }
    };
    input.click();
  };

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

  const themeList = Object.entries(themes);

  return (
    <div style={S.panel}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.headerLeft}>
          <button style={S.btn} onClick={handleExport}>📤 导出配置</button>
          <button style={S.btn} onClick={handleImport}>📥 导入配置</button>
        </div>
        <div style={S.headerRight}>
          <button className="btn btn-sm" onClick={loadValues}>🔄 重新读取</button>
          <button className="btn btn-sm btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? '⏳ 保存中...' : '💾 保存到键盘'}
          </button>
        </div>
      </div>

      {/* 主题栏 */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '10px 14px', background: '#111122', borderRadius: 8,
        marginBottom: 12, flexWrap: 'wrap',
      }}>
        <span style={{ fontSize: 13, color: '#8888aa', fontWeight: 600, marginRight: 4 }}>🎨 主题</span>
        {themeList.map(([id, t]) => (
          <div key={id} style={{ display: 'flex', gap: 2 }}>
            <button onClick={() => handleLoadTheme(id)} style={{
              padding: '4px 10px', borderRadius: '6px 0 0 6px', border: 'none',
              background: '#1e1e3a', color: '#c0c0d0', fontSize: 12,
              cursor: 'pointer', transition: 'all 0.15s',
            }} title={`创建于 ${t.createdAt?.slice(0, 10) || '未知'}`}>
              {t.name}
            </button>
            <button onClick={() => handleDeleteTheme(id)} style={{
              padding: '4px 6px', borderRadius: '0 6px 6px 0', border: 'none',
              background: '#2a1a2a', color: '#ff6b6b', fontSize: 11,
              cursor: 'pointer',
            }} title="删除主题">✕</button>
          </div>
        ))}
        {showThemeInput ? (
          <div style={{ display: 'flex', gap: 4 }}>
            <input type="text" value={themeName}
              onChange={e => setThemeName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSaveTheme(); if (e.key === 'Escape') { setShowThemeInput(false); setThemeName(''); } }}
              placeholder="输入主题名称..."
              autoFocus
              style={{
                padding: '4px 8px', background: '#1e1e3a', border: '1px solid rgba(107,255,107,0.3)',
                color: '#e8e8f0', borderRadius: 6, fontSize: 12, width: 120, outline: 'none',
              }} />
            <button onClick={handleSaveTheme} style={{
              ...S.btn, background: '#1a2a1a', color: '#6bff6b', borderColor: 'rgba(107,255,107,0.2)',
              padding: '4px 8px',
            }}>✓</button>
            <button onClick={() => { setShowThemeInput(false); setThemeName(''); }} style={{
              ...S.btn, padding: '4px 8px',
            }}>✕</button>
          </div>
        ) : (
          <button onClick={() => setShowThemeInput(true)} style={{
            ...S.btn, background: '#1a2a1a', color: '#6bff6b', borderColor: 'rgba(107,255,107,0.2)',
          }}>+ 保存当前</button>
        )}
        {themeList.length > 0 && (
          <button onClick={handleExportThemes} style={S.btn} title="导出所有主题">📦 导出主题库</button>
        )}
        <button onClick={handleImportThemes} style={S.btn} title="导入主题库">📂 导入主题库</button>
      </div>

      {/* 说明 */}
      <div style={S.hint}>
        💡 拖动滑块或切换模式会<strong>实时预览</strong>效果（写入 RAM），断电后恢复。
        点击「保存到键盘」可写入 EEPROM，断电后保留设置。
      </div>

      {/* Cards Grid */}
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

// 静态灯效（不需要速度的模式）
const STATIC_EFFECTS = new Set([
  'none', 'solid_color', 'light', 'fixed wave', 'alphas_mods',
]);

// ---- 翻译下拉选项 ----
function translateOption(label: string): string {
  return EFFECT_CN[label] || label;
}

// 根据当前灯效模式名判断是否为静态效果
function isStaticEffect(section: MenuSection, values: LightingValues): boolean {
  const effectCtrl = section.content.find(c => c.label === 'Effect');
  if (!effectCtrl) return false;
  const key = `${effectCtrl.content[1]}_${effectCtrl.content[2]}`;
  const val = values[key] ?? 0;
  const options = (effectCtrl.options as [string, number][]) || [];
  const opt = options.find(([, v]) => v === val);
  return opt ? STATIC_EFFECTS.has(opt[0]) : false;
}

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
  const desc = ZONE_DESC[section.label] || '';

  const staticMode = isStaticEffect(section, values);

  return (
    <div style={S.card}>
      <div style={S.cardTitle}>{title}</div>
      {desc && <div style={S.cardDesc}>{desc}</div>}
      {section.content.map((ctrl, i) => {
        if (ctrl.showIf && !evaluateShowIf(ctrl.showIf)) return null;
        // 静态灯效隐藏速度
        if (staticMode && ctrl.label === 'Effect Speed') return null;
        const remaining = section.content.slice(i + 1);
        const isLast = remaining.every(c =>
          (c.showIf && !evaluateShowIf(c.showIf)) ||
          (staticMode && c.label === 'Effect Speed')
        );
        return (
          <ControlRow key={i} control={ctrl} values={values}
            updateValue={updateValue} writeValue={writeValue} isLast={isLast} />
        );
      })}
      {section.content.every(c => c.showIf && !evaluateShowIf(c.showIf)) && (
        <div style={S.off}>灯效已关闭</div>
      )}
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
  const rowStyle = isLast ? S.rowLast : S.row;

  const handleChange = (v: number) => {
    updateValue(key, v);
    writeValue(channel, id, v);
  };

  if (control.type === 'range') {
    const [min, max] = (control.options as number[]) || [0, 255];
    const isSmallRange = (max - min) <= 10;

    if (isSmallRange) {
      // 小范围: 显示带刻度按钮
      const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
      return (
        <div style={rowStyle}>
          <span style={S.label}>{labelText}</span>
          <div style={{ display: 'flex', gap: 4, flex: 1, justifyContent: 'flex-end' }}>
            {ticks.map(t => (
              <button key={t} onClick={() => handleChange(t)} style={{
                width: 32, height: 28, borderRadius: 6, border: 'none',
                background: t === value ? '#00d2ff' : '#1e1e3a',
                color: t === value ? '#0d0d1a' : '#a0a0b8',
                fontSize: 13, fontWeight: t === value ? 700 : 400,
                cursor: 'pointer', transition: 'all 0.15s',
              }}>{t}</button>
            ))}
          </div>
        </div>
      );
    }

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
            <option key={val} value={val}>
              {translateOption(label)}{label !== translateOption(label) ? ` (${label})` : ''}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (control.type === 'color') {
    const h = values[key + '_h'] ?? 0;
    const s = values[key + '_s'] ?? 255;
    const hexColor = hidToHex(h, s);
    const applyHex = (hex: string) => {
      if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
        const [newH, newS] = hexToHid(hex);
        updateValue(key + '_h', newH);
        updateValue(key + '_s', newS);
        writeValue(channel, id, newH, newS);
      }
    };
    return (
      <div style={rowStyle}>
        <span style={S.label}>{labelText}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'flex-end' }}>
          <input type="text" value={hexColor}
            onChange={e => applyHex(e.target.value)}
            style={{
              width: 80, padding: '3px 6px', background: '#1e1e3a',
              border: '1px solid rgba(255,255,255,0.1)', color: '#e8e8f0',
              borderRadius: 4, fontSize: 12, fontFamily: 'monospace',
              textAlign: 'center',
            }} />
          <input type="color" value={hexColor} style={S.colorPicker}
            onChange={e => applyHex(e.target.value)} />
        </div>
      </div>
    );
  }

  return null;
}
