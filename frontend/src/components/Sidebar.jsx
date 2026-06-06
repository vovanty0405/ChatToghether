import { LogOut, Moon, Sun, Search, UserPlus, MessageCircle, Users, Bell, Plus, MoreVertical, Trash2 } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import useFriendStore from '../store/useFriendStore';
import { useSocket } from '../context/SocketContext';
import FriendList from './FriendList';
import FriendRequests from './FriendRequests';
import AddFriendModal from './AddFriendModal';
import CreateGroupModal from './CreateGroupModal';
import ProfileModal from './ProfileModal';

const getLastActiveText = (lastActive, status) => {
    if (status === 'online') return 'Đang hoạt động';
    if (!lastActive) return 'Offline';
    const now = new Date();
    const last = new Date(lastActive);
    const diffMs = now - last;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Vừa truy cập';
    if (diffMins < 60) return `${diffMins} phút trước`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} giờ trước`;
    return `${Math.floor(diffHours / 24)} ngày trước`;
};

const formatMessageTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút`;
    if (diffHours < 24) return `${diffHours} giờ`;
    if (diffDays === 1) return 'Hôm qua';
    if (diffDays < 7) return `${diffDays} ngày`;
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
};

const getMessagePreview = (msg, currentUserId) => {
    if (!msg) return 'Bắt đầu trò chuyện';
    if (msg.isRevoked) return 'Tin nhắn đã bị thu hồi';
    const senderName = msg.senderId?._id === currentUserId ? 'Bạn' : msg.senderId?.username || '';
    let content = msg.content;
    if (msg.type === 'image') content = '[Hình ảnh]';
    if (msg.type === 'sticker') content = '[Sticker]';
    if (content.length > 30) content = content.substring(0, 30) + '...';
    return `${senderName}: ${content}`;
};

