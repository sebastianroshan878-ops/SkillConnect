const User = require('../models/User');
const Service = require('../models/Service');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Booking = require('../models/Booking');
const { haversineDistance, resolveCoordinates, formatPublicLocation } = require('../utils/geoUtils');

// Multilingual keyword dictionary mapping to categories / actions
const CATEGORY_KEYWORDS = {
  // Trade & Home
  plumber: ['plumber', 'plumbing', 'pipe', 'leak', 'drain', 'ടാപ്പ്', 'പ്ലംബർ', 'പൈപ്പ്', 'ചോർച്ച', 'नल', 'प्लम्बर', 'पाइप', 'लीक'],
  electrician: ['electrician', 'electrical', 'wiring', 'power', 'fuse', 'ഇലക്ട്രീഷ്യൻ', 'വയറിങ്', 'വൈദ്യുതി', 'इलेक्ट्रीशियन', 'बिजली', 'वायरिंग'],
  carpenter: ['carpenter', 'carpentry', 'wood', 'furniture', 'ആശാരി', 'മരപ്പണി', 'ഫർണിച്ചർ', 'बढ़ई', 'फर्नीचर', 'लकड़ी'],
  painter: ['painter', 'painting', 'wall', 'പെയിന്റർ', 'പെയിന്റിംഗ്', 'പെയിന്റ്', 'पेंटर', 'पेंटिंग', 'रंग'],
  ac_repair: ['ac', 'cooling', 'refrigerator', 'fridge', 'appliance', 'എസി', 'ഫ്രിഡ്ജ്', 'കൂളിംഗ്', 'एसी', 'फ्रिज', 'कूलिंग'],
  cleaning: ['clean', 'cleaning', 'maid', 'sanitization', 'ക്ലീനിംഗ്', 'വൃത്തിയാക്കൽ', 'सफाई', 'क्लीनिंग'],
  // IT & Tech
  developer: ['developer', 'software', 'web', 'programmer', 'coding', 'react', 'node', 'ഡെവലപ്പർ', 'വെബ്സൈറ്റ്', 'സോഫ്റ്റ്‌വെയർ', 'डेवलपर', 'वेबसाइट', 'सॉफ्टवेयर'],
  designer: ['designer', 'ui', 'ux', 'graphic', 'logo', 'ഡിസൈനർ', 'ലോഗോ', 'ഡിസൈൻ', 'डिजाइनर', 'लोगो'],
  // Education
  tutor: ['tutor', 'teacher', 'maths', 'science', 'tuition', 'teach', 'ട്യൂട്ടർ', 'ട്യൂഷൻ', 'അധ്യാപകൻ', 'പഠിപ്പിക്കാൻ', 'ट्यूटर', 'शिक्षक', 'ट्यूशन', 'पढ़ाना'],
  // Driving
  driver: ['driver', 'taxi', 'cab', 'chauffeur', 'car', 'ride', 'ഡ്രൈവർ', 'ടാക്സി', 'വണ്ടി', 'ഡ്രൈവിംഗ്', 'ड्राइवर', 'टैक्सी', 'गाड़ी'],
  // Healthcare
  nurse: ['nurse', 'caregiver', 'patient', 'elderly', 'health', 'physio', 'നഴ്സ്', 'പരിചരണം', 'രോഗി', 'ഫിസിയോ', 'नर्स', 'देखभाल', 'मरीज', 'फिजियो'],
  // Oil & Energy
  oil: ['oil', 'petroleum', 'drilling', 'rig', 'pipeline', 'offshore', 'refinery', 'പെട്രോളിയം', 'ഓയിൽ', 'ഡ്രില്ലിംഗ്', 'पेट्रोलियम', 'तेल', 'ड्रिलिंग'],
  // Business & Finance
  business: ['business', 'finance', 'accounting', 'tax', 'gst', 'audit', 'consulting', 'കണക്ക്', 'ടാക്സ്', 'ബിസിനസ്സ്', 'व्यापार', 'वित्त', 'टैक्स']
};

