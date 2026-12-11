export type Lang = 'en' | 'hi';

const dict: Record<string, { en: string; hi: string }> = {
  // Brand & Nav
  brandTagline: {
    en: 'Your Government. Your Journey. One Intelligent Guide.',
    hi: 'आपकी सरकार। आपकी यात्रा। एक बुद्धिमान मार्गदर्शक।',
  },
  navDashboard: { en: 'Dashboard', hi: 'डैशबोर्ड' },
  navSchemes: { en: 'Explore Schemes', hi: 'योजनाएं खोजें' },
  navEligibility: { en: 'Eligibility Checker', hi: 'पात्रता जांच' },
  navDoctor: { en: 'AI Application Doctor', hi: 'AI आवेदन डॉक्टर' },
  navSimulator: { en: 'What-If Simulator', hi: 'व्हाट-इफ़ सिम्युलेटर' },
  navJourney: { en: 'Digital Journey', hi: 'डिजिटल सरकारी यात्रा' },
  navAssistant: { en: 'CIVI AI Assistant', hi: 'CIVI AI सहायक' },
  navCamera: { en: 'Camera Scan', hi: 'कैमरा दस्तावेज़' },
  navVoice: { en: 'Voice Assistant', hi: 'वॉइस सहायक' },
  navMemory: { en: 'Digital Memory', hi: 'डिजिटल मेमोरी' },
  navTracker: { en: 'Application Tracker', hi: 'आवेदन ट्रैकर' },
  navVault: { en: 'Document Vault', hi: 'दस्तावेज़ वॉल्ट' },
  navSettings: { en: 'Profile & Settings', hi: 'प्रोफ़ाइल और सेटिंग्स' },
  logout: { en: 'Logout', hi: 'लॉग आउट' },

  // Dashboard
  welcomeSub: {
    en: 'Your personal government assistant is ready to help.',
    hi: 'आपका व्यक्तिगत सरकारी सहायक मदद के लिए तैयार है।',
  },
  eligibleSchemes: { en: 'Eligible Schemes', hi: 'पात्र योजनाएं' },
  activeApplications: { en: 'Active Applications', hi: 'सक्रिय आवेदन' },
  documentsChecked: { en: 'Documents Checked', hi: 'जांचे गए दस्तावेज़' },
  pendingTasks: { en: 'Pending Tasks', hi: 'लंबित कार्य' },
  quickActions: { en: 'Quick Actions', hi: 'त्वरित कार्य' },
  findSchemes: { en: 'Find Government Schemes', hi: 'सरकारी योजनाएं खोजें' },
  checkEligibility: { en: 'Check My Eligibility', hi: 'पात्रता जांचें' },
  verifyDocs: { en: 'Verify My Documents', hi: 'दस्तावेज़ जांचें' },
  simulateApp: { en: 'Simulate My Application', hi: 'आवेदन सिम्युलेट करें' },
  askCivi: { en: 'Ask CIVIXA AI', hi: 'CIVIXA AI से पूछें' },
  recommendedForYou: { en: 'Recommended for You', hi: 'आपके लिए अनुशंसित' },
  yourGovJourney: { en: 'Your Government Journey', hi: 'आपकी सरकारी यात्रा' },
  upcomingTasks: { en: 'Upcoming Tasks', hi: 'आगामी कार्य' },
  aiRecommendations: { en: 'AI Recommendations', hi: 'AI सुझाव' },
  demoBanner: {
    en: 'Hackathon Demo Mode active — Showing realistic simulated citizen data. Estimates are not official government decisions.',
    hi: 'हैकाथॉन डेमो मोड सक्रिय — यह सिम्युलेटेड डेटा है। AI अनुमान आधिकारिक सरकारी निर्णय नहीं हैं।',
  },

  // Common Labels
  loading: { en: 'Loading...', hi: 'लोड हो रहा है...' },
  save: { en: 'Save', hi: 'सहेजें' },
  cancel: { en: 'Cancel', hi: 'रद्द करें' },
  upload: { en: 'Upload Document', hi: 'दस्तावेज़ अपलोड करें' },
  officialWebsite: { en: 'Official Website', hi: 'आधिकारिक वेबसाइट' },
  readinessScore: { en: 'Application Readiness Score', hi: 'आवेदन तैयारी स्कोर' },
};

export function tr(key: string, lang: Lang): string {
  const entry = dict[key];
  if (!entry) return key;
  return entry[lang] || entry.en;
}
