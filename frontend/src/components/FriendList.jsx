import { useEffect } from 'react';
import useFriendStore from '../store/useFriendStore';
import useChatStore from '../store/useChatStore';
import api from '../lib/axios';

const FriendList = ({ searchQuery = '' }) => {
    const { friends, getFriends, isFriendsLoading } = useFriendStore();
    const { setSelectedConversation } = useChatStore();

    const filteredFriends = searchQuery.trim()
        ? friends.filter(f => f.username.toLowerCase().includes(searchQuery.toLowerCase()))
        : friends;

    useEffect(() => {
        getFriends();
    }, [getFriends]);

    const handleOpenChat = async (friendId) => {
        try {
            const res = await api.post('/conversations', { userId: friendId });
            setSelectedConversation(res.data);
        } catch (error) {
            console.error('Error opening chat:', error);
        }
    };

    if (isFriendsLoading) {
        return <div className="tab-loading">Loading...</div>;
    }

    return (
        <div className="tab-content">
            <div className="tab-content-header">
                <h3>Bạn bè ({filteredFriends.length})</h3>
            </div>
            {filteredFriends.length === 0 ? (
                <div className="tab-empty">
                    <p>{searchQuery ? 'Không tìm thấy bạn bè' : 'Chưa có bạn bè nào'}</p>
                    <span>{searchQuery ? '' : 'Hãy tìm kiếm bạn bè bằng số điện thoại'}</span>
                </div>
            ) : (
                <div className="friend-list">
                    {filteredFriends.map(friend => (
                        <div key={friend._id} className="friend-item">
                            <div className="avatar" style={{ width: '44px', height: '44px' }}>
                                {friend.avatar ? (
                                    <img src={`http://localhost:5000${friend.avatar}`} alt="Avatar" />
                                ) : (
                                    friend.username.charAt(0).toUpperCase()
                                )}
                                {friend.status === 'online' && <div className="status-dot"></div>}
                            </div>
                            <div className="friend-info">
                                <span className="friend-name">{friend.username}</span>
                                <span className="friend-status">{friend.status === 'online' ? 'Đang hoạt động' : 'Offline'}</span>
                            </div>
                            <button className="chat-btn" onClick={() => handleOpenChat(friend._id)}>
                                Nhắn tin
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default FriendList;