const Sidebar = () => {
    const { user, logout } = useAuthStore();
    const { conversations, setSelectedConversation, selectedConversation, addConversation, deleteConversation } = useChatStore();
    const { pendingRequests, addPendingRequest } = useFriendStore();
    const socket = useSocket();
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [activeTab, setActiveTab] = useState('chats');
    const [chatFilter, setChatFilter] = useState('all');
    const [showAddFriend, setShowAddFriend] = useState(false);
    const [showCreateGroup, setShowCreateGroup] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [requestBadge, setRequestBadge] = useState(0);
    const [friendNotification, setFriendNotification] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [contextMenu, setContextMenu] = useState(null); // { x, y, chatId }

    useEffect(() => {
        if (isDarkMode) {
            document.body.classList.add('dark');
        } else {
            document.body.classList.remove('dark');
        }
    }, [isDarkMode]);

    useEffect(() => {
        if (!socket) return;
        const interval = setInterval(() => {
            socket.emit('user_activity');
        }, 60000);
        return () => clearInterval(interval);
    }, [socket]);

    useEffect(() => {
        if (!socket) return;
        const handleFriendRequest = (request) => {
            addPendingRequest(request);
            setRequestBadge(prev => prev + 1);
        };

        const handleFriendResponse = (data) => {
            if (data.request?.status === 'accepted') {
                if (data.conversation) {
                    addConversation(data.conversation);
                }
                const friendName = data.request.receiverId?.username || 'Người dùng';
                setFriendNotification(`Bạn và ${friendName} đã trở thành bạn bè!`);
                setTimeout(() => setFriendNotification(null), 4000);
            }
        };

        socket.on('friend_request_received', handleFriendRequest);
        socket.on('friend_request_response', handleFriendResponse);
        return () => {
            socket.off('friend_request_received', handleFriendRequest);
            socket.off('friend_request_response', handleFriendResponse);
        };
    }, [socket, addPendingRequest, addConversation]);

    useEffect(() => {
        if (activeTab === 'requests') {
            setRequestBadge(0);
        }
    }, [activeTab]);

    // Close context menu on click outside
    useEffect(() => {
        const handler = () => setContextMenu(null);
        window.addEventListener('click', handler);
        return () => window.removeEventListener('click', handler);
    }, []);

    const getChatName = (chat) => {
        if (chat.isGroup) return chat.name;
        const otherUser = chat.participants.find(p => p._id !== user._id);
        return otherUser ? otherUser.username : 'Unknown User';
    };

    const getAvatar = (chat) => {
        if (chat.isGroup) return null;
        const otherUser = chat.participants.find(p => p._id !== user._id);
        return otherUser?.avatar;
    };

    const getOtherUser = (chat) => {
        if (chat.isGroup) return null;
        return chat.participants.find(p => p._id !== user._id);
    };

    const isUnread = (chat) => {
        if (!chat.latestMessage) return false;
        const msg = chat.latestMessage;
        if (msg.senderId?._id !== user._id) {
            if (!msg.readBy || !msg.readBy.some(r => (r._id || r) === user._id)) {
                return true;
            }
        }
        return false;
    };

    const handleContextMenu = (e, chatId) => {
        e.preventDefault();
        setContextMenu({ x: e.clientX, y: e.clientY, chatId });
    };

    const handleDeleteChat = (chatId) => {
        deleteConversation(chatId);
        setContextMenu(null);
    };

    const getFilteredConversations = () => {
        let filtered = activeTab === 'groups'
            ? conversations.filter(c => c.isGroup)
            : conversations;

        if (chatFilter === 'unread') {
            filtered = filtered.filter(c => isUnread(c));
        }

        // Lọc theo search query
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            filtered = filtered.filter(c => getChatName(c).toLowerCase().includes(q));
        }

        return filtered;
    };

    const filteredConversations = getFilteredConversations();

    const renderTabContent = () => {
        switch (activeTab) {
            case 'friends':
                return <FriendList searchQuery={searchQuery} />;
            case 'requests':
                return <FriendRequests />;
            case 'groups':
            case 'chats':
            default:
                return (
                    <>
                        <div className="chat-sub-filter">
                            <button
                                className={`sub-filter-btn ${chatFilter === 'all' ? 'active' : ''}`}
                                onClick={() => setChatFilter('all')}
                            >
                                Tất cả
                            </button>
                            <button
                                className={`sub-filter-btn ${chatFilter === 'unread' ? 'active' : ''}`}
                                onClick={() => setChatFilter('unread')}
                            >
                                Chưa đọc
                            </button>
                        </div>
                        <div className="chat-list">
                            {filteredConversations.length === 0 ? (
                                <div className="tab-empty" style={{ padding: '2rem' }}>
                                    <p>{chatFilter === 'unread' ? 'Không có tin nhắn chưa đọc' : 'Không tìm thấy'}</p>
                                </div>
                            ) : (
                                filteredConversations.map(chat => {
                                    const otherUser = getOtherUser(chat);
                                    const unread = isUnread(chat);
                                    const latestMsg = chat.latestMessage;
                                    const msgTime = latestMsg?.createdAt || chat.updatedAt;

                                    return (
                                        <div
                                            key={chat._id}
                                            className={`chat-item ${selectedConversation?._id === chat._id ? 'active' : ''} ${unread ? 'unread' : ''}`}
                                            onClick={() => setSelectedConversation(chat)}
                                            onContextMenu={(e) => handleContextMenu(e, chat._id)}
                                        >
                                            <div className="avatar">
                                                {chat.isGroup ? (
                                                    <Users size={22} />
                                                ) : getAvatar(chat) ? (
                                                    <img src={`http://localhost:5000${getAvatar(chat)}`} alt="Avatar" />
                                                ) : (
                                                    getChatName(chat).charAt(0).toUpperCase()
                                                )}
                                                {otherUser?.status === 'online' && <div className="status-dot"></div>}
                                            </div>
                                            <div className="chat-info">
                                                <div className="chat-header">
                                                    <span className={`chat-name ${unread ? 'bold' : ''}`}>{getChatName(chat)}</span>
                                                    <span className={`chat-time ${unread ? 'bold' : ''}`}>
                                                        {formatMessageTime(msgTime)}
                                                    </span>
                                                </div>
                                                <div className="chat-preview-row">
                                                    <span className={`chat-preview ${unread ? 'bold' : ''}`}>
                                                        {getMessagePreview(latestMsg, user._id)}
                                                    </span>
                                                    {unread && <span className="unread-dot"></span>}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </>
                );
        }
    };

    return (
        <div className="sidebar">
            <div className="sidebar-profile" onClick={() => setShowProfile(true)}>
                <div className="avatar" style={{ width: '36px', height: '36px', fontSize: '0.9rem' }}>
                    {user?.avatar ? (
                        <img src={`http://localhost:5000${user.avatar}`} alt="Avatar" />
                    ) : (
                        user?.username?.charAt(0).toUpperCase()
                    )}
                    <div className="status-dot"></div>
                </div>
                <div className="profile-name-section">
                    <span className="sidebar-username">{user?.username}</span>
                    <span className="sidebar-status">Đang hoạt động</span>
                </div>
            </div>

            <div className="sidebar-header">
                <h2>ChatApp</h2>
                <div className="header-actions">
                    <button className="icon-btn" onClick={() => setIsDarkMode(!isDarkMode)} title="Chế độ sáng/tối">
                        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                    <button className="icon-btn" onClick={() => setShowAddFriend(true)} title="Thêm bạn bè">
                        <UserPlus size={20} />
                    </button>
                    <button className="icon-btn" onClick={() => setShowCreateGroup(true)} title="Tạo nhóm">
                        <Plus size={20} />
                    </button>
                    <button className="icon-btn" onClick={logout} title="Đăng xuất">
                        <LogOut size={20} />
                    </button>
                </div>
            </div>

            <div className="sidebar-tabs">
                <button className={`tab-btn ${activeTab === 'chats' ? 'active' : ''}`} onClick={() => setActiveTab('chats')}>
                    <MessageCircle size={18} />
                    <span>Tin nhắn</span>
                </button>
                <button className={`tab-btn ${activeTab === 'friends' ? 'active' : ''}`} onClick={() => setActiveTab('friends')}>
                    <Users size={18} />
                    <span>Bạn bè</span>
                </button>
                <button className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`} onClick={() => setActiveTab('requests')}>
                    <Bell size={18} />
                    <span>Lời mời</span>
                    {requestBadge > 0 && <span className="badge">{requestBadge}</span>}
                </button>
                <button className={`tab-btn ${activeTab === 'groups' ? 'active' : ''}`} onClick={() => setActiveTab('groups')}>
                    <Users size={18} />
                    <span>Nhóm</span>
                </button>
            </div>

            {/* Search - hiện ở mọi tab trừ Lời mời */}
            {activeTab !== 'requests' && (
                <div style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid var(--border-color)' }}>
                    <div className="input-wrapper">
                        <Search className="input-icon" size={16} />
                        <input
                            type="text"
                            className="auth-input"
                            placeholder="Tìm kiếm..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ borderRadius: '20px', paddingLeft: '2.5rem' }}
                        />
                    </div>
                </div>
            )}

            {renderTabContent()}

            <AddFriendModal isOpen={showAddFriend} onClose={() => setShowAddFriend(false)} />
            <CreateGroupModal isOpen={showCreateGroup} onClose={() => setShowCreateGroup(false)} />
            <ProfileModal isOpen={showProfile} onClose={() => setShowProfile(false)} />

            {friendNotification && (
                <div className="friend-toast">
                    <span>🎉 {friendNotification}</span>
                </div>
            )}

            {/* Context Menu xóa cuộc trò chuyện */}
            {contextMenu && (
                <div className="context-menu" style={{ top: contextMenu.y, left: contextMenu.x }}>
                    <button className="context-menu-item danger" onClick={() => handleDeleteChat(contextMenu.chatId)}>
                        <Trash2 size={16} />
                        Xóa cuộc trò chuyện
                    </button>
                </div>
            )}
        </div>
    );
};

export default Sidebar;
