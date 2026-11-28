const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const Category = require('../models/Category');

const targetCategories = [
  { name: 'Electrical Services', icon: 'Zap', industryGroup: 'Home & Maintenance', description: 'Wiring, panel upgrades, lighting, and electrical repairs.' },
  { name: 'Plumbing', icon: 'Droplets', industryGroup: 'Home & Maintenance', description: 'Pipe repair, drain cleaning, tap fixing, and water installations.' },
  { name: 'Cleaning Services', icon: 'Sparkles', industryGroup: 'Home & Maintenance', description: 'Deep home cleaning, sofa sanitization, and office cleaning.' },
  { name: 'Transportation', icon: 'Car', industryGroup: 'Transportation & Logistics', description: 'Cab drivers, personal chauffeurs, parcel movers, and logistics.' },
  { name: 'Healthcare', icon: 'HeartPulse', industryGroup: 'Healthcare & Wellness', description: 'Nursing care, elderly assistance, physiotherapy, and wellness.' },
  { name: 'Home Maintenance', icon: 'Home', industryGroup: 'Home & Maintenance', description: 'General handyman repairs, painting, carpentry, and upkeep.' },
  { name: 'Photography', icon: 'Camera', industryGroup: 'Design & Creative', description: 'Event photography, portraits, product shoots, and videography.' },
  { name: 'Graphic Design', icon: 'Palette', industryGroup: 'Design & Creative', description: 'Logo design, branding, social media creatives, and UI design.' },
  { name: 'Education & Tutoring', icon: 'GraduationCap', industryGroup: 'Education & Coaching', description: 'Academic tutoring, language coaching, and skill training.' },
  { name: 'Computer & Technical Services', icon: 'Laptop', industryGroup: 'IT & Technical', description: 'PC repair, laptop servicing, networking, and software setup.' },
  { name: 'Repair Services', icon: 'Wrench', industryGroup: 'Repair & Appliances', description: 'AC repair, refrigerator, washing machine, and appliance servicing.' }
];

async function ensureCategories() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillconnect');
  console.log('Ensuring all predefined categories exist...');

  for (const cat of targetCategories) {
    const existing = await Category.findOne({
      name: new RegExp('^' + cat.name.trim() + '$', 'i')
    });
    if (!existing) {
      await Category.create({
        name: cat.name,
        icon: cat.icon,
        description: cat.description,
        industryGroup: cat.industryGroup,
        isActive: true,
        isApproved: true
      });
      console.log(`+ Created category: "${cat.name}"`);
    } else {
      console.log(`= Already exists: "${existing.name}"`);
    }
  }

  const all = await Category.find({ isActive: true }).select('name slug');
  console.log(`Total active categories in database: ${all.length}`);
  await mongoose.disconnect();
}

ensureCategories().catch(console.error);

