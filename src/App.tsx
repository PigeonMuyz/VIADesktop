// VIA Desktop - 主应用组件

import { useEffect, useCallback, useState } from 'react';
import { useKeyboardStore, type AppTab } from './store/keyboard-store';
import KeyboardLayout from './components/KeyboardLayout/KeyboardLayout';
import KeyPicker from './components/KeyPicker/KeyPicker';
import DevicePanel from './components/DevicePanel/DevicePanel';
import LightingPanel from './components/LightingPanel/LightingPanel';
import MacroPanel from './components/MacroPanel/MacroPanel';
import PresetMatcher from './components/PresetMatcher/PresetMatcher';
import { isWebHIDSupported, exportDeviceData, isMockMode } from './lib/hid-device';

const TABS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'configure', label: '按键配置', icon: '⌨️' },
  { id: 'lighting', label: '灯效控制', icon: '💡' },
  { id: 'macros', label: '宏定义', icon: '📝' },
  { id: 'settings', label: '设置', icon: '⚙️' },
];

// 设置页卡片样式
const cardStyle: React.CSSProperties = {
  background: '#141428', borderRadius: 12,
  border: '1px solid rgba(255,255,255,0.08)',
  padding: '20px 20px 12px', display: 'flex', flexDirection: 'column',
};
const cardTitleStyle: React.CSSProperties = {
  fontSize: 15, fontWeight: 700, color: '#e8e8f0',
  marginBottom: 14, paddingBottom: 12, lineHeight: '24px',
  borderBottom: '1px solid rgba(255,255,255,0.06)',
};
const settingRowStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  padding: '10px 0', gap: 12,
};
const settingLabelStyle: React.CSSProperties = {
  fontSize: 13, fontWeight: 600, color: '#c0c0d0', lineHeight: '20px',
};
const settingDescStyle: React.CSSProperties = {
  fontSize: 12, color: '#7b7b95', lineHeight: '18px', marginTop: 2,
};
const selectStyle: React.CSSProperties = {
  padding: '5px 8px', background: '#1e1e3a',
  border: '1px solid rgba(255,255,255,0.1)',
  color: '#e8e8f0', borderRadius: 6, fontSize: 13,
  cursor: 'pointer', minWidth: 80,
};

const UI_SCALE_OPTIONS = [
  { value: 0.8, label: '80%' },
  { value: 0.9, label: '90%' },
  { value: 1.0, label: '100%' },
  { value: 1.1, label: '110%' },
  { value: 1.2, label: '120%' },
  { value: 1.3, label: '130%' },
  { value: 1.5, label: '150%' },
];

