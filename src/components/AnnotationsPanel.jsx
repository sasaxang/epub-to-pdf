import { useState } from 'react';

const HIGHLIGHT_COLORS = [
    { name: 'Yellow', bg: '#fff44f', color: '#b8960c' },
    { name: 'Green', bg: '#7cff7c', color: '#2d8a42' },
    { name: 'Blue', bg: '#7ce8ff', color: '#2a6d8a' },
    { name: 'Pink', bg: '#ff7ceb', color: '#8a2a5e' },
    { name: 'Orange', bg: '#ffb84f', color: '#8a5a2a' },
];

export default function AnnotationsPanel({
    highlights = [],
    bookmarks = [],
    onNavigate,
    onDeleteHighlight,
    onDeleteBookmark,
    onUpdateNote,
    onClose,
}) {
    const [tab, setTab] = useState('highlights');
    const [editingNote, setEditingNote] = useState(null);
    const [noteText, setNoteText] = useState('');

    const notesOnly = highlights.filter((h) => h.note);

    const tabs = [
        { id: 'highlights', label: '🖍️ Highlights', count: highlights.length },
        { id: 'notes', label: '📝 Notes', count: notesOnly.length },
        { id: 'bookmarks', label: '📌 Bookmarks', count: bookmarks.length },
    ];

    const startEditNote = (h) => {
        setEditingNote(h.cfiRange);
        setNoteText(h.note || '');
    };

    const saveNote = () => {
        if (editingNote) {
            onUpdateNote(editingNote, noteText);
            setEditingNote(null);
            setNoteText('');
        }
    };

    const formatDate = (ts) => {
        const d = new Date(ts);
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    };

    const getColorDot = (color) => {
        const found = HIGHLIGHT_COLORS.find((c) => c.bg === color);
        return found || { bg: color, color: '#666' };
    };

    return (
        <div className="annotations-panel">
            {/* Header */}
            <div className="toc-header">
                <span style={{ fontWeight: 'bold' }}>Annotations</span>
                <button
                    onClick={onClose}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}
                >
                    ✕
                </button>
            </div>

            {/* Tabs */}
            <div className="ann-tabs">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        className={`ann-tab ${tab === t.id ? 'active' : ''}`}
                    >
                        {t.label}
                        {t.count > 0 && <span className="ann-tab-count">{t.count}</span>}
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className="ann-content">
                {/* ─── HIGHLIGHTS TAB ─── */}
                {tab === 'highlights' && (
                    highlights.length === 0 ? (
                        <div className="ann-empty">
                            <span style={{ fontSize: '2em' }}>🖍️</span>
                            <p>No highlights yet</p>
                            <p style={{ fontSize: '0.75em', color: '#aaa' }}>Select text in the reader to highlight</p>
                        </div>
                    ) : (
                        highlights.map((h) => (
                            <div
                                key={h.cfiRange}
                                className="ann-card"
                                onClick={() => onNavigate(h.cfiRange)}
                                style={{
                                    background: `${h.color}25`, // 15% opacity
                                    border: `1px solid ${h.color}40`
                                }}
                            >
                                <div className="ann-card-header">
                                    <div
                                        className="ann-color-dot"
                                        style={{ background: h.color }}
                                    />
                                    <span className="ann-card-date" style={{ color: '#555' }}>{formatDate(h.createdAt)}</span>
                                    <button
                                        className="ann-card-del"
                                        onClick={(e) => { e.stopPropagation(); onDeleteHighlight(h.cfiRange); }}
                                        title="Remove highlight"
                                    >×</button>
                                </div>
                                {h.note && (
                                    <div style={{
                                        fontSize: '0.9em', color: '#222', marginBottom: '6px',
                                        fontWeight: 500, lineHeight: 1.4
                                    }}>
                                        {h.note}
                                    </div>
                                )}
                                <div
                                    className="ann-card-text"
                                    style={{
                                        borderLeft: `3px solid ${h.color}`,
                                        color: '#444', fontStyle: 'normal', opacity: 1,
                                        background: 'rgba(255,255,255,0.4)', padding: '4px 8px', borderRadius: '4px'
                                    }}
                                >
                                    "{h.text}"
                                </div>
                                <button
                                    className="ann-note-btn"
                                    onClick={(e) => { e.stopPropagation(); startEditNote(h); }}
                                    style={{ color: '#555', marginTop: '6px' }}
                                >
                                    {h.note ? 'Edit note' : '+ Add note'}
                                </button>

                                {/* Inline note editor */}
                                {editingNote === h.cfiRange && (
                                    <div className="ann-note-editor" onClick={(e) => e.stopPropagation()}>
                                        <textarea
                                            value={noteText}
                                            onChange={(e) => setNoteText(e.target.value)}
                                            placeholder="Type your note..."
                                            rows={3}
                                            autoFocus
                                        />
                                        <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                                            <button onClick={() => setEditingNote(null)} className="ann-editor-btn">Cancel</button>
                                            <button onClick={saveNote} className="ann-editor-btn save">Save</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    )
                )}

                {/* ─── NOTES TAB ─── */}
                {tab === 'notes' && (
                    notesOnly.length === 0 ? (
                        <div className="ann-empty">
                            <span style={{ fontSize: '2em' }}>📝</span>
                            <p>No notes yet</p>
                            <p style={{ fontSize: '0.75em', color: '#aaa' }}>Add notes to your highlights</p>
                        </div>
                    ) : (
                        notesOnly.map((h) => (
                            <div
                                key={h.cfiRange}
                                className="ann-card"
                                onClick={() => onNavigate(h.cfiRange)}
                                style={{
                                    background: `${h.color}25`,
                                    border: `1px solid ${h.color}40`
                                }}
                            >
                                <div className="ann-card-header">
                                    <div className="ann-color-dot" style={{ background: h.color }} />
                                    <span className="ann-card-date" style={{ color: '#555' }}>{formatDate(h.createdAt)}</span>
                                    <button
                                        className="ann-card-del"
                                        onClick={(e) => { e.stopPropagation(); onDeleteHighlight(h.cfiRange); }}
                                        title="Remove"
                                    >×</button>
                                </div>
                                <div style={{
                                    fontSize: '0.9em', color: '#222', marginBottom: '6px',
                                    fontWeight: 500, lineHeight: 1.4
                                }}>
                                    {h.note}
                                </div>
                                <div
                                    className="ann-card-text"
                                    style={{
                                        borderLeft: `3px solid ${h.color}`, fontSize: '0.8em',
                                        color: '#444', fontStyle: 'normal', opacity: 1,
                                        background: 'rgba(255,255,255,0.4)', padding: '4px 8px', borderRadius: '4px'
                                    }}
                                >
                                    "{h.text}"
                                </div>
                                <button
                                    className="ann-note-btn"
                                    onClick={(e) => { e.stopPropagation(); startEditNote(h); }}
                                    style={{ color: '#555', marginTop: '6px' }}
                                >
                                    Edit note
                                </button>
                                {editingNote === h.cfiRange && (
                                    <div className="ann-note-editor" onClick={(e) => e.stopPropagation()}>
                                        <textarea
                                            value={noteText}
                                            onChange={(e) => setNoteText(e.target.value)}
                                            placeholder="Type your note..."
                                            rows={3}
                                            autoFocus
                                        />
                                        <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                                            <button onClick={() => setEditingNote(null)} className="ann-editor-btn">Cancel</button>
                                            <button onClick={saveNote} className="ann-editor-btn save">Save</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    )
                )}

                {/* ─── BOOKMARKS TAB ─── */}
                {tab === 'bookmarks' && (
                    bookmarks.length === 0 ? (
                        <div className="ann-empty">
                            <span style={{ fontSize: '2em' }}>📌</span>
                            <p>No bookmarks yet</p>
                            <p style={{ fontSize: '0.75em', color: '#aaa' }}>Click the 📌 button to bookmark a page</p>
                        </div>
                    ) : (
                        bookmarks.map((b) => (
                            <div className="ann-card" onClick={() => onNavigate(b.cfi)} style={{ background: '#fff', border: '1px solid #eee' }}>
                                <div className="ann-card-header">
                                    <span style={{ fontSize: '0.9em' }}>📌</span>
                                    <span className="ann-card-date">{formatDate(b.createdAt)}</span>
                                    <button
                                        className="ann-card-del"
                                        onClick={(e) => { e.stopPropagation(); onDeleteBookmark(b.cfi); }}
                                        title="Remove bookmark"
                                    >×</button>
                                </div>
                                <div style={{ fontSize: '0.82em', color: '#444' }}>
                                    {b.label || `Page ${b.page || '—'}`}
                                </div>
                                {b.page && (
                                    <div style={{ fontSize: '0.72em', color: '#999' }}>
                                        Page {b.page} {b.percentage ? `· ${Math.round(b.percentage * 100)}%` : ''}
                                    </div>
                                )}
                                {b.note && (
                                    <div className="ann-card-note" style={{ marginTop: '4px' }}>
                                        💬 {b.note}
                                    </div>
                                )}
                            </div>
                        ))
                    )
                )}
            </div>
        </div>
    );
}

export { HIGHLIGHT_COLORS };
