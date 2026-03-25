// 宏定义面板 - 类罗技风格的宏编辑器 (VIA 协议)

import { useState, useEffect, useCallback, useRef } from 'react';
import { useKeyboardStore } from '../../store/keyboard-store';
import {
  getMacroCount,
  getMacroBufferSize,
  readFullMacroBuffer,
  writeFullMacroBuffer,
  parseMacroBuffer,
  encodeMacroBuffer,
  isMockMode,
} from '../../lib/hid-device';

// QMK SS_ 特殊序列（VIA 宏格式中的操作码）
// 0x01=TAP, 0x02=DOWN, 0x03=UP, 0x04=DELAY

// 常用 QMK keycode 到显示名
const KC_NAMES: Record<number, string> = {
  0x04: 'A', 0x05: 'B', 0x06: 'C', 0x07: 'D', 0x08: 'E', 0x09: 'F',
  0x0A: 'G', 0x0B: 'H', 0x0C: 'I', 0x0D: 'J', 0x0E: 'K', 0x0F: 'L',
  0x10: 'M', 0x11: 'N', 0x12: 'O', 0x13: 'P', 0x14: 'Q', 0x15: 'R',
  0x16: 'S', 0x17: 'T', 0x18: 'U', 0x19: 'V', 0x1A: 'W', 0x1B: 'X',
  0x1C: 'Y', 0x1D: 'Z',
  0x1E: '1', 0x1F: '2', 0x20: '3', 0x21: '4', 0x22: '5',
  0x23: '6', 0x24: '7', 0x25: '8', 0x26: '9', 0x27: '0',
  0x28: 'Enter', 0x29: 'Esc', 0x2A: 'Bksp', 0x2B: 'Tab', 0x2C: 'Space',
  0x2D: '-', 0x2E: '=', 0x2F: '[', 0x30: ']', 0x31: '\\',
  0x33: ';', 0x34: "'", 0x35: '`', 0x36: ',', 0x37: '.', 0x38: '/',
  0xE0: 'LCtrl', 0xE1: 'LShift', 0xE2: 'LAlt', 0xE3: 'LWin',
  0xE4: 'RCtrl', 0xE5: 'RShift', 0xE6: 'RAlt', 0xE7: 'RWin',
  0x3A: 'F1', 0x3B: 'F2', 0x3C: 'F3', 0x3D: 'F4', 0x3E: 'F5', 0x3F: 'F6',
  0x40: 'F7', 0x41: 'F8', 0x42: 'F9', 0x43: 'F10', 0x44: 'F11', 0x45: 'F12',
  0x46: 'PrtSc', 0x47: 'ScrLk', 0x48: 'Pause',
  0x49: 'Ins', 0x4A: 'Home', 0x4B: 'PgUp', 0x4C: 'Del', 0x4D: 'End', 0x4E: 'PgDn',
  0x4F: '→', 0x50: '←', 0x51: '↓', 0x52: '↑',
};

// ASCII 字符到 QMK keycode + shift
const CHAR_TO_KC: Record<string, [number, boolean]> = {};
'abcdefghijklmnopqrstuvwxyz'.split('').forEach((c, i) => {
  CHAR_TO_KC[c] = [0x04 + i, false];
  CHAR_TO_KC[c.toUpperCase()] = [0x04 + i, true];
});
'1234567890'.split('').forEach((c, i) => {
  CHAR_TO_KC[c] = [0x1E + i, false];
});
Object.entries({ ' ': [0x2C, false], '-': [0x2D, false], '=': [0x2E, false],
  '[': [0x2F, false], ']': [0x30, false], '\\': [0x31, false],
  ';': [0x33, false], "'": [0x34, false], '`': [0x35, false],
  ',': [0x36, false], '.': [0x37, false], '/': [0x38, false],
  '!': [0x1E, true], '@': [0x1F, true], '#': [0x20, true], '$': [0x21, true],
  '%': [0x22, true], '^': [0x23, true], '&': [0x24, true], '*': [0x25, true],
  '(': [0x26, true], ')': [0x27, true], '_': [0x2D, true], '+': [0x2E, true],
  '{': [0x2F, true], '}': [0x30, true], '|': [0x31, true],
  ':': [0x33, true], '"': [0x34, true], '~': [0x35, true],
  '<': [0x36, true], '>': [0x37, true], '?': [0x38, true],
}).forEach(([c, v]) => { CHAR_TO_KC[c] = v as [number, boolean]; });