/**
 * Detect language of query: 'ml' (Malayalam), 'ta' (Tamil), 'hi' (Hindi), or 'en' (English)
 */
function detectQueryLanguage(text) {
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return 'en';
}

/**
 * Call Google Gemini API (gemini-2.5-flash / gemini-1.5-flash) with context and language instructions.
 * Gracefully returns null if key is missing or quota exceeded.
 */
async function callGeminiAssistant(query, lang, userContext = {}, databaseContext = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const systemInstruction = `You are the SkillConnect AI Assistant, an intelligent local service marketplace assistant.
Platform context:
- SkillConnect connects customers with verified local professionals across India (prominently Kerala, Tamil Nadu, and neighbouring regions).
- Categories: Electrician, Plumber, AC Repair, Carpenter, Painter, Home Cleaning, Welder, Mason, Driver/Taxi, Logistics, Developer, Tutor, Nurse, Accounting.
- Uber-Style Booking Verification: Customers receive a private 6-digit Arrival OTP upon booking acceptance. They give this to the provider in person when the provider arrives at the doorstep. The provider enters this OTP to unlock and start the service (WORK_STARTED).
- Payment: In-app QR demo payment with platform safety escrow.
- KYC: All active providers undergo ID and credential verification by the admin before being approved.

Language instructions:
- If language is Malayalam ('ml'), respond fluently and politely in natural Malayalam (മലയാളം).
- If language is Tamil ('ta'), respond fluently and politely in natural Tamil (தமிழ்).
- If language is Hindi ('hi'), respond fluently and politely in natural Hindi (हिंदी).
- If language is English ('en'), respond clearly and warmly in English.

Platform Data Context:
${JSON.stringify(databaseContext)}

Keep replies concise (2-4 sentences), polite, accurate, and actionable.`;

  const models = ['gemini-2.5-flash', 'gemini-1.5-flash'];
  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: query }] }],
            systemInstruction: { parts: [{ text: systemInstruction }] },
            generationConfig: { temperature: 0.7, maxOutputTokens: 300 }
          }),
          signal: AbortSignal.timeout(5000)
        }
      );

      if (response.ok) {
        const data = await response.json();
        const candidate = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (candidate && candidate.trim()) return candidate.trim();
      }
    } catch (err) {
      // Continue to next model or fallback
    }
  }
  return null;
}

/**
 * Identify requested service category from query
 */
function identifyCategory(text) {
  const lower = text.toLowerCase();
  for (const [key, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw.toLowerCase())) {
        return key;
      }
    }
  }
  return null;
}

/**
 * Check if query is asking for personal booking status
 */
function isBookingStatusQuery(text) {
  const lower = text.toLowerCase();
  return (
    lower.includes('booking') ||
    lower.includes('status') ||
    lower.includes('request') ||
    lower.includes('ബുക്കിംഗ്') ||
    lower.includes('സ്റ്റാറ്റസ്') ||
    lower.includes('बुकिंग') ||
    lower.includes('स्थिति')
  );
}

/**
 * Check if query is asking for cancellation instructions
 */
function isCancellationQuery(text) {
  const lower = text.toLowerCase();
  return (
    lower.includes('cancel') ||
    lower.includes('refund') ||
    lower.includes('റദ്ദാക്ക') ||
    lower.includes('ക്യാൻസൽ') ||
    lower.includes('रद्द') ||
    lower.includes('कैंसिल')
  );
}

/**
 * Check if query is asking for resume or profile instructions
 */
function isResumeQuery(text) {
  const lower = text.toLowerCase();
  return (
    lower.includes('resume') ||
    lower.includes('cv') ||
    lower.includes('upload') ||
    lower.includes('റെസ്യുമെ') ||
    lower.includes('ബയോഡാറ്റ') ||
    lower.includes('रिज्यूमे') ||
    lower.includes('सीवी')
  );
}

/**
 * @desc    Dedicated AI Assistant Chatbot for Customer
 * @route   POST /api/customer/chatbot
 * @access  Private (Customer or Authenticated User)
 */
