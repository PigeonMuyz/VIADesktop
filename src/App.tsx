// VIA Desktop - 主应用组件

import { useEffect, useCallback } from 'react';
import { useKeyboardStore, type AppTab } from './store/keyboard-store';
import KeyboardLayout from './components/KeyboardLayout/KeyboardLayout';
import KeyPicker from './components/KeyPicker/KeyPicker';
import DevicePanel from './components/DevicePanel/DevicePanel';
import LightingPanel from './components/LightingPanel/LightingPanel';
import PresetMatcher from './components/PresetMatcher/PresetMatcher';
import { isWebHIDSupported } from './lib/hid-device';

const TABS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'configure', label: '按键配置', icon: '⌨️' },
  { id: 'lighting', label: '灯效控制', icon: '💡' },
  { id: 'macros', label: '宏定义', icon: '📝' },
  { id: 'presets', label: '预设管理', icon: '📦' },
  { id: 'settings', label: '设置', icon: '⚙️' },
];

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

  useEffect(() => {
    initApp();
  }, [initApp]);

  // 物理按键检测
  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (!keyDetectionEnabled) return;
    // 阻止默认行为，防止输入框等被干扰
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
      {/* Toast */}
      {toastMessage && <div className="toast">{toastMessage}</div>}

      {/* Header */}
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">V</div>
          <span className="header-title">VIA Desktop</span>
        </div>

        <div className="header-device">
          {/* 写入键盘按钮 */}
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

          {/* 按键检测开关 */}
          {hasKeyboard && activeTab === 'configure' && (
            <button
              className={`btn btn-sm ${keyDetectionEnabled ? 'btn-active' : ''}`}
              onClick={() => setKeyDetection(!keyDetectionEnabled)}
              title={keyDetectionEnabled ? '点击关闭按键检测（当前: 按键盘上的键自动选中）' : '点击开启按键检测（在键盘上按键可自动选中对应按键）'}
            >
              {keyDetectionEnabled ? '🎯 检测中' : '🎯 按键检测'}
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

      {/* Navigation Tabs */}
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
            <>
              {/* Layer Selector */}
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

                {/* 按键检测提示 */}
                {keyDetectionEnabled && (
                  <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="dot" style={{ background: 'var(--accent)' }} /> 按键检测已开启 - 在键盘上按键可自动选中
                  </span>
                )}
              </div>

              {/* Keyboard Visual */}
              <KeyboardLayout />

              {/* Key Picker */}
              <KeyPicker />
            </>
          ) : (
            <DevicePanel />
          )
        )}

        {activeTab === 'lighting' && (
          hasKeyboard ? (
            <LightingPanel />
          ) : (
            <DevicePanel />
          )
        )}

        {activeTab === 'macros' && (
          <div style={{ 
            flex: 1, display: 'flex', alignItems: 'center', 
            justifyContent: 'center', flexDirection: 'column',
            gap: 12, color: 'var(--text-muted)'
          }}>
            <span style={{ fontSize: 48 }}>🚧</span>
            <span style={{ fontSize: 16 }}>宏定义功能开发中</span>
            <span style={{ fontSize: 12 }}>即将支持录制和编辑按键宏</span>
          </div>
        )}

        {activeTab === 'presets' && <PresetMatcher />}

        {activeTab === 'settings' && (
          <div style={{ padding: 24, maxWidth: 640 }}>
            <h2 style={{ marginBottom: 20, fontSize: 18 }}>⚙️ 设置</h2>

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
                    在按键配置页面，直接在键盘上按下对应按键即可自动选中该键，方便快速定位和修改。
                    <br />
                    <span style={{ color: 'var(--text-muted)' }}>
                      💡 也可以在按键配置页面顶部的"🎯 按键检测"按钮快速切换
                    </span>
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

            {/* 设备信息 */}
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
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