// 宏动作
interface MacroStep {
  id: string;
  type: 'tap' | 'down' | 'up' | 'delay' | 'text';
  keycode?: number;
  delay?: number;
  text?: string;
}

// 解析 VIA 宏字符串为可视化步骤
function parseMacroString(macro: string): MacroStep[] {
  const steps: MacroStep[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      steps.push({ id: crypto.randomUUID(), type: 'text', text: textBuf });
      textBuf = '';
    }
  };

  while (i < macro.length) {
    const ch = macro.charCodeAt(i);

    if (ch === 1 || ch === 2 || ch === 3) {
      flushText();
      const kc = macro.charCodeAt(i + 1);
      steps.push({
        id: crypto.randomUUID(),
        type: ch === 1 ? 'tap' : ch === 2 ? 'down' : 'up',
        keycode: kc,
      });
      i += 2;
    } else if (ch === 4) {
      flushText();
      // delay: 2 bytes follow (high, low)
      const hi = macro.charCodeAt(i + 1);
      const lo = macro.charCodeAt(i + 2);
      steps.push({
        id: crypto.randomUUID(),
        type: 'delay',
        delay: (hi << 8) | lo,
      });
      i += 3;
    } else {
      textBuf += macro.charAt(i);
      i++;
    }
  }
  flushText();
  return steps;
}

// 步骤编码为 VIA 宏字符串
function encodeMacroSteps(steps: MacroStep[]): string {
  let result = '';
  for (const step of steps) {
    switch (step.type) {
      case 'tap':
        result += String.fromCharCode(1, step.keycode || 0);
        break;
      case 'down':
        result += String.fromCharCode(2, step.keycode || 0);
        break;
      case 'up':
        result += String.fromCharCode(3, step.keycode || 0);
        break;
      case 'delay': {
        const ms = step.delay || 0;
        result += String.fromCharCode(4, (ms >> 8) & 0xFF, ms & 0xFF);
        break;
      }
      case 'text':
        result += step.text || '';
        break;
    }
  }
  return result;
}

// 样式
const P = {
  panel: {
    display: 'flex', flexDirection: 'column' as const,
    padding: '16px 24px', flex: 1, overflowY: 'auto' as const,
  },
  header: {
    display: 'flex', justifyContent: 'space-between' as const,
    alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' as const, gap: 8,
  },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 },
  card: {
    background: '#141428', borderRadius: 12,
    border: '1px solid rgba(255,255,255,0.08)',
    padding: 16, display: 'flex', flexDirection: 'column' as const,
    transition: 'border-color 0.2s',
  },
  cardActive: {
    background: '#141428', borderRadius: 12,
    border: '1px solid rgba(0,210,255,0.4)',
    padding: 16, display: 'flex', flexDirection: 'column' as const,
    boxShadow: '0 0 12px rgba(0,210,255,0.1)',
  },
  btn: {
    padding: '5px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)',
    background: '#1e1e3a', color: '#c0c0d0', fontSize: 12, cursor: 'pointer',
  },
  input: {
    padding: '6px 10px', background: '#1e1e3a',
    border: '1px solid rgba(255,255,255,0.1)',
    color: '#e8e8f0', borderRadius: 6, fontSize: 13, outline: 'none',
    width: '100%',
  },
  stepRow: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '6px 8px', background: '#1a1a30', borderRadius: 6,
    marginBottom: 4, fontSize: 12,
  },
  tag: {
    padding: '2px 6px', borderRadius: 4, fontSize: 11, fontWeight: 700 as const,
  },
};

const STEP_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  tap: { bg: '#1a3a2a', color: '#6bff6b', label: '按键' },
  down: { bg: '#1a2a3a', color: '#6bb5ff', label: '按下' },
  up: { bg: '#3a2a1a', color: '#ffb56b', label: '释放' },
  delay: { bg: '#3a1a3a', color: '#d06bff', label: '延迟' },
  text: { bg: '#2a2a1a', color: '#ffff6b', label: '文本' },
};

