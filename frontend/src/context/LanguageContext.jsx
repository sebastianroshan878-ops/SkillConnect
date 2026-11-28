import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const translations = {
  en: {
    // Navigation
    navHome: 'Home',
    navFindServices: 'Find Services',
    navJoinProvider: 'Join as Provider',
    navGetStarted: 'Get Started',
    navDashboard: 'Dashboard',
    navMyProfile: 'My Profile',
    navSettings: 'Settings',
    navSignOut: 'Sign Out',
    navSignIn: 'Sign In',

    // Hero Section
    heroBadge: 'Trusted • Verified • Secure',
    heroHeadline1: 'Find the right local',
    heroHeadline2: 'professional',
    heroHeadline3: 'for every job.',
    heroSubtitle: 'Discover trusted trade specialists, software developers, drivers, teachers, and healthcare professionals near you.',
    searchPlaceholder: 'Search for services (e.g. Electrician, Developer, Driver...)',
    selectServiceArea: 'Select Service Area',
    searchButton: 'Search',
    popularSearches: 'Popular Searches:',

    // Feature Cards
    featVerified: 'Verified Professionals',
    featVerifiedSub: 'Trusted & Background Checked',
    featInstant: 'Instant Booking',
    featInstantSub: 'Book in Seconds',
    featNearMe: 'Near Me Search',
    featNearMeSub: 'Find Local Experts',
    featSupport: '24/7 Support',
    featSupportSub: 'Always Here to Help',

    // Categories
    catHeader: 'Popular Service Categories',
    catSubtitle: 'Explore a wide range of verified professional services',
    catViewAll: 'View All Categories',

    // Bookings & Safety
    bookingArrivalCode: 'Arrival Verification Code',
    bookingCompletionCode: 'Job Completion Code',
    bookingShareSafety: 'Share with Trusted Contact',
    bookingEmergency: 'Emergency Assistance',
    bookingReportIncident: 'Report Suspicious Behavior',
    bookingConfirmComplete: 'Confirm Job Completed',
    bookingCancel: 'Cancel Booking',
    bookingReview: 'Leave Review',

    // Chatbot
    chatTitle: 'SkillConnect AI Assistant',
    chatPlaceholder: 'Ask anything (e.g. Find plumber in Kannur, my booking status)...',
    chatSend: 'Send',

    // Common
    loading: 'Loading...',
    save: 'Save Changes',
    cancel: 'Cancel',
    status: 'Status',
    rating: 'Rating',
    distance: 'Distance',
    price: 'Price'
  },
  ml: {
    // Navigation
    navHome: 'ഹോം',
    navFindServices: 'സേവനങ്ങൾ തിരയുക',
    navJoinProvider: 'പ്രൊവൈഡറായി ചേരുക',
    navGetStarted: 'തുടങ്ങുക',
    navDashboard: 'ഡാഷ്‌ബോർഡ്',
    navMyProfile: 'എന്റെ പ്രൊഫൈൽ',
    navSettings: 'ക്രമീകരണങ്ങൾ',
    navSignOut: 'പുറത്തുകടക്കുക',
    navSignIn: 'പ്രവേശിക്കുക',

    // Hero Section
    heroBadge: 'വിശ്വസനീയം • പരിശോധിച്ചുറപ്പിച്ചത് • സുരക്ഷിതം',
    heroHeadline1: 'ഏതൊരു ജോലിക്കും',
    heroHeadline2: 'വിദഗ്ദ്ധരെ',
    heroHeadline3: 'എളുപ്പത്തിൽ കണ്ടെത്താം.',
    heroSubtitle: 'ഇലക്ട്രീഷ്യൻമാർ, പ്ലംബർമാർ, സോഫ്റ്റ്‌വെയർ ഡെവലപ്പർമാർ, അധ്യാപകർ, ഡ്രൈവർമാർ എന്നിവരെ നിങ്ങളുടെ പരിസരത്ത് കണ്ടെത്തൂ.',
    searchPlaceholder: 'സേവനങ്ങൾ തിരയുക (ഉദാ: പ്ലംബർ, ഡ്രൈവർ, അധ്യാപകൻ...)',
    selectServiceArea: 'സ്ഥലം തിരഞ്ഞെടുക്കുക',
    searchButton: 'തിരയുക',
    popularSearches: 'പ്രധാന സേവനങ്ങൾ:',

    // Feature Cards
    featVerified: 'പരിശോധിച്ചുറപ്പിച്ച വിദഗ്ദ്ധർ',
    featVerifiedSub: 'സർക്കാർ രേഖകൾ പരിശോധിച്ചവർ',
    featInstant: 'തൽക്ഷണ ബുക്കിംഗ്',
    featInstantSub: 'നിമിഷങ്ങൾക്കുള്ളിൽ ബുക്ക് ചെയ്യാം',
    featNearMe: 'സമീപത്തുള്ള സേവനങ്ങൾ',
    featNearMeSub: 'അടുത്തുള്ള വിദഗ്ദ്ധരെ കണ്ടെത്തൂ',
    featSupport: '24/7 ഉപഭോക്തൃ സഹായം',
    featSupportSub: 'നിങ്ങൾക്കൊപ്പം എപ്പോഴും',

    // Categories
    catHeader: 'പ്രധാന സേവന വിഭാഗങ്ങൾ',
    catSubtitle: 'വിവിധ മേഖലകളിലെ വിദഗ്ദ്ധ സേവനങ്ങൾ പരിശോധിക്കുക',
    catViewAll: 'എല്ലാ വിഭാഗങ്ങളും കാണുക',

    // Bookings & Safety
    bookingArrivalCode: 'ആഗമന സ്ഥിരീകരണ കോഡ്',
    bookingCompletionCode: 'ജോലി പൂർത്തീകരണ കോഡ്',
    bookingShareSafety: 'വിശ്വസ്തരുമായി പങ്കിടുക',
    bookingEmergency: 'അടിയന്തര സഹായം',
    bookingReportIncident: 'പരാതി നൽകുക',
    bookingConfirmComplete: 'പൂർത്തിയായതായി സ്ഥിരീകരിക്കുക',
    bookingCancel: 'ബുക്കിംഗ് റദ്ദാക്കുക',
    bookingReview: 'അഭിപ്രായം രേഖപ്പെടുത്തുക',

    // Chatbot
    chatTitle: 'സ്കിൽകണക്റ്റ് AI അസിസ്റ്റന്റ്',
    chatPlaceholder: 'എന്തും ചോദിക്കാം (ഉദാ: പ്ലംബറെ വേണം, ബുക്കിംഗ് സ്റ്റാറ്റസ്)...',
    chatSend: 'അയക്കുക',

    // Common
    loading: 'കാത്തിരിക്കൂ...',
    save: 'മാറ്റങ്ങൾ സംരക്ഷിക്കുക',
    cancel: 'റദ്ദാക്കുക',
    status: 'സ്റ്റാറ്റസ്',
    rating: 'റേറ്റിംഗ്',
    distance: 'ദൂരം',
    price: 'വില'
  },
  hi: {
    // Navigation
    navHome: 'होम',
    navFindServices: 'सेवाएं खोजें',
    navJoinProvider: 'प्रदाता के रूप में जुड़ें',
    navGetStarted: 'शुरू करें',
    navDashboard: 'डैशबोर्ड',
    navMyProfile: 'मेरी प्रोफाइल',
    navSettings: 'सेटिंग्स',
    navSignOut: 'लॉग आउट',
    navSignIn: 'लॉग इन',

    // Hero Section
    heroBadge: 'विश्वसनीय • सत्यापित • सुरक्षित',
    heroHeadline1: 'हर काम के लिए सही स्थानीय',
    heroHeadline2: 'विशेषज्ञ',
    heroHeadline3: 'को आसानी से खोजें।',
    heroSubtitle: 'अपने निकटतम इलेक्ट्रीशियन, प्लम्बर, सॉफ्टवेयर डेवलपर, शिक्षक और ड्राइवरों से सीधे जुड़ें।',
    searchPlaceholder: 'सेवाएं खोजें (उदा: इलेक्ट्रीशियन, प्लम्बर, शिक्षक...)',
    selectServiceArea: 'स्थान चुनें',
    searchButton: 'खोजें',
    popularSearches: 'लोकप्रिय खोजें:',

    // Feature Cards
    featVerified: 'सत्यापित पेशेवर',
    featVerifiedSub: 'दस्तावेज़ और बैकग्राउंड सत्यापित',
    featInstant: 'तुरंत बुकिंग',
    featInstantSub: 'सेकंडों में बुक करें',
    featNearMe: 'निकटतम खोजें',
    featNearMeSub: 'स्थानीय विशेषज्ञों से संपर्क करें',
    featSupport: '24/7 सहायता',
    featSupportSub: 'हमेशा आपकी सेवा में',

    // Categories
    catHeader: 'लोकप्रिय सेवा श्रेणियां',
    catSubtitle: 'सत्यापित पेशेवर सेवाओं की विस्तृत श्रृंखला देखें',
    catViewAll: 'सभी श्रेणियां देखें',

    // Bookings & Safety
    bookingArrivalCode: 'आगमन सत्यापन कोड',
    bookingCompletionCode: 'कार्य पूर्णता कोड',
    bookingShareSafety: 'विश्वसनीय संपर्क से साझा करें',
    bookingEmergency: 'आपातकालीन सहायता',
    bookingReportIncident: 'संदिग्ध व्यवहार की रिपोर्ट करें',
    bookingConfirmComplete: 'कार्य पूर्णता की पुष्टि करें',
    bookingCancel: 'बुकिंग रद्द करें',
    bookingReview: 'समीक्षा लिखें',

    // Chatbot
    chatTitle: 'स्किलकनेक्ट AI सहायक',
    chatPlaceholder: 'कुछ भी पूछें (उदा: कन्नूर में प्लम्बर, मेरी बुकिंग)...',
    chatSend: 'भेजें',

    // Common
    loading: 'लोड हो रहा है...',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    status: 'स्थिति',
    rating: 'रेटिंग',
    distance: 'दूरी',
    price: 'मूल्य'
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem('skillconnect_language') || 'en';
  });

  const setLanguage = (newLang) => {
    if (translations[newLang]) {
      setLanguageState(newLang);
      localStorage.setItem('skillconnect_language', newLang);
      document.documentElement.lang = newLang;
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = (key) => {
    const langDict = translations[language] || translations.en;
    return langDict[key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

