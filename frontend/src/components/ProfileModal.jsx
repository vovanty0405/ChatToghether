import { useState, useRef } from 'react';
import { X, Camera, Save } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import api from '../lib/axios';

const ProfileModal = ({ isOpen, onClose }) => {
    const { user } = useAuthStore();
    const [username, setUsername] = useState(user?.username || '');
    const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
    const [dateOfBirth, setDateOfBirth] = useState(
        user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : ''
    );
    const [avatar, setAvatar] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef(null);
    const { checkAuth } = useAuthStore();

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setAvatar(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsLoading(true);

        try {
            const formData = new FormData();
            if (username !== user.username) formData.append('username', username);
            if (phoneNumber !== (user.phoneNumber || '')) formData.append('phoneNumber', phoneNumber);
            if (dateOfBirth) formData.append('dateOfBirth', dateOfBirth);
            if (avatar) formData.append('avatar', avatar);

            await api.put('/users/profile', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            setSuccess('Cập nhật hồ sơ thành công!');
            // Refresh user data
            await checkAuth();
            
            setTimeout(() => {
                setSuccess('');
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.message || 'Cập nhật thất bại');
        } finally {
            setIsLoading(false);
        }
    };

    const currentAvatar = previewUrl || (user?.avatar ? `http://localhost:5000${user.avatar}` : null);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content profile-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Quản lý hồ sơ</h3>
                    <button className="icon-btn" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <form className="modal-body" onSubmit={handleSubmit}>
                    {/* Avatar */}
                    <div className="profile-avatar-section">
                        <div className="profile-avatar" onClick={() => fileInputRef.current?.click()}>
                            {currentAvatar ? (
                                <img src={currentAvatar} alt="Avatar" />
                            ) : (
                                <span className="avatar-letter">{user?.username?.charAt(0).toUpperCase()}</span>
                            )}
                            <div className="avatar-overlay">
                                <Camera size={20} />
                            </div>
                        </div>
                        <input 
                            type="file" 
                            accept="image/*" 
                            ref={fileInputRef} 
                            style={{ display: 'none' }} 
                            onChange={handleFileChange}
                        />
                        <p className="profile-email">{user?.email}</p>
                    </div>

                    {error && <p className="modal-error">{error}</p>}
                    {success && <p className="modal-success">{success}</p>}

                    {/* Username */}
                    <div className="profile-field">
                        <label>Tên hiển thị</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="modal-input"
                            placeholder="Nhập tên hiển thị"
                        />
                    </div>

                    {/* Phone Number */}
                    <div className="profile-field">
                        <label>Số điện thoại</label>
                        <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            className="modal-input"
                            placeholder="Nhập số điện thoại"
                        />
                    </div>

                    {/* Date of Birth */}
                    <div className="profile-field">
                        <label>Ngày sinh</label>
                        <input
                            type="date"
                            value={dateOfBirth}
                            onChange={(e) => setDateOfBirth(e.target.value)}
                            className="modal-input"
                        />
                    </div>

                    {/* Status Info */}
                    <div className="profile-field">
                        <label>Trạng thái</label>
                        <div className="status-display">
                            <span className={`status-indicator ${user?.status}`}></span>
                            <span>{user?.status === 'online' ? 'Đang hoạt động' : 'Offline'}</span>
                        </div>
                    </div>

                    <button type="submit" className="create-group-btn" disabled={isLoading}>
                        <Save size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                        {isLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ProfileModal;