export default function MacroPanel() {
  const device = useKeyboardStore(s => s.device);
  const showToast = useKeyboardStore(s => s.showToast);
  const [macroCount, setMacroCount] = useState(0);
  const [bufferSize, setBufferSize] = useState(0);
  const [macros, setMacros] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMacro, setSelectedMacro] = useState<number | null>(null);
  const [steps, setSteps] = useState<MacroStep[]>([]);
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);
  const recordRef = useRef<MacroStep[]>([]);

  // 加载宏数据
  const loadMacros = useCallback(async () => {
    if (!device) return;
    setLoading(true);
    try {
      if (isMockMode()) {
        setMacroCount(16);
        setBufferSize(512);
        setMacros(Array(16).fill(''));
      } else {
        const count = await getMacroCount();
        const size = await getMacroBufferSize();
        setMacroCount(count);
        setBufferSize(size);
        const buffer = await readFullMacroBuffer();
        const parsed = parseMacroBuffer(buffer, count);
        setMacros(parsed);
      }
    } catch (err) {
      console.error('读取宏失败:', err);
      showToast('读取宏失败: ' + (err as Error).message);
    }
    setLoading(false);
  }, [device, showToast]);

  useEffect(() => { loadMacros(); }, [loadMacros]);

  // 选择宏
  const selectMacro = (idx: number) => {
    setSelectedMacro(idx);
    setSteps(parseMacroString(macros[idx] || ''));
    setRecording(false);
  };

  // 保存当前编辑的宏
  const saveMacro = () => {
    if (selectedMacro === null) return;
    const newMacros = [...macros];
    newMacros[selectedMacro] = encodeMacroSteps(steps);
    setMacros(newMacros);
  };

  // 写入全部宏到键盘
  const writeAllMacros = async () => {
    saveMacro();
    setSaving(true);
    try {
      const newMacros = [...macros];
      if (selectedMacro !== null) {
        newMacros[selectedMacro] = encodeMacroSteps(steps);
      }
      const buffer = encodeMacroBuffer(newMacros, bufferSize);
      if (!isMockMode()) {
        await writeFullMacroBuffer(buffer);
      }
      setMacros(newMacros);
      showToast('宏已写入键盘');
    } catch (err) {
      showToast('写入失败: ' + (err as Error).message);
    }
    setSaving(false);
  };

  // 添加步骤
  const addStep = (type: MacroStep['type']) => {
    const newStep: MacroStep = {
      id: crypto.randomUUID(), type,
      ...(type === 'delay' ? { delay: 100 } : {}),
      ...(type === 'text' ? { text: '' } : {}),
      ...(type === 'tap' || type === 'down' || type === 'up' ? { keycode: 0x04 } : {}),
    };
    setSteps([...steps, newStep]);
  };

  const removeStep = (id: string) => {
    setSteps(steps.filter(s => s.id !== id));
  };

  const updateStep = (id: string, updates: Partial<MacroStep>) => {
    setSteps(steps.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  // 录制
  const toggleRecording = () => {
    if (recording) {
      setRecording(false);
      setSteps([...steps, ...recordRef.current]);
      recordRef.current = [];
    } else {
      recordRef.current = [];
      setRecording(true);
    }
  };

  useEffect(() => {
    if (!recording) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const kc = BROWSER_KEY_TO_QMK[e.code];
      if (kc !== undefined) {
        recordRef.current.push({ id: crypto.randomUUID(), type: 'tap', keycode: kc });
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording]);

  // 导出/导入
  const handleExport = () => {
    saveMacro();
    const data = { macroCount, macros: macros.map((m, i) => ({
      index: i, raw: m, steps: parseMacroString(m),
      isEmpty: !m,
    }))};
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `macros-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('宏配置已导出');
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (data.macros && Array.isArray(data.macros)) {
          const newMacros = [...macros];
          for (const m of data.macros) {
            if (m.index < newMacros.length && m.raw) {
              newMacros[m.index] = m.raw;
            }
          }
          setMacros(newMacros);
          if (selectedMacro !== null) {
            setSteps(parseMacroString(newMacros[selectedMacro] || ''));
          }
          showToast('宏配置已导入（需点击"写入键盘"保存）');
        }
      } catch { showToast('导入失败：文件格式错误'); }
    };
    input.click();
  };

  // 计算 buffer 使用量
  const usedBytes = macros.reduce((sum, m) => sum + m.length + 1, 0);

  if (!device) {
    return (
      <div style={{ padding: 40, color: '#6a6a80', textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
        <span style={{ fontSize: 48 }}>📝</span>
        <p>请先连接键盘设备。</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ padding: 40, color: '#6a6a80', textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        <div className="loading-spinner" />
        <p>正在读取宏配置...</p>
      </div>
    );
  }

  return (
    <div style={P.panel}>
      {/* Header */}
      <div style={P.header}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={P.btn} onClick={handleExport}>📤 导出宏</button>
          <button style={P.btn} onClick={handleImport}>📥 导入宏</button>
          <button style={P.btn} onClick={loadMacros}>🔄 重新读取</button>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#6a6a80' }}>
            Buffer: {usedBytes}/{bufferSize} 字节
          </span>
          <button className="btn btn-sm btn-primary" onClick={writeAllMacros} disabled={saving}>
            {saving ? '⏳ 写入中...' : '💾 写入键盘'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 20, flex: 1, minHeight: 0 }}>
        {/* 左侧: 宏列表 */}
        <div style={{ width: 220, flexShrink: 0, overflowY: 'auto' }}>
          <div style={{ fontSize: 13, color: '#8888aa', fontWeight: 600, marginBottom: 8 }}>
            宏列表 ({macroCount} 个)
          </div>
          {macros.map((m, i) => (
            <button key={i} onClick={() => selectMacro(i)} style={{
              display: 'flex', alignItems: 'center', gap: 8, width: '100%',
              padding: '8px 12px', marginBottom: 4, borderRadius: 8, border: 'none',
              background: selectedMacro === i ? '#1a2a3a' : 'transparent',
              color: selectedMacro === i ? '#00d2ff' : m ? '#c0c0d0' : '#4a4a60',
              cursor: 'pointer', fontSize: 13, textAlign: 'left',
              borderLeft: selectedMacro === i ? '3px solid #00d2ff' : '3px solid transparent',
            }}>
              <span style={{ fontWeight: 600, minWidth: 36 }}>M{i}</span>
              <span style={{
                flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                fontSize: 11, color: m ? '#8888aa' : '#3a3a50',
              }}>
                {m ? `${parseMacroString(m).length} 步骤` : '空'}
              </span>
            </button>
          ))}
        </div>

        {/* 右侧: 编辑器 */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          {selectedMacro !== null ? (
            <>
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                marginBottom: 12,
              }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: '#e8e8f0' }}>
                  编辑宏 M{selectedMacro}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={toggleRecording} style={{
                    ...P.btn,
                    background: recording ? '#3a1a1a' : '#1e1e3a',
                    color: recording ? '#ff6b6b' : '#c0c0d0',
                    borderColor: recording ? 'rgba(255,107,107,0.3)' : 'rgba(255,255,255,0.12)',
                  }}>
                    {recording ? '⏹ 停止录制' : '⏺ 录制按键'}
                  </button>
                  <button onClick={() => setSteps([])} style={P.btn}>🗑️ 清空</button>
                </div>
              </div>

              {recording && (
                <div style={{
                  padding: '8px 12px', background: '#2a1a1a', borderRadius: 6,
                  marginBottom: 8, fontSize: 12, color: '#ff8888',
                  border: '1px solid rgba(255,107,107,0.2)',
                }}>
                  🔴 录制中 — 按键盘上的键来添加宏步骤，点击"停止录制"结束
                </div>
              )}

              {/* 步骤列表 */}
              <div style={{ flex: 1, overflowY: 'auto', marginBottom: 12 }}>
                {steps.length === 0 && !recording ? (
                  <div style={{
                    padding: 32, textAlign: 'center', color: '#4a4a60', fontSize: 13,
                    border: '1px dashed rgba(255,255,255,0.08)', borderRadius: 8,
                  }}>
                    宏为空。点击下方按钮添加动作，或点击"录制按键"录入。
                  </div>
                ) : (
                  steps.map((step, i) => (
                    <div key={step.id} style={P.stepRow}>
                      <span style={{
                        fontSize: 11, color: '#4a4a60', minWidth: 20, textAlign: 'right',
                      }}>{i + 1}</span>
                      <span style={{
                        ...P.tag,
                        background: STEP_COLORS[step.type]?.bg,
                        color: STEP_COLORS[step.type]?.color,
                      }}>{STEP_COLORS[step.type]?.label}</span>

                      {(step.type === 'tap' || step.type === 'down' || step.type === 'up') && (
                        <select value={step.keycode || 0x04}
                          onChange={e => updateStep(step.id, { keycode: parseInt(e.target.value) })}
                          style={{
                            padding: '2px 6px', background: '#1e1e3a',
                            border: '1px solid rgba(255,255,255,0.1)',
                            color: '#e8e8f0', borderRadius: 4, fontSize: 12,
                          }}>
                          {Object.entries(KC_NAMES).map(([kc, name]) => (
                            <option key={kc} value={kc}>{name}</option>
                          ))}
                        </select>
                      )}

                      {step.type === 'delay' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input type="number" value={step.delay || 0} min={0} max={9999}
                            onChange={e => updateStep(step.id, { delay: parseInt(e.target.value) || 0 })}
                            style={{
                              width: 60, padding: '2px 6px', background: '#1e1e3a',
                              border: '1px solid rgba(255,255,255,0.1)',
                              color: '#e8e8f0', borderRadius: 4, fontSize: 12,
                            }} />
                          <span style={{ fontSize: 11, color: '#6a6a80' }}>ms</span>
                        </div>
                      )}

                      {step.type === 'text' && (
                        <input type="text" value={step.text || ''}
                          onChange={e => updateStep(step.id, { text: e.target.value })}
                          placeholder="输入文本..."
                          style={{
                            flex: 1, padding: '2px 6px', background: '#1e1e3a',
                            border: '1px solid rgba(255,255,255,0.1)',
                            color: '#e8e8f0', borderRadius: 4, fontSize: 12,
                          }} />
                      )}

                      <button onClick={() => removeStep(step.id)} style={{
                        marginLeft: 'auto', background: 'none', border: 'none',
                        color: '#4a4a60', cursor: 'pointer', fontSize: 14,
                        padding: '0 4px',
                      }} title="删除">✕</button>
                    </div>
                  ))
                )}
              </div>

              {/* 添加步骤 */}
              <div style={{
                display: 'flex', gap: 6, padding: '12px 0',
                borderTop: '1px solid rgba(255,255,255,0.06)',
              }}>
                <span style={{ fontSize: 12, color: '#6a6a80', lineHeight: '28px' }}>添加:</span>
                <button onClick={() => addStep('tap')} style={{
                  ...P.btn, background: '#1a3a2a', color: '#6bff6b',
                  borderColor: 'rgba(107,255,107,0.2)',
                }}>按键</button>
                <button onClick={() => addStep('down')} style={{
                  ...P.btn, background: '#1a2a3a', color: '#6bb5ff',
                  borderColor: 'rgba(107,181,255,0.2)',
                }}>按下</button>
                <button onClick={() => addStep('up')} style={{
                  ...P.btn, background: '#3a2a1a', color: '#ffb56b',
                  borderColor: 'rgba(255,181,107,0.2)',
                }}>释放</button>
                <button onClick={() => addStep('delay')} style={{
                  ...P.btn, background: '#3a1a3a', color: '#d06bff',
                  borderColor: 'rgba(208,107,255,0.2)',
                }}>延迟</button>
                <button onClick={() => addStep('text')} style={{
                  ...P.btn, background: '#2a2a1a', color: '#ffff6b',
                  borderColor: 'rgba(255,255,107,0.2)',
                }}>文本</button>
              </div>

              {/* 组合键快捷添加 */}
              <div style={{
                display: 'flex', gap: 6, flexWrap: 'wrap',
                padding: '8px 0',
                borderTop: '1px solid rgba(255,255,255,0.06)',
              }}>
                <span style={{ fontSize: 12, color: '#6a6a80', lineHeight: '28px', width: '100%' }}>常用组合键:</span>
                {[
                  { label: 'Ctrl+C', keys: [{ type: 'down' as const, keycode: 0xE0 }, { type: 'tap' as const, keycode: 0x06 }, { type: 'up' as const, keycode: 0xE0 }] },
                  { label: 'Ctrl+V', keys: [{ type: 'down' as const, keycode: 0xE0 }, { type: 'tap' as const, keycode: 0x19 }, { type: 'up' as const, keycode: 0xE0 }] },
                  { label: 'Ctrl+X', keys: [{ type: 'down' as const, keycode: 0xE0 }, { type: 'tap' as const, keycode: 0x1B }, { type: 'up' as const, keycode: 0xE0 }] },
                  { label: 'Ctrl+Z', keys: [{ type: 'down' as const, keycode: 0xE0 }, { type: 'tap' as const, keycode: 0x1D }, { type: 'up' as const, keycode: 0xE0 }] },
                  { label: 'Ctrl+A', keys: [{ type: 'down' as const, keycode: 0xE0 }, { type: 'tap' as const, keycode: 0x04 }, { type: 'up' as const, keycode: 0xE0 }] },
                  { label: 'Ctrl+S', keys: [{ type: 'down' as const, keycode: 0xE0 }, { type: 'tap' as const, keycode: 0x16 }, { type: 'up' as const, keycode: 0xE0 }] },
                  { label: 'Alt+Tab', keys: [{ type: 'down' as const, keycode: 0xE2 }, { type: 'tap' as const, keycode: 0x2B }, { type: 'up' as const, keycode: 0xE2 }] },
                  { label: 'Win+D', keys: [{ type: 'down' as const, keycode: 0xE3 }, { type: 'tap' as const, keycode: 0x07 }, { type: 'up' as const, keycode: 0xE3 }] },
                ].map(combo => (
                  <button key={combo.label} onClick={() => {
                    const newSteps = combo.keys.map(k => ({
                      id: crypto.randomUUID(), ...k,
                    }));
                    setSteps([...steps, ...newSteps]);
                  }} style={{ ...P.btn, fontSize: 11 }}>
                    {combo.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexDirection: 'column', gap: 12, color: '#4a4a60',
            }}>
              <span style={{ fontSize: 48 }}>📝</span>
              <p>选择左侧的宏槽位开始编辑</p>
              <p style={{ fontSize: 12 }}>
                支持 {macroCount} 个宏，共 {bufferSize} 字节存储空间
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 浏览器按键码 → QMK keycode 映射
const BROWSER_KEY_TO_QMK: Record<string, number> = {
  KeyA: 0x04, KeyB: 0x05, KeyC: 0x06, KeyD: 0x07, KeyE: 0x08, KeyF: 0x09,
  KeyG: 0x0A, KeyH: 0x0B, KeyI: 0x0C, KeyJ: 0x0D, KeyK: 0x0E, KeyL: 0x0F,
  KeyM: 0x10, KeyN: 0x11, KeyO: 0x12, KeyP: 0x13, KeyQ: 0x14, KeyR: 0x15,
  KeyS: 0x16, KeyT: 0x17, KeyU: 0x18, KeyV: 0x19, KeyW: 0x1A, KeyX: 0x1B,
  KeyY: 0x1C, KeyZ: 0x1D,
  Digit1: 0x1E, Digit2: 0x1F, Digit3: 0x20, Digit4: 0x21, Digit5: 0x22,
  Digit6: 0x23, Digit7: 0x24, Digit8: 0x25, Digit9: 0x26, Digit0: 0x27,
  Enter: 0x28, Escape: 0x29, Backspace: 0x2A, Tab: 0x2B, Space: 0x2C,
  Minus: 0x2D, Equal: 0x2E, BracketLeft: 0x2F, BracketRight: 0x30, Backslash: 0x31,
  Semicolon: 0x33, Quote: 0x34, Backquote: 0x35,
  Comma: 0x36, Period: 0x37, Slash: 0x38,
  F1: 0x3A, F2: 0x3B, F3: 0x3C, F4: 0x3D, F5: 0x3E, F6: 0x3F,
  F7: 0x40, F8: 0x41, F9: 0x42, F10: 0x43, F11: 0x44, F12: 0x45,
  Insert: 0x49, Home: 0x4A, PageUp: 0x4B, Delete: 0x4C, End: 0x4D, PageDown: 0x4E,
  ArrowRight: 0x4F, ArrowLeft: 0x50, ArrowDown: 0x51, ArrowUp: 0x52,
};
