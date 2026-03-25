// 预设匹配推荐面板

import { useKeyboardStore } from '../../store/keyboard-store';
import { findSimilarPresets, getPresetLibrary } from '../../lib/preset-matcher';
import { useRef } from 'react';

export default function PresetMatcher() {
  const definition = useKeyboardStore(s => s.definition);
  const similarPresets = useKeyboardStore(s => s.similarPresets);
  const loadDefinition = useKeyboardStore(s => s.loadDefinition);
  const loadDefinitionFromFile = useKeyboardStore(s => s.loadDefinitionFromFile);
  const startMockMode = useKeyboardStore(s => s.startMockMode);
  const showToast = useKeyboardStore(s => s.showToast);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const presetLibrary = getPresetLibrary();

  const handleLoadPreset = (preset: typeof presetLibrary[0]) => {
    loadDefinition(preset.definition);
    startMockMode();
    showToast(`已加载预设: ${preset.definition.name}`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await loadDefinitionFromFile(file);
      // 自动启动 mock 模式
      const store = useKeyboardStore.getState();
      if (store.definition && !store.device?.connected) {
        store.startMockMode();
      }
    }
  };

  return (
    <div style={{ padding: 20, maxWidth: 800 }}>
      <div className="preset-panel" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 8 }}>📦 预设库</h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
          从预设库选择键盘定义，或上传自己的 JSON 定义文件。支持智能匹配相似键盘。
        </p>

        {/* 上传按钮 */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <button className="btn" onClick={() => fileInputRef.current?.click()}>
            📁 导入新预设
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.JSON"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
        </div>

        {/* 预设列表 */}
        {presetLibrary.length > 0 ? (
          <div className="preset-list">
            {presetLibrary.map((preset, i) => {
              const keyInfo = `${preset.definition.matrix.rows}×${preset.definition.matrix.cols}`;
              const hasEncoder = preset.definition.layouts.labels?.some(l =>
                l.toLowerCase().includes('encoder')
              );
              const hasRGB = preset.definition.keycodes?.includes('qmk_lighting');
              const hasBT = preset.definition.customKeycodes?.some(k =>
                k.shortName.includes('BLE') || k.shortName.includes('24G')
              );

              return (
                <div
                  key={i}
                  className="preset-item"
                  onClick={() => handleLoadPreset(preset)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="preset-item-info">
                    <span className="preset-item-name">{preset.definition.name}</span>
                    <span className="preset-item-details">
                      矩阵 {keyInfo}
                      {' · '}VID: {preset.definition.vendorId}
                      {' · '}PID: {preset.definition.productId}
                    </span>
                    <div className="match-reasons">
                      {hasEncoder && <span className="match-reason-tag">🎛️ 编码器</span>}
                      {hasRGB && <span className="match-reason-tag">🌈 RGB</span>}
                      {hasBT && <span className="match-reason-tag">📡 蓝牙/2.4G</span>}
                      {preset.definition.customKeycodes && (
                        <span className="match-reason-tag">
                          🔧 {preset.definition.customKeycodes.length} 自定义键
                        </span>
                      )}
                    </div>
                  </div>
                  <button className="btn btn-sm btn-primary" onClick={(e) => {
                    e.stopPropagation();
                    handleLoadPreset(preset);
                  }}>
                    加载
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>
            预设库为空。请将 .json 定义文件放入 public/presets/ 目录。
          </p>
        )}
      </div>

      {/* 相似键盘推荐 */}
      {definition && similarPresets.length > 0 && (
        <div className="preset-panel">
          <h3>🔗 相似键盘推荐</h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
            基于当前键盘 <strong>{definition.name}</strong> 的特征，推荐以下相似键盘预设：
          </p>
          <div className="preset-list">
            {similarPresets.map((match, i) => (
              <div
                key={i}
                className="preset-item"
                onClick={() => handleLoadPreset({ definition: match.definition, filename: match.filename })}
              >
                <div className="preset-item-info">
                  <span className="preset-item-name">{match.definition.name}</span>
                  <span className="preset-item-details">
                    匹配度 {match.score} 分
                  </span>
                  <div className="match-reasons">
                    {match.matchReasons.map((r, j) => (
                      <span key={j} className="match-reason-tag">{r}</span>
                    ))}
                  </div>
                </div>
                <div className="preset-item-score">
                  <span className={`match-score ${match.score >= 60 ? 'high' : ''}`}>
                    {match.score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
