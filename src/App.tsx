// VIA Desktop - 主应用组件

import { useEffect } from 'react';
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

  useEffect(() => {
    initApp();
  }, [initApp]);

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
      </main>
    </div>
  );
}
