// 灯效控制面板

import { useKeyboardStore } from '../../store/keyboard-store';
import type { MenuSection, MenuControl } from '../../types/keyboard';

export default function LightingPanel() {
  const definition = useKeyboardStore(s => s.definition);

  if (!definition?.menus?.length) {
    return (
      <div className="lighting-panel" style={{ margin: 20 }}>
        <div className="lighting-section">
          <h3>💡 灯效控制</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            当前键盘定义未包含灯效菜单配置。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="lighting-panel">
      {definition.menus.map((menu, mi) => (
        <div key={mi}>
          {menu.content.map((section, si) => (
            <LightingSection key={si} section={section} />
          ))}
        </div>
      ))}
    </div>
  );
}

function LightingSection({ section }: { section: MenuSection }) {
  return (
    <div className="lighting-section">
      <h3>💡 {section.label}</h3>
      {section.content.map((control, ci) => (
        <LightingControl key={ci} control={control} />
      ))}
    </div>
  );
}

function LightingControl({ control }: { control: MenuControl }) {
  // 在 mock 模式下，灯效控制仅展示 UI
  const renderControl = () => {
    switch (control.type) {
      case 'range': {
        const [min, max] = (control.options as number[]) || [0, 255];
        return (
          <input
            type="range"
            min={min}
            max={max}
            defaultValue={Math.round((min + max) / 2)}
          />
        );
      }
      case 'dropdown': {
        const options = (control.options as [string, number][]) || [];
        return (
          <select defaultValue={0}>
            {options.map(([label, value]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        );
      }
      case 'color':
        return <input type="color" defaultValue="#00d2ff" />;
      case 'toggle':
        return (
          <button className="btn btn-sm">
            Toggle
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="lighting-control">
      <label>{control.label}</label>
      {renderControl()}
    </div>
  );
}
