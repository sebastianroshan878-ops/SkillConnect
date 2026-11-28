const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });
const Category = require('../models/Category');

async function normalize() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect');
    console.log('[DB] Connected to MongoDB');

    // 1. Ensure Oil Industry Category Exists
    let oilCat = await Category.findOne({
      $or: [
        { name: /oil|petroleum/i },
        { slug: /oil|petroleum/i }
      ]
    });

    if (!oilCat) {
      oilCat = await Category.create({
        name: 'Oil & Petroleum Industry',
        slug: 'oil-petroleum-industry',
        description: 'Offshore drilling, pipeline maintenance, petroleum engineering, rig safety, refinery technical operations.',
        icon: 'Flame',
        industryGroup: 'Oil Industry',
        isActive: true,
        isApproved: true,
        subcategories: [
          { name: 'Pipeline Maintenance & Inspection', description: 'Pipeline leak detection and structural maintenance' },
          { name: 'Rig Operation & Drilling', description: 'Certified drilling operations and offshore support' },
          { name: 'Petroleum Equipment Repair', description: 'Heavy machinery and refinery valve overhaul' },
          { name: 'Industrial Safety & Compliance', description: 'HSE hazard prevention and industrial compliance' }
        ]
      });
      console.log('✔ Created category: Oil & Petroleum Industry');
    } else {
      oilCat.industryGroup = 'Oil Industry';
      oilCat.isActive = true;
      oilCat.isApproved = true;
      await oilCat.save();
      console.log('✔ Updated category: Oil & Petroleum Industry');
    }

    // 2. Ensure Other Services Category Exists
    let otherCat = await Category.findOne({
      $or: [
        { name: /^other services$/i },
        { slug: 'other-services' }
      ]
    });

    if (!otherCat) {
      otherCat = await Category.create({
        name: 'Other Services',
        slug: 'other-services',
        description: 'Specialized community services, custom trades, and unique local expertise.',
        icon: 'Layers',
        industryGroup: 'Other Services',
        isActive: true,
        isApproved: true,
        subcategories: [
          { name: 'Custom Fabrication', description: 'Bespoke metal, acrylic and glass fabrication' },
          { name: 'Event Coordination', description: 'Local event setup and staffing' },
          { name: 'General Trade Assistance', description: 'Miscellaneous technical assistance' }
        ]
      });
      console.log('✔ Created category: Other Services');
    } else {
      otherCat.industryGroup = 'Other Services';
      otherCat.isActive = true;
      otherCat.isApproved = true;
      await otherCat.save();
      console.log('✔ Updated category: Other Services');
    }

    // 3. Mapping of standard categories to accurate industry groups
    const mappings = [
      { regex: /transport|driver/i, group: 'Transport & Drivers' },
      { regex: /electri|plumb|clean|paint|carpent|repair|home maintenance|home & property/i, group: 'Home & Repairs' },
      { regex: /design|media|photo|graphic|video/i, group: 'Design & Media' },
      { regex: /oil|petroleum/i, group: 'Oil Industry' },
      { regex: /educat|tutor|coach/i, group: 'Education & Tutors' },
      { regex: /health|nurs|care/i, group: 'Healthcare & Nursing' },
      { regex: /business|finance|legal/i, group: 'Business & Finance' },
      { regex: /software|computer|\bit\b/i, group: 'IT & Tech' },
      { regex: /hospitality|solar|other/i, group: 'Other Services' }
    ];

    const allCategories = await Category.find({});
    for (const cat of allCategories) {
      let assignedGroup = 'Other Services';
      for (const map of mappings) {
        if (map.regex.test(cat.name) || map.regex.test(cat.slug)) {
          assignedGroup = map.group;
          break;
        }
      }
      cat.industryGroup = assignedGroup;
      cat.isActive = true;
      cat.isApproved = true;
      await cat.save();
      console.log(`- ${cat.name} -> industryGroup: "${assignedGroup}"`);
    }

    console.log('\n[Done] All categories successfully normalized.');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

normalize();
