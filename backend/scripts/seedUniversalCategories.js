const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const Category = require('../models/Category');

const universalCategories = [
  // 1. Transportation and Driving
  {
    name: 'Transportation & Logistics',
    slug: 'transportation-logistics',
    industryGroup: 'Transportation & Driving',
    icon: 'Car',
    description: 'Professional drivers, taxi operators, freight delivery, and logistics specialists.',
    sortOrder: 1,
    subcategories: [
      { name: 'Taxi & Cab Drivers', description: 'Local and airport passenger transportation' },
      { name: 'Private & Personal Chauffeurs', description: 'Executive, family, and corporate driving' },
      { name: 'Delivery & Courier Drivers', description: 'Express package, parcel, and goods delivery' },
      { name: 'Truck & Heavy Vehicle Operators', description: 'Commercial cargo, lorry, and interstate transport' },
      { name: 'Logistics & Supply Chain Coordinators', description: 'Warehousing, dispatching, and cargo moving' }
    ]
  },
  // 2. Home and Maintenance Services
  {
    name: 'Home & Property Maintenance',
    slug: 'home-property-maintenance',
    industryGroup: 'Home & Maintenance',
    icon: 'Wrench',
    description: 'Expert residential and commercial repair, installation, and upkeep.',
    sortOrder: 2,
    subcategories: [
      { name: 'Electrical Works & Wiring', description: 'Residential and industrial electrical solutions' },
      { name: 'Plumbing & Water Systems', description: 'Pipe fitting, leak repairs, and drainage' },
      { name: 'Carpentry & Furniture Crafting', description: 'Custom woodwork, repairs, and cabinetry' },
      { name: 'Painting & Wall Styling', description: 'Interior/exterior painting and texture coating' },
      { name: 'AC & Appliance Technicians', description: 'Air conditioning, refrigerator, and washer servicing' },
      { name: 'Deep Cleaning & Sanitization', description: 'Home, office, and sofa sanitization services' },
      { name: 'Gardening & Landscaping', description: 'Lawn care, pruning, and garden design' },
      { name: 'Masonry & Construction', description: 'Civil repairs, tiling, and structural upkeep' }
    ]
  },
  // 3. IT and Technical Fields
  {
    name: 'IT, Software & Technology',
    slug: 'it-software-technology',
    industryGroup: 'IT & Technical',
    icon: 'Code',
    description: 'Software development, cybersecurity, cloud infrastructure, and technical support.',
    sortOrder: 3,
    subcategories: [
      { name: 'Full-Stack & Web Developers', description: 'MERN, Python, React, Next.js, and API engineering' },
      { name: 'Mobile App Developers', description: 'Flutter, React Native, iOS, and Android applications' },
      { name: 'UI/UX Designers & Prototypers', description: 'Figma, user research, wireframing, and design systems' },
      { name: 'Cybersecurity & Ethical Hacking', description: 'Penetration testing, security auditing, and protection' },
      { name: 'Cloud & DevOps Engineers', description: 'AWS, Docker, Kubernetes, and CI/CD pipelines' },
      { name: 'Database Administrators', description: 'MongoDB, PostgreSQL, MySQL, and database tuning' },
      { name: 'IT Support & Hardware Technicians', description: 'Computer repair, networking, and system maintenance' }
    ]
  },
  // 4. Design and Creative Fields
  {
    name: 'Design, Media & Creative Arts',
    slug: 'design-media-creative',
    industryGroup: 'Design & Creative',
    icon: 'Palette',
    description: 'Graphic design, video production, photography, 3D art, and digital branding.',
    sortOrder: 4,
    subcategories: [
      { name: 'Graphic Designers & Branding Experts', description: 'Logos, marketing collateral, and brand identity' },
      { name: 'Video Editors & Motion Artists', description: 'Reels, YouTube editing, Premiere Pro, and After Effects' },
      { name: 'Photographers & Cinematographers', description: 'Events, product photography, and portrait shoots' },
      { name: '3D Artists & Animators', description: 'Blender, 3D modeling, rendering, and character design' },
      { name: 'Content Creators & Copywriters', description: 'SEO copywriting, scripts, and social media content' },
      { name: 'Digital Marketers & Growth Hackers', description: 'Meta Ads, Google Ads, SEO, and social management' }
    ]
  },
  // 5. Education & Training
  {
    name: 'Education, Tutoring & Coaching',
    slug: 'education-tutoring-coaching',
    industryGroup: 'Education',
    icon: 'GraduationCap',
    description: 'Academic tutors, language specialists, music teachers, and professional instructors.',
    sortOrder: 5,
    subcategories: [
      { name: 'K-12 & Academic Subject Tutors', description: 'Mathematics, Science, English, and Physics tutoring' },
      { name: 'Language & IELTS/OET Trainers', description: 'English, Malayalam, Hindi, German, and French training' },
      { name: 'Music & Instrument Instructors', description: 'Guitar, keyboard, violin, and vocal music lessons' },
      { name: 'Coding & STEM Educators', description: 'Robotics, Python for beginners, and coding bootcamps' },
      { name: 'Fitness, Yoga & Sports Coaches', description: 'Personal fitness, yoga practice, and sports coaching' }
    ]
  },
  // 6. Healthcare and Care Services
  {
    name: 'Healthcare, Nursing & Care Services',
    slug: 'healthcare-nursing-care',
    industryGroup: 'Healthcare',
    icon: 'HeartPulse',
    description: 'Certified home nursing, elderly care, physiotherapy, and personal health support.',
    sortOrder: 6,
    subcategories: [
      { name: 'Certified Home Nurses', description: 'Post-operative care, geriatric nursing, and medical aid' },
      { name: 'Elderly & Patient Caregivers', description: 'Assisted daily living and companionship care' },
      { name: 'Physiotherapists & Rehab Specialists', description: 'Mobility therapy, stroke rehab, and pain management' },
      { name: 'Baby Care & Nannies', description: 'Infant care, child supervision, and maternal assistance' }
    ]
  },
  // 7. Business and Professional Services
  {
    name: 'Business, Finance & Legal Advisory',
    slug: 'business-finance-legal',
    industryGroup: 'Business & Professional',
    icon: 'Briefcase',
    description: 'Chartered accountants, tax consultants, legal advisors, and business specialists.',
    sortOrder: 7,
    subcategories: [
      { name: 'Chartered Accountants & Tax Planners', description: 'GST filing, income tax, audits, and bookkeeping' },
      { name: 'Legal Consultants & Documentation', description: 'Contract drafting, legal notice, and company setup' },
      { name: 'HR & Recruitment Specialists', description: 'Talent hiring, payroll processing, and staffing' },
      { name: 'Financial Advisors & Planners', description: 'Investment planning, wealth advisory, and insurance' }
    ]
  },
  // 8. Other Industries & Skilled Trades
  {
    name: 'Hospitality, Events & Lifestyle',
    slug: 'hospitality-events-lifestyle',
    industryGroup: 'Other',
    icon: 'Sparkles',
    description: 'Event planners, culinary chefs, beauty and wellness specialists, and skilled artisans.',
    sortOrder: 8,
    subcategories: [
      { name: 'Event Planners & Stage Decorators', description: 'Weddings, corporate functions, and party styling' },
      { name: 'Catering Chefs & Bakers', description: 'Culinary preparation, party catering, and custom cakes' },
      { name: 'Beauticians, Makeup & Salon Services', description: 'Bridal makeup, hair styling, and home salon services' },
      { name: 'Agriculture & Farm Specialists', description: 'Organic farming, irrigation setup, and soil testing' },
      { name: 'Tailoring & Fashion Designers', description: 'Custom stitching, dress designing, and alterations' }
    ]
  }
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect');
  console.log('[DB Connected for Universal Category Seeding]');

  for (const cat of universalCategories) {
    const existing = await Category.findOne({ slug: cat.slug });
    if (existing) {
      existing.name = cat.name;
      existing.industryGroup = cat.industryGroup;
      existing.icon = cat.icon;
      existing.description = cat.description;
      existing.sortOrder = cat.sortOrder;
      existing.subcategories = cat.subcategories;
      existing.isActive = true;
      existing.isApproved = true;
      await existing.save();
      console.log(`[Updated] ${cat.name} (${cat.industryGroup})`);
    } else {
      await Category.create({
        ...cat,
        isActive: true,
        isApproved: true
      });
      console.log(`[Created] ${cat.name} (${cat.industryGroup})`);
    }
  }

  const total = await Category.countDocuments();
  console.log(`Total active categories in database: ${total}`);
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});