exports.handleChatbotQuery = async (req, res, next) => {
  try {
    const { latitude, longitude, preferredLanguage } = req.body;
    const rawQuery = req.body.message || req.body.query || '';

    if (!rawQuery.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message or query cannot be empty.'
      });
    }

    const query = rawQuery.trim();
    const lang = preferredLanguage || detectQueryLanguage(query);
    const customerId = req.user?._id;

    let replyText = '';
    let results = [];
    let quickActions = [];
    let detectedCat = null;

    // Case 1: Checking personal booking status
    if (isBookingStatusQuery(query) && customerId) {
      const recentBookings = await Booking.find({ customer: customerId })
        .sort({ createdAt: -1 })
        .limit(3)
        .populate('provider', 'name')
        .populate('category', 'name');

      if (recentBookings.length === 0) {
        if (lang === 'ml') {
          replyText = 'നിങ്ങൾക്ക് ഇതുവരെ സജീവമായ ബുക്കിംഗുകൾ ഒന്നുമില്ല. നിങ്ങൾക്ക് എപ്പോൾ വേണമെങ്കിലും സേവനങ്ങൾ തിരഞ്ഞ് പുതിയ അഭ്യർത്ഥന നൽകാം.';
        } else if (lang === 'hi') {
          replyText = 'वर्तमान में आपकी कोई सक्रिय बुकिंग नहीं है। आप किसी भी समय कुशल पेशेवरों को खोजकर नई बुकिंग कर सकते हैं।';
        } else {
          replyText = "You don't have any recent bookings yet. You can search for services and schedule your first booking anytime!";
        }
      } else {
        const latest = recentBookings[0];
        const statusMap = {
          pending: { en: 'Pending Provider Approval', ml: 'ദാതാവിന്റെ അംഗീകാരത്തിനായി കാത്തിരിക്കുന്നു', hi: 'प्रदाता की स्वीकृति लंबित है' },
          accepted: { en: 'Accepted - Arrival Code Generated', ml: 'സ്വീകരിച്ചു - സേവന കോഡ് ലഭ്യമാണ്', hi: 'स्वीकृत - सेवा सत्यापन कोड तैयार है' },
          in_progress: { en: 'In Progress', ml: 'സേവനം പുരോഗമിക്കുന്നു', hi: 'कार्य प्रगति पर है' },
          completed: { en: 'Completed', ml: 'പൂർത്തിയായി', hi: 'पूर्ण हो गया' },
          cancelled: { en: 'Cancelled', ml: 'റദ്ദാക്കപ്പെട്ടു', hi: 'रद्द कर दिया गया' }
        };

        const statusLabel = statusMap[latest.status]?.[lang] || latest.status;

        if (lang === 'ml') {
          replyText = `നിങ്ങളുടെ ഏറ്റവും പുതിയ ബുക്കിംഗ് (#${latest.bookingNumber}) സ്റ്റാറ്റസ്: **${statusLabel}**. സേവന ദാതാവ്: ${latest.provider?.name || 'വിദഗ്ദ്ധൻ'}, തീയതി: ${new Date(latest.bookingDate).toLocaleDateString()}.`;
        } else if (lang === 'hi') {
          replyText = `आपकी नवीनतम बुकिंग (#${latest.bookingNumber}) की स्थिति: **${statusLabel}**। सेवा प्रदाता: ${latest.provider?.name || 'विशेषज्ञ'}, दिनांक: ${new Date(latest.bookingDate).toLocaleDateString()}।`;
        } else {
          replyText = `Your latest booking (#${latest.bookingNumber}) status is: **${statusLabel}**. Professional: ${latest.provider?.name || 'Verified Provider'}, Date: ${new Date(latest.bookingDate).toLocaleDateString()}.`;
        }

        quickActions.push({
          label: lang === 'ml' ? 'എല്ലാ ബുക്കിംഗുകളും കാണുക' : lang === 'hi' ? 'सभी बुकिंग देखें' : 'View All Bookings',
          link: '/customer/bookings'
        });
      }
    }
    // Case 2: Cancellation inquiry
    else if (isCancellationQuery(query)) {
      if (lang === 'ml') {
        replyText = 'ബുക്കിംഗ് റദ്ദാക്കാൻ: നിങ്ങളുടെ "My Bookings" പേജിലേക്ക് പോയി, ബന്ധപ്പെട്ട ബുക്കിംഗിലെ "Cancel Request" ബട്ടൺ ക്ലിക്ക് ചെയ്യുക. റദ്ദാക്കലിന്റെ കാരണം നൽകി സ്ഥിരീകരിക്കുക. സ്ഥിരീകരിച്ച റദ്ദാക്കൽ ഉടൻ തന്നെ സിസ്റ്റത്തിൽ രേഖപ്പെടുത്തും.';
      } else if (lang === 'hi') {
        replyText = 'बुकिंग रद्द करने के लिए: "My Bookings" पृष्ठ पर जाएं, संबंधित बुकिंग पर "Cancel Request" बटन पर क्लिक करें, कारण दर्ज करें और पुष्टि करें।';
      } else {
        replyText = 'To cancel a booking: Navigate to "My Bookings", select the booking, and click "Cancel Request". Enter your cancellation reason and confirm. Once cancelled, both you and the provider will be notified immediately.';
      }
      quickActions.push({
        label: lang === 'ml' ? 'ബുക്കിംഗുകൾ കാണുക' : lang === 'hi' ? 'मेरी बुकिंग' : 'Manage Bookings',
        link: '/customer/bookings'
      });
    }
    // Case 3: Resume upload inquiry
    else if (isResumeQuery(query)) {
      if (lang === 'ml') {
        replyText = 'റെസ്യുമെ അപ്‌ലോഡ് ചെയ്യാൻ: നിങ്ങളുടെ പ്രൊഫൈൽ പേജിലേക്ക് പോയി "Resume Management" വിഭാഗം തിരഞ്ഞെടുക്കുക. PDF അല്ലെങ്കിൽ DOCX ഫോർമാറ്റിലുള്ള ഫയൽ അപ്‌ലോഡ് ചെയ്യാം. സുരക്ഷിതമായ എൻക്രിപ്റ്റഡ് സംഭരണത്തിൽ സൂക്ഷിക്കുന്ന രേഖകൾ മറ്റ് ഉപയോക്താക്കൾക്ക് നിങ്ങളുടെ അനുമതിയില്ലാതെ കാണാൻ കഴിയില്ല.';
      } else if (lang === 'hi') {
        replyText = 'रिज्यूमे अपलोड करने के लिए: अपनी प्रोफाइल पर जाएं और "Resume Management" चुनें। आप PDF या DOCX प्रारूप में फाइल अपलोड कर सकते हैं। यह पूरी तरह से एन्क्रिप्टेड और सुरक्षित रहता है।';
      } else {
        replyText = 'To upload your resume: Go to your Profile and access the "Resume Management" section. You can upload PDF or DOCX files. All documents are securely stored with private encrypted access and parsed for skill recognition.';
      }
      quickActions.push({
        label: lang === 'ml' ? 'പ്രൊഫൈലിലേക്ക് പോകുക' : lang === 'hi' ? 'मेरी प्रोफाइल' : 'Go to Profile',
        link: '/customer/profile'
      });
    }
    // Case 4: Category / Skill Search Query across DB
    else {
      const detectedCat = identifyCategory(query);

      // Search matching active verified services in DB
      let searchFilter = { isActive: true, moderationStatus: 'approved' };
      if (detectedCat) {
        const catRegexMap = {
          plumber: /plumb/i,
          electrician: /electri/i,
          carpenter: /carpent/i,
          painter: /paint/i,
          ac_repair: /ac|appliance/i,
          cleaning: /clean/i,
          developer: /develop|software|web|it/i,
          designer: /design|ui|ux/i,
          tutor: /teach|tutor|educat/i,
          driver: /driver|transport|taxi/i,
          nurse: /nurse|health|care/i,
          oil: /oil|petroleum|drilling|pipeline/i,
          business: /business|finance|accounting|tax/i
        };
        const matchedCategoryDocs = await Category.find({
          $or: [
            { name: catRegexMap[detectedCat] },
            { 'subcategories.name': catRegexMap[detectedCat] }
          ]
        }).select('_id');

        const catIds = matchedCategoryDocs.map((c) => c._id);
        if (catIds.length > 0) {
          searchFilter.category = { $in: catIds };
        }
      } else {
        searchFilter.$or = [
          { title: new RegExp(query, 'i') },
          { description: new RegExp(query, 'i') }
        ];
      }

      const services = await Service.find(searchFilter)
        .populate('provider', 'name avatar address privacySettings status isBanned')
        .populate('category', 'name icon')
        .limit(6)
        .lean();

      // Filter verified providers only
      const pIds = services.map((s) => s.provider?._id).filter(Boolean);
      const profiles = await ProviderProfile.find({
        user: { $in: pIds },
        verificationStatus: 'verified'
      }).lean();
      const pMap = new Map();
      profiles.forEach((p) => pMap.set(String(p.user), p));

      for (const svc of services) {
        const prov = svc.provider;
        if (!prov || prov.status === 'suspended' || prov.isBanned) continue;
        const prof = pMap.get(String(prov._id));
        if (!prof) continue;

        let distanceKm = null;
        if (latitude !== undefined && longitude !== undefined && !isNaN(parseFloat(latitude)) && !isNaN(parseFloat(longitude))) {
          const sLng = svc.location?.coordinates?.[0] || 75.6027;
          const sLat = svc.location?.coordinates?.[1] || 11.9866;
          distanceKm = haversineDistance(parseFloat(latitude), parseFloat(longitude), sLat, sLng);
        }

        results.push({
          id: svc._id,
          title: svc.title,
          categoryName: svc.category?.name || 'Professional Service',
          price: svc.price,
          priceUnit: svc.priceUnit || 'fixed',
          providerName: prov.name,
          providerAvatar: prov.avatar,
          rating: prof.ratings?.average || 5.0,
          reviewsCount: prof.ratings?.count || 0,
          location: formatPublicLocation({
            locality: svc.locality || prof.serviceLocation?.locality,
            city: svc.city || prof.serviceLocation?.city,
            district: svc.district || prof.serviceLocation?.district
          }),
          distanceFormatted: distanceKm !== null ? (distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m away` : `${distanceKm.toFixed(1)} km away`) : null,
          distanceKm
        });
      }

      // If no services found via Service table, search verified ProviderProfiles directly
      if (results.length === 0) {
        const queryRegex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const directProfiles = await ProviderProfile.find({
          verificationStatus: 'verified',
          isDemo: { $ne: true },
          $or: [
            { serviceCategoryName: queryRegex },
            { skills: queryRegex },
            { bio: queryRegex },
            { experienceDescription: queryRegex }
          ]
        })
          .populate('user', 'name avatar address privacySettings status isBanned')
          .populate('category', 'name icon')
          .limit(4);

        for (const prof of directProfiles) {
          const prov = prof.user;
          if (!prov || prov.status === 'suspended' || prov.isBanned) continue;

          let distanceKm = null;
          if (latitude && longitude && prof.serviceLocation?.location?.coordinates?.length === 2) {
            const sLng = prof.serviceLocation.location.coordinates[0];
            const sLat = prof.serviceLocation.location.coordinates[1];
            distanceKm = haversineDistance(parseFloat(latitude), parseFloat(longitude), sLat, sLng);
          }

          results.push({
            id: prof._id,
            providerUserId: prov._id,
            title: prof.serviceCategoryName || 'Verified Trade Professional',
            categoryName: prof.category?.name || prof.serviceCategoryName || 'Trade Services',
            price: prof.hourlyRate || prof.startingPrice || 100,
            priceUnit: prof.pricingUnit || 'hour',
            providerName: prov.name,
            providerAvatar: prov.avatar,
            rating: prof.ratings?.average || 5.0,
            reviewsCount: prof.ratings?.count || 0,
            location: formatPublicLocation({
              locality: prof.serviceLocation?.locality,
              city: prof.serviceLocation?.city || prov.address?.city,
              district: prof.serviceLocation?.district || prov.address?.district
            }),
            distanceFormatted: distanceKm !== null ? (distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m away` : `${distanceKm.toFixed(1)} km away`) : null,
            distanceKm
          });
        }
      }

      // Apply 5 KM radius filter if user provided coordinates
      const effectiveRadius = parseFloat(req.body.radius) || 5;
      if (latitude && longitude && results.some((r) => r.distanceKm !== null)) {
        const nearbyOnly = results.filter((r) => r.distanceKm !== null && r.distanceKm <= effectiveRadius);
        if (nearbyOnly.length > 0) {
          results = nearbyOnly;
        }
      }

      if (results.length > 0) {
        if (lang === 'ml') {
          replyText = `ഞങ്ങളുടെ ഡാറ്റാബേസിൽ നിന്ന് പരിശോധിച്ചുറപ്പിച്ച ${results.length} വിദഗ്ദ്ധരെ കണ്ടെത്തി. നിങ്ങൾക്ക് നേരിട്ട് ബുക്കിംഗ് അഭ്യർത്ഥന നൽകാം:`;
        } else if (lang === 'ta') {
          replyText = `எங்கள் தளத்தில் சரிபார்க்கப்பட்ட ${results.length} சேவை வழங்குநர்கள் கண்டறியப்பட்டனர். நீங்கள் நேரடியாக முன்பதிவு செய்யலாம்:`;
        } else if (lang === 'hi') {
          replyText = `हमारे डेटाबेस से सत्यापित ${results.length} विशेषज्ञ सेवा प्रदाता मिले हैं। आप सीधे बुकिंग कर सकते हैं:`;
        } else {
          replyText = `I found ${results.length} verified professionals matching your request in the SkillConnect database. Here are the top available experts:`;
        }
      } else {
        if (lang === 'ml') {
          replyText = `നിങ്ങൾ തിരഞ്ഞ "${query}" വിഷയത്തിൽ നിലവിൽ സജീവമായ ദാതാക്കൾ ലഭ്യമല്ല. ദയവായി "Find Services" പേജിൽ കൂടുതൽ കാറ്റഗറികൾ പരിശോധിക്കുക.`;
        } else if (lang === 'ta') {
          replyText = `உங்கள் "${query}" தேடலுக்கு தற்போது சேவை வழங்குநர்கள் கிடைக்கவில்லை. "Find Services" பக்கத்தில் கூடுதல் பிரிவுகளைப் பார்க்கவும்.`;
        } else if (lang === 'hi') {
          replyText = `आपके अनुरोध "${query}" के लिए वर्तमान में कोई सत्यापित प्रदाता उपलब्ध नहीं है। कृपया सभी श्रेणियां ब्राउज़ करें।`;
        } else {
          replyText = `I couldn't find an exact active match for "${query}" right now. Try exploring all available categories or broadening your location in Find Services!`;
        }
      }

      quickActions.push({
        label: lang === 'ml' ? 'എല്ലാ സേവനങ്ങളും കാണുക' : lang === 'ta' ? 'அனைத்து சேவைகளையும் பார்க்க' : lang === 'hi' ? 'सभी सेवाएं खोजें' : 'Browse All Services',
        link: '/customer/services'
      });
    }

    // Call Google Gemini API to enrich or generate intelligent natural response
    try {
      const geminiReply = await callGeminiAssistant(query, lang, req.user || {}, {
        category: detectedCat || 'General',
        matchedResultsCount: results.length,
        topProviders: results.slice(0, 3).map((r) => ({
          name: r.providerName,
          category: r.title,
          location: r.location,
          rating: r.rating
        }))
      });
      if (geminiReply && geminiReply.trim()) {
        replyText = geminiReply;
      }
    } catch (gErr) {
      // Keep rule-based replyText intact
    }

    res.status(200).json({
      success: true,
      replyText,
      language: lang,
      results,
      quickActions
    });
  } catch (error) {
    next(error);
  }
};

