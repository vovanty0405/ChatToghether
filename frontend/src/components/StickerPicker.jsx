import { useState } from 'react';

// Sticker URLs (sử dụng emoji sticker mẫu từ các source miễn phí)
const STICKERS = [
    'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif',
    'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif',
    'https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif',
    'https://media.giphy.com/media/ASd0Ukj0y3qMM/giphy.gif',
    'https://media.giphy.com/media/l3q2K5jinAlChoCLS/giphy.gif',
    'https://media.giphy.com/media/xT9IgG50Fb7Mi0prBC/giphy.gif',
    'https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif',
    'https://media.giphy.com/media/l0MYGb1LuZ3n7dRnO/giphy.gif',
    'https://media.giphy.com/media/fYSnHlufseco8Fh93Z/giphy.gif',
    'https://media.giphy.com/media/3oKIPnAiaMCJ8rvhR6/giphy.gif',
    'https://media.giphy.com/media/l46Cy1rHbQ92uuLXa/giphy.gif',
    'https://media.giphy.com/media/26BRBKqUiq586bRVm/giphy.gif',
];

const StickerPicker = ({ isOpen, onSelect, onClose }) => {
    if (!isOpen) return null;

    return (
        <div className="sticker-popover">
            <div className="sticker-header">
                <span>Stickers</span>
            </div>
            <div className="sticker-grid">
                {STICKERS.map((url, index) => (
                    <div 
                        key={index} 
                        className="sticker-item"
                        onClick={() => {
                            onSelect(url);
                            onClose();
                        }}
                    >
                        <img src={url} alt={`Sticker ${index + 1}`} />
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StickerPicker;
