const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');
const Scheme = require('./src/models/Scheme');
const { schemes } = require('./src/utils/seedData');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    message: 'Government Scheme Recommendation System API Gateway is operating normally',
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/admin', require('./src/routes/adminRoutes'));
app.use('/api/profile', require('./src/routes/profileRoutes'));
app.use('/api/schemes', require('./src/routes/schemeRoutes'));
app.use('/api/applications', require('./src/routes/applicationRoutes'));
app.use('/api/ai', require('./src/routes/aiRoutes'));
app.use('/api/verification', require('./src/routes/verificationRoutes'));
app.use('/api/blockchain', require('./src/routes/blockchainRoutes'));
app.use('/api/tts', require('./src/routes/ttsRoutes'));
app.use('/api/arivu', require('./src/routes/arivuRoutes'));
app.use('/api/sathi', require('./src/routes/sathiRoutes'));
app.use('/api/notifications', require('./src/routes/notificationRoutes'));

// Custom Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
  console.log(`====================================================`);
  console.log(`🏛️  Gov Scheme Backend API Server running on port ${PORT}`);
  console.log(`🌐  Health Endpoint: http://localhost:${PORT}/api/health`);
  console.log(`====================================================`);

  // Auto-seed schemes and administrative demo accounts if DB is empty
  try {
    const { seedAdminAndDemonstrationData } = require('./src/utils/seedAdmin');
    const schemeCount = await Scheme.countDocuments();
    if (schemeCount === 0) {
      console.log('[Auto-Seed] No schemes found in database. Seeding default schemes...');
      await Scheme.insertMany(schemes);
      console.log(`[Auto-Seed] Successfully inserted ${schemes.length} schemes!`);
    }
    await seedAdminAndDemonstrationData();
  } catch (err) {
    console.log('[Auto-Seed Note] Database will auto-seed upon active connection.', err.message);
  }
});

// Graceful server error handling (e.g. port already in use)
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n⚠️  Port ${PORT} is already in use by another running Node process.`);
    console.error(`👉 Solution: Close existing terminal tabs running 'npm run dev' or kill the process on port ${PORT}.\n`);
  } else {
    console.error(`Server error:`, err.message);
  }
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`Unhandled Rejection Error: ${err.message}`);
});
