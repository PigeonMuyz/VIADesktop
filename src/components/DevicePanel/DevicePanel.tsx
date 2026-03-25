// 设备管理面板组件

import { useRef } from 'react';
import { useKeyboardStore } from '../../store/keyboard-store';
import { isWebHIDSupported } from '../../lib/hid-device';

export default function DevicePanel() {
  const device = useKeyboardStore(s => s.device);
  const isConnecting = useKeyboardStore(s => s.isConnecting);
  const definition = useKeyboardStore(s => s.definition);
  const connectDevice = useKeyboardStore(s => s.connectDevice);
  const disconnectCurrentDevice = useKeyboardStore(s => s.disconnectCurrentDevice);
  const loadDefinitionFromFile = useKeyboardStore(s => s.loadDefinitionFromFile);
  const startMockMode = useKeyboardStore(s => s.startMockMode);
  const presetMatches = useKeyboardStore(s => s.presetMatches);
  const loadDefinition = useKeyboardStore(s => s.loadDefinition);
  const showToast = useKeyboardStore(s => s.showToast);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await loadDefinitionFromFile(file);
      // 如果没有设备连接，自动启用 mock 模式
      if (!device) {
        setTimeout(() => {
          const store = useKeyboardStore.getState();
          if (store.definition && !store.device) {
            store.startMockMode();
            store.showToast('已启用模拟模式');
          }
        }, 100);
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.endsWith('.json') || file?.name.endsWith('.JSON')) {
      await loadDefinitionFromFile(file);
      if (!device) {
        setTimeout(() => {
          const store = useKeyboardStore.getState();
          if (store.definition && !store.device) {
            store.startMockMode();
            store.showToast('已启用模拟模式');
          }
        }, 100);
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // 欢迎界面 - 无设备连接
  if (!device && !definition) {
    return (
      <div className="welcome-screen">
        <div className="welcome-card">
          <div className="welcome-icon">⌨️</div>
          <h1 className="welcome-title">VIA Desktop</h1>
          <p className="welcome-desc">
            连接你的 QMK/VIA 兼容键盘，实时自定义按键映射、灯效和宏定义。
            <br />
            支持智能预设匹配，自动识别你的键盘型号。
          </p>

          <div className="welcome-actions">
            {isWebHIDSupported() && (
              <button
                className="btn btn-primary"
                onClick={connectDevice}
                disabled={isConnecting}
              >
                {isConnecting ? '🔄 连接中...' : '🔌 连接 USB 键盘'}
              </button>
            )}

            {!isWebHIDSupported() && (
              <div style={{ color: 'var(--warning)', fontSize: 12, marginBottom: 8 }}>
                ⚠️ 当前浏览器不支持 WebHID，请使用 Chrome/Edge，或加载定义文件使用模拟模式
              </div>
            )}

            <span className="welcome-or">或</span>

            <button
              className="btn"
              onClick={() => fileInputRef.current?.click()}
            >
              📁 加载键盘定义文件 (.json)
            </button>

            <div
              className="drop-zone"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
              style={{ width: 280, padding: 20 }}
            >
              <div className="drop-zone-icon">📋</div>
              <div className="drop-zone-text" style={{ fontSize: 12 }}>
                拖放定义文件到此处
              </div>
              <div className="drop-zone-hint">.json 格式</div>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.JSON"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
        </div>
      </div>
    );
  }

  // 已有定义但需选择预设
  if (presetMatches.length > 0 && !definition) {
    return (
      <div className="preset-panel" style={{ margin: 20 }}>
        <h3>🔍 发现相似键盘预设</h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
          检测到你的键盘，以下是可能匹配的预设定义文件：
        </p>
        <div className="preset-list">
          {presetMatches.map((match, i) => (
            <div
              key={i}
              className="preset-item"
              onClick={() => {
                loadDefinition(match.definition);
                showToast(`已加载: ${match.definition.name}`);
              }}
            >
              <div className="preset-item-info">
                <span className="preset-item-name">{match.definition.name}</span>
                <span className="preset-item-details">
                  {match.definition.matrix.rows}×{match.definition.matrix.cols} 矩阵
                </span>
                <div className="match-reasons">
                  {match.matchReasons.map((r, j) => (
                    <span key={j} className="match-reason-tag">{r}</span>
                  ))}
                </div>
              </div>
              <div className="preset-item-score">
                <span className={`match-score ${match.score >= 80 ? 'high' : ''}`}>
                  {match.score}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
