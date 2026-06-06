import { useEffect, useState } from 'react';
import { Check, X, Send as SendIcon, Undo2 } from 'lucide-react';
import useFriendStore from '../store/useFriendStore';
import useChatStore from '../store/useChatStore';
import { useSocket } from '../context/SocketContext';

const FriendRequests = () => {
    const { pendingRequests, sentRequests, getPendingRequests, getSentRequests, respondToRequest, cancelFriendRequest, isRequestsLoading } = useFriendStore();
    const { addConversation } = useChatStore();
    const socket = useSocket();
    const [activeSubTab, setActiveSubTab] = useState('received'); // 'received' | 'sent'

    useEffect(() => {
        getPendingRequests();
        getSentRequests();
    }, [getPendingRequests, getSentRequests]);

    const handleRespond = async (requestId, status, senderId) => {
        const result = await respondToRequest(requestId, status);
        if (result && socket) {
            socket.emit('respond_friend_request', {
                senderId: senderId,
                request: result.request,
                conversation: result.conversation
            });
            if (status === 'accepted' && result.conversation) {
                addConversation(result.conversation);
            }
        }
    };

    const handleCancel = async (requestId) => {
        await cancelFriendRequest(requestId);
    };

    if (isRequestsLoading) {
        return <div className="tab-loading">Loading...</div>;
    }

    return (
        <div className="tab-content">
            {/* Sub-tabs: Đã nhận / Đã gửi */}
            <div className="chat-sub-filter" style={{ padding: '0.6rem 1.25rem' }}>
                <button
                    className={`sub-filter-btn ${activeSubTab === 'received' ? 'active' : ''}`}
                    onClick={() => setActiveSubTab('received')}
                >
                    Đã nhận ({pendingRequests.length})
                </button>
                <button
                    className={`sub-filter-btn ${activeSubTab === 'sent' ? 'active' : ''}`}
                    onClick={() => setActiveSubTab('sent')}
                >
                    Đã gửi ({sentRequests.length})
                </button>
            </div>

            {activeSubTab === 'received' ? (
                /* Tab Đã nhận */
                pendingRequests.length === 0 ? (
                    <div className="tab-empty">
                        <p>Không có lời mời nào</p>
                        <span>Các lời mời kết bạn sẽ hiển thị ở đây</span>
                    </div>
                ) : (
                    <div className="friend-list">
                        {pendingRequests.map(request => (
                            <div key={request._id} className="friend-item request-item">
                                <div className="avatar" style={{ width: '44px', height: '44px' }}>
                                    {request.senderId.avatar ? (
                                        <img src={`http://localhost:5000${request.senderId.avatar}`} alt="Avatar" />
                                    ) : (
                                        request.senderId.username.charAt(0).toUpperCase()
                                    )}
                                </div>
                                <div className="friend-info">
                                    <span className="friend-name">{request.senderId.username}</span>
                                    <span className="friend-status">Muốn kết bạn với bạn</span>
                                </div>
                                <div className="request-actions">
                                    <button
                                        className="accept-btn"
                                        onClick={() => handleRespond(request._id, 'accepted', request.senderId._id)}
                                        title="Đồng ý"
                                    >
                                        <Check size={18} />
                                    </button>
                                    <button
                                        className="reject-btn"
                                        onClick={() => handleRespond(request._id, 'rejected', request.senderId._id)}
                                        title="Từ chối"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )
            ) : (
                /* Tab Đã gửi */
                sentRequests.length === 0 ? (
                    <div className="tab-empty">
                        <p>Chưa gửi lời mời nào</p>
                        <span>Lời mời bạn đã gửi sẽ hiển thị ở đây</span>
                    </div>
                ) : (
                    <div className="friend-list">
                        {sentRequests.map(request => (
                            <div key={request._id} className="friend-item request-item">
                                <div className="avatar" style={{ width: '44px', height: '44px' }}>
                                    {request.receiverId.avatar ? (
                                        <img src={`http://localhost:5000${request.receiverId.avatar}`} alt="Avatar" />
                                    ) : (
                                        request.receiverId.username.charAt(0).toUpperCase()
                                    )}
                                </div>
                                <div className="friend-info">
                                    <span className="friend-name">{request.receiverId.username}</span>
                                    <span className="friend-status">Đang chờ phản hồi</span>
                                </div>
                                <button className="revoke-btn" onClick={() => handleCancel(request._id)} title="Thu hồi">
                                    <Undo2 size={16} />
                                    <span>Thu hồi</span>
                                </button>
                            </div>
                        ))}
                    </div>
                )
            )}
        </div>
    );
};

export default FriendRequests;
