const mongoose = require('mongoose');

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect';
  const localUri = process.env.LOCAL_MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect';

  try {
    const conn = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`[SkillConnect DB] Connected to Primary Database: ${conn.connection.host}`);
  } catch (error) {
    console.warn(`[SkillConnect DB Warning]: Primary connection failed: ${error.message}`);
    if (primaryUri !== localUri) {
      console.log(`[SkillConnect DB] Attempting local database fallback: ${localUri}`);
      try {
        const fallbackConn = await mongoose.connect(localUri, {
          serverSelectionTimeoutMS: 3000
        });
        console.log(`[SkillConnect DB] Connected to Local Fallback Database: ${fallbackConn.connection.host}`);
        return;
      } catch (localErr) {
        console.error(`[SkillConnect DB Local Error]: ${localErr.message}`);
      }
    }
    console.error(`[SkillConnect DB Fatal]: Could not connect to any database.`);
    process.exit(1);
  }
};

module.exports = connectDB;

