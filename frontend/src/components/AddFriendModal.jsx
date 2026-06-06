import { useState, useEffect } from 'react';
import { X, Search, UserPlus, Loader, MessageCircle, Clock, UserCheck } from 'lucide-react';
import useFriendStore from '../store/useFriendStore';
import useChatStore from '../store/useChatStore';
import { useSocket } from '../context/SocketContext';
import api from '../lib/axios';

const AddFriendModal = ({ isOpen, onClose }) => {
    const [phone, setPhone] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [friendStatus, setFriendStatus] = useState(null); // null | 'friends' | 'pending_sent' | 'pending_received' | 'none'
    const [statusRequestId, setStatusRequestId] = useState(null);
    const { searchResult, isSearching, searchByPhone, sendFriendRequest, cancelFriendRequest, checkFriendStatus, clearSearch } = useFriendStore();
    const { setSelectedConversation } = useChatStore();
    const socket = useSocket();

    // Kiểm tra trạng thái quan hệ khi có kết quả tìm kiếm
    useEffect(() => {
        if (searchResult) {
            checkFriendStatus(searchResult._id).then(data => {
                setFriendStatus(data.status);
                setStatusRequestId(data.requestId || null);
            });
        }
    }, [searchResult]);

    const handleSearch = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setFriendStatus(null);
        try {
            await searchByPhone(phone);
        } catch (err) {
            setError(err);
        }
    };

    const handleSendRequest = async () => {
        setError('');
        setSuccess('');
        try {
            const result = await sendFriendRequest(searchResult._id);
            setSuccess('Đã gửi lời mời kết bạn!');
            setFriendStatus('pending_sent');
            setStatusRequestId(result._id);
            if (socket) {
                socket.emit('send_friend_request', {
                    receiverId: searchResult._id,
                    request: result
                });
            }
        } catch (err) {
            setError(err);
        }
    };

    const handleCancelRequest = async () => {
        if (statusRequestId) {
            await cancelFriendRequest(statusRequestId);
            setFriendStatus('none');
            setStatusRequestId(null);
            setSuccess('Đã thu hồi lời mời!');
        }
    };

    const handleOpenChat = async () => {
        try {
            const res = await api.post('/conversations', { userId: searchResult._id });
            setSelectedConversation(res.data);
            handleClose();
        } catch (error) {
            console.error('Error opening chat:', error);
        }
    };

    const handleClose = () => {
        setPhone('');
        setError('');
        setSuccess('');
        setFriendStatus(null);
        setStatusRequestId(null);
        clearSearch();
        onClose();
    };

    // Render nút tương tác dựa trên trạng thái
    const renderActionButton = () => {
        switch (friendStatus) {
            case 'friends':
                return (
                    <button type="button" className="add-friend-btn friend-btn" onClick={handleOpenChat}>
                        <MessageCircle size={16} />
                        Nhắn tin
                    </button>
                );
            case 'pending_sent':
                return (
                    <button type="button" className="add-friend-btn pending-btn" onClick={handleCancelRequest}>
                        <Clock size={16} />
                        Thu hồi
                    </button>
                );
            case 'pending_received':
                return (
                    <button type="button" className="add-friend-btn" disabled>
                        <UserCheck size={16} />
                        Đã nhận lời mời
                    </button>
                );
            case 'none':
            default:
                return (
                    <button type="button" className="add-friend-btn" onClick={handleSendRequest}>
                        <UserPlus size={16} />
                        Kết bạn
                    </button>
                );
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={handleClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Thêm bạn bè</h3>
                    <button className="icon-btn" onClick={handleClose}>
                        <X size={20} />
                    </button>
                </div>

                <form className="modal-body" onSubmit={handleSearch}>
                    <p className="modal-desc">Nhập số điện thoại để tìm kiếm bạn bè</p>
                    <div className="search-input-group">
                        <input
                            type="text"
                            placeholder="Nhập số điện thoại..."
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="modal-input"
                        />
                        <button type="submit" className="search-btn" disabled={!phone.trim() || isSearching}>
                            {isSearching ? <Loader size={18} className="spin" /> : <Search size={18} />}
                        </button>
                    </div>

                    {error && <p className="modal-error">{error}</p>}
                    {success && <p className="modal-success">{success}</p>}

                    {searchResult && (
                        <div className="search-result">
                            <div className="friend-item">
                                <div className="avatar" style={{ width: '48px', height: '48px' }}>
                                    {searchResult.avatar ? (
                                        <img src={`http://localhost:5000${searchResult.avatar}`} alt="Avatar" />
                                    ) : (
                                        searchResult.username.charAt(0).toUpperCase()
                                    )}
                                </div>
                                <div className="friend-info">
                                    <span className="friend-name">{searchResult.username}</span>
                                    <span className="friend-status">{searchResult.email}</span>
                                </div>
                                {friendStatus !== null && renderActionButton()}
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
};

export default AddFriendModal;
