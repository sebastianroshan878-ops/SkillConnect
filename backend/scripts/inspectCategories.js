const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });
const Category = require('../models/Category');

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect');
    const categories = await Category.find({}).lean();
    console.log('Categories Count:', categories.length);
    categories.forEach(c => console.log(`- ${c.name} | slug: ${c.slug} | industryGroup: ${c.industryGroup}`));
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
