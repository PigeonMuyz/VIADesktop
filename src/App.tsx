// VIA Desktop - 主应用组件

import { useEffect, useCallback, useState } from 'react';
import { useKeyboardStore, type AppTab } from './store/keyboard-store';
import KeyboardLayout from './components/KeyboardLayout/KeyboardLayout';
import KeyPicker from './components/KeyPicker/KeyPicker';
import DevicePanel from './components/DevicePanel/DevicePanel';
import LightingPanel from './components/LightingPanel/LightingPanel';
import PresetMatcher from './components/PresetMatcher/PresetMatcher';
import { isWebHIDSupported, exportDeviceData, isMockMode } from './lib/hid-device';

const TABS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'configure', label: '按键配置', icon: '⌨️' },
  { id: 'lighting', label: '灯效控制', icon: '💡' },
  { id: 'macros', label: '宏定义', icon: '📝' },
  { id: 'presets', label: '预设管理', icon: '📦' },
  { id: 'settings', label: '设置', icon: '⚙️' },
];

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
                  {keyDetectionEnabled && (
                    <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span className="dot" style={{ background: 'var(--accent-primary)' }} /> 按键检测中
                    </span>
                  )}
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
          <div style={{
            flex: 1, display: 'flex', alignItems: 'center',
            justifyContent: 'center', flexDirection: 'column',
            gap: 12, color: 'var(--text-muted)'
          }}>
            <span style={{ fontSize: 48 }}>🚧</span>
            <span style={{ fontSize: '1.15rem' }}>宏定义功能开发中</span>
            <span style={{ fontSize: '0.85rem' }}>即将支持录制和编辑按键宏</span>
          </div>
        )}

        {activeTab === 'presets' && <PresetMatcher />}

        {activeTab === 'settings' && (
          <div style={{ padding: 24, maxWidth: 640, overflowY: 'auto' }}>
            <h2 style={{ marginBottom: 20, fontSize: '1.3rem' }}>⚙️ 设置</h2>

            {/* UI 缩放 */}
            <div className="setting-group">
              <h3 className="setting-title">界面缩放</h3>
              <div className="setting-item">
                <div>
                  <div className="setting-label">UI 缩放比例</div>
                  <div className="setting-desc">
                    调整整体界面大小，适配不同分辨率和 DPI 缩放。
                    <br />
                    <span style={{ color: 'var(--text-muted)' }}>
                      💡 Windows 高 DPI 屏幕建议设为 120%-150%
                    </span>
                  </div>
                </div>
                <select
                  value={uiScale}
                  onChange={(e) => setUiScale(parseFloat(e.target.value))}
                  style={{
                    padding: '6px 12px',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    minWidth: 80,
                  }}
                >
                  {UI_SCALE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 写入设置 */}
            <div className="setting-group">
              <h3 className="setting-title">写入行为</h3>
              <label className="setting-item" style={{ cursor: 'pointer' }}>
                <div>
                  <div className="setting-label">自动写入键盘</div>
                  <div className="setting-desc">
                    修改按键映射时自动发送到键盘，无需手动点击"写入键盘"按钮。
                    <br />
                    <span style={{ color: 'var(--warning)' }}>
                      ⚠️ 不建议在实验阶段开启，可能导致误操作
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoWrite}
                  onChange={(e) => setAutoWrite(e.target.checked)}
                  className="setting-toggle"
                />
              </label>
            </div>

            {/* 按键检测 */}
            <div className="setting-group">
              <h3 className="setting-title">按键检测</h3>
              <label className="setting-item" style={{ cursor: 'pointer' }}>
                <div>
                  <div className="setting-label">物理按键选中</div>
                  <div className="setting-desc">
                    在按键配置页面，直接在键盘上按下对应按键即可自动选中该键。
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={keyDetectionEnabled}
                  onChange={(e) => setKeyDetection(e.target.checked)}
                  className="setting-toggle"
                />
              </label>
            </div>

            {/* 设备信息与数据导出 */}
            {device && definition && (
              <div className="setting-group">
                <h3 className="setting-title">设备信息</h3>
                <div className="setting-info">
                  <div><span>名称</span><span>{definition.name}</span></div>
                  <div><span>VID / PID</span><span>{definition.vendorId} / {definition.productId}</span></div>
                  <div><span>矩阵</span><span>{definition.matrix.rows} × {definition.matrix.cols}</span></div>
                  <div><span>层数</span><span>{layers}</span></div>
                  {definition.customKeycodes && (
                    <div><span>自定义键</span><span>{definition.customKeycodes.length} 个</span></div>
                  )}
                </div>
                <div style={{ marginTop: 16, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                  <ExportDeviceDataButton definition={definition} />
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
