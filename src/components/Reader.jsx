import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState, useCallback } from 'react';
import ePub from 'epubjs';

const HIGHLIGHT_COLORS = [
  { name: 'Yellow', bg: '#fff44f' },
  { name: 'Green', bg: '#7cff7c' },
  { name: 'Blue', bg: '#7ce8ff' },
  { name: 'Pink', bg: '#ff7ceb' },
  { name: 'Orange', bg: '#ffb84f' },
];

const Reader = forwardRef(({ url, onTocLoaded, onLocationChanged, highlights, onHighlightAdd, onHighlightRemove, onBookmarkAdd }, ref) => {
  const viewerRef = useRef(null);
  const bookRef = useRef(null);
  const renditionRef = useRef(null);
  const customStylesRef = useRef({});

  // Selection toolbar state
  const [toolbar, setToolbar] = useState(null); // { x, y, cfiRange, text }
  const [noteMode, setNoteMode] = useState(false); // inline note input open
  const [noteText, setNoteText] = useState('');

  // Helper: inject a <style> tag into every EPUB iframe
  const injectStyle = (rendition, id, css) => {
    customStylesRef.current[id] = css;
    rendition.getContents().forEach((c) => {
      const doc = c.document;
      if (!doc) return;
      let el = doc.getElementById(id);
      if (!el) {
        el = doc.createElement('style');
        el.id = id;
        doc.head.appendChild(el);
      }
      el.textContent = css;
    });
  };

  const applyStoredStyles = (contents) => {
    const doc = contents.document;
    if (!doc) return;
    Object.entries(customStylesRef.current).forEach(([id, css]) => {
      let el = doc.getElementById(id);
      if (!el) {
        el = doc.createElement('style');
        el.id = id;
        doc.head.appendChild(el);
      }
      el.textContent = css;
    });
  };

  // Apply a single highlight via annotation API
  const applyHighlight = useCallback((rendition, h) => {
    try {
      rendition.annotations.highlight(
        h.cfiRange,
        {},
        () => { },
        'hl',
        {
          'fill': h.color,
          'fill-opacity': '0.35',
          'mix-blend-mode': 'multiply',
        }
      );
    } catch (err) {
      // cfiRange may be on a section not yet loaded — safe to ignore
    }
  }, []);

  // Apply all highlights
  const applyAllHighlights = useCallback((rendition, list) => {
    if (!list || !rendition) return;
    list.forEach((h) => applyHighlight(rendition, h));
  }, [applyHighlight]);

  useImperativeHandle(ref, () => ({
    search: async (query) => {
      if (!bookRef.current) return [];
      return await Promise.all(
        bookRef.current.spine.spineItems.map(item =>
          item.load(bookRef.current.load.bind(bookRef.current))
            .then(item.find.bind(item, query))
            .finally(item.unload.bind(item)))
      ).then(results => [].concat.apply([], results));
    },
    goTo: (target) => {
      if (renditionRef.current) renditionRef.current.display(target);
    },
    goToPage: (pageNum) => {
      if (bookRef.current && renditionRef.current) {
        const cfi = bookRef.current.locations.cfiFromLocation(pageNum);
        if (cfi) renditionRef.current.display(cfi);
      }
    },
    next: () => {
      if (renditionRef.current) renditionRef.current.next();
    },
    prev: () => {
      if (renditionRef.current) renditionRef.current.prev();
    },
    setFontSize: (percent) => {
      if (renditionRef.current) {
        renditionRef.current.themes.fontSize(percent + '%');
      }
    },
    setFont: (fontFamily) => {
      if (renditionRef.current) {
        const css = `* { font-family: ${fontFamily} !important; }`;
        injectStyle(renditionRef.current, 'custom-font', css);
      }
    },
    setTheme: (bg, color) => {
      if (renditionRef.current) {
        const css = `body, * { color: ${color} !important; background-color: ${bg} !important; }`;
        injectStyle(renditionRef.current, 'custom-theme', css);
      }
    },
    setPageWidth: (maxWidth) => {
      if (renditionRef.current) {
        const css = `body { max-width: ${maxWidth} !important; margin: 0 auto !important; padding: 0 20px !important; }`;
        injectStyle(renditionRef.current, 'custom-width', css);
      }
    },
    removeHighlight: (cfiRange) => {
      if (renditionRef.current) {
        try { renditionRef.current.annotations.remove(cfiRange, 'highlight'); } catch (e) { }
      }
    },
    reapplyHighlights: () => {
      if (renditionRef.current && highlights) {
        applyAllHighlights(renditionRef.current, highlights);
      }
    },
  }));

  // Close toolbar when clicking outside
  useEffect(() => {
    const handler = () => setToolbar(null);
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!url) return;

    const loadBook = async () => {
      if (bookRef.current) {
        bookRef.current.destroy();
      }

      const book = ePub(url);
      bookRef.current = book;

      const rendition = book.renderTo(viewerRef.current, {
        width: '100%',
        height: '100%',
        flow: 'scrolled-doc',
        manager: 'default',
      });
      renditionRef.current = rendition;

      // Hook to re-apply custom styles when new content loads
      rendition.hooks.content.register(applyStoredStyles);

      // Re-apply highlights when new content loads
      rendition.hooks.content.register(() => {
        setTimeout(() => applyAllHighlights(rendition, highlights), 100);
      });

      await rendition.display();

      // Load TOC
      book.loaded.navigation.then((nav) => {
        if (onTocLoaded) onTocLoaded(nav.toc);
      });

      // Generate locations
      book.ready.then(() => {
        return book.locations.generate(1000);
      }).then(() => {
        const loc = rendition.currentLocation();
        if (loc && loc.start) {
          fireLocationChange(loc, book);
        }
      }).catch(err => console.error("Location generation failed", err));

      const fireLocationChange = (location, bk) => {
        if (onLocationChanged && location && location.start) {
          onLocationChanged({
            cfi: location.start.cfi,
            href: location.start.href,
            location: location.start.location,
            percentage: location.start.percentage,
            total: bk.locations.total
          });
        }
      };

      rendition.on("relocated", (location) => {
        fireLocationChange(location, book);
      });

      // Text selection handler → show floating highlight toolbar
      rendition.on("selected", (cfiRange, contents) => {
        const selection = contents.window.getSelection();
        if (!selection || selection.isCollapsed) return;

        const text = selection.toString().trim();
        if (!text) return;

        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        // Get the iframe position
        const iframe = viewerRef.current?.querySelector('iframe');
        if (!iframe) return;
        const iframeRect = iframe.getBoundingClientRect();

        const x = iframeRect.left + rect.left + rect.width / 2;
        const y = iframeRect.top + rect.top - 8;

        setToolbar({ x, y, cfiRange, text });
      });

      // Apply saved highlights
      if (highlights && highlights.length > 0) {
        applyAllHighlights(rendition, highlights);
      }

      // Keyboard navigation
      const keyListener = (e) => {
        if (e.key === "ArrowRight") rendition.next();
        if (e.key === "ArrowLeft") rendition.prev();
      };
      document.addEventListener("keydown", keyListener);
    };

    loadBook();

    return () => {
      if (bookRef.current) {
        bookRef.current.destroy();
      }
    };
  }, [url]);

  const clearSelection = () => {
    try {
      const iframe = viewerRef.current?.querySelector('iframe');
      if (iframe) iframe.contentWindow.getSelection().removeAllRanges();
    } catch (e) { }
  };

  // Handle highlight color click
  const handleHighlight = (color, note = '') => {
    if (!toolbar) return;

    const { cfiRange, text } = toolbar;

    // Add annotation in rendition
    if (renditionRef.current) {
      try {
        renditionRef.current.annotations.highlight(
          cfiRange, {}, () => { }, 'hl',
          { 'fill': color, 'fill-opacity': '0.35', 'mix-blend-mode': 'multiply' }
        );
      } catch (e) { }
    }

    // Notify parent
    if (onHighlightAdd) {
      onHighlightAdd({
        cfiRange,
        text,
        color,
        note,
        createdAt: Date.now(),
      });
    }

    setToolbar(null);
    setNoteMode(false);
    setNoteText('');
    clearSelection();
  };

  // Handle note button: opens the inline note prompt, will highlight gray on save
  const handleNoteClick = () => {
    setNoteMode(true);
  };

  const handleNoteSave = () => {
    handleHighlight('#d0c8f0', noteText.trim());
  };

  const handleNoteCancel = () => {
    setNoteMode(false);
    setNoteText('');
  };

  // Handle bookmark from toolbar (bookmark the selection's location)
  const handleBookmarkFromToolbar = () => {
    if (!toolbar) return;
    if (onBookmarkAdd) {
      onBookmarkAdd(toolbar.cfiRange, toolbar.text.substring(0, 60));
    }
    setToolbar(null);
    clearSelection();
  };

  return (
    <div style={{ width: '100%', height: '100%', overflow: 'auto', position: 'relative', background: 'white', color: 'black' }}>
      <div ref={viewerRef} style={{ width: '100%', height: '100%' }} />

      {/* Floating highlight toolbar */}
      {toolbar && (
        <div
          className="hl-toolbar"
          style={{
            left: Math.max(12, Math.min(toolbar.x - 100, window.innerWidth - 240)),
            top: Math.max(4, toolbar.y - (noteMode ? 110 : 44)),
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="hl-toolbar-colors">
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c.name}
                className="hl-color-btn"
                style={{ background: c.bg }}
                title={`Highlight ${c.name}`}
                onClick={() => handleHighlight(c.bg)}
              />
            ))}
            <span className="hl-toolbar-sep" />
            <button
              className="hl-action-btn"
              title="Add Note"
              onClick={handleNoteClick}
              style={{ background: noteMode ? '#555' : undefined }}
            >📝</button>
          </div>

          {/* Inline note input */}
          {noteMode && (
            <div className="hl-note-input">
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write a note..."
                rows={2}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleNoteSave(); }
                  if (e.key === 'Escape') handleNoteCancel();
                }}
              />
              <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button className="hl-note-cancel" onClick={handleNoteCancel}>Cancel</button>
                <button className="hl-note-save" onClick={handleNoteSave}>Save</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default Reader;
