import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow'; // We will create this next
import useChatStore from '../store/useChatStore';
import './Chat.css';

const ChatLayout = () => {
    const { getConversations, selectedConversation } = useChatStore();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    useEffect(() => {
        getConversations();
    }, [getConversations]);

    return (
        <div className="app-container">
            <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
            <div className={`main-chat-area ${selectedConversation ? 'active' : ''}`}>
                {selectedConversation ? (
                    <ChatWindow onBack={() => setIsSidebarOpen(true)} />
                ) : (
                    <div className="empty-chat">
                        <h2>Welcome to ChatApp</h2>
                        <p>Select a conversation to start messaging</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatLayout;
