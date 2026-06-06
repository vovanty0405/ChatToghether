import { useState, useEffect } from 'react';
import { X, Users } from 'lucide-react';
import useFriendStore from '../store/useFriendStore';
import useChatStore from '../store/useChatStore';
import api from '../lib/axios';

const CreateGroupModal = ({ isOpen, onClose }) => {
    const { friends, getFriends } = useFriendStore();
    const { getConversations, setSelectedConversation } = useChatStore();
    const [groupName, setGroupName] = useState('');
    const [selectedFriends, setSelectedFriends] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            getFriends();
        }
    }, [isOpen, getFriends]);

    const toggleFriend = (friendId) => {
        setSelectedFriends(prev =>
            prev.includes(friendId)
                ? prev.filter(id => id !== friendId)
                : [...prev, friendId]
        );
    };

    const handleCreateGroup = async () => {
        setError('');
        if (!groupName.trim()) {
            setError('Vui lòng nhập tên nhóm');
            return;
        }
        if (selectedFriends.length < 2) {
            setError('Nhóm cần ít nhất 2 thành viên');
            return;
        }

        try {
            const res = await api.post('/conversations/group', {
                name: groupName,
                users: JSON.stringify(selectedFriends)
            });
            setSelectedConversation(res.data);
            getConversations();
            handleClose();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create group');
        }
    };

    const handleClose = () => {
        setGroupName('');
        setSelectedFriends([]);
        setError('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={handleClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3><Users size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />Tạo nhóm mới</h3>
                    <button className="icon-btn" onClick={handleClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-body">
                    <input
                        type="text"
                        placeholder="Nhập tên nhóm..."
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        className="modal-input"
                        style={{ marginBottom: '1rem' }}
                    />

                    {error && <p className="modal-error">{error}</p>}

                    <p className="modal-desc">Chọn bạn bè để thêm vào nhóm ({selectedFriends.length} đã chọn)</p>
                    
                    <div className="friend-checklist">
                        {friends.map(friend => (
                            <label key={friend._id} className={`checklist-item ${selectedFriends.includes(friend._id) ? 'selected' : ''}`}>
                                <input
                                    type="checkbox"
                                    checked={selectedFriends.includes(friend._id)}
                                    onChange={() => toggleFriend(friend._id)}
                                />
                                <div className="avatar" style={{ width: '36px', height: '36px', fontSize: '0.9rem' }}>
                                    {friend.avatar ? (
                                        <img src={`http://localhost:5000${friend.avatar}`} alt="Avatar" />
                                    ) : (
                                        friend.username.charAt(0).toUpperCase()
                                    )}
                                </div>
                                <span>{friend.username}</span>
                            </label>
                        ))}
                    </div>

                    <button className="create-group-btn" onClick={handleCreateGroup}>
                        Tạo nhóm ({selectedFriends.length + 1} thành viên)
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CreateGroupModal;
