const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const morgan = require('morgan');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorMiddleware');
const upload = require('./middleware/uploadMiddleware');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

// Attempt initial DB connection on startup locally (serverless awaits per-request)
if (!process.env.VERCEL) {
  connectDB().catch((err) => {
    console.warn('[SkillConnect Startup DB Notice]:', err.message);
  });
}

const app = express();

// Trust Vercel / reverse-proxy headers so rate limiting and IP detection work cleanly
app.set('trust proxy', 1);

// Security Headers with Helmet
app.use(
  helmet({
    contentSecurityPolicy: false, // Permissive for local Vite dev server
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

// Body parser with size limits to prevent payload bombs
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Sanitize inputs to prevent NoSQL injection
app.use(mongoSanitize());

// General API rate limiter (1000 requests per 15 minutes)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, trustProxy: false },
  message: {
    success: false,
    message: 'Too many requests from this client. Please try again after 15 minutes.'
  }
});
app.use('/api/', apiLimiter);

// Strict Authentication Limiter (protect against brute-force login attacks)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, trustProxy: false },
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.'
  }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/admin/login', authLimiter);

// OTP Verification rate limiter
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, trustProxy: false },
  message: {
    success: false,
    message: 'Too many verification code attempts. Please wait 10 minutes.'
  }
});
app.use('/api/provider/bookings/:id/verify-service-otp', otpLimiter);

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.CLIENT_URL
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or same-origin)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Permissive in dev
    },
    credentials: true
  })
);

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Serve uploaded media statically (supports both active /tmp on Vercel, local /uploads, and MongoDB fallback)
app.use('/uploads', express.static(upload.ensureUploadsDir()));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.get('/uploads/:filename', async (req, res) => {
  try {
    await connectDB();
    const { getFileBuffer } = require('./utils/fileStorageHelper');
    const cleanFilename = path.basename(req.params.filename || '');
    const stored = await getFileBuffer(cleanFilename, [
      path.join(upload.ensureUploadsDir(), cleanFilename),
      path.join(__dirname, 'uploads', cleanFilename)
    ]);
    if (!stored || !stored.buffer) {
      return res.status(404).json({ success: false, message: 'Uploaded file not found.' });
    }
    res.setHeader('Content-Type', stored.mimeType || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(stored.buffer);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve file.' });
  }
});

// Health check endpoint (does not fail if DB is still connecting, reports live state)
app.get('/api/health', async (req, res) => {
  let dbState = mongoose.connection.readyState;
  let dbError = null;
  if (dbState !== 1) {
    try {
      await connectDB();
      dbState = mongoose.connection.readyState;
    } catch (err) {
      dbError = err.message;
    }
  }
  res.status(200).json({
    status: 'healthy',
    system: 'SkillConnect Platform API',
    version: '1.0.0',
    dbConnected: dbState === 1,
    dbReadyState: dbState,
    dbError: dbError || undefined,
    environment: process.env.VERCEL ? 'vercel' : (process.env.NODE_ENV || 'development'),
    timestamp: new Date().toISOString()
  });
});

// Ensure MongoDB connection is active before processing API requests (serverless cold-start guard)
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await connectDB();
    next();
  } catch (dbErr) {
    return res.status(503).json({
      success: false,
      message: `Database connection error: ${dbErr.message}. Please verify MONGO_URI and MongoDB Atlas Network Access (0.0.0.0/0).`
    });
  }
});

// Public categories endpoint for registration, subcategories, skills, and browsing
const Category = require('./models/Category');
const ProviderProfile = require('./models/ProviderProfile');

app.get('/api/categories', async (req, res) => {
  try {
    const { industryGroup } = req.query;
    const filter = { isActive: true };
    if (industryGroup && industryGroup !== 'all') {
      const industryGroupMap = {
        transportation: /transport|driver/i,
        transport_drivers: /transport|driver/i,
        home_repairs: /home|repair/i,
        home_maintenance: /home|repair/i,
        it_tech: /tech|it/i,
        design_media: /design|media/i,
        oil_industry: /oil|petroleum/i,
        education: /educat|tutor/i,
        healthcare: /health|nurs/i,
        business_finance: /business|finance/i,
        other_services: /other/i
      };
      filter.industryGroup = industryGroupMap[industryGroup] || new RegExp(industryGroup.replace(/_/g, ' '), 'i');
    }
    const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
    res.json({ success: true, count: categories.length, categories });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/categories/skills', async (req, res) => {
  try {
    const skills = await ProviderProfile.distinct('skills', {
      verificationStatus: 'verified',
      isDemo: { $ne: true }
    });
    res.json({ success: true, count: skills.length, skills: skills.filter(Boolean).sort() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/categories/:categoryId/subcategories', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const cat = await Category.findById(categoryId);
    if (!cat) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    res.json({
      success: true,
      categoryId: cat._id,
      categoryName: cat.name,
      subcategories: cat.subcategories || []
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/customer', require('./routes/customerRoutes'));
app.use('/api/provider', require('./routes/providerRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/documents', require('./routes/documentRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));

// Public Multilingual AI Chatbot endpoint
const { handleChatbotQuery } = require('./controllers/chatbotController');
app.post('/api/chatbot', handleChatbotQuery);

// Shared Authenticated Real-Time Notifications endpoints (Customer, Provider, Admin)
const { protect } = require('./middleware/authMiddleware');
const Notification = require('./models/Notification');
app.get('/api/notifications', protect, async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(15)
      .lean();
    const unreadCount = notifications.filter((n) => !n.isRead && !n.read).length;
    res.status(200).json({ success: true, unreadCount, notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put('/api/notifications/read', protect, async (req, res) => {
  try {
    await Notification.updateMany({ recipient: req.user._id }, { isRead: true, read: true });
    res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// JSON 404 fallback for unmatched API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// Error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

let server = null;
if (require.main === module && !process.env.VERCEL) {
  server = app.listen(PORT, () => {
    console.log(`[SkillConnect Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
}

// Export Express application for Vercel Services & local server instances
module.exports = app;
module.exports.app = app;
module.exports.server = server;

