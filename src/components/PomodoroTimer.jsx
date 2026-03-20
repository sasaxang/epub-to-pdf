import { useState, useEffect, useRef } from 'react';

const PRESETS = {
    focus: { label: '🍅 Focus', minutes: 25, color: '#e85d4a' },
    short: { label: '☕ Break', minutes: 5, color: '#4aad8b' },
    long: { label: '🌿 Long', minutes: 15, color: '#5a8fd4' },
};

export default function PomodoroTimer() {
    const [mode, setMode] = useState('focus');
    const [secondsLeft, setSecondsLeft] = useState(PRESETS.focus.minutes * 60);
    const [running, setRunning] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [pulse, setPulse] = useState(false);
    const intervalRef = useRef(null);
    const popRef = useRef(null);

    const preset = PRESETS[mode];
    const totalSeconds = preset.minutes * 60;
    const progress = 1 - secondsLeft / totalSeconds;

    // Countdown logic
    useEffect(() => {
        if (running && secondsLeft > 0) {
            intervalRef.current = setInterval(() => {
                setSecondsLeft((s) => s - 1);
            }, 1000);
        } else if (secondsLeft === 0 && running) {
            setRunning(false);
            setPulse(true);
            setTimeout(() => setPulse(false), 3000);
        }
        return () => clearInterval(intervalRef.current);
    }, [running, secondsLeft]);

    // Click outside to close
    useEffect(() => {
        const handler = (e) => {
            if (popRef.current && !popRef.current.contains(e.target)) {
                setExpanded(false);
            }
        };
        if (expanded) document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [expanded]);

    const switchMode = (m) => {
        setMode(m);
        setSecondsLeft(PRESETS[m].minutes * 60);
        setRunning(false);
    };

    const reset = () => {
        setSecondsLeft(totalSeconds);
        setRunning(false);
    };

    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const ss = String(secondsLeft % 60).padStart(2, '0');

    // Tiny circular progress ring
    const radius = 9;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - progress);

    return (
        <div ref={popRef} style={{ position: 'relative' }}>
            {/* Compact pill in bottom bar */}
            <button
                onClick={() => setExpanded(!expanded)}
                className="nav-btn"
                title="Pomodoro Timer"
                style={{
                    display: 'flex', alignItems: 'center', gap: '5px',
                    padding: '3px 8px', fontSize: '0.82em', fontWeight: 500,
                    borderColor: running ? preset.color : '#ccc',
                    color: running ? preset.color : '#555',
                    animation: pulse ? 'pomo-pulse 0.5s ease 4' : 'none',
                    transition: 'border-color 0.3s, color 0.3s',
                }}
            >
                <svg width="22" height="22" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                    <circle
                        cx="12" cy="12" r={radius}
                        fill="none"
                        stroke="#e0e0e0"
                        strokeWidth="2.5"
                    />
                    <circle
                        cx="12" cy="12" r={radius}
                        fill="none"
                        stroke={preset.color}
                        strokeWidth="2.5"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        transform="rotate(-90 12 12)"
                        style={{ transition: 'stroke-dashoffset 0.4s ease' }}
                    />
                    {/* Tiny tomato in center */}
                    <text x="12" y="13.5" textAnchor="middle" fontSize="8" style={{ userSelect: 'none' }}>
                        🍅
                    </text>
                </svg>
                <span style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '0.5px' }}>
                    {mm}:{ss}
                </span>
            </button>

            {/* Expanded popover */}
            {expanded && (
                <div style={{
                    position: 'absolute', bottom: '42px', right: 0,
                    background: '#fff', border: '1px solid #ddd',
                    borderRadius: '10px', padding: '12px 14px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
                    width: '210px', zIndex: 999,
                    animation: 'pomo-slideUp 0.2s ease',
                }}>
                    {/* Mode tabs */}
                    <div style={{ display: 'flex', gap: '4px', marginBottom: '12px' }}>
                        {Object.entries(PRESETS).map(([key, p]) => (
                            <button
                                key={key}
                                onClick={() => switchMode(key)}
                                style={{
                                    flex: 1, padding: '4px 2px', fontSize: '0.72em',
                                    fontWeight: mode === key ? 700 : 400,
                                    border: mode === key ? `2px solid ${p.color}` : '1px solid #ddd',
                                    borderRadius: '6px', cursor: 'pointer',
                                    background: mode === key ? `${p.color}12` : '#fafafa',
                                    color: mode === key ? p.color : '#777',
                                    transition: 'all 0.2s',
                                }}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    {/* Big timer display */}
                    <div style={{
                        textAlign: 'center', marginBottom: '10px',
                    }}>
                        <div style={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            width: '90px', height: '90px', borderRadius: '50%',
                            background: `conic-gradient(${preset.color} ${progress * 360}deg, #eee ${progress * 360}deg)`,
                            padding: '4px',
                        }}>
                            <div style={{
                                width: '78px', height: '78px', borderRadius: '50%',
                                background: '#fff', display: 'flex', alignItems: 'center',
                                justifyContent: 'center', flexDirection: 'column',
                            }}>
                                <span style={{
                                    fontSize: '1.35em', fontWeight: 700, color: '#333',
                                    fontVariantNumeric: 'tabular-nums', letterSpacing: '1px',
                                }}>
                                    {mm}:{ss}
                                </span>
                                <span style={{ fontSize: '0.6em', color: '#999', marginTop: '-2px' }}>
                                    {preset.label}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Controls */}
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                        <button
                            onClick={() => setRunning(!running)}
                            style={{
                                flex: 1, padding: '6px 0', fontSize: '0.82em', fontWeight: 600,
                                border: 'none', borderRadius: '6px', cursor: 'pointer',
                                background: running ? '#f0f0f0' : preset.color,
                                color: running ? '#555' : '#fff',
                                transition: 'all 0.2s',
                            }}
                        >
                            {running ? '⏸ Pause' : secondsLeft < totalSeconds ? '▶ Resume' : '▶ Start'}
                        </button>
                        <button
                            onClick={reset}
                            style={{
                                padding: '6px 12px', fontSize: '0.82em',
                                border: '1px solid #ddd', borderRadius: '6px',
                                cursor: 'pointer', background: '#fafafa', color: '#777',
                            }}
                        >
                            ↻
                        </button>
                    </div>

                    {/* Session complete message */}
                    {secondsLeft === 0 && (
                        <div style={{
                            marginTop: '8px', textAlign: 'center',
                            fontSize: '0.75em', color: preset.color, fontWeight: 600,
                        }}>
                            ✨ Session complete! Great job! ✨
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
