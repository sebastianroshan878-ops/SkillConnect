const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect';

async function approveSebastian() {
  try {
    await mongoose.connect(MONGO_URI);
    const User = require('../models/User');
    const ProviderProfile = require('../models/ProviderProfile');
    const Category = require('../models/Category');

    const sebastianUser = await User.findOne({ email: 'sebastianroshan787@gmail.com' });
    if (!sebastianUser) {
      console.log('Sebastian user not found');
      await mongoose.disconnect();
      return;
    }

    const adminUser = await User.findOne({ role: 'admin' });

    let designCat = await Category.findOne({
      $or: [
        { name: /Design/i },
        { slug: /design/i }
      ]
    });

    const updateFields = {
      verificationStatus: 'verified',
      verifiedAt: new Date(),
      verifiedBy: adminUser ? adminUser._id : undefined,
      isAvailable: true,
      serviceCategoryName: 'Design, Media & Creative Arts',
      skills: ['Video Editing', 'Reels Editing', 'YouTube Video Editing', 'Short-form Editing', 'Poster Designing', 'Web Development'],
      experienceYears: 2,
      averageRate: 500,
      minServiceCharge: 300,
      maxServiceCharge: 800,
      pricingUnit: 'Per Project',
      serviceCharges: '₹300 - ₹800 Per Project'
    };
    if (designCat) updateFields.category = designCat._id;

    const updated = await ProviderProfile.findOneAndUpdate(
      { user: sebastianUser._id },
      { $set: updateFields },
      { new: true }
    );
    console.log('✔ Sebastian profile successfully verified and activated:');
    console.log(`  - Name: ${sebastianUser.name}`);
    console.log(`  - Category: ${updated.serviceCategoryName}`);
    console.log(`  - Skills: ${updated.skills.join(', ')}`);
    console.log(`  - Status: ${updated.verificationStatus}`);
    console.log(`  - Rate: ₹${updated.averageRate} ${updated.pricingUnit}`);
    console.log(`  - City: ${updated.serviceLocation.city}, ${updated.serviceLocation.state}`);

    await mongoose.disconnect();
  } catch (e) {
    console.error(e);
    await mongoose.disconnect();
  }
}

approveSebastian();

