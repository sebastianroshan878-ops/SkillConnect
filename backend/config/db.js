const mongoose = require('mongoose');

let cachedPromise = null;

const connectDB = async () => {
  // Reuse active connection in serverless execution environments (Vercel)
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // Wait for in-flight connection attempt if already connecting
  if (cachedPromise) {
    return cachedPromise;
  }

  const primaryUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect';
  const localUri = process.env.LOCAL_MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect';
  const isServerless = Boolean(process.env.VERCEL || process.env.NOW_REGION || process.env.AWS_LAMBDA_FUNCTION_NAME);

  cachedPromise = (async () => {
    try {
      const conn = await mongoose.connect(primaryUri, {
        serverSelectionTimeoutMS: isServerless ? 4500 : 5000,
        connectTimeoutMS: 5000,
        socketTimeoutMS: 45000
      });
      console.log(`[SkillConnect DB] Connected to Primary Database: ${conn.connection.host}`);
      return conn.connection;
    } catch (error) {
      console.warn(`[SkillConnect DB Warning]: Primary connection failed: ${error.message}`);
      if (primaryUri !== localUri && !isServerless) {
        console.log(`[SkillConnect DB] Attempting local database fallback: ${localUri}`);
        try {
          const fallbackConn = await mongoose.connect(localUri, {
            serverSelectionTimeoutMS: 3000
          });
          console.log(`[SkillConnect DB] Connected to Local Fallback Database: ${fallbackConn.connection.host}`);
          return fallbackConn.connection;
        } catch (localErr) {
          console.error(`[SkillConnect DB Local Error]: ${localErr.message}`);
        }
      }
      cachedPromise = null;
      console.error(`[SkillConnect DB Fatal]: Could not connect to any database: ${error.message}`);
      if (!isServerless) {
        process.exit(1);
      }
      throw error;
    }
  })();

  return cachedPromise;
};

module.exports = connectDB;

