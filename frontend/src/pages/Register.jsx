import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, User, ImagePlus, Phone } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import './Login.css'; // Reusing the same CSS

const Register = () => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [password, setPassword] = useState('');
    const [avatar, setAvatar] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);
    
    const { register, isRegistering } = useAuthStore();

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
        
        const formData = new FormData();
        formData.append('username', username);
        formData.append('email', email);
        formData.append('phoneNumber', phoneNumber);
        formData.append('password', password);
        if (avatar) {
            formData.append('avatar', avatar);
        }

        const res = await register(formData);
        if (!res.success) {
            setError(res.message);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-header">
                    <h1>Create Account</h1>
                    <p>Join the conversation today</p>
                </div>
                
                <form className="auth-form" onSubmit={handleSubmit}>
                    {error && <p className="error-msg">{error}</p>}
                    
                    <div className="avatar-upload-container" style={{ textAlign: 'center', marginBottom: '1rem' }}>
                        <div 
                            className="avatar-preview" 
                            style={{
                                width: '80px', height: '80px', borderRadius: '50%', background: 'var(--border-color)',
                                margin: '0 auto 10px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                cursor: 'pointer', overflow: 'hidden'
                            }}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {previewUrl ? (
                                <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <ImagePlus color="var(--text-muted)" size={30} />
                            )}
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Upload Avatar</p>
                        <input 
                            type="file" 
                            accept="image/*" 
                            ref={fileInputRef} 
                            style={{ display: 'none' }} 
                            onChange={handleFileChange}
                        />
                    </div>

                    <div className="input-group">
                        <label>Username</label>
                        <div className="input-wrapper">
                            <User className="input-icon" size={18} />
                            <input 
                                type="text" 
                                className="auth-input" 
                                placeholder="johndoe"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label>Email Address</label>
                        <div className="input-wrapper">
                            <Mail className="input-icon" size={18} />
                            <input 
                                type="email" 
                                className="auth-input" 
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label>Phone Number</label>
                        <div className="input-wrapper">
                            <Phone className="input-icon" size={18} />
                            <input 
                                type="tel" 
                                className="auth-input" 
                                placeholder="0123456789"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    
                    <div className="input-group">
                        <label>Password</label>
                        <div className="input-wrapper">
                            <Lock className="input-icon" size={18} />
                            <input 
                                type="password" 
                                className="auth-input" 
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength="6"
                            />
                        </div>
                    </div>

                    <button type="submit" className="auth-btn" disabled={isRegistering}>
                        {isRegistering ? 'Creating...' : 'Sign Up'}
                    </button>
                </form>

                <div className="auth-footer">
                    Already have an account? <Link to="/login" className="auth-link">Sign In</Link>
                </div>
            </div>
        </div>
    );
};

export default Register;
