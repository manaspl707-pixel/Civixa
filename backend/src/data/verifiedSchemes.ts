export interface SchemeRuleSet {
  minAge?: number;
  maxAge?: number;
  maxIncome?: number;
  allowedOccupations?: string[];
  allowedCategories?: string[];
  allowedGenders?: string[];
  educationLevels?: string[];
  requiresDisability?: boolean;
  notes: string;
}

export interface RequiredDocSpec {
  docType: string;
  label: string;
  labelHi: string;
  mandatory: boolean;
  validityMonths?: number;
  notes: string;
}

export interface VerifiedSchemeSeed {
  id: string;
  slug: string;
  name: string;
  name_hi: string;
  ministry: string;
  category: string;
  state_scope: string;
  summary: string;
  summary_hi: string;
  benefits: string[];
  eligibility_rules: SchemeRuleSet;
  required_documents: RequiredDocSpec[];
  application_steps: string[];
  official_url: string;
  source_name: string;
  last_verified_at: string;
  deadline_text: string;
  popularity_score: number;
}

export const VERIFIED_SCHEMES: VerifiedSchemeSeed[] = [
  {
    id: 'scheme-pm-yasasvi',
    slug: 'pm-yasasvi-post-matric-obc',
    name: 'PM-YASASVI Post-Matric Scholarship for OBC, EBC & DNT Students',
    name_hi: 'पीएम-यशस्वी पोस्ट-मैट्रिक छात्रवृत्ति (OBC, EBC और DNT छात्र)',
    ministry: 'Ministry of Social Justice & Empowerment',
    category: 'Education',
    state_scope: 'All India',
    summary:
      'Financial assistance for OBC, EBC, and DNT students pursuing post-matriculation or post-secondary education in recognized institutions across India.',
    summary_hi:
      'भारत के मान्यता प्राप्त संस्थानों में मैट्रिकोत्तर या उच्च शिक्षा प्राप्त कर रहे OBC, EBC और DNT छात्रों के लिए वित्तीय सहायता।',
    benefits: [
      'Academic allowance and compulsory non-refundable tuition fee support as per course group norms notified by the Ministry.',
      'Direct Benefit Transfer (DBT) directly into the Aadhaar-seeded bank account of the eligible student.',
    ],
    eligibility_rules: {
      minAge: 15,
      maxAge: 35,
      maxIncome: 250000,
      allowedOccupations: ['Student'],
      allowedCategories: ['OBC', 'EBC', 'DNT'],
      educationLevels: ['Higher Secondary (11-12)', 'Undergraduate', 'Postgraduate', 'Diploma / ITI'],
      notes: 'Annual parental/family income must not exceed ₹2,50,000. Must be enrolled in a recognized post-matric course.',
    },
    required_documents: [
      {
        docType: 'income_certificate',
        label: 'Valid Family Income Certificate',
        labelHi: 'वैध पारिवारिक आय प्रमाण पत्र',
        mandatory: true,
        validityMonths: 12,
        notes: 'Issued by competent Revenue Authority / Tehsildar within the last 12 months.',
      },
      {
        docType: 'caste_certificate',
        label: 'OBC / EBC / DNT Caste Certificate',
        labelHi: 'जाति प्रमाण पत्र (OBC / EBC / DNT)',
        mandatory: true,
        notes: 'Must match the state/central notified list.',
      },
      {
        docType: 'residence_certificate',
        label: 'Domicile / Residence Certificate',
        labelHi: 'निवास प्रमाण पत्र',
        mandatory: true,
        notes: 'Proof of permanent state residence.',
      },
      {
        docType: 'education_marksheet',
        label: 'Previous Year Qualifying Mark Sheet',
        labelHi: 'पिछली कक्षा की अंकतालिका',
        mandatory: true,
        notes: 'Attested or DigiLocker-fetched mark sheet of the last passed exam.',
      },
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar Card / Identity Proof',
        labelHi: 'आधार कार्ड / पहचान पत्र',
        mandatory: true,
        notes: 'Required for DBT bank seeding and OTR on NSP.',
      },
    ],
    application_steps: [
      'Complete One-Time Registration (OTR) on the National Scholarship Portal (NSP).',
      'Select the Post-Matric Scholarship scheme and fill academic & family details.',
      'Upload scanned income, caste, domicile, and previous academic mark sheets.',
      'Submit form and complete Institute Nodal Officer verification.',
    ],
    official_url: 'https://scholarships.gov.in',
    source_name: 'National Scholarship Portal (NSP) & MSJE',
    last_verified_at: '2026-10-15',
    deadline_text: 'Check current academic cycle window on scholarships.gov.in',
    popularity_score: 98,
  },
  {
    id: 'scheme-central-sector',
    slug: 'central-sector-scholarship-college',
    name: 'Central Sector Scheme of Scholarship for College & University Students',
    name_hi: 'कॉलेज और विश्वविद्यालय छात्रों के लिए केंद्रीय क्षेत्र छात्रवृत्ति योजना',
    ministry: 'Ministry of Education (Department of Higher Education)',
    category: 'Education',
    state_scope: 'All India',
    summary:
      'Merit-cum-means scholarship for top 80th percentile Class 12 pass students pursuing regular undergraduate and postgraduate degree courses.',
    summary_hi:
      'कक्षा 12 में 80वें पर्सेंटाइल से ऊपर अंक प्राप्त करने वाले नियमित स्नातक और स्नातकोत्तर छात्रों के लिए मेधा-सह-साधन छात्रवृत्ति।',
    benefits: [
      '₹12,000 per annum at graduation level for first 3 years (as per notified scheme guidelines).',
      '₹20,000 per annum at postgraduate level and 4th/5th year of professional courses.',
    ],
    eligibility_rules: {
      minAge: 16,
      maxAge: 28,
      maxIncome: 450000,
      allowedOccupations: ['Student'],
      educationLevels: ['Undergraduate', 'Postgraduate'],
      notes: 'Family annual income ceiling is ₹4,50,000; requires 80th percentile or above in Class 12 board exam.',
    },
    required_documents: [
      {
        docType: 'education_marksheet',
        label: 'Class 12th Board Mark Sheet',
        labelHi: 'कक्षा 12वीं की अंकतालिका',
        mandatory: true,
        notes: 'Used to verify 80th percentile cutoff.',
      },
      {
        docType: 'income_certificate',
        label: 'Family Income Certificate',
        labelHi: 'पारिवारिक आय प्रमाण पत्र',
        mandatory: true,
        validityMonths: 12,
        notes: 'Annual parental income under ₹4.5 lakh.',
      },
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar & Bank Passbook Details',
        labelHi: 'आधार कार्ड और बैंक खाता विवरण',
        mandatory: true,
        notes: 'For DBT disbursement.',
      },
    ],
    application_steps: [
      'Register OTR on National Scholarship Portal (scholarships.gov.in).',
      'Verify Class 12 roll number and board details.',
      'Upload income certificate and bonafide enrollment details.',
      'Await institution and state board verification.',
    ],
    official_url: 'https://scholarships.gov.in',
    source_name: 'Ministry of Education / NSP',
    last_verified_at: '2026-10-12',
    deadline_text: 'Annual NSP Cycle (usually Oct–Dec; confirm on NSP)',
    popularity_score: 94,
  },
  {
    id: 'scheme-pm-kisan',
    slug: 'pm-kisan-samman-nidhi',
    name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    name_hi: 'प्रधानमंत्री किसान सम्मान निधि (पीएम-किसान)',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Agriculture',
    state_scope: 'All India',
    summary:
      'Income support scheme providing ₹6,000 per year in three equal installments of ₹2,000 to eligible landholding farmer families.',
    summary_hi:
      'पात्र भूमिधारक किसान परिवारों को ₹2,000 की तीन समान किस्तों में प्रति वर्ष ₹6,000 की आय सहायता।',
    benefits: [
      '₹6,000 annual income support transferred in 3 four-monthly installments via DBT.',
      'Supports agricultural input purchases and seasonal crop needs.',
    ],
    eligibility_rules: {
      minAge: 18,
      allowedOccupations: ['Farmer'],
      notes: 'Applicable to landholding farmer families subject to institutional exclusion criteria (e.g., income taxpayers excluded).',
    },
    required_documents: [
      {
        docType: 'land_record',
        label: 'Cultivable Land Ownership Record (Khatauni / 7-12)',
        labelHi: 'भूमि स्वामित्व दस्तावेज़ (खतौनी / 7-12)',
        mandatory: true,
        notes: 'Land mutation / RoR record in applicant name.',
      },
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar Card (e-KYC Linked)',
        labelHi: 'आधार कार्ड (e-KYC लिंक)',
        mandatory: true,
        notes: 'Mandatory Aadhaar e-KYC for installment release.',
      },
      {
        docType: 'bank_passbook',
        label: 'Aadhaar-Seeded Bank Account Passbook',
        labelHi: 'आधार से जुड़ा बैंक पासबुक',
        mandatory: true,
        notes: 'NPCI DBT-enabled bank account.',
      },
    ],
    application_steps: [
      'Visit pmkisan.gov.in or nearest CSC / State Agriculture Nodal Office.',
      'Submit New Farmer Registration with Aadhaar and land parcel details.',
      'Complete e-KYC via OTP or biometric CSC authentication.',
      'Track beneficiary verification on the official PM-KISAN portal.',
    ],
    official_url: 'https://pmkisan.gov.in',
    source_name: 'PM-KISAN Official Portal',
    last_verified_at: '2026-10-18',
    deadline_text: 'Open year-round registration',
    popularity_score: 97,
  },
  {
    id: 'scheme-pmfby',
    slug: 'pradhan-mantri-fasal-bima-yojana',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    name_hi: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Agriculture',
    state_scope: 'All India',
    summary:
      'Comprehensive crop insurance covering yield losses from non-preventable natural risks from pre-sowing to post-harvest.',
    summary_hi:
      'बुवाई से कटाई के बाद तक प्राकृतिक आपदाओं से होने वाले फसल नुकसान का व्यापक बीमा सुरक्षा कवच।',
    benefits: [
      'Uniform low farmer premium: maximum 2% for Kharif, 1.5% for Rabi, and 5% for commercial/horticultural crops.',
      'Claim settlement directly to farmer bank accounts for localized calamities and post-harvest losses.',
    ],
    eligibility_rules: {
      minAge: 18,
      allowedOccupations: ['Farmer'],
      notes: 'Open to loanee and non-loanee farmers cultivating notified crops in notified areas.',
    },
    required_documents: [
      {
        docType: 'land_record',
        label: 'Land Record / Tenant Agreement',
        labelHi: 'भूमि रिकॉर्ड / बटाईदार समझौता',
        mandatory: true,
        notes: 'Proof of cultivable land or sharecropping agreement.',
      },
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar Card',
        labelHi: 'आधार कार्ड',
        mandatory: true,
        notes: 'Mandatory for farmer enrollment.',
      },
      {
        docType: 'bank_passbook',
        label: 'Bank Passbook',
        labelHi: 'बैंक पासबुक',
        mandatory: true,
        notes: 'For premium deduction and claim credit.',
      },
    ],
    application_steps: [
      'Check notified crops and seasonal cutoff dates on pmfby.gov.in.',
      'Apply online on the National Crop Insurance Portal, via CSC, or bank branch.',
      'Upload land record and sowing certificate.',
      'Pay subsidized farmer premium share before the seasonal cutoff.',
    ],
    official_url: 'https://pmfby.gov.in',
    source_name: 'National Crop Insurance Portal (PMFBY)',
    last_verified_at: '2026-10-10',
    deadline_text: 'Seasonal Kharif/Rabi cutoff dates per State notification',
    popularity_score: 88,
  },
  {
    id: 'scheme-ayushman-pmjay',
    slug: 'ayushman-bharat-pmjay',
    name: 'Ayushman Bharat – Pradhan Mantri Jan Arogya Yojana (AB-PMJAY)',
    name_hi: 'आयुष्मान भारत – प्रधानमंत्री जन आरोग्य योजना (AB-PMJAY)',
    ministry: 'Ministry of Health & Family Welfare (NHA)',
    category: 'Healthcare',
    state_scope: 'All India',
    summary:
      'Health assurance cover of ₹5 lakh per family per year for secondary and tertiary care hospitalization across empaneled public and private hospitals.',
    summary_hi:
      'सूचीबद्ध सरकारी और निजी अस्पतालों में माध्यमिक और तृतीयक देखभाल हेतु प्रति परिवार प्रति वर्ष ₹5 लाख तक का स्वास्थ्य बीमा कवर।',
    benefits: [
      'Cashless hospitalization cover up to ₹5,00,000 per family per year.',
      'Covers pre-hospitalization (3 days) and post-hospitalization (15 days) expenses including diagnostics and medicines.',
    ],
    eligibility_rules: {
      maxIncome: 250000,
      notes: 'Eligibility is primarily determined via SECC 2011 / state ration-card / senior citizen (70+) criteria on beneficiary.nha.gov.in.',
    },
    required_documents: [
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar Card',
        labelHi: 'आधार कार्ड',
        mandatory: true,
        notes: 'For e-KYC and Ayushman Card generation.',
      },
      {
        docType: 'ration_card',
        label: 'Ration Card / Family ID',
        labelHi: 'राशन कार्ड / परिवार आईडी',
        mandatory: true,
        notes: 'Used to verify family linkage in SECC/NFSA database.',
      },
    ],
    application_steps: [
      'Check eligibility on beneficiary.nha.gov.in using mobile number or Ration Card.',
      'Complete Aadhaar e-KYC and capture photograph on the Ayushman App or CSC.',
      'Download approved Ayushman Card after state verification.',
    ],
    official_url: 'https://pmjay.gov.in',
    source_name: 'National Health Authority (NHA)',
    last_verified_at: '2026-10-20',
    deadline_text: 'Open year-round for eligible beneficiaries',
    popularity_score: 96,
  },
  {
    id: 'scheme-pmay-urban',
    slug: 'pmay-urban-housing',
    name: 'Pradhan Mantri Awas Yojana – Urban (PMAY-U 2.0)',
    name_hi: 'प्रधानमंत्री आवास योजना – शहरी (PMAY-U 2.0)',
    ministry: 'Ministry of Housing & Urban Affairs',
    category: 'Housing',
    state_scope: 'All India',
    summary:
      'Central assistance to urban EWS, LIG, and MIG families for constructing, purchasing, or accessing affordable housing with interest subsidy options.',
    summary_hi:
      'शहरी EWS, LIG और MIG परिवारों को पक्का घर बनाने या खरीदने के लिए केंद्रीय सहायता और ब्याज सब्सिडी।',
    benefits: [
      'Financial assistance / Interest Subsidy Scheme (ISS) support for eligible urban first-time homebuyers.',
      'Supports Beneficiary-Led Construction (BLC) and Affordable Housing in Partnership (AHP).',
    ],
    eligibility_rules: {
      minAge: 18,
      maxIncome: 900000,
      allowedOccupations: ['Working Professional', 'Self-Employed', 'Business Owner', 'Farmer', 'Daily Wage Worker'],
      notes: 'Applicant family must not own a pucca house anywhere in India. Income slabs: EWS (≤₹3L), LIG (≤₹6L), MIG (≤₹9L).',
    },
    required_documents: [
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar Card of Applicant & Family Members',
        labelHi: 'आवेदक और परिवार का आधार कार्ड',
        mandatory: true,
        notes: 'Mandatory for deduplication check.',
      },
      {
        docType: 'income_certificate',
        label: 'Family Income Certificate / Salary Slip',
        labelHi: 'आय प्रमाण पत्र / वेतन पर्ची',
        mandatory: true,
        validityMonths: 12,
        notes: 'To verify EWS/LIG/MIG income bracket.',
      },
      {
        docType: 'residence_certificate',
        label: 'Urban Residence / Address Proof',
        labelHi: 'शहरी निवास प्रमाण पत्र',
        mandatory: true,
        notes: 'Proof of urban locality residence.',
      },
      {
        docType: 'bank_passbook',
        label: 'Active Bank Account Details',
        labelHi: 'सक्रिय बैंक खाता विवरण',
        mandatory: true,
        notes: 'Linked with Aadhaar for subsidy transfer.',
      },
    ],
    application_steps: [
      'Check eligibility criteria and vertical (BLC/ISS) on pmay-urban.gov.in.',
      'Apply via the PMAY-U 2.0 unified web portal or Urban Local Body (ULB).',
      'Upload income, Aadhaar, and land/property documents.',
      'Track verification by ULB and State Nodal Agency.',
    ],
    official_url: 'https://pmay-urban.gov.in',
    source_name: 'Ministry of Housing & Urban Affairs',
    last_verified_at: '2026-10-14',
    deadline_text: 'Open under PMAY-U 2.0 cycle',
    popularity_score: 91,
  },
  {
    id: 'scheme-pm-mudra',
    slug: 'pm-mudra-yojana',
    name: 'Pradhan Mantri MUDRA Yojana (PMMY)',
    name_hi: 'प्रधानमंत्री मुद्रा योजना (PMMY)',
    ministry: 'Ministry of Finance (Department of Financial Services)',
    category: 'Business and Entrepreneurship',
    state_scope: 'All India',
    summary:
      'Collateral-free institutional credit up to ₹20 lakh (under Shishu, Kishor, Tarun, Tarun Plus) for non-corporate, non-farm micro and small enterprises.',
    summary_hi:
      'गैर-कॉर्पोरेट सूक्ष्म और लघु उद्यमों के लिए ₹20 लाख तक का बिना गारंटी संस्थागत ऋण।',
    benefits: [
      'Shishu (up to ₹50,000), Kishor (₹50,001 to ₹5 lakh), Tarun (₹5 lakh to ₹10 lakh), Tarun Plus (up to ₹20 lakh for repeat borrowers).',
      'No collateral security required from micro entrepreneurs.',
    ],
    eligibility_rules: {
      minAge: 18,
      allowedOccupations: ['Business Owner', 'Self-Employed', 'Working Professional', 'Artisan'],
      notes: 'Any Indian citizen with a viable non-farm income-generating business plan in manufacturing, trading, or services.',
    },
    required_documents: [
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar & PAN Card',
        labelHi: 'आधार और पैन कार्ड',
        mandatory: true,
        notes: 'KYC verification for lending bank.',
      },
      {
        docType: 'residence_certificate',
        label: 'Address / Business Location Proof',
        labelHi: 'निवास / व्यवसाय पता प्रमाण',
        mandatory: true,
        notes: 'Utility bill, domicile, or shop establishment proof.',
      },
      {
        docType: 'business_plan',
        label: 'Business Activity / Quotation / Udyam Registration',
        labelHi: 'व्यवसाय योजना / उद्यम पंजीकरण',
        mandatory: true,
        notes: 'Project details, machinery quotation, or Udyam certificate.',
      },
    ],
    application_steps: [
      'Prepare a simple business plan / equipment quotation and Udyam registration.',
      'Apply online via JanSamarth portal (jansamarth.in) or nearest bank/NBFC.',
      'Submit KYC and business proof for bank credit appraisal.',
    ],
    official_url: 'https://www.mudra.org.in',
    source_name: 'MUDRA & JanSamarth Portal',
    last_verified_at: '2026-10-16',
    deadline_text: 'Open year-round',
    popularity_score: 93,
  },
  {
    id: 'scheme-pmkvy',
    slug: 'pmkvy-skill-india',
    name: 'Pradhan Mantri Kaushal Vikas Yojana (PMKVY 4.0)',
    name_hi: 'प्रधानमंत्री कौशल विकास योजना (PMKVY 4.0)',
    ministry: 'Ministry of Skill Development & Entrepreneurship',
    category: 'Employment',
    state_scope: 'All India',
    summary:
      'Free industry-aligned short-term skill training, upskilling, and Recognition of Prior Learning (RPL) certification for Indian youth.',
    summary_hi:
      'भारतीय युवाओं के लिए निःशुल्क उद्योग-अनुरूप कौशल प्रशिक्षण और प्रमाणन कार्यक्रम।',
    benefits: [
      'Zero training fee for candidates under Short-Term Training (STT) and Special Projects.',
      'NSQF-aligned Skill India certification and placement linkage via Skill India Digital Hub.',
    ],
    eligibility_rules: {
      minAge: 15,
      maxAge: 45,
      allowedOccupations: ['Student', 'Unemployed', 'Working Professional', 'Self-Employed'],
      notes: 'Open to unemployed youth, school/college dropouts, and workers seeking certified upskilling.',
    },
    required_documents: [
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar Card',
        labelHi: 'आधार कार्ड',
        mandatory: true,
        notes: 'Required for Skill India Digital e-KYC.',
      },
      {
        docType: 'education_marksheet',
        label: 'Educational Qualification Certificate',
        labelHi: 'शैक्षणिक योग्यता प्रमाण पत्र',
        mandatory: false,
        notes: 'As required by the selected NSQF job role.',
      },
    ],
    application_steps: [
      'Register on Skill India Digital Hub (skillindiadigital.gov.in).',
      'Complete Aadhaar e-KYC and browse nearby accredited Training Centres.',
      'Enroll in a chosen NSQF job role course and complete assessment.',
    ],
    official_url: 'https://www.skillindiadigital.gov.in',
    source_name: 'Skill India Digital Hub (MSDE)',
    last_verified_at: '2026-10-11',
    deadline_text: 'Rolling batch enrollments',
    popularity_score: 86,
  },
  {
    id: 'scheme-lakhpati-didi',
    slug: 'lakhpati-didi-shg',
    name: 'Lakhpati Didi (DAY-NRLM Women SHG Empowerment Initiative)',
    name_hi: 'लखपति दीदी (महिला स्वयं सहायता समूह सशक्तिकरण पहल)',
    ministry: 'Ministry of Rural Development',
    category: 'Women Empowerment',
    state_scope: 'All India',
    summary:
      'Livelihood diversification, financial literacy, and micro-enterprise support enabling rural Self-Help Group (SHG) women to achieve sustainable annual income above ₹1 lakh.',
    summary_hi:
      'ग्रामीण स्वयं सहायता समूह (SHG) की महिलाओं को ₹1 लाख से अधिक वार्षिक आय अर्जित करने हेतु आजीविका प्रशिक्षण और ऋण सहायता।',
    benefits: [
      'Skill training in agriculture, livestock, handicrafts, and digital services.',
      'Access to Revolving Fund, Community Investment Fund, and collateral-free bank credit linkage through SHGs.',
    ],
    eligibility_rules: {
      minAge: 18,
      maxAge: 60,
      allowedGenders: ['Female'],
      notes: 'Applicant must be a member of a registered DAY-NRLM Self-Help Group (SHG).',
    },
    required_documents: [
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar Card',
        labelHi: 'आधार कार्ड',
        mandatory: true,
        notes: 'Identity verification.',
      },
      {
        docType: 'bank_passbook',
        label: 'SHG / Personal Bank Account Passbook',
        labelHi: 'बैंक खाता पासबुक',
        mandatory: true,
        notes: 'For credit and revolving fund linkage.',
      },
      {
        docType: 'residence_certificate',
        label: 'Rural Residence / SHG Membership Proof',
        labelHi: 'निवास / SHG सदस्यता प्रमाण',
        mandatory: true,
        notes: 'Verified via Gram Panchayat / State Rural Livelihood Mission.',
      },
    ],
    application_steps: [
      'Join or verify membership in a local DAY-NRLM Self-Help Group.',
      'Submit a household livelihood business plan through the Village Organization.',
      'Receive skill training and SHG credit linkage via SRLM.',
    ],
    official_url: 'https://aajeevika.gov.in',
    source_name: 'Deendayal Antyodaya Yojana - NRLM',
    last_verified_at: '2026-10-08',
    deadline_text: 'Ongoing via State Rural Livelihood Missions',
    popularity_score: 89,
  },
  {
    id: 'scheme-atal-pension',
    slug: 'atal-pension-yojana',
    name: 'Atal Pension Yojana (APY)',
    name_hi: 'अटल पेंशन योजना (APY)',
    ministry: 'Ministry of Finance (PFRDA)',
    category: 'Financial Assistance',
    state_scope: 'All India',
    summary:
      'Guaranteed minimum monthly pension scheme of ₹1,000 to ₹5,000 after age 60 for citizens primarily in the unorganized sector.',
    summary_hi:
      '60 वर्ष की आयु के बाद ₹1,000 से ₹5,000 तक की गारंटीशुदा न्यूनतम मासिक पेंशन योजना।',
    benefits: [
      'Guaranteed monthly pension of ₹1,000, ₹2,000, ₹3,000, ₹4,000, or ₹5,000 from age 60.',
      'Spouse continues receiving same pension after subscriber demise; corpus returned to nominee thereafter.',
    ],
    eligibility_rules: {
      minAge: 18,
      maxAge: 40,
      notes: 'Entry age strictly 18 to 40 years; subscriber must have a savings bank account and must not be an income tax payer (effective Oct 2022 rule).',
    },
    required_documents: [
      {
        docType: 'identity_aadhaar',
        label: 'Aadhaar Card',
        labelHi: 'आधार कार्ड',
        mandatory: true,
        notes: 'Primary KYC for APY enrollment.',
      },
      {
        docType: 'bank_passbook',
        label: 'Savings Bank / Post Office Account',
        labelHi: 'बचत बैंक / डाकघर खाता',
        mandatory: true,
        notes: 'Required for auto-debit of monthly/quarterly contribution.',
      },
    ],
    application_steps: [
      'Visit your bank branch, Post Office, or net-banking portal offering APY.',
      'Choose desired monthly pension slab (₹1,000 to ₹5,000) and contribution frequency.',
      'Submit Aadhaar, nominee details, and auto-debit consent.',
    ],
    official_url: 'https://www.jansuraksha.gov.in',
    source_name: 'PFRDA / JanSuraksha Portal',
    last_verified_at: '2026-10-09',
    deadline_text: 'Open year-round for ages 18–40',
    popularity_score: 85,
  },
];
