const mongoose = require('mongoose');

async function connect() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connect to MongoDB successfully!');
    } catch (error) {
        console.error('Connect to MongoDB failure!', error);
    }
}

module.exports = { connect };
