import React from 'react';

const FONTS = [
    { label: 'Georgia', value: 'Georgia, serif' },
    { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
    { label: 'Open Dyslexic', value: '"OpenDyslexic", sans-serif' },
];

const PAGE_WIDTHS = [
    { label: 'Narrow', value: '550px', icon: '≡' },
    { label: 'Medium', value: '860px', icon: '☰' },
    { label: 'Wide', value: '100%', icon: '▤' },
];

const BG_COLORS = [
    { label: 'White', bg: '#ffffff', color: '#000000', border: '#ddd' },
    { label: 'Paper', bg: '#f5f0e8', color: '#333333', border: '#d4c9b5' },
    { label: 'Sepia', bg: '#e8dcc8', color: '#5b4636', border: '#c4b59a' },
    { label: 'Black', bg: '#1a1a1a', color: '#e0e0e0', border: '#333' },
];

export default function SettingsPanel({
    visible,
    onClose,
    fontSize,
    onFontSizeChange,
    selectedFont,
    onFontChange,
    selectedWidth,
    onWidthChange,
    selectedBg,
    onBgChange,
}) {
    if (!visible) return null;

    return (
        <div className="settings-panel">
            <div className="settings-header">
                <span style={{ fontWeight: 'bold', fontSize: '1.05em' }}>Settings</span>
                <button onClick={onClose} className="settings-close-btn" title="Close">«</button>
            </div>
            <div className="settings-body">

                {/* Text Size */}
                <div className="settings-section">
                    <div className="settings-label">Text size</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                            className="settings-btn-sm"
                            onClick={() => onFontSizeChange(Math.max(50, fontSize - 10))}
                        >−</button>
                        <input
                            type="range"
                            min="50" max="200" step="10"
                            value={fontSize}
                            onChange={(e) => onFontSizeChange(Number(e.target.value))}
                            style={{ flex: 1, accentColor: '#5570cc' }}
                        />
                        <button
                            className="settings-btn-sm"
                            onClick={() => onFontSizeChange(Math.min(200, fontSize + 10))}
                        >+</button>
                    </div>
                </div>

                {/* Text Style */}
                <div className="settings-section">
                    <div className="settings-label">Text style</div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        {FONTS.map((f) => (
                            <div
                                key={f.label}
                                className={`settings-option-card ${selectedFont === f.value ? 'selected' : ''}`}
                                onClick={() => onFontChange(f.value)}
                            >
                                <div className="settings-card-preview" style={{ fontFamily: f.value }}>Aa</div>
                                <div className="settings-card-label">{f.label}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Page Width */}
                <div className="settings-section">
                    <div className="settings-label">Page width</div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        {PAGE_WIDTHS.map((w) => (
                            <div
                                key={w.label}
                                className={`settings-option-card ${selectedWidth === w.value ? 'selected' : ''}`}
                                onClick={() => onWidthChange(w.value)}
                            >
                                <div className="settings-card-preview" style={{ fontSize: '1.3em', letterSpacing: w.value === '550px' ? '-2px' : w.value === '100%' ? '3px' : '0' }}>{w.icon}</div>
                                <div className="settings-card-label">{w.label}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Background Colour */}
                <div className="settings-section">
                    <div className="settings-label">Background colour</div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        {BG_COLORS.map((b) => (
                            <div
                                key={b.label}
                                className={`settings-option-card ${selectedBg === b.bg ? 'selected' : ''}`}
                                onClick={() => onBgChange(b)}
                            >
                                <div
                                    className="settings-color-swatch"
                                    style={{ background: b.bg, border: `1px solid ${b.border}` }}
                                />
                                <div className="settings-card-label">{b.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
