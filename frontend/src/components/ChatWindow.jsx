import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Send, Image as ImageIcon, Smile, ArrowLeft, Search, ChevronUp, ChevronDown, X, Undo2 } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import { useSocket } from '../context/SocketContext';
import { format } from 'date-fns';
import StickerPicker from './StickerPicker';

// Helper: Hiển thị trạng thái lastActive
const getLastActiveText = (lastActive, status) => {
    if (status === 'online') return 'Đang hoạt động';
    if (!lastActive) return 'Offline';
    const now = new Date();
    const last = new Date(lastActive);
    const diffMs = now - last;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Vừa truy cập';
    if (diffMins < 60) return `Truy cập ${diffMins} phút trước`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `Truy cập ${diffHours} giờ trước`;
    return `Truy cập ${Math.floor(diffHours / 24)} ngày trước`;
};

const ChatWindow = ({ onBack }) => {
    const { user } = useAuthStore();
    const { selectedConversation, messages, sendMessage, addMessage, markMessagesAsRead, updateReadStatus, revokeMessage, handleMessageRevoked } = useChatStore();
    const socket = useSocket();
    const [newMessage, setNewMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [typingUser, setTypingUser] = useState('');
    const [typingTimer, setTypingTimer] = useState(null);
    const [showStickers, setShowStickers] = useState(false);
    const messagesEndRef = useRef(null);
    const chatContainerRef = useRef(null);
    const [hasMore, setHasMore] = useState(true);

    // Search state
    const [showSearch, setShowSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeMatchIndex, setActiveMatchIndex] = useState(0);
    const messageRefs = useRef({});

    const getOtherUser = () => {
        if (selectedConversation.isGroup) return null;
        return selectedConversation.participants.find(p => p._id !== user._id);
    };

    const getChatName = () => {
        if (selectedConversation.isGroup) return selectedConversation.name;
        const otherUser = getOtherUser();
        return otherUser ? otherUser.username : 'Unknown User';
    };

    const getAvatar = () => {
        if (selectedConversation.isGroup) return null;
        const otherUser = getOtherUser();
        return otherUser?.avatar;
    };

    const getStatusText = () => {
        if (isTyping) {
            return selectedConversation.isGroup && typingUser
                ? `${typingUser} đang soạn tin...`
                : 'Đang soạn tin...';
        }
        if (selectedConversation.isGroup) {
            return `${selectedConversation.participants.length} thành viên`;
        }
        const otherUser = getOtherUser();
        if (otherUser) {
            return getLastActiveText(otherUser.lastActive, otherUser.status);
        }
        return 'Offline';
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Mark as read when conversation is opened or new messages arrive
    useEffect(() => {
        if (selectedConversation && socket && user) {
            socket.emit('mark_as_read', {
                conversationId: selectedConversation._id,
                userId: user._id
            });
            markMessagesAsRead(selectedConversation._id, user._id);
        }
    }, [selectedConversation, messages.length]);

    // Socket listeners
    useEffect(() => {
        if (!socket) return;

        const messageHandler = (newMessageReceived) => {
            addMessage(newMessageReceived);
        };

        // FIX: Kiểm tra conversationId để typing không bị chéo cuộc trò chuyện
        const typingHandler = (data) => {
            if (!data) return;
            // Chỉ hiển thị typing nếu đúng cuộc trò chuyện đang mở
            if (data.conversationId && selectedConversation && data.conversationId === selectedConversation._id) {
                setIsTyping(true);
                if (data.username) {
                    setTypingUser(data.username);
                }
            }
        };

        const stopTypingHandler = (data) => {
            if (!data || !data.conversationId) {
                setIsTyping(false);
                setTypingUser('');
                return;
            }
            if (selectedConversation && data.conversationId === selectedConversation._id) {
                setIsTyping(false);
                setTypingUser('');
            }
        };

        const readHandler = (data) => {
            updateReadStatus(data.conversationId, data.userId);
        };

        const revokeHandler = (data) => {
            handleMessageRevoked(data.messageId);
        };

        socket.on('message_received', messageHandler);
        socket.on('typing', typingHandler);
        socket.on('stop_typing', stopTypingHandler);
        socket.on('messages_read', readHandler);
        socket.on('message_revoked', revokeHandler);

        return () => {
            socket.off('message_received', messageHandler);
            socket.off('typing', typingHandler);
            socket.off('stop_typing', stopTypingHandler);
            socket.off('messages_read', readHandler);
            socket.off('message_revoked', revokeHandler);
        };
    }, [socket, selectedConversation, addMessage, updateReadStatus, handleMessageRevoked]);


    useEffect(() => {
        if (selectedConversation && socket) {
            socket.emit('join_room', selectedConversation._id);
        }
    }, [selectedConversation, socket]);

    const handleTyping = (e) => {
        setNewMessage(e.target.value);
        if (!socket || !selectedConversation) return;

        socket.emit('typing', {
            room: selectedConversation._id,
            username: user.username
        });
        socket.emit('user_activity');

        if (typingTimer) clearTimeout(typingTimer);
        const timer = setTimeout(() => {
            socket.emit('stop_typing', { room: selectedConversation._id });
        }, 3000);
        setTypingTimer(timer);
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;
        socket.emit('stop_typing', { room: selectedConversation._id });
        const savedMessage = await sendMessage(newMessage, 'text');
        if (savedMessage && socket) {
            socket.emit('send_message', savedMessage);
        }
        setNewMessage('');
    };

    const handleSendSticker = async (stickerUrl) => {
        const savedMessage = await sendMessage(stickerUrl, 'sticker');
        if (savedMessage && socket) {
            socket.emit('send_message', savedMessage);
        }
    };

    // ============= SEARCH LOGIC =============
    const searchMatches = useMemo(() => {
        if (!searchQuery.trim()) return [];
        const query = searchQuery.toLowerCase();
        return messages
            .map((msg, index) => ({ msg, index }))
            .filter(({ msg }) => msg.type === 'text' && msg.content.toLowerCase().includes(query));
    }, [searchQuery, messages]);

    useEffect(() => {
        if (searchMatches.length > 0) {
            setActiveMatchIndex(0);
        }
    }, [searchMatches]);

    useEffect(() => {
        if (searchMatches.length > 0) {
            const target = searchMatches[activeMatchIndex];
            if (target) {
                const ref = messageRefs.current[target.index];
                ref?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [activeMatchIndex, searchMatches]);

    const navigateSearch = (direction) => {
        if (searchMatches.length === 0) return;
        if (direction === 'up') {
            setActiveMatchIndex(prev => (prev > 0 ? prev - 1 : searchMatches.length - 1));
        } else {
            setActiveMatchIndex(prev => (prev < searchMatches.length - 1 ? prev + 1 : 0));
        }
    };

    // Highlight text with search query
    const highlightText = (text, msgIndex) => {
        if (!searchQuery.trim() || !text) return text;
        const query = searchQuery.toLowerCase();
        const parts = [];
        let lastIndex = 0;
        const lowerText = text.toLowerCase();
        let pos = lowerText.indexOf(query, lastIndex);

        const isActiveMessage = searchMatches[activeMatchIndex]?.index === msgIndex;

        while (pos !== -1) {
            if (pos > lastIndex) {
                parts.push(text.substring(lastIndex, pos));
            }
            parts.push(
                <mark key={pos} className={`search-highlight ${isActiveMessage ? 'active' : ''}`}>
                    {text.substring(pos, pos + query.length)}
                </mark>
            );
            lastIndex = pos + query.length;
            pos = lowerText.indexOf(query, lastIndex);
        }
        if (lastIndex < text.length) {
            parts.push(text.substring(lastIndex));
        }
        return parts;
    };

    // Thu hồi tin nhắn
    const handleRevoke = async (messageId) => {
        const result = await revokeMessage(messageId);
        if (result && socket) {
            socket.emit('revoke_message', {
                messageId: result.messageId,
                conversationId: result.conversationId
            });
        }
    };

    // ============= RENDER =============
    const renderMessageContent = (msg, index) => {
        // Tin nhắn đã thu hồi
        if (msg.isRevoked) {
            return <div className="message-revoked">Tin nhắn đã bị thu hồi</div>;
        }
        switch (msg.type) {
            case 'image':
                return <img src={msg.content} alt="Shared image" className="message-image" />;
            case 'sticker':
                return <img src={msg.content} alt="Sticker" className="message-sticker" />;
            case 'text':
            default:
                return <div className="message-content">{highlightText(msg.content, index)}</div>;
        }
    };

    // Check if message is the last one sent by current user and has been read
    const renderSeenStatus = (msg, index) => {
        if (msg.senderId._id !== user._id) return null;
        if (!msg.readBy || msg.readBy.length <= 1) return null; // Only sender read it

        // Check if anyone besides sender has read it
        const readByOthers = msg.readBy.filter(r => (r._id || r) !== user._id);
        if (readByOthers.length === 0) return null;

        // Only show on the last message sent by current user that has been read
        const laterSentMessages = messages.slice(index + 1).filter(m => m.senderId._id === user._id);
        const hasLaterReadMessage = laterSentMessages.some(m => m.readBy && m.readBy.some(r => (r._id || r) !== user._id));
        if (hasLaterReadMessage) return null;

        if (selectedConversation.isGroup) {
            return (
                <div className="seen-status">
                    <span>Đã xem bởi {readByOthers.length} người</span>
                </div>
            );
        } else {
            const otherUser = getOtherUser();
            return (
                <div className="seen-status">
                    {otherUser?.avatar ? (
                        <img src={`http://localhost:5000${otherUser.avatar}`} alt="" className="seen-avatar" />
                    ) : null}
                    <span>Đã xem</span>
                </div>
            );
        }
    };

    const statusText = getStatusText();
    const isActiveStatus = isTyping || getOtherUser()?.status === 'online';

    return (
        <div className="chat-window" style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Header */}
            <div className="chat-window-header" style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', background: 'var(--bg-surface)' }}>
                <button className="icon-btn mobile-back" onClick={onBack} style={{ marginRight: '1rem', display: 'none' }}>
                    <ArrowLeft size={20} />
                </button>
                <div className="avatar" style={{ width: '40px', height: '40px', marginRight: '1rem' }}>
                    {getAvatar() ? (
                        <img src={`http://localhost:5000${getAvatar()}`} alt="Avatar" />
                    ) : (
                        getChatName().charAt(0).toUpperCase()
                    )}
                </div>
                <div className="chat-info" style={{ flex: 1 }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{getChatName()}</h3>
                    <span className={`header-status ${isActiveStatus ? 'active' : 'inactive'}`}>
                        {isTyping && <span className="typing-dots"><span>.</span><span>.</span><span>.</span></span>}
                        {statusText}
                    </span>
                </div>
                <button className="icon-btn" onClick={() => { setShowSearch(!showSearch); setSearchQuery(''); }} title="Tìm kiếm">
                    <Search size={20} />
                </button>
            </div>

            {/* Search Bar */}
            {showSearch && (
                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="Tìm kiếm tin nhắn..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        autoFocus
                        className="search-bar-input"
                    />
                    {searchQuery && (
                        <span className="search-count">
                            {searchMatches.length > 0 ? `${activeMatchIndex + 1}/${searchMatches.length}` : '0/0'}
                        </span>
                    )}
                    <button className="icon-btn" onClick={() => navigateSearch('up')} disabled={searchMatches.length === 0}>
                        <ChevronUp size={18} />
                    </button>
                    <button className="icon-btn" onClick={() => navigateSearch('down')} disabled={searchMatches.length === 0}>
                        <ChevronDown size={18} />
                    </button>
                    <button className="icon-btn" onClick={() => { setShowSearch(false); setSearchQuery(''); }}>
                        <X size={18} />
                    </button>
                </div>
            )}

            {/* Messages Area */}
            <div 
                className="messages-container" 
                ref={chatContainerRef}
                style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
            >
                {messages.map((msg, index) => {
                    const isOwn = msg.senderId._id === user._id;
                    const isSearchMatch = searchMatches.some(m => m.index === index);
                    const isActiveMatch = searchMatches[activeMatchIndex]?.index === index;

                    return (
                        <div key={index} ref={(el) => messageRefs.current[index] = el}>
                            <div className={`message-wrapper ${isOwn ? 'sent' : 'received'} ${isActiveMatch ? 'search-active' : ''}`} style={{ display: 'flex', justifyContent: isOwn ? 'flex-end' : 'flex-start', marginBottom: '0.25rem' }}>
                                {!isOwn && (
                                    <div className="avatar" style={{ width: '28px', height: '28px', marginRight: '0.5rem', alignSelf: 'flex-end', fontSize: '0.7rem' }}>
                                        {msg.senderId.avatar ? <img src={`http://localhost:5000${msg.senderId.avatar}`} alt=""/> : msg.senderId.username.charAt(0)}
                                    </div>
                                )}
                                <div className={`message-bubble ${isOwn ? 'sent' : 'received'} ${msg.type === 'sticker' ? 'sticker-bubble' : ''}`} style={{ 
                                    maxWidth: '70%', 
                                    padding: msg.type === 'sticker' ? '0.25rem' : '0.75rem 1rem', 
                                    borderRadius: '18px',
                                    backgroundColor: msg.type === 'sticker' ? 'transparent' : (isOwn ? 'var(--chat-bg-sent)' : 'var(--chat-bg-received)'),
                                    color: isOwn ? 'var(--chat-text-sent)' : 'var(--chat-text-received)',
                                    borderBottomRightRadius: isOwn ? '4px' : '18px',
                                    borderBottomLeftRadius: !isOwn ? '4px' : '18px',
                                    boxShadow: msg.type === 'sticker' ? 'none' : 'var(--shadow-sm)'
                                }}>
                                    {selectedConversation.isGroup && !isOwn && msg.type !== 'sticker' && !msg.isRevoked && (
                                        <div style={{ fontSize: '0.7rem', color: 'var(--primary-color)', marginBottom: '2px', fontWeight: 600 }}>
                                            {msg.senderId.username}
                                        </div>
                                    )}
                                    {renderMessageContent(msg, index)}
                                    {!msg.isRevoked && (
                                        <div className="message-time" style={{ fontSize: '0.7rem', textAlign: 'right', marginTop: '4px', opacity: 0.7, color: msg.type === 'sticker' ? 'var(--text-muted)' : undefined }}>
                                            {format(new Date(msg.createdAt), 'HH:mm')}
                                        </div>
                                    )}
                                    {/* Nút thu hồi - chỉ hiện cho tin nhắn do mình gửi và chưa bị thu hồi */}
                                    {isOwn && !msg.isRevoked && (
                                        <button className="revoke-msg-btn" onClick={() => handleRevoke(msg._id)} title="Thu hồi">
                                            <Undo2 size={12} />
                                        </button>
                                    )}
                                </div>
                            </div>
                            {/* Seen status */}
                            {!msg.isRevoked && renderSeenStatus(msg, index)}
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Typing indicator bar */}
            {isTyping && (
                <div className="typing-bar">
                    <span className="typing-dots-bar"><span></span><span></span><span></span></span>
                    <span>{typingUser || 'Đối phương'} đang soạn tin...</span>
                </div>
            )}

            {/* Input Area */}
            <div style={{ position: 'relative' }}>
                <StickerPicker 
                    isOpen={showStickers} 
                    onSelect={handleSendSticker} 
                    onClose={() => setShowStickers(false)} 
                />
                <form className="message-input-area" onSubmit={handleSend} style={{ padding: '1rem 1.5rem', background: 'var(--bg-surface)', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <button type="button" className="icon-btn" style={{ padding: '0.5rem' }} onClick={() => setShowStickers(!showStickers)}>
                        <Smile size={24} />
                    </button>
                    <button type="button" className="icon-btn" style={{ padding: '0.5rem' }}>
                        <ImageIcon size={24} />
                    </button>
                    <input 
                        type="text" 
                        value={newMessage}
                        onChange={handleTyping}
                        placeholder="Nhập tin nhắn..." 
                        style={{ 
                            flex: 1, padding: '0.8rem 1.2rem', border: 'none', borderRadius: '24px', 
                            background: 'var(--bg-color)', color: 'var(--text-color)', outline: 'none', fontSize: '1rem'
                        }}
                    />
                    <button type="submit" className="icon-btn send-btn" style={{ background: 'var(--primary-color)', color: 'white', padding: '0.6rem', borderRadius: '50%' }} disabled={!newMessage.trim()}>
                        <Send size={20} />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChatWindow;
