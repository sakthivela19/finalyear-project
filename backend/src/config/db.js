const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gov_scheme_db');
    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}`);
    console.log(`[MongoDB] Database Name: ${conn.connection.name}`);
  } catch (error) {
    console.error(`[MongoDB Error] Connection failed: ${error.message}`);
    console.log('[Tip] If you are using local MongoDB, ensure MongoDB service is running (mongod).');
    console.log('[Tip] Or update MONGODB_URI in backend/.env to your MongoDB Atlas connection string.');
    // Do not crash the server immediately so developers can view route health endpoints
  }
};

module.exports = connectDB;
