const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect');
    const users = await mongoose.connection.db.collection('users').find({}).toArray();
    console.log('--- USERS IN DB (' + users.length + ') ---');
    users.forEach(u => {
      console.log(JSON.stringify({
        id: u._id,
        name: u.name,
        username: u.username,
        email: u.email,
        role: u.role,
        status: u.status,
        mustChangePassword: u.mustChangePassword,
        failedLoginAttempts: u.failedLoginAttempts,
        lockUntil: u.lockUntil
      }));
    });
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

run();

