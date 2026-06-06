require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./config/db');

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const conversationRoutes = require('./routes/conversationRoutes');
const messageRoutes = require('./routes/messageRoutes');
const friendRoutes = require('./routes/friendRoutes');

const app = express();

// Connect to database
db.connect();

// Middlewares
app.use(cors());
app.use(express.json()); // To accept JSON data
app.use(express.urlencoded({ extended: true }));

// Serve static files (for avatars)
app.use(express.static(path.join(__dirname, '../public')));

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/friends', friendRoutes);

// Base route
app.get('/', (req, res) => {
    res.send('Chat API is running...');
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// Setup Socket.io
const io = require('socket.io')(server, {
    pingTimeout: 60000,
    cors: {
        origin: '*',
    },
});

const initSocket = require('./socket');
initSocket(io);