import React, { useState } from 'react';
import Timer from './Timer';

const Sidebar = ({ onOpenFile, onPrint, onSearch, searchResults, onResultClick }) => {
    const [query, setQuery] = useState('');

    const handleSearch = () => {
        onSearch(query);
    };

    return (
        <div style={{ width: '300px', background: '#f5f5f5', color: 'black', padding: '10px', display: 'flex', flexDirection: 'column', borderRight: '1px solid #ccc', height: '100%', boxSizing: 'border-box' }}>
            <h3>Epub Reader</h3>
            <div style={{ display: 'flex', gap: '5px', marginBottom: '10px' }}>
                <button onClick={onOpenFile} style={{ flex: 1, padding: '8px' }}>Open</button>
                <button onClick={onPrint} id="pdf-export-btn" style={{ flex: 1, padding: '8px' }}>PDF</button>
            </div>

            <div style={{ marginBottom: '10px' }}>
                <input
                    type="text"
                    placeholder="Search..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    style={{ width: '100%', padding: '5px', boxSizing: 'border-box' }}
                />
                <button onClick={handleSearch} style={{ width: '100%', marginTop: '5px' }}>Search</button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', border: '1px solid #ddd', background: 'white' }}>
                {searchResults.length === 0 ? (
                    <div style={{ padding: '10px', color: '#999' }}>No search results</div>
                ) : (
                    searchResults.map((result, index) => (
                        <div
                            key={index}
                            onClick={() => onResultClick(result.cfi)}
                            style={{ padding: '5px', borderBottom: '1px solid #eee', cursor: 'pointer', fontSize: '0.85em' }}
                            title={result.excerpt}
                        >
                            {result.excerpt.substring(0, 50)}...
                        </div>
                    ))
                )}
            </div>

            <Timer />
        </div>
    );
};

export default Sidebar;