// --- 设备数据导出按钮 ---
function ExportDeviceDataButton({ definition }: { definition: import('./types/keyboard').KeyboardDefinition }) {
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState('');
  const showToast = useKeyboardStore(s => s.showToast);

  const handleExport = async () => {
    if (isMockMode()) {
      showToast('模拟模式下无法导出真实设备数据，请连接实体键盘');
      return;
    }
    setExporting(true);
    setProgress('正在读取...');
    try {
      await exportDeviceData(definition, setProgress);
      showToast('设备数据已下载');
    } catch (err) {
      showToast('导出失败: ' + (err as Error).message);
    }
    setExporting(false);
    setProgress('');
  };

  return (
    <div>
      <div className="setting-label">📦 导出设备原始数据</div>
      <div className="setting-desc" style={{ marginBottom: 8 }}>
        读取键盘固件中的全部 keymap、灯效配置等 HID 数据，保存为 JSON 文件用于分析调试。
      </div>
      <button
        className="btn btn-sm"
        onClick={handleExport}
        disabled={exporting}
        style={{ marginBottom: progress ? 8 : 0 }}
      >
        {exporting ? '⏳ 正在读取...' : '📥 导出设备数据'}
      </button>
      {progress && (
        <div style={{
          fontSize: '0.8rem', color: 'var(--accent-primary)',
          fontFamily: 'var(--font-mono)', padding: '4px 0',
        }}>
          {progress}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const activeTab = useKeyboardStore(s => s.activeTab);
  const setActiveTab = useKeyboardStore(s => s.setActiveTab);
  const isLoading = useKeyboardStore(s => s.isLoading);
  const device = useKeyboardStore(s => s.device);
  const definition = useKeyboardStore(s => s.definition);
  const layers = useKeyboardStore(s => s.layers);
  const currentLayer = useKeyboardStore(s => s.currentLayer);
  const setCurrentLayer = useKeyboardStore(s => s.setCurrentLayer);
  const connectDevice = useKeyboardStore(s => s.connectDevice);
  const disconnectCurrentDevice = useKeyboardStore(s => s.disconnectCurrentDevice);
  const toastMessage = useKeyboardStore(s => s.toastMessage);
  const initApp = useKeyboardStore(s => s.initApp);
  const isDirty = useKeyboardStore(s => s.isDirty);
  const isWriting = useKeyboardStore(s => s.isWriting);
  const writeToKeyboard = useKeyboardStore(s => s.writeToKeyboard);
  const autoWrite = useKeyboardStore(s => s.autoWrite);
  const setAutoWrite = useKeyboardStore(s => s.setAutoWrite);
  const keyDetectionEnabled = useKeyboardStore(s => s.keyDetectionEnabled);
  const setKeyDetection = useKeyboardStore(s => s.setKeyDetection);
  const handlePhysicalKeyPress = useKeyboardStore(s => s.handlePhysicalKeyPress);
  const uiScale = useKeyboardStore(s => s.uiScale);
  const setUiScale = useKeyboardStore(s => s.setUiScale);

  useEffect(() => {
    // 初始化时应用保存的 UI 缩放
    document.documentElement.style.setProperty('--ui-scale', String(uiScale));
    initApp();
  }, [initApp, uiScale]);

  // 物理按键检测
  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (!keyDetectionEnabled) return;
    e.preventDefault();
    e.stopPropagation();
    handlePhysicalKeyPress(e.code);
  }, [keyDetectionEnabled, handlePhysicalKeyPress]);

  useEffect(() => {
    if (keyDetectionEnabled) {
      window.addEventListener('keydown', onKeyDown, true);
      return () => window.removeEventListener('keydown', onKeyDown, true);
    }
  }, [keyDetectionEnabled, onKeyDown]);

  if (isLoading) {
    return (
      <div className="app">
        <div className="loading">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  const hasKeyboard = device && definition;

  return (
    <div className="app">
      {toastMessage && <div className="toast">{toastMessage}</div>}

      {/* Header */}
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">V</div>
          <span className="header-title">VIA Desktop</span>
        </div>

        <div className="header-device">
          {hasKeyboard && (
            <button
              className={`btn btn-sm ${isDirty ? 'btn-primary write-pulse' : ''}`}
              onClick={writeToKeyboard}
              disabled={isWriting || !isDirty}
              title={autoWrite ? '自动写入已开启' : isDirty ? '有未保存的修改' : '无修改'}
            >
              {isWriting ? '⏳ 写入中...' : isDirty ? '💾 写入键盘' : '✓ 已同步'}
            </button>
          )}

          {hasKeyboard && activeTab === 'configure' && (
            <button
              className={`btn btn-sm ${keyDetectionEnabled ? 'btn-active' : ''}`}
              onClick={() => setKeyDetection(!keyDetectionEnabled)}
              title={keyDetectionEnabled ? '点击关闭按键检测' : '按键盘上的键自动选中对应按键'}
            >
              {keyDetectionEnabled ? '🎯 检测中' : '🎯 检测'}
            </button>
          )}

          {device ? (
            <>
              <div className="device-status connected">
                <span className="dot" />
                <span className="device-name">{device.productName}</span>
              </div>
              <button className="btn btn-sm btn-danger" onClick={disconnectCurrentDevice}>
                断开
              </button>
            </>
          ) : (
            <>
              <div className="device-status">
                <span className="dot" />
                <span>未连接</span>
              </div>
              {isWebHIDSupported() && (
                <button className="btn btn-sm btn-primary" onClick={connectDevice}>
                  连接键盘
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* Navigation */}
      <nav className="nav-tabs">
        {TABS.map(tab => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'configure' && (
          hasKeyboard ? (
            <div className="configure-layout">
              {/* 左侧：键盘布局 */}
              <div className="configure-main">
                <div className="layer-bar">
                  <span className="layer-bar-label">Layer</span>
                  {Array.from({ length: layers }, (_, i) => (
                    <button
                      key={i}
                      className={`layer-btn ${currentLayer === i ? 'active' : ''}`}
                      onClick={() => setCurrentLayer(i)}
                    >
                      {i}
                    </button>
                  ))}

                  <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                    {keyDetectionEnabled && (
                      <span style={{ fontSize: '0.85rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span className="dot" style={{ background: 'var(--accent-primary)' }} /> 按键检测中
                      </span>
                    )}
                    <button className="btn btn-sm" style={{ padding: '2px 8px', fontSize: 11 }}
                      onClick={() => {
                        const { keymap: km } = useKeyboardStore.getState();
                        const data = { layers, keymap: km, definition: definition?.name, exportedAt: new Date().toISOString() };
                        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `keymap-backup-${new Date().toISOString().slice(0, 10)}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      title="导出当前全部层的按键配置">📤 备份
                    </button>
                    <button className="btn btn-sm" style={{ padding: '2px 8px', fontSize: 11 }}
                      onClick={() => {
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = '.json';
                        input.onchange = async (e) => {
                          const file = (e.target as HTMLInputElement).files?.[0];
                          if (!file) return;
                          try {
                            const text = await file.text();
                            const data = JSON.parse(text);
                            if (data.keymap && Array.isArray(data.keymap)) {
                              useKeyboardStore.getState().restoreKeymap(data.keymap);
                            }
                          } catch { useKeyboardStore.getState().showToast('导入失败：文件格式错误'); }
                        };
                        input.click();
                      }}
                      title="从备份文件恢复按键配置">📥 恢复
                    </button>
                  </div>
                </div>
                <KeyboardLayout />
              </div>

              {/* 右侧：按键选择器 */}
              <div className="configure-sidebar">
                <KeyPicker />
              </div>
            </div>
          ) : (
            <DevicePanel />
          )
        )}

        {activeTab === 'lighting' && (
          hasKeyboard ? <LightingPanel /> : <DevicePanel />
        )}

        {activeTab === 'macros' && (
          hasKeyboard ? <MacroPanel /> : <DevicePanel />
        )}

        {activeTab === 'settings' && (
          <div style={{ padding: '16px 24px', flex: 1, overflowY: 'auto' }}>
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20,
            }}>
              {/* 预设管理 */}
              <div style={cardStyle}>
                <div style={cardTitleStyle}>📦 预设管理</div>
                <PresetMatcher />
              </div>

              {/* 界面缩放 */}
              <div style={cardStyle}>
                <div style={cardTitleStyle}>🖥️ 界面缩放</div>
                <div style={settingRowStyle}>
                  <div>
                    <div style={settingLabelStyle}>UI 缩放比例</div>
                    <div style={settingDescStyle}>
                      调整整体界面大小，适配不同分辨率和 DPI。
                      <br />Windows 高 DPI 建议 120%-150%
                    </div>
                  </div>
                  <select value={uiScale} onChange={(e) => setUiScale(parseFloat(e.target.value))}
                    style={selectStyle}>
                    {UI_SCALE_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 写入行为 */}
              <div style={cardStyle}>
                <div style={cardTitleStyle}>⌨️ 写入行为</div>
                <label style={{ ...settingRowStyle, cursor: 'pointer' }}>
                  <div>
                    <div style={settingLabelStyle}>自动写入键盘</div>
                    <div style={settingDescStyle}>
                      修改按键映射时自动发送到键盘。
                      <span style={{ color: '#ffa502' }}>⚠️ 实验阶段不建议开启</span>
                    </div>
                  </div>
                  <input type="checkbox" checked={autoWrite}
                    onChange={(e) => setAutoWrite(e.target.checked)}
                    className="setting-toggle" />
                </label>
                <label style={{ ...settingRowStyle, cursor: 'pointer', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div>
                    <div style={settingLabelStyle}>物理按键检测</div>
                    <div style={settingDescStyle}>在按键配置页面按键自动选中对应按键。</div>
                  </div>
                  <input type="checkbox" checked={keyDetectionEnabled}
                    onChange={(e) => setKeyDetection(e.target.checked)}
                    className="setting-toggle" />
                </label>
              </div>

              {/* 设备信息 */}
              {device && definition && (
                <div style={cardStyle}>
                  <div style={cardTitleStyle}>📋 设备信息</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      ['名称', definition.name],
                      ['VID / PID', `${definition.vendorId} / ${definition.productId}`],
                      ['矩阵', `${definition.matrix.rows} × ${definition.matrix.cols}`],
                      ['层数', String(layers)],
                      ...(definition.customKeycodes ? [['自定义键', `${definition.customKeycodes.length} 个`]] : []),
                    ].map(([k, v]) => (
                      <div key={k as string} style={{
                        display: 'flex', justifyContent: 'space-between',
                        fontSize: 13, padding: '4px 0',
                      }}>
                        <span style={{ color: '#8888aa' }}>{k}</span>
                        <span style={{ color: '#e8e8f0', fontFamily: 'monospace' }}>{v}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <ExportDeviceDataButton definition={definition} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
