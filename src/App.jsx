import { useState, useRef, useEffect, useCallback } from 'react'
import Reader from './components/Reader'
import PomodoroTimer from './components/PomodoroTimer'
import AnnotationsPanel from './components/AnnotationsPanel'
import './index.css'

function App() {
    const [bookUrl, setBookUrl] = useState(null);
    const [toc, setToc] = useState([]);
    const [tocVisible, setTocVisible] = useState(true);
    const [locationInfo, setLocationInfo] = useState(null);
    const [searchResults, setSearchResults] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [fontSize, setFontSize] = useState(100);
    const [recentBooks, setRecentBooks] = useState([]);
    const [selectedWidth, setSelectedWidth] = useState('946px');
    const [selectedBg, setSelectedBg] = useState('#ffffff');
    const [highlights, setHighlights] = useState([]);
    const [bookmarks, setBookmarks] = useState([]);
    const [annPanelVisible, setAnnPanelVisible] = useState(false);
    const [bmNoteOpen, setBmNoteOpen] = useState(false);
    const [bmNoteText, setBmNoteText] = useState('');
    const readerRef = useRef(null);

    const BG_OPTIONS = [
        { bg: '#ffffff', color: '#000000', border: '#ccc', label: 'White' },
        { bg: '#f5f0e8', color: '#333333', border: '#d4c9b5', label: 'Paper' },
        { bg: '#e8dcc8', color: '#5b4636', border: '#c4b59a', label: 'Sepia' },
        { bg: '#1a1a1a', color: '#e0e0e0', border: '#444', label: 'Black' },
    ];
    const WIDTH_OPTIONS = [
        { value: '550px', label: 'N' },
        { value: '946px', label: 'M' },
        { value: '100%', label: 'W' },
    ];

    const handleFontSizeChange = (val) => {
        setFontSize(val);
        readerRef.current?.setFontSize(val);
    };
    const handleWidthChange = (width) => {
        setSelectedWidth(width);
        readerRef.current?.setPageWidth(width);
    };
    const handleBgChange = (bgObj) => {
        setSelectedBg(bgObj.bg);
        readerRef.current?.setTheme(bgObj.bg, bgObj.color);
    };

    // Load recent books from localStorage on start
    useEffect(() => {
        try {
            const saved = localStorage.getItem('recentBooks');
            if (saved) setRecentBooks(JSON.parse(saved));
        } catch (e) { }
    }, []);

    // Save a book path to recent books
    const addToRecentBooks = (filePath) => {
        const name = decodeURIComponent(filePath.split('/').pop().split('\\').pop()).replace(/\.epub$/i, '');
        const entry = { path: filePath, name, openedAt: Date.now() };
        const updated = [entry, ...recentBooks.filter(b => b.path !== filePath)].slice(0, 10);
        setRecentBooks(updated);
        try { localStorage.setItem('recentBooks', JSON.stringify(updated)); } catch (e) { }
    };

    // Open a book by path
    const openBook = (filePath) => {
        const normalizedPath = filePath.replace(/\\/g, '/');
        const url = normalizedPath.startsWith('file:///') ? normalizedPath : `file:///${normalizedPath}`;
        setBookUrl(url);
        setToc([]);
        setSearchResults([]);
        setLocationInfo(null);
        addToRecentBooks(normalizedPath);
        // Load annotations for this book
        loadAnnotations(url);
    };

    // --- Annotation persistence ---
    const annKey = (bUrl) => `annotations:${bUrl}`;

    const loadAnnotations = (bUrl) => {
        try {
            const saved = localStorage.getItem(annKey(bUrl));
            if (saved) {
                const data = JSON.parse(saved);
                setHighlights(data.highlights || []);
                setBookmarks(data.bookmarks || []);
            } else {
                setHighlights([]);
                setBookmarks([]);
            }
        } catch (e) {
            setHighlights([]);
            setBookmarks([]);
        }
    };

    const saveAnnotations = useCallback((hl, bm) => {
        if (!bookUrl) return;
        try {
            localStorage.setItem(annKey(bookUrl), JSON.stringify({ highlights: hl, bookmarks: bm }));
        } catch (e) { }
    }, [bookUrl]);

    const handleHighlightAdd = useCallback((h) => {
        setHighlights((prev) => {
            // Don't duplicate
            if (prev.find((p) => p.cfiRange === h.cfiRange)) return prev;
            const next = [...prev, h];
            saveAnnotations(next, bookmarks);
            return next;
        });
    }, [bookmarks, saveAnnotations]);

    const handleHighlightRemove = useCallback((cfiRange) => {
        readerRef.current?.removeHighlight(cfiRange);
        setHighlights((prev) => {
            const next = prev.filter((h) => h.cfiRange !== cfiRange);
            saveAnnotations(next, bookmarks);
            return next;
        });
    }, [bookmarks, saveAnnotations]);

    const handleNoteUpdate = useCallback((cfiRange, note) => {
        setHighlights((prev) => {
            const next = prev.map((h) => h.cfiRange === cfiRange ? { ...h, note } : h);
            saveAnnotations(next, bookmarks);
            return next;
        });
    }, [bookmarks, saveAnnotations]);

    const handleBookmarkToggle = useCallback(() => {
        if (!locationInfo) return;
        const cfi = locationInfo.cfi;
        const exists = bookmarks.find((b) => b.cfi === cfi);
        if (exists) {
            // Remove existing bookmark
            setBookmarks((prev) => {
                const next = prev.filter((b) => b.cfi !== cfi);
                saveAnnotations(highlights, next);
                return next;
            });
            setBmNoteOpen(false);
        } else {
            // Open note prompt
            setBmNoteOpen(true);
            setBmNoteText('');
        }
    }, [locationInfo, bookmarks, highlights, saveAnnotations]);

    const handleBookmarkSave = useCallback((note = '') => {
        if (!locationInfo) return;
        setBookmarks((prev) => {
            const next = [...prev, {
                cfi: locationInfo.cfi,
                page: locationInfo.location,
                percentage: locationInfo.percentage,
                label: `Page ${locationInfo.location || '—'}`,
                note: note.trim(),
                createdAt: Date.now(),
            }];
            saveAnnotations(highlights, next);
            return next;
        });
        setBmNoteOpen(false);
        setBmNoteText('');
    }, [locationInfo, highlights, saveAnnotations]);

    const handleBookmarkRemove = useCallback((cfi) => {
        setBookmarks((prev) => {
            const next = prev.filter((b) => b.cfi !== cfi);
            saveAnnotations(highlights, next);
            return next;
        });
    }, [highlights, saveAnnotations]);

    const handleAnnotationNavigate = useCallback((target) => {
        readerRef.current?.goTo(target);
    }, []);

    const handleOpenFile = async () => {
        if (window.electronAPI) {
            const path = await window.electronAPI.openFile();
            if (path) {
                openBook(path);
            }
        }
    };

    const handlePrint = async () => {
        if (!bookUrl) {
            alert("Please open a book first.");
            return;
        }
        if (window.electronAPI) {
            try {
                const pdfBuffer = await window.electronAPI.printToPDF(bookUrl);
                if (pdfBuffer) {
                    const savedPath = await window.electronAPI.savePDF(pdfBuffer);
                    if (savedPath) {
                        const openIt = confirm("PDF saved successfully!\n\nWould you like to open it?");
                        if (openIt) {
                            window.electronAPI.openPDF(savedPath);
                        }
                    }
                }
            } catch (e) {
                console.error(e);
                alert("Failed to save PDF: " + e.message);
            }
        } else {
            window.print();
        }
    };

    const handleSearch = async () => {
        if (!searchQuery || !readerRef.current) return;
        try {
            const results = await readerRef.current.search(searchQuery);
            setSearchResults(results);
        } catch (e) {
            console.error("Search failed", e);
        }
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            const file = files[0];
            if (file.path && window.electronAPI) {
                openBook(file.path);
            } else if (file.name.endsWith(".epub")) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    setBookUrl(event.target.result);
                    setToc([]);
                    setSearchResults([]);
                    setLocationInfo(null);
                };
                reader.readAsArrayBuffer(file);
            }
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    // Listen for File menu events
    useEffect(() => {
        if (window.electronAPI) {
            window.electronAPI.onMenuOpenFile((filePath) => {
                openBook(filePath);
            });
            window.electronAPI.onMenuExportPDF(() => {
                document.getElementById('pdf-export-btn')?.click();
            });
        }
    }, []);

    const handleTocLoaded = (tocData) => {
        setToc(tocData);
    };

    const handleLocationChanged = (loc) => {
        setLocationInfo(loc);
    };

    const handleTocClick = (href) => {
        if (readerRef.current) {
            readerRef.current.goTo(href);
        }
    };

    // Render TOC items recursively (for nested chapters)
    const renderTocItems = (items, depth = 0) => {
        return items.map((item, index) => (
            <div key={index}>
                <div
                    onClick={() => handleTocClick(item.href)}
                    style={{
                        padding: '6px 10px',
                        paddingLeft: `${10 + depth * 16}px`,
                        cursor: 'pointer',
                        fontSize: '0.85em',
                        borderBottom: '1px solid #eee',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}
                    className="toc-item"
                    title={item.label.trim()}
                >
                    {item.label.trim()}
                </div>
                {item.subitems && item.subitems.length > 0 && renderTocItems(item.subitems, depth + 1)}
            </div>
        ));
    };

    return (
        <div
            className="app-container"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
        >
            {/* Table of Contents Panel */}
            {tocVisible && bookUrl && (
                <div className="toc-panel">
                    <div className="toc-header">
                        <span style={{ fontWeight: 'bold' }}>Contents</span>
                        <button onClick={() => setTocVisible(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>✕</button>
                    </div>

                    {/* Search */}
                    <div style={{ padding: '6px 10px', borderBottom: '1px solid #ddd' }}>
                        <div style={{ display: 'flex', gap: '4px' }}>
                            <input
                                type="text"
                                placeholder="Search..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                style={{ flex: 1, padding: '4px 6px', fontSize: '0.85em', border: '1px solid #ccc', borderRadius: '3px' }}
                            />
                            <button onClick={handleSearch} style={{ padding: '4px 8px', fontSize: '0.85em' }}>🔍</button>
                        </div>
                    </div>

                    {/* Search Results or TOC */}
                    <div className="toc-list">
                        {searchResults.length > 0 ? (
                            <>
                                <div style={{ padding: '6px 10px', fontWeight: 'bold', fontSize: '0.8em', color: '#666', borderBottom: '1px solid #ddd' }}>
                                    {searchResults.length} results
                                    <button onClick={() => setSearchResults([])} style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px' }}>Clear</button>
                                </div>
                                {searchResults.map((result, i) => (
                                    <div
                                        key={i}
                                        onClick={() => readerRef.current?.goTo(result.cfi)}
                                        className="toc-item"
                                        style={{ padding: '6px 10px', cursor: 'pointer', fontSize: '0.8em', borderBottom: '1px solid #eee' }}
                                        title={result.excerpt}
                                    >
                                        {result.excerpt.substring(0, 60)}...
                                    </div>
                                ))}
                            </>
                        ) : toc.length > 0 ? (
                            renderTocItems(toc)
                        ) : (
                            <div style={{ padding: '10px', color: '#999', fontSize: '0.85em' }}>No chapters found</div>
                        )}
                    </div>
                </div>
            )}

            {/* Reader Area */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
                {!bookUrl ? (
                    /* Welcome Screen */
                    <div
                        onClick={handleOpenFile}
                        style={{
                            flex: 1, display: 'flex', flexDirection: 'column',
                            justifyContent: 'center', alignItems: 'center',
                            cursor: 'pointer', background: '#fafafa',
                            userSelect: 'none'
                        }}
                    >
                        <div style={{ textAlign: 'center', maxWidth: 500 }}>
                            <div style={{ fontSize: '3em', marginBottom: '16px', opacity: 0.3 }}>📖</div>
                            <h2 style={{ margin: '0 0 8px', color: '#333', fontWeight: 500 }}>Open an E-Book</h2>
                            <p style={{ color: '#888', fontSize: '0.95em', margin: '0 0 24px' }}>
                                Click here or go to <strong>File &gt; Open Book</strong> to open an E-Book.
                                <br />You can also drag and drop an EPUB file.
                            </p>
                        </div>

                        {recentBooks.length > 0 && (
                            <div
                                style={{ width: 400, textAlign: 'left', marginTop: '8px' }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div style={{ fontSize: '0.8em', color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px', paddingLeft: '8px' }}>
                                    Recently Opened
                                </div>
                                {recentBooks.map((book, i) => (
                                    <div
                                        key={i}
                                        onClick={() => openBook(book.path)}
                                        style={{
                                            padding: '8px 12px',
                                            cursor: 'pointer',
                                            borderRadius: '4px',
                                            fontSize: '0.9em',
                                            color: '#444',
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                        }}
                                        className="recent-book-item"
                                        title={book.path}
                                    >
                                        📄 {book.name}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                        <Reader
                            url={bookUrl}
                            ref={readerRef}
                            onTocLoaded={handleTocLoaded}
                            onLocationChanged={handleLocationChanged}
                            highlights={highlights}
                            onHighlightAdd={handleHighlightAdd}
                            onHighlightRemove={handleHighlightRemove}
                        />
                    </div>
                )}

                {/* Bottom Navigation Bar */}
                {bookUrl && (
                    <div className="nav-bar">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {!tocVisible && (
                                <button onClick={() => setTocVisible(true)} title="Show Contents" className="nav-btn">☰</button>
                            )}
                            <div style={{ position: 'relative' }}>
                                <button
                                    onClick={handleBookmarkToggle}
                                    className="nav-btn"
                                    title={locationInfo && bookmarks.find(b => b.cfi === locationInfo.cfi) ? 'Remove Bookmark' : 'Add Bookmark'}
                                    style={{
                                        padding: '4px 8px', fontSize: '0.9em',
                                        color: locationInfo && bookmarks.find(b => b.cfi === locationInfo.cfi) ? '#e85d4a' : undefined,
                                        borderColor: locationInfo && bookmarks.find(b => b.cfi === locationInfo.cfi) ? '#e85d4a' : undefined,
                                    }}
                                >📌</button>
                                {/* Bookmark note popup */}
                                {bmNoteOpen && (
                                    <div className="bm-note-popup" onMouseDown={(e) => e.stopPropagation()}>
                                        <div style={{ fontSize: '0.78em', fontWeight: 600, marginBottom: '6px', color: '#444' }}>📌 Bookmark this page</div>
                                        <textarea
                                            value={bmNoteText}
                                            onChange={(e) => setBmNoteText(e.target.value)}
                                            placeholder="Add a note (optional)..."
                                            rows={2}
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleBookmarkSave(bmNoteText); }
                                                if (e.key === 'Escape') setBmNoteOpen(false);
                                            }}
                                            style={{
                                                width: '100%', boxSizing: 'border-box', border: '1px solid #ddd',
                                                borderRadius: '6px', padding: '6px 8px', fontSize: '0.82em',
                                                fontFamily: 'inherit', resize: 'none', outline: 'none',
                                            }}
                                        />
                                        <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end', marginTop: '6px' }}>
                                            <button className="ann-editor-btn" onClick={() => setBmNoteOpen(false)}>Cancel</button>
                                            <button className="ann-editor-btn save" onClick={() => handleBookmarkSave(bmNoteText)}>Save</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={() => setAnnPanelVisible(!annPanelVisible)}
                                className="nav-btn"
                                title="Annotations"
                                style={{
                                    padding: '4px 8px', fontSize: '0.9em',
                                    background: annPanelVisible ? '#dde4f0' : undefined,
                                    borderColor: annPanelVisible ? '#5570cc' : undefined,
                                }}
                            >📝</button>
                            <span style={{ width: '1px', height: '20px', background: '#ccc', margin: '0 4px' }}></span>
                            <button onClick={() => handleFontSizeChange(Math.max(50, fontSize - 10))} className="nav-btn" title="Zoom Out" style={{ padding: '4px 8px', fontWeight: 'bold' }}>−</button>
                            <button onClick={() => handleFontSizeChange(100)} className="nav-btn" title="Actual Size" style={{ padding: '4px 8px', fontSize: '0.8em' }}>{fontSize}%</button>
                            <button onClick={() => handleFontSizeChange(Math.min(200, fontSize + 10))} className="nav-btn" title="Zoom In" style={{ padding: '4px 8px', fontWeight: 'bold' }}>+</button>
                            <span style={{ width: '1px', height: '20px', background: '#ccc', margin: '0 4px' }}></span>
                            <button onClick={() => { if (window.electronAPI) window.electronAPI.toggleFullscreen(); }} className="nav-btn" title="Toggle Fullscreen" style={{ padding: '4px 8px', fontSize: '1em' }}>⛶</button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button onClick={() => readerRef.current?.prev()} className="nav-btn">◀</button>
                            {locationInfo && locationInfo.total > 0 ? (
                                <span style={{ fontSize: '0.85em', color: '#555', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    Page{' '}
                                    <input
                                        type="text"
                                        defaultValue={locationInfo.location}
                                        key={locationInfo.location}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                const page = parseInt(e.target.value, 10);
                                                if (page >= 1 && page <= locationInfo.total) {
                                                    readerRef.current?.goToPage(page);
                                                }
                                            }
                                        }}
                                        style={{
                                            width: '42px', textAlign: 'center', padding: '2px 4px',
                                            border: '1px solid #ccc', borderRadius: '3px',
                                            fontSize: '0.85em', background: '#fff'
                                        }}
                                        title="Type a page number and press Enter"
                                    />
                                    {' / '}{locationInfo.total}
                                </span>
                            ) : (
                                <span style={{ fontSize: '0.85em', color: '#999' }}>—</span>
                            )}
                            <button onClick={() => readerRef.current?.next()} className="nav-btn">▶</button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {BG_OPTIONS.map((b) => (
                                <div
                                    key={b.label}
                                    onClick={() => handleBgChange(b)}
                                    title={b.label}
                                    style={{
                                        width: 20, height: 20, borderRadius: '3px',
                                        background: b.bg, cursor: 'pointer',
                                        border: selectedBg === b.bg ? '2px solid #5570cc' : `1px solid ${b.border}`,
                                    }}
                                />
                            ))}
                            <span style={{ width: '1px', height: '20px', background: '#ccc', margin: '0 2px' }}></span>
                            {WIDTH_OPTIONS.map((w) => (
                                <button
                                    key={w.value}
                                    onClick={() => handleWidthChange(w.value)}
                                    className="nav-btn"
                                    title={w.value === '550px' ? 'Narrow' : w.value === '946px' ? 'Medium' : 'Wide'}
                                    style={{
                                        padding: '2px 6px', fontSize: '0.75em', fontWeight: 600,
                                        background: selectedWidth === w.value ? '#dde4f0' : '#fff',
                                        borderColor: selectedWidth === w.value ? '#5570cc' : '#ccc',
                                    }}
                                >{w.label}</button>
                            ))}
                            <span style={{ width: '1px', height: '20px', background: '#ccc', margin: '0 2px' }}></span>
                            <button onClick={handlePrint} id="pdf-export-btn" className="nav-btn" title="Export to PDF">PDF</button>
                            <span style={{ width: '1px', height: '20px', background: '#ccc', margin: '0 2px' }}></span>
                            <PomodoroTimer />
                        </div>
                    </div>
                )}
            </div>

            {/* Annotations Panel */}
            {annPanelVisible && bookUrl && (
                <AnnotationsPanel
                    highlights={highlights}
                    bookmarks={bookmarks}
                    onNavigate={handleAnnotationNavigate}
                    onDeleteHighlight={handleHighlightRemove}
                    onDeleteBookmark={handleBookmarkRemove}
                    onUpdateNote={handleNoteUpdate}
                    onClose={() => setAnnPanelVisible(false)}
                />
            )}
        </div>
    )
}

export default App
