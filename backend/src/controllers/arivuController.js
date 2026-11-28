const Scheme = require('../models/Scheme');
const User = require('../models/User');
const Application = require('../models/Application');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { evaluateSchemeEligibility } = require('../utils/eligibilityEngine');

/**
 * ARIVU AI Assistant Controller (அறிவு AI)
 * Advanced Bilingual Conversational & Voice Command Engine
 * Equipped with Role-Specific Intelligence (Citizen Navigator vs. Admin Governance Copilot),
 * Typo Tolerance, Fuzzy NLP Matching, Demographics Eligibility Engine,
 * Category-Conditional Certificate Advisory, and Portal Knowledge Base.
 */

// Helper to detect if text contains Tamil Unicode script
function isTamilText(text = '') {
  return /[\u0B80-\u0BFF]/.test(text);
}

// -------------------------------------------------------------
// 1. Comprehensive Normalizer & Typo Correction Dictionary
// -------------------------------------------------------------
const TYPO_MAP = {
  // Common English typos
  'elgible': 'eligible',
  'eligble': 'eligible',
  'eligiblity': 'eligibility',
  'elgiblity': 'eligibility',
  'elegible': 'eligible',
  'eligiable': 'eligible',
  'eligibility': 'eligible',
  'sugest': 'suggest',
  'sugestion': 'suggest',
  'sugestions': 'suggest',
  'recommed': 'recommend',
  'recomended': 'recommend',
  'recomends': 'recommend',
  'skeme': 'scheme',
  'schem': 'scheme',
  'schems': 'scheme',
  'skemes': 'scheme',
  'aply': 'apply',
  'aplied': 'applied',
  'applyed': 'applied',
  'aplication': 'application',
  'applycation': 'application',
  'schmes': 'scheme',
  'schme': 'scheme',
  'recomendedd': 'recommend',
  'recommendedd': 'recommend',
  'agriculter': 'agriculture',
  'argiculture': 'agriculture',
  'agri': 'agriculture',
  'framing': 'farming',
  'farmin': 'farming',
  'scolership': 'scholarship',
  'scholaship': 'scholarship',
  'scollarship': 'scholarship',
  'hosptal': 'hospital',
  'helth': 'health',
  'insurence': 'insurance',
  'bussiness': 'business',
  'buisness': 'business',
  'bisness': 'business',
  'lone': 'loan',
  'lons': 'loan',
  'dokuments': 'documents',
  'documnts': 'documents',
  'certficate': 'certificate',
  'cerificate': 'certificate',
  'blckchain': 'blockchain',
  'blockchan': 'blockchain',
  'legder': 'ledger',
  'dashbord': 'dashboard',
  'dasboard': 'dashboard',
  'profil': 'profile',
  'acount': 'account',
  'soolar': 'solar',
  'solr': 'solar',
  'svanidhi': 'svanidhi',
  'swanidhi': 'svanidhi',
  'ayusman': 'ayushman',
  'ayushmanbharat': 'ayushman',

  // Tanglish / Tamil phonetic transliterations
  'thittam': 'திட்டம்',
  'thittangal': 'திட்டம்',
  'thittanggal': 'திட்டம்',
  'panam': 'பணம்',
  'kaasu': 'பணம்',
  'kadan': 'கடன்',
  'kadanukku': 'கடன்',
  'enakku': 'எனக்கு',
  'enaku': 'எனக்கு',
  'ethavathu': 'ஏதாவது',
  'edhavathu': 'ஏதாவது',
  'edhavadhu': 'ஏதாவது',
  'thangala': 'கொடுங்கள்',
  'kudunga': 'கொடுங்கள்',
  'eppadi': 'எப்படி',
  'solu': 'சொல்',
  'solunga': 'சொல்லுங்கள்',
  'vivasaayam': 'விவசாயம்',
  'vivasayam': 'விவசாயம்',
  'vivasayi': 'விவசாயி',
  'magalir': 'மகளிர்',
  'pengal': 'மகளிர்',
  'kalvi': 'கல்வி',
  'padipu': 'கல்வி',
  'manavan': 'மாணவர்',
  'manavargal': 'மாணவர்',

  // Gratitude & Greetings typos / transliterations
  'thx': 'thanks',
  'thnx': 'thanks',
  'tq': 'thanks',
  'ty': 'thanks',
  'thanx': 'thanks',
  'tysm': 'thank you',
  'nandri': 'நன்றி',
  'nanri': 'நன்றி',
  'romba': 'ரொம்ப',
  'mikka': 'மிக்க',
  'vanakam': 'வணக்கம்',
  'vannakkam': 'வணக்கம்',
  'epdi': 'எப்படி',
  'irukinga': 'இருக்கிறீர்கள்',
  'irukeenga': 'இருக்கிறீர்கள்',
};

function normalizeQuery(rawText = '') {
  let cleaned = rawText.toLowerCase().replace(/[^\w\s\u0B80-\u0BFF%]/gi, ' ');
  const words = cleaned.split(/\s+/).filter(Boolean);
  const correctedWords = words.map((w) => TYPO_MAP[w] || w);
  return {
    raw: rawText.trim(),
    normalized: correctedWords.join(' '),
    words: correctedWords,
  };
}

// -------------------------------------------------------------
// 2. Verified Normalized Catalog of Flagship Schemes
// -------------------------------------------------------------
const SCHEME_DETAILS = {
  'PM-KISAN': {
    code: 'PM-KISAN',
    nameEn: 'PM-Kisan Samman Nidhi Yojana',
    nameTa: 'பிரதமர் கிசான் சம்மான் நிதி திட்டம்',
    category: 'Agriculture',
    benefitEn: '₹6,000 per year directly to bank account in 3 equal installments of ₹2,000.',
    benefitTa: 'ஆண்டுக்கு ₹6,000 மூன்று தவணைகளில் நேரடி வங்கி கணக்கில் செலுத்தப்படுகிறது.',
    deptEn: 'Ministry of Agriculture & Farmers Welfare',
    deptTa: 'வேளாண்மை மற்றும் உழவர் நலத்துறை அமைச்சகம்',
    path: '/schemes',
    criteria: 'Small & marginal landholding farmers. Family income under ₹2.5 Lakhs.',
  },
  'PMMY-MUDRA': {
    code: 'PMMY-MUDRA',
    nameEn: 'Pradhan Mantri Mudra Yojana (PMMY)',
    nameTa: 'பிரதான் மந்திரி முத்ரா திட்டம்',
    category: 'Business & Entrepreneurship',
    benefitEn: 'Collateral-free institutional loans up to ₹10 Lakhs (Shishu, Kishore, Tarun).',
    benefitTa: '₹10 இலட்சம் வரை பிணையில்லா வணிகக் கடன் உதவி (சிசு, கிஷோர், தருண்).',
    deptEn: 'Ministry of Finance',
    deptTa: 'நிதி அமைச்சகம்',
    path: '/schemes',
    criteria: 'Small business owners, shopkeepers, traders, and manufacturing startups.',
  },
  'POST-MATRIC-SCHOLARSHIP': {
    code: 'POST-MATRIC-SCHOLARSHIP',
    nameEn: 'Post-Matric Scholarship for Higher Education',
    nameTa: 'உயர்கல்விக்கான போஸ்ட்-மெட்ரிக் கல்வி உதவித்தொகை',
    category: 'Education & Skills',
    benefitEn: '100% tuition fee reimbursement + annual maintenance stipend up to ₹13,500.',
    benefitTa: 'முழு கல்விக் கட்டண விலக்கு மற்றும் ஆண்டுதோறும் பராமரிப்புப் படி.',
    deptEn: 'Ministry of Social Justice & Empowerment',
    deptTa: 'சமூக நீதி மற்றும் அதிகாரமளித்தல் அமைச்சகம்',
    path: '/schemes',
    criteria: 'Post-Class 10 students (SC/ST/OBC/Minority) pursuing college or diploma.',
  },
  'PM-AB-PMJAY': {
    code: 'PM-AB-PMJAY',
    nameEn: 'Ayushman Bharat - PM Jan Arogya Yojana',
    nameTa: 'ஆயுஷ்மான் பாரத் - பிரதமர் ஜன் ஆரோக்கிய திட்டம்',
    category: 'Healthcare & Wellness',
    benefitEn: 'Free cashless health cover of ₹5 Lakhs per family per year for secondary/tertiary care.',
    benefitTa: 'குடும்பத்திற்கு ஆண்டுக்கு ₹5 இலட்சம் வரை இலவச ரொக்கமில்லா மருத்துவக் காப்பீடு.',
    deptEn: 'Ministry of Health & Family Welfare / NHA',
    deptTa: 'சுகாதாரம் மற்றும் குடும்ப நல அமைச்சகம்',
    path: '/schemes',
    criteria: 'Low-income and vulnerable families listed under SECC criteria.',
  },
  'STANDUP-INDIA-WOMEN': {
    code: 'STANDUP-INDIA-WOMEN',
    nameEn: 'Stand-Up India Scheme for Women & SC/ST',
    nameTa: 'மகளிர் மற்றும் SC/ST-க்கான ஸ்டாண்ட்-அப் இந்தியா திட்டம்',
    category: 'Women & Child Development',
    benefitEn: 'Bank loans from ₹10 Lakhs to ₹1 Crore for setting up new greenfield enterprises.',
    benefitTa: 'புதிய தொழில் தொடங்க ₹10 இலட்சம் முதல் ₹1 கோடி வரை வங்கி கடன் உதவி.',
    deptEn: 'Ministry of Finance / SIDBI',
    deptTa: 'நிதி அமைச்சகம் / SIDBI',
    path: '/schemes',
    criteria: 'Women entrepreneurs or SC/ST individuals starting manufacturing/services business.',
  },
  'PMAY-GRAMIN': {
    code: 'PMAY-GRAMIN',
    nameEn: 'Pradhan Mantri Awas Yojana - Gramin (PMAY-G)',
    nameTa: 'பிரதமர் ஊரக வீட்டுவசதி திட்டம் (PMAY-G)',
    category: 'Social Welfare & Housing',
    benefitEn: '₹1.2 Lakh to ₹1.32 Lakhs financial grant directly to construct a permanent pucca house.',
    benefitTa: 'கான்கிரீட் வீடு கட்ட ₹1.2 இலட்சம் முதல் ₹1.32 இலட்சம் வரை நேரடி அரசு மானியம்.',
    deptEn: 'Ministry of Rural Development',
    deptTa: 'ஊரக வளர்ச்சி அமைச்சகம்',
    path: '/schemes',
    criteria: 'Houseless families or those living in kutcha/dilapidated houses in rural areas.',
  },
  'PM-SVANIDHI': {
    code: 'PM-SVANIDHI',
    nameEn: 'PM Street Vendor AtmaNirbhar Nidhi (PM SVANidhi)',
    nameTa: 'பிரதமர் சுவநிதி சாலையோர வியாபாரிகள் நலத்திட்டம்',
    category: 'Business & Entrepreneurship',
    benefitEn: 'Affordable working capital loans from ₹10,000 to ₹50,000 with 7% interest subsidy & cashback.',
    benefitTa: 'சாலையோர வியாபாரிகளுக்கு ₹10,000 முதல் ₹50,000 வரை குறைந்த வட்டி மூலதனக் கடன்.',
    deptEn: 'Ministry of Housing & Urban Affairs',
    deptTa: 'வீட்டுவசதி மற்றும் நகர்ப்புற விவகாரங்கள் அமைச்சகம்',
    path: '/schemes',
    criteria: 'Urban and peri-urban street vendors and hawkers.',
  },
  'PM-DIVYANG-PENSION': {
    code: 'PM-DIVYANG-PENSION',
    nameEn: 'National Disability Pension Scheme (Divyangjan)',
    nameTa: 'தேசிய மாற்றுத்திறனாளிகள் ஓய்வூதிய திட்டம் (திவ்யாங்ஜன்)',
    category: 'Social Welfare & Housing',
    benefitEn: 'Monthly direct cash pension of ₹1,500 to ₹3,000 + assistive device subsidies.',
    benefitTa: 'மாதந்தோறும் ₹1,500 முதல் ₹3,000 வரை நேரடி ஓய்வூதியத் தொகை மற்றும் உதவி உபகரணங்கள்.',
    deptEn: 'Ministry of Social Justice & Empowerment',
    deptTa: 'சமூக நீதி மற்றும் அதிகாரமளித்தல் அமைச்சகம்',
    path: '/schemes',
    criteria: 'Persons with disability (PwD) of 40% or more as certified by medical board.',
  },
  'PMKVY-SKILL': {
    code: 'PMKVY-SKILL',
    nameEn: 'Pradhan Mantri Kaushal Vikas Yojana 4.0 (PMKVY)',
    nameTa: 'பிரதான் மந்திரி கௌசல் விகாஸ் யோஜனா 4.0',
    category: 'Education & Skills',
    benefitEn: 'Free industry-recognized skill training, ₹8,000 certification reward & job placement.',
    benefitTa: 'இலவச தொழிற்திறன் பயிற்சி, ₹8,000 உதவித்தொகை மற்றும் வேலைவாய்ப்பு உதவி.',
    deptEn: 'Ministry of Skill Development & Entrepreneurship',
    deptTa: 'திறன் மேம்பாடு மற்றும் தொழில்முனைவோர் அமைச்சகம்',
    path: '/schemes',
    criteria: 'Youth aged 15-45 looking for industry certification and employment skills.',
  },
  'TN-MOOVALUR-PUDHUMAI': {
    code: 'TN-MOOVALUR-PUDHUMAI',
    nameEn: 'Pudhumai Penn Scheme (Higher Education Assistance)',
    nameTa: 'புதுமைப் பெண் திட்டம் (மூவலூர் ராமாமிர்தம் அம்மையார் நினைவு திட்டம்)',
    category: 'Women & Child Development',
    benefitEn: '₹1,000 monthly financial incentive directly into girl students bank accounts.',
    benefitTa: 'அரசுப் பள்ளி மாணவிகள் உயர்கல்வி பயில மாதம் ₹1,000 நேரடி உதவித்தொகை.',
    deptEn: 'Dept of Social Welfare & Women Empowerment, Tamil Nadu',
    deptTa: 'சமூக நலம் மற்றும் மகளிர் உரிமைத்துறை, தமிழ்நாடு',
    path: '/schemes',
    criteria: 'Female students who studied in government schools from Classes 6 to 12.',
  },
  'PM-KUSUM-SOLAR': {
    code: 'PM-KUSUM-SOLAR',
    nameEn: 'PM-KUSUM Solar Agricultural Pump Scheme',
    nameTa: 'பிரதமர் குசும் சூரிய சக்தி வேளாண் பம்ப் திட்டம்',
    category: 'Agriculture',
    benefitEn: 'Up to 60% capital subsidy for installing standalone solar irrigation water pumps.',
    benefitTa: 'சூரிய சக்தி வேளாண் பம்புகளை அமைக்க 60% வரை அரசு மூலதன மானியம்.',
    deptEn: 'Ministry of New & Renewable Energy',
    deptTa: 'புதிய மற்றும் புதுப்பிக்கத்தக்க எரிசக்தி அமைச்சகம்',
    path: '/schemes',
    criteria: 'Farmers with agricultural land seeking reliable daytime irrigation.',
  },
  'NAPS-APPRENTICE': {
    code: 'NAPS-APPRENTICE',
    nameEn: 'National Apprenticeship Promotion Scheme (NAPS)',
    nameTa: 'தேசிய தொழிற்பழகுநர் ஊக்குவிப்புத் திட்டம் (NAPS)',
    category: 'Education & Skills',
    benefitEn: 'Hands-on industry apprenticeship with ₹4,500/month government stipend sharing.',
    benefitTa: 'தொழிலகப் பயிற்சி மற்றும் மாதம் ₹4,500 வரை அரசு உதவித்தொகை.',
    deptEn: 'Ministry of Skill Development & Entrepreneurship',
    deptTa: 'திறன் மேம்பாடு மற்றும் தொழில்முனைவோர் அமைச்சகம்',
    path: '/schemes',
    criteria: 'ITI holders, diploma holders, and college graduates aged 18+.',
  },
  'PM-MATRU-VANDANA': {
    code: 'PM-MATRU-VANDANA',
    nameEn: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    nameTa: 'பிரதமர் மாத்ரு வந்தனா யோஜனா',
    category: 'Women & Child Development',
    benefitEn: 'Direct financial assistance of ₹5,000 to ₹6,000 for pregnant women & lactating mothers.',
    benefitTa: 'கர்ப்பிணிப் பெண்கள் மற்றும் பாலூட்டும் தாய்மார்களுக்கு ₹5,000 முதல் ₹6,000 வரை நேரடி நிதியுதவி.',
    deptEn: 'Ministry of Women and Child Development',
    deptTa: 'மகளிர் மற்றும் குழந்தைகள் மேம்பாட்டு அமைச்சகம்',
    path: '/schemes',
    criteria: 'Pregnant and lactating mothers for first/second live child.',
  },
  'TN-KALAIGNAR-MAGALIR-URIMAI': {
    code: 'TN-KALAIGNAR-MAGALIR-URIMAI',
    nameEn: 'Kalaignar Magalir Urimai Thittam',
    nameTa: 'கலைஞர் மகளிர் உரிமைத் திட்டம்',
    category: 'Women & Child Development',
    benefitEn: 'Monthly ₹1,000 direct basic income allowance to women heads of family.',
    benefitTa: 'குடும்பத் தலைவிகளுக்கு மாதம் ₹1,000 நேரடி வங்கி உரிமைத் தொகை.',
    deptEn: 'Special Programme Implementation Dept (TN)',
    deptTa: 'சிறப்புத் திட்டச் செயலாக்கம் மற்றும் வருவாய்த்துறை, தமிழ்நாடு',
    path: '/schemes',
    criteria: 'Women heads of household residing in Tamil Nadu with family income under ₹2.5 Lakhs.',
  },
  'ATAL-PENSION-YOJANA': {
    code: 'ATAL-PENSION-YOJANA',
    nameEn: 'Atal Pension Yojana (APY)',
    nameTa: 'அடல் ஓய்வூதிய திட்டம்',
    category: 'Social Welfare & Housing',
    benefitEn: 'Guaranteed lifetime monthly pension of ₹1,000 to ₹5,000 after age 60.',
    benefitTa: '60 வயதிற்குப் பிறகு மாதம் ₹1,000 முதல் ₹5,000 வரை உத்தரவாதமளிக்கப்பட்ட மாதாந்திர ஓய்வூதியம்.',
    deptEn: 'Pension Fund Regulatory & Development Authority (PFRDA)',
    deptTa: 'ஓய்வூதிய நிதி ஒழுங்குமுறை ஆணையம் (PFRDA)',
    path: '/schemes',
    criteria: 'Unorganized sector workers aged 18 to 40 with bank account.',
  },
  'PM-VISHWAKARMA': {
    code: 'PM-VISHWAKARMA',
    nameEn: 'PM Vishwakarma Kaushal Samman Yojana',
    nameTa: 'பிரதமர் விஸ்வகர்மா திட்டம்',
    category: 'Business & Entrepreneurship',
    benefitEn: '₹15,000 toolkit voucher, skill training stipend, and 5% interest loans up to ₹3 Lakhs.',
    benefitTa: '₹15,000 உபகரண வவுச்சர், பயிற்சி உதவித்தொகை மற்றும் 5% வட்டியில் ₹3 இலட்சம் கடன்.',
    deptEn: 'Ministry of MSME',
    deptTa: 'குறு, சிறு மற்றும் நடுத்தர தொழில் அமைச்சகம்',
    path: '/schemes',
    criteria: 'Traditional artisans, carpenters, weavers, blacksmiths, and craftspeople.',
  },
  'PM-E-DRIVE': {
    code: 'PM-E-DRIVE',
    nameEn: 'PM Electric Drive Revolution (PM E-DRIVE)',
    nameTa: 'பிரதமர் இ-டிரைவ் புரட்சி திட்டம்',
    category: 'Employment & Labor',
    benefitEn: 'Upfront subsidies up to ₹10,000 for electric 2-wheelers and ₹50,000 for 3-wheelers.',
    benefitTa: 'இருசக்கர மற்றும் முச்சக்கர மின்சார வாகனங்களுக்கு நேரடி அரசு மானியம்.',
    deptEn: 'Ministry of Heavy Industries',
    deptTa: 'கனரகத் தொழில்துறை அமைச்சகம்',
    path: '/schemes',
    criteria: 'Citizens purchasing certified electric vehicles with valid driving license.',
  },
  'NATIONAL-OVERSEAS-SCHOLARSHIP': {
    code: 'NATIONAL-OVERSEAS-SCHOLARSHIP',
    nameEn: 'National Overseas Scholarship for Higher Studies',
    nameTa: 'தேசிய வெளிநாட்டு உயர்கல்வி உதவித்தொகை',
    category: 'Education & Skills',
    benefitEn: 'Full foreign university tuition, living allowance ($15,400/yr), and airfare for Masters/PhD.',
    benefitTa: 'முழு வெளிநாட்டு பல்கலைக்கழக கல்விக் கட்டணம், வாழ்க்கைச் செலவு மற்றும் விமான கட்டண உதவி.',
    deptEn: 'Ministry of Social Justice and Empowerment',
    deptTa: 'சமூக நீதி மற்றும் அதிகாரமளித்தல் அமைச்சகம்',
    path: '/schemes',
    criteria: 'Undergraduate graduates from SC/ST/EWS/Minority categories studying abroad with income under ₹8L.',
  },
  ...require('../utils/additionalArivuMetadata'),
};

// -------------------------------------------------------------
// Voice Registration Catalog (Maps keywords to Scheme metadata)
// -------------------------------------------------------------
const SCHEME_REGISTRATION_MAP = [
  {
    code: 'PM-KISAN',
    matchKeys: ['kisan', 'farmer', 'pm kisan', 'pm-kisan', 'agriculture', 'farming', '6000', 'விவசாய', 'விவசாயி', 'கிசான்', 'உழவர்', 'வேளாண்', 'பயிர்', 'விவசாய நிதியுதவி', 'விவசாய நிலம்'],
    nameEn: 'PM-Kisan Samman Nidhi Yojana',
    nameTa: 'பிரதமர் கிசான் சம்மான் நிதி திட்டம்',
    benefitEn: '₹6,000 / year direct cash assistance via DBT in 3 installments',
    benefitTa: 'ஆண்டுக்கு ₹6,000 நேரடி வங்கி நிதி உதவி (3 தவணைகளில்)',
    deptEn: 'Ministry of Agriculture & Farmers Welfare',
    deptTa: 'வேளாண்மை மற்றும் உழவர் நலத்துறை அமைச்சகம்',
  },
  {
    code: 'PMMY-MUDRA',
    matchKeys: ['mudra', 'pmmy', 'business loan', 'business', 'credit', 'tarun', 'kishore', 'shishu', 'micro loan', 'loan', 'லோன்', 'முத்ரா', 'கடன்', 'வணிகக் கடன்', 'தொழில் கடன்', 'வியாபார கடன்', 'வணிக', 'தொழில்', 'வியாபாரம்', 'சுயதொழில்'],
    nameEn: 'Pradhan Mantri Mudra Yojana (PMMY)',
    nameTa: 'பிரதான் மந்திரி முத்ரா கடன் திட்டம்',
    benefitEn: 'Collateral-free institutional loan up to ₹10 Lakhs (Shishu, Kishore, Tarun)',
    benefitTa: '₹10 இலட்சம் வரை பிணையில்லா வணிகக் கடன் உதவி',
    deptEn: 'Ministry of Finance / SIDBI',
    deptTa: 'நிதி அமைச்சகம் / SIDBI',
  },
  {
    code: 'TN-MOOVALUR-PUDHUMAI',
    matchKeys: ['pudhumai', 'pudhumai penn', 'penn', 'girl', 'college student', 'moovalur', 'புதுமை', 'பெண்', 'மாணவி', 'உயர்கல்வி உறுதி', 'மகளிர் உதவித்தொகை', 'புதுமைப்பெண்', 'மூவலூர்', 'மாணவிகள் உதவி'],
    nameEn: 'Pudhumai Penn Scheme (Higher Education)',
    nameTa: 'புதுமைப் பெண் உயர்கல்வி உறுதி திட்டம்',
    benefitEn: '₹1,000 per month direct bank transfer until graduation',
    benefitTa: 'மாணவிகளுக்கு மாதம் ₹1,000 நேரடி வங்கி நிதி உதவி',
    deptEn: 'Social Welfare & Women Empowerment Dept',
    deptTa: 'சமூக நலம் மற்றும் மகளிர் உரிமைத் துறை',
  },
  {
    code: 'POST-MATRIC-SCHOLARSHIP',
    matchKeys: ['scholarship', 'post matric', 'matric', 'tuition fee', 'stipend', 'college fee', 'education aid', 'கல்வி உதவித்தொகை', 'மாணவர்', 'உதவித்தொகை', 'படிப்பு உதவி', 'கட்டண விலக்கு', 'கல்வி', 'ஸ்காலர்ஷிப்', 'கல்விக் கட்டணம்'],
    nameEn: 'Post-Matric Scholarship for Higher Education',
    nameTa: 'உயர்கல்விக்கான போஸ்ட்-மெட்ரிக் கல்வி உதவித்தொகை',
    benefitEn: '100% tuition fee reimbursement + annual maintenance stipend up to ₹13,500',
    benefitTa: 'முழு கல்விக் கட்டண விலக்கு மற்றும் ஆண்டு பராமரிப்புப் படி',
    deptEn: 'Ministry of Social Justice & Empowerment',
    deptTa: 'சமூக நீதி மற்றும் அதிகாரமளித்தல் அமைச்சகம்',
  },
  {
    code: 'PM-AB-PMJAY',
    matchKeys: ['ayushman', 'pmjay', 'health insurance', 'medical card', 'golden card', '5 lakhs', 'cashless hospital', 'health', 'hospital', 'insurance', 'medical', 'ஆயுஷ்மான்', 'மருத்துவக் காப்பீடு', 'காப்பீடு', 'ஜன் ஆரோக்கிய', 'மருத்துவ உதவி', 'சிகிச்சை', 'மருத்துவ அட்டை'],
    nameEn: 'Ayushman Bharat - PM Jan Arogya Yojana',
    nameTa: 'ஆயுஷ்மான் பாரத் - இலவச மருத்துவக் காப்பீடு',
    benefitEn: 'Free cashless health cover of ₹5 Lakhs per family per year',
    benefitTa: 'ஆண்டுக்கு ₹5 இலட்சம் வரை இலவச மருத்துவக் காப்பீடு',
    deptEn: 'Ministry of Health & Family Welfare',
    deptTa: 'சுகாதாரம் மற்றும் குடும்ப நல அமைச்சகம்',
  },
  {
    code: 'STANDUP-INDIA-WOMEN',
    matchKeys: ['standup', 'stand up', 'women entrepreneur', 'greenfield', 'sc st loan', 'ஸ்டாண்ட் அப்', 'ஸ்டாண்ட்-அப்', 'மகளிர் தொழில்', 'பெண் தொழில்முனைவோர்', 'மகளிர் புதிய தொழில்'],
    nameEn: 'Stand-Up India Scheme for Women & SC/ST',
    nameTa: 'மகளிருக்கான ஸ்டாண்ட்-அப் இந்தியா திட்டம்',
    benefitEn: 'Bank loans from ₹10 Lakhs to ₹1 Crore for greenfield enterprises',
    benefitTa: 'புதிய தொழில் தொடங்க ₹10 இலட்சம் முதல் ₹1 கோடி வரை கடன் உதவி',
    deptEn: 'Ministry of Finance / SIDBI',
    deptTa: 'நிதி அமைச்சகம்',
  },
  {
    code: 'PM-KUSUM-SOLAR',
    matchKeys: ['kusum', 'solar pump', 'irrigation pump', 'solar agriculture', 'motor pump', 'solar', 'pump', 'குசும்', 'சூரிய சக்தி', 'பம்ப்', 'சூரிய பம்ப்', 'பாசன பம்ப்', 'வேளாண் பம்ப்', 'மோட்டார் பம்ப்'],
    nameEn: 'PM-KUSUM Solar Agricultural Pump Scheme',
    nameTa: 'பிரதமர் குசும் சூரிய சக்தி பம்ப் திட்டம்',
    benefitEn: 'Up to 60% capital subsidy for solar agricultural pumps',
    benefitTa: 'சூரிய சக்தி வேளாண் பம்புகளுக்கு 60% அரசு மூலதன மானியம்',
    deptEn: 'Ministry of New & Renewable Energy',
    deptTa: 'புதிய மற்றும் புதுப்பிக்கத்தக்க எரிசக்தி அமைச்சகம்',
  },
  {
    code: 'PM-SVANIDHI',
    matchKeys: ['svanidhi', 'street vendor', 'vendor loan', 'hawker', 'working capital', 'vendor', 'street', 'சுவநிதி', 'சாலையோர', 'வியாபாரி', 'சிறு வியாபாரி', 'தள்ளுவண்டி', 'சாலையோர வியாபாரம்'],
    nameEn: 'PM SVANidhi Micro-Credit for Street Vendors',
    nameTa: 'பிரதமர் சுவநிதி சாலையோர வியாபாரிகள் திட்டம்',
    benefitEn: 'Working capital loans up to ₹50,000 with 7% interest subsidy',
    benefitTa: 'சாலையோர வியாபாரிகளுக்கு ₹50,000 வரை குறைந்த வட்டி மூலதன கடன்',
    deptEn: 'Ministry of Housing & Urban Affairs',
    deptTa: 'வீட்டுவசதி மற்றும் நகர்ப்புற விவகாரங்கள் அமைச்சகம்',
  },
  {
    code: 'PMKVY-SKILL',
    matchKeys: ['pmkvy', 'skill training', 'kaushal vikas', 'job training', 'vocational', 'skill', 'training', 'கௌசல் விகாஸ்', 'திறன் பயிற்சி', 'தொழிற்பயிற்சி', 'வேலைவாய்ப்பு பயிற்சி', 'திறன்', 'தொழில் திறன்'],
    nameEn: 'PMKVY 4.0 Job Skill Development Scheme',
    nameTa: 'பிரதான் மந்திரி கௌசல் விகாஸ் யோஜனா 4.0',
    benefitEn: 'Free industry-certified training + ₹8,000 cash incentive',
    benefitTa: 'இலவச தொழிற்பயிற்சி மற்றும் ₹8,000 அரசு வெகுமதி',
    deptEn: 'Ministry of Skill Development & Entrepreneurship',
    deptTa: 'திறன் மேம்பாடு மற்றும் தொழில்முனைவோர் அமைச்சகம்',
  },
  {
    code: 'NAPS-APPRENTICE',
    matchKeys: ['naps', 'apprentice', 'internship', 'trainee', 'apprenticeship', 'அப்ரண்டிஸ்', 'தொழிற்பழகுநர்', 'இன்டர்ன்ஷிப்', 'தொழிலக பயிற்சி'],
    nameEn: 'National Apprenticeship Promotion Scheme (NAPS)',
    nameTa: 'தேசிய தொழிற்பழகுநர் திட்டம் (NAPS)',
    benefitEn: 'Stipend support of ₹4,500/month during industry apprenticeship',
    benefitTa: 'மாதம் ₹4,500 அரசு உதவித்தொகையுடன் தொழிலக நேரடி பயிற்சி',
    deptEn: 'Ministry of Skill Development',
    deptTa: 'திறன் மேம்பாட்டு அமைச்சகம்',
  },
  {
    code: 'PMAY-GRAMIN',
    matchKeys: ['pmay', 'awas', 'housing', 'house scheme', 'gramin', 'home subsidy', 'pucca house', 'house', 'home', 'வீட்டுவசதி', 'ஆவாஸ்', 'வீடு', 'ஊரக வீடு', 'வீட்டுத் திட்டம்', 'குடியிருப்பு', 'வீடு கட்ட மானியம்'],
    nameEn: 'Pradhan Mantri Awas Yojana - Gramin',
    nameTa: 'பிரதமர் ஊரக வீட்டுவசதி திட்டம் (PMAY-G)',
    benefitEn: 'Direct financial grant of ₹1.2 Lakhs for pucca house construction + 90 days MGNREGA wages',
    benefitTa: 'கான்கிரீட் வீடு கட்ட ₹1.20 இலட்சம் நேரடி மானியம் மற்றும் மகாத்மா காந்தி ஊரக வேலைவாய்ப்பு கூலி',
    deptEn: 'Ministry of Rural Development',
    deptTa: 'ஊரக வளர்ச்சி அமைச்சகம்',
  },
  {
    code: 'PM-DIVYANG-PENSION',
    matchKeys: ['divyang', 'disability pension', 'handicap', 'pwd pension', 'differently abled', 'disability', 'மாற்றுத்திறனாளி', 'திவ்யாங்ஜன்', 'ஊனமுற்றோர்', 'ஓய்வூதியம்', 'விசேட திறனாளர்', 'மாற்றுத்திறன்'],
    nameEn: 'National Disability Pension Scheme (Divyangjan)',
    nameTa: 'தேசிய மாற்றுத்திறனாளிகள் ஓய்வூதிய திட்டம்',
    benefitEn: 'Monthly pension of ₹1,500 to ₹3,000 + assistive device subsidies',
    benefitTa: 'மாதந்தோறும் ₹1,500 முதல் ₹3,000 வரை நேரடி ஓய்வூதியம் மற்றும் உதவி உபகரணங்கள்',
    deptEn: 'Ministry of Social Justice & Empowerment',
    deptTa: 'சமூக நீதி மற்றும் அதிகாரமளித்தல் அமைச்சகம்',
  },
  {
    code: 'PM-MATRU-VANDANA',
    matchKeys: ['matru vandana', 'matru', 'pmmvy', 'pregnancy', 'pregnant', 'maternity', 'mother', 'மாத்ரு வந்தனா', 'கர்ப்பிணி', 'மகப்பேறு', 'பிரசவம்', 'தாய்மை', 'தாய் சேய்'],
    nameEn: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    nameTa: 'பிரதமர் மாத்ரு வந்தனா யோஜனா',
    benefitEn: '₹5,000 - ₹6,000 cash assistance for pregnant & lactating mothers',
    benefitTa: 'கர்ப்பிணி தாய்மார்களுக்கு ₹5,000 முதல் ₹6,000 வரை நிதி உதவி',
    deptEn: 'Ministry of Women and Child Development',
    deptTa: 'மகளிர் மற்றும் குழந்தைகள் மேம்பாட்டு அமைச்சகம்',
  },
  {
    code: 'TN-KALAIGNAR-MAGALIR-URIMAI',
    matchKeys: ['kalaignar magalir', 'magalir urimai', 'kmut', 'urimai thogai', '1000 rupees women', 'urimai', 'மகளிர் உரிமை', 'கலைஞர் மகளிர் உரிமை', 'உரிமைத் தொகை', 'மகளிர் ஆயிரம்', 'ஆயிரம் ரூபாய் திட்டம்'],
    nameEn: 'Kalaignar Magalir Urimai Thittam',
    nameTa: 'கலைஞர் மகளிர் உரிமைத் திட்டம்',
    benefitEn: '₹1,000/month basic income transferred directly to women heads of family',
    benefitTa: 'குடும்ப தலைவிகளுக்கு மாதம் ₹1,000 நேரடி உரிமைத் தொகை',
    deptEn: 'Special Programme Implementation Dept (TN)',
    deptTa: 'சிறப்புத் திட்டச் செயலாக்கம் மற்றும் வருவாய்த்துறை, தமிழ்நாடு',
  },
  {
    code: 'ATAL-PENSION-YOJANA',
    matchKeys: ['atal pension', 'apy', 'pension scheme', 'retirement', 'unorganized pension', 'அடல் பென்ஷன்', 'அடல் ஓய்வூதியம்', 'ஓய்வூதிய திட்டம்', 'முதியோர் பென்ஷன்'],
    nameEn: 'Atal Pension Yojana (APY)',
    nameTa: 'அடல் ஓய்வூதிய திட்டம்',
    benefitEn: 'Guaranteed lifetime monthly pension of ₹1,000 to ₹5,000 after 60',
    benefitTa: '60 வயதிற்குப் பிறகு மாதம் ₹1,000 முதல் ₹5,000 வரை உத்தரவாத ஓய்வூதியம்',
    deptEn: 'PFRDA / Ministry of Finance',
    deptTa: 'PFRDA / நிதி அமைச்சகம்',
  },
  {
    code: 'PM-VISHWAKARMA',
    matchKeys: ['vishwakarma', 'artisan', 'craftsperson', 'carpenter', 'blacksmith', 'toolkit', 'விஸ்வகர்மா', 'கைவினைஞர்', 'தச்சர்', 'கொல்லர்', 'கருவி மானியம்', 'கைவினை'],
    nameEn: 'PM Vishwakarma Kaushal Samman Yojana',
    nameTa: 'பிரதமர் விஸ்வகர்மா திட்டம்',
    benefitEn: '₹15,000 toolkit voucher, stipend training, and 5% interest loans up to ₹3 Lakhs',
    benefitTa: '₹15,000 கருவி மானியம், பயிற்சி உதவித்தொகை மற்றும் ₹3 இலட்சம் கடன்',
    deptEn: 'Ministry of MSME',
    deptTa: 'குறு, சிறு மற்றும் நடுத்தர தொழில் அமைச்சகம்',
  },
  {
    code: 'PM-E-DRIVE',
    matchKeys: ['e-drive', 'electric vehicle', 'ev subsidy', 'electric bike', 'electric scooter', 'மின்சார வாகனம்', 'இ-டிரைவ்', 'இவி மானியம்', 'மின்சார ஸ்கூட்டர்'],
    nameEn: 'PM Electric Drive Revolution (PM E-DRIVE)',
    nameTa: 'பிரதமர் இ-டிரைவ் திட்டம்',
    benefitEn: 'Direct consumer subsidies up to ₹10,000 for 2-wheelers and ₹50,000 for 3-wheelers',
    benefitTa: 'இருசக்கர மின்சார வாகனங்களுக்கு ₹10,000 மற்றும் முச்சக்கர வாகனங்களுக்கு ₹50,000 மானியம்',
    deptEn: 'Ministry of Heavy Industries',
    deptTa: 'கனரகத் தொழில்துறை அமைச்சகம்',
  },
  {
    code: 'NATIONAL-OVERSEAS-SCHOLARSHIP',
    matchKeys: ['overseas scholarship', 'abroad study', 'foreign university', 'nos', 'masters abroad', 'phd abroad', 'வெளிநாட்டு படிப்பு', 'வெளிநாட்டு கல்வி உதவித்தொகை', 'வெளிநாட்டு கல்வி'],
    nameEn: 'National Overseas Scholarship for Higher Studies',
    nameTa: 'தேசிய வெளிநாட்டு உயர்கல்வி உதவித்தொகை',
    benefitEn: 'Full foreign university tuition, $15,400/year living allowance, and return airfare',
    benefitTa: 'முழு வெளிநாட்டு கல்விக் கட்டணம், வாழ்க்கைச் செலவு மற்றும் விமான கட்டண உதவி',
    deptEn: 'Ministry of Social Justice & Empowerment',
    deptTa: 'சமூக நீதி மற்றும் அதிகாரமளித்தல் அமைச்சகம்',
  },
  {
    code: 'PRAGATI-SCHOLARSHIP-GIRLS',
    matchKeys: ['pragati', 'pragati scholarship', 'aicte pragati', 'girl scholarship', 'பிரகதி', 'பிரகதி உதவித்தொகை', 'மாணவிகள் உதவித்தொகை', 'மாணவி உதவி'],
    nameEn: 'AICTE Pragati Scholarship for Girl Students',
    nameTa: 'AICTE பிரகதி மாணவிகள் கல்வி உதவித்தொகை',
    benefitEn: '₹50,000 per year for female students pursuing technical degree or diploma courses',
    benefitTa: 'தொழில்நுட்ப கல்வி பயிலும் மாணவிகளுக்கு ஆண்டுதோறும் ₹50,000 உதவித்தொகை',
    deptEn: 'AICTE / Ministry of Education',
    deptTa: 'அகில இந்திய தொழில்நுட்பக் கல்விக் குழு',
  },
  {
    code: 'SAKSHAM-SCHOLARSHIP-PWD',
    matchKeys: ['saksham', 'saksham scholarship', 'aicte saksham', 'pwd scholarship', 'சக்ஷம்', 'சக்ஷம் உதவித்தொகை', 'மாற்றுத்திறனாளி உதவித்தொகை'],
    nameEn: 'AICTE Saksham Scholarship for Specially-Abled Students',
    nameTa: 'AICTE சக்ஷம் மாற்றுத்திறனாளி மாணவர்கள் உதவித்தொகை',
    benefitEn: '₹50,000 per year for differently-abled technical students',
    benefitTa: 'தொழில்நுட்ப கல்வி பயிலும் மாற்றுத்திறனாளி மாணவர்களுக்கு ஆண்டுதோறும் ₹50,000',
    deptEn: 'AICTE / Ministry of Education',
    deptTa: 'அகில இந்திய தொழில்நுட்பக் கல்விக் குழு',
  },
  {
    code: 'CENTRAL-SECTOR-SCHOLARSHIP',
    matchKeys: ['central sector', 'college scholarship', 'university scholarship', 'merit scholarship', 'மத்திய கல்லூரி', 'பல்கலைக்கழக உதவித்தொகை', 'கல்லூரி உதவித்தொகை'],
    nameEn: 'Central Sector Scheme of Scholarships for College & University Students',
    nameTa: 'மத்திய கல்லூரி & பல்கலைக்கழக கல்வி உதவித்தொகை',
    benefitEn: '₹12,000 to ₹20,000 per year for meritorious college students from low-income families',
    benefitTa: 'கல்லூரி & பல்கலைக்கழக மாணவர்களுக்கு ஆண்டுதோறும் ₹12,000 முதல் ₹20,000 வரை உதவித்தொகை',
    deptEn: 'Department of Higher Education',
    deptTa: 'உயர்கல்வித்துறை',
  },
  {
    code: 'BEGUM-HAZRAT-MAHAL',
    matchKeys: ['begum hazrat', 'hazrat mahal', 'minority girl', 'minority scholarship', 'பேகம் ஹஸ்ரத்', 'ஹஸ்ரத் மஹால்', 'சிறுபான்மையினர் உதவித்தொகை'],
    nameEn: 'Begum Hazrat Mahal National Scholarship for Minority Girls',
    nameTa: 'பேகம் ஹஸ்ரத் மஹால் சிறுபான்மையினர் மாணவிகள் உதவித்தொகை',
    benefitEn: '₹6,000 to ₹12,000 per year for minority girl students in classes 9 to 12',
    benefitTa: '9 முதல் 12-ஆம் வகுப்பு சிறுபான்மையின மாணவிகளுக்கு ₹6,000 - ₹12,000 உதவித்தொகை',
    deptEn: 'Ministry of Minority Affairs',
    deptTa: 'சிறுபான்மையினர் விவகார அமைச்சகம்',
  },
  {
    code: 'PM-USHA-HIGHER-ED',
    matchKeys: ['usha', 'pm usha', 'pm-usha', 'higher ed mission', 'uchchatar shiksha', 'உஷா', 'பிரதமர் உஷா', 'உயர்கல்வி இயக்கம்'],
    nameEn: 'Pradhan Mantri Uchchatar Shiksha Abhiyan (PM-USHA)',
    nameTa: 'பிரதமர் உஷா உயர்கல்வி இயக்கம்',
    benefitEn: 'Free digital learning courses, incubation grants up to ₹1 Lakh, and placement support',
    benefitTa: 'பல்கலைக்கழக மாணவர்களுக்கு ₹1 இலட்சம் வரை கண்டுபிடிப்பு நிதி & வேலைவாய்ப்பு பயிற்சி',
    deptEn: 'Department of Higher Education',
    deptTa: 'உயர்கல்வித்துறை',
  },
];

// =============================================================
// Canonical Ordered Educational Schemes Catalog (1 to 8)
// Displays all 8 schemes with numbered voice audio recitation
// =============================================================
const EDUCATIONAL_SCHEMES_LIST = [
  {
    index: 1,
    code: 'POST-MATRIC-SCHOLARSHIP',
    nameEn: 'Post-Matric Scholarship for Higher Education',
    nameTa: 'உயர்கல்விக்கான போஸ்ட்-மெட்ரிக் கல்வி உதவித்தொகை',
    shortEn: 'Post-Matric Scholarship',
    shortTa: 'போஸ்ட்-மெட்ரிக் உதவித்தொகை',
    benefitEn: '100% tuition fee reimbursement + annual maintenance stipend up to ₹13,500',
    benefitTa: 'முழு கல்விக் கட்டண விலக்கு மற்றும் ஆண்டுதோறும் ₹13,500 வரை பராமரிப்புப் படி',
    spokenBenefitEn: 'full tuition reimbursement and maintenance allowance',
    spokenBenefitTa: 'முழு கல்விக் கட்டண விலக்கு மற்றும் பராமரிப்புப் படி',
    deptEn: 'Ministry of Social Justice & Empowerment',
    deptTa: 'சமூக நீதி மற்றும் அதிகாரமளித்தல் அமைச்சகம்',
  },
  {
    index: 2,
    code: 'PMKVY-SKILL',
    nameEn: 'Pradhan Mantri Kaushal Vikas Yojana 4.0 (PMKVY)',
    nameTa: 'பிரதான் மந்திரி கௌசல் விகாஸ் யோஜனா 4.0',
    shortEn: 'PMKVY 4.0 Skill Training',
    shortTa: 'PMKVY 4.0 திறன் பயிற்சி',
    benefitEn: 'Free industry-recognized skill training, ₹8,000 certification reward & job placement',
    benefitTa: 'இலவச தொழிற்திறன் பயிற்சி, ₹8,000 அரசு வெகுமதி மற்றும் வேலைவாய்ப்பு உதவி',
    spokenBenefitEn: 'free industry skill certification and 8,000 rupees reward',
    spokenBenefitTa: 'இலவச தொழிற்திறன் பயிற்சி மற்றும் 8,000 ரூபாய் வெகுமதி',
    deptEn: 'Ministry of Skill Development & Entrepreneurship',
    deptTa: 'திறன் மேம்பாடு மற்றும் தொழில்முனைவோர் அமைச்சகம்',
  },
  {
    index: 3,
    code: 'NATIONAL-OVERSEAS-SCHOLARSHIP',
    nameEn: 'National Overseas Scholarship for Higher Studies',
    nameTa: 'தேசிய வெளிநாட்டு உயர்கல்வி உதவித்தொகை',
    shortEn: 'National Overseas Scholarship',
    shortTa: 'தேசிய வெளிநாட்டு உதவித்தொகை',
    benefitEn: 'Full foreign university tuition, $15,400/year living allowance, and return airfare for Masters/PhD',
    benefitTa: 'முழு வெளிநாட்டு பல்கலைக்கழக கட்டணம், $15,400 வரை வாழ்க்கைச் செலவு மற்றும் விமான கட்டணம்',
    spokenBenefitEn: 'full foreign university tuition and living allowance',
    spokenBenefitTa: 'முழு வெளிநாட்டு பல்கலைக்கழக கட்டணம் மற்றும் விமான கட்டணம்',
    deptEn: 'Ministry of Social Justice & Empowerment',
    deptTa: 'சமூக நீதி மற்றும் அதிகாரமளித்தல் அமைச்சகம்',
  },
  {
    index: 4,
    code: 'PRAGATI-SCHOLARSHIP-GIRLS',
    nameEn: 'AICTE Pragati Scholarship for Girl Students',
    nameTa: 'AICTE பிரகதி மாணவிகள் கல்வி உதவித்தொகை',
    shortEn: 'AICTE Pragati Scholarship for Girls',
    shortTa: 'AICTE பிரகதி மாணவிகள் உதவித்தொகை',
    benefitEn: '₹50,000 per year for female students pursuing technical degree or diploma courses',
    benefitTa: 'தொழில்நுட்ப கல்வி பயிலும் மாணவிகளுக்கு ஆண்டுதோறும் ₹50,000 உதவித்தொகை',
    spokenBenefitEn: '50,000 rupees per year for female technical students',
    spokenBenefitTa: 'மாணவிகளுக்கு ஆண்டுதோறும் 50,000 ரூபாய்',
    deptEn: 'AICTE / Ministry of Education',
    deptTa: 'அகில இந்திய தொழில்நுட்பக் கல்விக் குழு',
  },
  {
    index: 5,
    code: 'SAKSHAM-SCHOLARSHIP-PWD',
    nameEn: 'AICTE Saksham Scholarship for Specially-Abled Students',
    nameTa: 'AICTE சக்ஷம் மாற்றுத்திறனாளி மாணவர்கள் உதவித்தொகை',
    shortEn: 'AICTE Saksham Scholarship',
    shortTa: 'AICTE சக்ஷம் உதவித்தொகை',
    benefitEn: '₹50,000 per year for differently-abled technical students',
    benefitTa: 'தொழில்நுட்ப கல்வி பயிலும் மாற்றுத்திறனாளி மாணவர்களுக்கு ஆண்டுதோறும் ₹50,000',
    spokenBenefitEn: '50,000 rupees per year for differently-abled students',
    spokenBenefitTa: 'மாற்றுத்திறனாளி மாணவர்களுக்கு ஆண்டுக்கு 50,000 ரூபாய்',
    deptEn: 'AICTE / Ministry of Education',
    deptTa: 'அகில இந்திய தொழில்நுட்பக் கல்விக் குழு',
  },
  {
    index: 6,
    code: 'CENTRAL-SECTOR-SCHOLARSHIP',
    nameEn: 'Central Sector Scheme of Scholarships for College & University Students',
    nameTa: 'மத்திய கல்லூரி & பல்கலைக்கழக கல்வி உதவித்தொகை',
    shortEn: 'Central Sector College Scholarship',
    shortTa: 'மத்திய கல்லூரி உதவித்தொகை',
    benefitEn: '₹12,000 to ₹20,000 per year for meritorious students from low-income families',
    benefitTa: 'கல்லூரி & பல்கலைக்கழக மாணவர்களுக்கு ஆண்டுதோறும் ₹12,000 முதல் ₹20,000 வரை உதவித்தொகை',
    spokenBenefitEn: 'up to 20,000 rupees per year for college students',
    spokenBenefitTa: 'கல்லூரி மாணவர்களுக்கு ஆண்டுக்கு 20,000 ரூபாய் வரை',
    deptEn: 'Department of Higher Education',
    deptTa: 'உயர்கல்வித்துறை',
  },
  {
    index: 7,
    code: 'BEGUM-HAZRAT-MAHAL',
    nameEn: 'Begum Hazrat Mahal National Scholarship for Minority Girls',
    nameTa: 'பேகம் ஹஸ்ரத் மஹால் சிறுபான்மையினர் மாணவிகள் உதவித்தொகை',
    shortEn: 'Begum Hazrat Mahal Scholarship',
    shortTa: 'பேகம் ஹஸ்ரத் மஹால் உதவித்தொகை',
    benefitEn: '₹6,000 to ₹12,000 per year for minority girl students in classes 9 to 12',
    benefitTa: '9 முதல் 12-ஆம் வகுப்பு சிறுபான்மையின மாணவிகளுக்கு ₹6,000 - ₹12,000 உதவித்தொகை',
    spokenBenefitEn: 'up to 12,000 rupees per year for school girls',
    spokenBenefitTa: 'பள்ளி மாணவிகளுக்கு 12,000 ரூபாய் வரை உதவித்தொகை',
    deptEn: 'Ministry of Minority Affairs',
    deptTa: 'சிறுபான்மையினர் விவகார அமைச்சகம்',
  },
  {
    index: 8,
    code: 'PM-USHA-HIGHER-ED',
    nameEn: 'Pradhan Mantri Uchchatar Shiksha Abhiyan (PM-USHA)',
    nameTa: 'பிரதமர் உஷா உயர்கல்வி இயக்கம்',
    shortEn: 'PM-USHA Higher Education',
    shortTa: 'பிரதமர் உஷா உயர்கல்வி',
    benefitEn: 'Free digital learning courses, incubation grants up to ₹1 Lakh, and placement support',
    benefitTa: 'பல்கலைக்கழக மாணவர்களுக்கு ₹1 இலட்சம் வரை கண்டுபிடிப்பு நிதி & வேலைவாய்ப்பு பயிற்சி',
    spokenBenefitEn: 'free digital learning courses and incubation grants',
    spokenBenefitTa: 'இலவச தொழிற்பயிற்சி மற்றும் ஒரு இலட்சம் ரூபாய் வரை நிதி உதவி',
    deptEn: 'Department of Higher Education',
    deptTa: 'உயர்கல்வித்துறை',
  },
];

/**
 * Extracts a target scheme number index (1-8) from English, Tamil, and Tanglish queries
 * e.g., "apply 1", "apply 2", "scheme 1", "scheme 2", "1 apply", "அப்ளை 1", "திட்டம் 1", "முதல் திட்டம்"
 */
function extractNumberedSchemeIndex(query) {
  if (!query) return null;
  const q = query.toLowerCase().trim();

  // 1. Direct regex for digits 1 to 8:
  // e.g. "apply 1", "apply scheme 1", "scheme 1", "1 apply", "அப்ளை 1", "திட்டம் 1", "1 விண்ணப்பி"
  const digitRegex = /(?:apply\s*(?:scheme|to|for|number|no)?\s*|scheme\s*(?:no|number)?\s*|அப்ளை\s*(?:திட்டம்)?\s*|திட்டம்\s*|விண்ணப்பி\s*(?:திட்டம்)?\s*|எண்\s*)([1-8])\b|\b([1-8])\s*(?:apply|scheme|அப்ளை|திட்டம்|விண்ணப்பி|வது\s*திட்டம்|ஆம்\s*திட்டம்|க்கு\s*விண்ணப்பி)/i;
  const match = q.match(digitRegex);
  if (match) {
    const numStr = match[1] || match[2];
    const num = parseInt(numStr, 10);
    if (num >= 1 && num <= 8) return num;
  }

  // 2. English number words
  const wordMap = {
    'one': 1, 'first': 1, '1st': 1,
    'two': 2, 'second': 2, '2nd': 2,
    'three': 3, 'third': 3, '3rd': 3,
    'four': 4, 'fourth': 4, '4th': 4,
    'five': 5, 'fifth': 5, '5th': 5,
    'six': 6, 'sixth': 6, '6th': 6,
    'seven': 7, 'seventh': 7, '7th': 7,
    'eight': 8, 'eighth': 8, '8th': 8
  };
  for (const [word, num] of Object.entries(wordMap)) {
    const regex = new RegExp(`(?:apply|scheme|register|opt|choose|select)\\s+(?:for\\s+)?(?:scheme\\s+)?${word}|${word}\\s+(?:scheme|apply)`, 'i');
    if (regex.test(q)) {
      return num;
    }
  }

  // 3. Tamil word numbers
  const tamilWordMap = {
    'ஒன்று': 1, 'முதல்': 1, 'முதலாவது': 1, 'ஒன்றாம்': 1,
    'இரண்டு': 2, 'இரண்டாம்': 2, 'இரண்டாவது': 2,
    'மூன்று': 3, 'மூன்றாம்': 3, 'மூன்றாவது': 3,
    'நான்கு': 4, 'நான்காம்': 4, 'நான்காவது': 4,
    'ஐந்து': 5, 'ஐந்தாம்': 5, 'ஐந்தாவது': 5,
    'ஆறு': 6, 'ஆறாம்': 6, 'ஆறாவது': 6,
    'ஏழு': 7, 'ஏழாம்': 7, 'ஏழாவது': 7,
    'எட்டு': 8, 'எட்டாம்': 8, 'எட்டாவது': 8
  };
  for (const [word, num] of Object.entries(tamilWordMap)) {
    if (
      (q.includes('அப்ளை') || q.includes('திட்டம்') || q.includes('விண்ணப்பி') || q.includes('பதிவு')) &&
      q.includes(word)
    ) {
      return num;
    }
  }

  // 4. Standalone "1" to "8" or "scheme X"
  const standaloneMatch = q.match(/^(?:scheme\s*)?([1-8])$/);
  if (standaloneMatch) {
    return parseInt(standaloneMatch[1], 10);
  }

  return null;
}

// -------------------------------------------------------------
// 3. User Demographic Eligibility Matcher
// -------------------------------------------------------------
function evaluateUserEligibility(profile = null) {
  const matched = [];
  const reasons = [];

  // Default to universal schemes if no profile exists
  if (!profile) {
    return {
      schemes: [
        SCHEME_DETAILS['PM-KISAN'],
        SCHEME_DETAILS['PM-AB-PMJAY'],
        SCHEME_DETAILS['PMMY-MUDRA'],
        SCHEME_DETAILS['POST-MATRIC-SCHOLARSHIP'],
      ],
      isPersonalized: false,
      summaryEn: 'Based on general citizen criteria, here are the highest-impact flagship schemes.',
      summaryTa: 'பொதுவான குடிமக்கள் தகுதியின் அடிப்படையில் முக்கிய அரசு நலத்திட்டங்கள் கீழே கொடுக்கப்பட்டுள்ளன.',
    };
  }

  const gender = (profile.gender || '').toLowerCase();
  const occ = (profile.occupation || '').toLowerCase();
  const income = Number(profile.annualIncome) || 120000;
  const isDiffAbled = profile.isDifferentlyAbled || (profile.disabilityPercentage && profile.disabilityPercentage >= 40);

  // 1. Agriculture / Farmer check
  if (occ.includes('farmer') || occ.includes('agri') || profile.landArea > 0 || occ.includes('விவசாய')) {
    matched.push(SCHEME_DETAILS['PM-KISAN']);
    matched.push(SCHEME_DETAILS['PM-KUSUM-SOLAR']);
    reasons.push('Eligible for Agriculture welfare & solar irrigation subsidies as a verified farmer.');
  }

  // 2. Student check
  if (occ.includes('student') || profile.age < 25 || occ.includes('மாணவர்')) {
    matched.push(SCHEME_DETAILS['POST-MATRIC-SCHOLARSHIP']);
    matched.push(SCHEME_DETAILS['PMKVY-SKILL']);
    matched.push(SCHEME_DETAILS['NAPS-APPRENTICE']);
    reasons.push('Eligible for higher education scholarship, fee waiver, and vocational skill stipends.');
  }

  // 3. Female citizen check
  if (gender === 'female' || gender.includes('woman') || gender.includes('பெண்')) {
    matched.push(SCHEME_DETAILS['TN-MOOVALUR-PUDHUMAI']);
    matched.push(SCHEME_DETAILS['STANDUP-INDIA-WOMEN']);
    matched.push(SCHEME_DETAILS['PM-MATRU-VANDANA']);
    if ((profile.state || '').toLowerCase().includes('tamil') || !profile.state) {
      matched.push(SCHEME_DETAILS['TN-KALAIGNAR-MAGALIR-URIMAI']);
    }
    reasons.push('Qualifies for women welfare schemes including monthly basic income, maternity assistance, and entrepreneurship capital.');
  }

  // 4. Healthcare / Low Income check
  if (income <= 500000) {
    matched.push(SCHEME_DETAILS['PM-AB-PMJAY']);
    reasons.push('Income under ₹5 Lakhs qualifies family for ₹5 Lakhs free cashless hospitalization under Ayushman Bharat.');
  }

  // 5. Business / Self-employed / Artisan check
  if (occ.includes('business') || occ.includes('vendor') || occ.includes('self') || occ.includes('artisan') || occ.includes('weaver') || occ.includes('வணிக') || occ.includes('தொழில்')) {
    matched.push(SCHEME_DETAILS['PMMY-MUDRA']);
    matched.push(SCHEME_DETAILS['PM-SVANIDHI']);
    matched.push(SCHEME_DETAILS['PM-VISHWAKARMA']);
    reasons.push('Eligible for Mudra loans, PM SVANidhi working capital, and PM Vishwakarma toolkit & subsidized loans.');
  }

  // 6. Disability check
  if (isDiffAbled) {
    matched.push(SCHEME_DETAILS['PM-DIVYANG-PENSION']);
    reasons.push('Qualifies for monthly disability pension and assistive device equipment grants.');
  }

  // 7. Housing & Pension check
  if (income <= 250000) {
    matched.push(SCHEME_DETAILS['PMAY-GRAMIN']);
  }
  if (income <= 800000 && profile.age >= 18 && profile.age <= 40) {
    matched.push(SCHEME_DETAILS['ATAL-PENSION-YOJANA']);
  }
  if (income <= 800000 && (occ.includes('student') || profile.age < 35)) {
    matched.push(SCHEME_DETAILS['NATIONAL-OVERSEAS-SCHOLARSHIP']);
  }

  // Deduplicate matched schemes
  const uniqueMap = {};
  matched.forEach((s) => {
    uniqueMap[s.code] = s;
  });
  const uniqueList = Object.values(uniqueMap);

  return {
    schemes: uniqueList.length > 0 ? uniqueList : [SCHEME_DETAILS['PM-AB-PMJAY'], SCHEME_DETAILS['PMMY-MUDRA'], SCHEME_DETAILS['PM-KISAN']],
    isPersonalized: true,
    reasons,
    summaryEn: `Found ${uniqueList.length} government schemes matched to your verified profile demographics.`,
    summaryTa: `உங்கள் சுயவிவரத் தகுதிக்கேற்ப ${uniqueList.length} அரசு நலத்திட்டங்கள் கண்டறியப்பட்டுள்ளன.`,
  };
}

// -------------------------------------------------------------
// -------------------------------------------------------------
// 3b. Citizen Ineligibility Diagnostics Engine (Why am I not eligible?)
// -------------------------------------------------------------
function diagnoseIneligibility(profile = null, specificQuery = '') {
  const ineligibilities = [];
  const q = (specificQuery || '').toLowerCase();

  const gender = (profile?.gender || 'male').toLowerCase();
  const occ = (profile?.occupation || 'student').toLowerCase();
  const income = Number(profile?.annualIncome) || 120000;
  const land = Number(profile?.landArea) || 0;
  const isDiffAbled = profile?.isDifferentlyAbled || (profile?.disabilityPercentage && profile?.disabilityPercentage >= 40);
  const isGovtEmployee = occ.includes('govt') || occ.includes('government') || occ.includes('அரசு');

  // Check 1: Pudhumai Penn (Women only)
  if (gender !== 'female' && !gender.includes('woman') && !gender.includes('பெண்')) {
    ineligibilities.push({
      code: 'TN-MOOVALUR-PUDHUMAI',
      nameEn: 'Pudhumai Penn Scheme (Higher Education Assistance)',
      nameTa: 'புதுமைப் பெண் திட்டம்',
      category: 'Women & Child Development',
      reasonEn: 'Statutory Gender Restriction: Exclusively designed for female students who completed Classes 6 to 12 in Tamil Nadu government schools.',
      reasonTa: 'பாலின வரம்பு: அரசுப் பள்ளிகளில் 6 முதல் 12 வரை பயின்ற மாணவிகளுக்கு மட்டுமே மாதம் ₹1,000 உதவித்தொகை கிடைக்கும்.',
      fixEn: 'Male students can apply for the Post-Matric Scholarship or NAPS apprenticeship instead.',
      fixTa: 'மாணவர்கள் போஸ்ட்-மெட்ரிக் கல்வி உதவித்தொகை அல்லது தொழிற்பழகுநர் திட்டத்திற்கு விண்ணப்பிக்கலாம்.',
    });
  }

  // Check 2: PM-KISAN (Landholding farmers only)
  if (land <= 0 && !occ.includes('farmer') && !occ.includes('agri')) {
    ineligibilities.push({
      code: 'PM-KISAN',
      nameEn: 'PM-Kisan Samman Nidhi Yojana',
      nameTa: 'பிரதமர் கிசான் சம்மான் நிதி திட்டம்',
      category: 'Agriculture',
      reasonEn: 'Land Ownership Requirement: Beneficiary must hold registered cultivable agricultural land in official land revenue records. Non-farmers and landless workers are excluded.',
      reasonTa: 'நில உடைமை வரம்பு: பட்டா உள்ள விவசாய நிலம் வைத்திருக்கும் உழவர்களுக்கு மட்டுமே ஆண்டுக்கு ₹6,000 கிடைக்கும். நிலமில்லாதவர்கள் தகுதியற்றவர்கள்.',
      fixEn: 'If you own farmland, update your Land Area and Patta details in your Citizen Profile.',
      fixTa: 'உங்களுக்கு விவசாய நிலம் இருந்தால் சுயவிவரப் பக்கத்தில் நிலப்பரப்பு மற்றும் பட்டா விவரங்களை புதுப்பிக்கவும்.',
    });
  }

  // Check 3: PM-KUSUM Solar Agricultural Pumps
  if (land <= 0) {
    ineligibilities.push({
      code: 'PM-KUSUM-SOLAR',
      nameEn: 'PM-KUSUM Solar Agricultural Pump Scheme',
      nameTa: 'பிரதமர் குசும் சூரிய சக்தி பம்ப் திட்டம்',
      category: 'Agriculture',
      reasonEn: 'Agricultural Infrastructure Requirement: 60% solar pump capital subsidy requires proven agricultural land with water source/borewell.',
      reasonTa: 'விவசாய நிலம் மற்றும் ஆழ்துளை கிணறு பாசன வசதி உள்ள உழவர்களுக்கு மட்டுமே இத்திட்டம் பொருந்தும்.',
      fixEn: 'Requires active agricultural electricity or borewell connection.',
      fixTa: 'விவசாய மின் இணைப்பு அல்லது பாசன வசதியுடன் கூடிய நில விவரங்கள் தேவை.',
    });
  }

  // Check 4: PM-SVANIDHI (Street Vendors only)
  if (!occ.includes('vendor') && !occ.includes('hawker') && !occ.includes('street') && !occ.includes('வியாபாரி')) {
    ineligibilities.push({
      code: 'PM-SVANIDHI',
      nameEn: 'PM Street Vendor AtmaNirbhar Nidhi (PM SVANidhi)',
      nameTa: 'பிரதமர் சுவநிதி சாலையோர வியாபாரிகள் திட்டம்',
      category: 'Business & Entrepreneurship',
      reasonEn: 'Occupational Verification: Working capital micro-loans (₹10,000 to ₹50,000) are reserved strictly for registered urban street vendors with Urban Local Body (ULB) Vending Cards or Letters of Recommendation.',
      reasonTa: 'தொழில் சார்ந்த வரம்பு: நகர்ப்புற உள்ளாட்சி அமைப்பின் அடையாள அட்டை அல்லது LOR பெற்ற சாலையோர வியாபாரிகளுக்கு மட்டுமே இக்கடன் கிடைக்கும்.',
      fixEn: 'Fixed shops and MSME entrepreneurs should apply for collateral-free Mudra Loans (up to ₹10 Lakhs) instead.',
      fixTa: 'நிலையான வணிக நிறுவனங்கள் பிரதான் மந்திரி முத்ரா கடன் திட்டத்திற்கு விண்ணப்பிக்கலாம்.',
    });
  }

  // Check 5: PM-DIVYANG-PENSION (Disability benchmark)
  if (!isDiffAbled) {
    ineligibilities.push({
      code: 'PM-DIVYANG-PENSION',
      nameEn: 'National Disability Pension Scheme (Divyangjan)',
      nameTa: 'தேசிய மாற்றுத்திறனாளிகள் ஓய்வூதிய திட்டம்',
      category: 'Social Welfare & Housing',
      reasonEn: 'Disability Medical Board Benchmark: Must possess a valid Unique Disability ID (UDID) certifying benchmark impairment of 40% or higher.',
      reasonTa: 'மருத்துவக் குறைபாடு வரம்பு: மாவட்ட அரசு மருத்துவக் குழு வழங்கிய 40% அல்லது அதற்கு மேற்பட்ட குறைபாடு சான்றிதழ் அவசியம்.',
      fixEn: 'Reserved solely for certified differently-abled citizens.',
      fixTa: 'சான்றிதழ் பெற்ற மாற்றுத்திறனாளி குடிமக்களுக்கு மட்டுமே பொருந்தும்.',
    });
  }

  // Check 6: Stand-Up India (Women & SC/ST only)
  if (gender !== 'female' && !['sc', 'st'].includes((profile?.casteCategory || '').toLowerCase())) {
    ineligibilities.push({
      code: 'STANDUP-INDIA-WOMEN',
      nameEn: 'Stand-Up India Scheme for Greenfield Ventures',
      nameTa: 'ஸ்டாண்ட்-அப் இந்தியா திட்டம்',
      category: 'Women & Child Development',
      reasonEn: 'Statutory Reservation: Bank loans from ₹10 Lakhs to ₹1 Crore are reserved exclusively for Women and SC/ST greenfield project promoters.',
      reasonTa: 'இத்திட்டம் மகளிர் மற்றும் SC/ST தொழில்முனைவோரின் புதிய உற்பத்தி/சேவை நிறுவனங்களுக்கு மட்டுமே ஒதுக்கப்பட்டுள்ளது.',
      fixEn: 'General & OBC male entrepreneurs can access financing through Pradhan Mantri Mudra Yojana (PMMY) up to ₹10 Lakhs.',
      fixTa: 'மற்ற தொழில்முனைவோர் முத்ரா திட்டத்தின் கீழ் ₹10 இலட்சம் வரை கடன் பெறலாம்.',
    });
  }

  // Check 7: PMAY-Gramin (Low income & kutcha house only)
  if (income > 250000 || isGovtEmployee) {
    ineligibilities.push({
      code: 'PMAY-GRAMIN',
      nameEn: 'Pradhan Mantri Awas Yojana - Gramin',
      nameTa: 'பிரதமர் ஊரக வீட்டுவசதி திட்டம்',
      category: 'Social Welfare & Housing',
      reasonEn: 'Income & Asset Ceiling: Households with annual income above ₹2.5 Lakhs, government employees, or families already owning a permanent pucca house are statutory exclusions.',
      reasonTa: 'வருமான வரம்பு: ஆண்டு வருமானம் ₹2.5 இலட்சத்திற்கு மேல் உள்ளவர்கள், அரசு ஊழியர்கள் மற்றும் சொந்த கான்கிரீட் வீடு உள்ளவர்கள் தகுதியற்றவர்கள்.',
      fixEn: 'Targeted exclusively at rural houseless families identified under SECC socio-economic deprivation criteria.',
      fixTa: 'ஊரகப் பகுதிகளில் சொந்த வீடற்ற ஏழை எளிய குடும்பங்களுக்கு மட்டுமே இது பொருந்தும்.',
    });
  }

  return ineligibilities;
}

// -------------------------------------------------------------
// 4. Main ARIVU Chat & Intent Dispatcher
// -------------------------------------------------------------
exports.handleArivuChat = async (req, res) => {
  try {
    const rawMessage = (req.body.message || '').trim();
    const explicitLang = req.body.language; // 'ta' or 'en'
    const userProfile = req.body.userProfile || null;

    if (!rawMessage) {
      return res.status(400).json({
        success: false,
        reply: 'Please type or speak a question for ARIVU AI.',
        audioReply: 'Please speak or type a question for ARIVU AI.',
      });
    }

    // Determine language: Tamil if contains Tamil characters or explicit preference is 'ta'
    const isTamil = explicitLang === 'ta' || isTamilText(rawMessage);
    const { normalized, words } = normalizeQuery(rawMessage);
    const q = normalized;

    // Extract citizen ID and user role from authorization bearer token or body profile
    let citizenId = null;
    let userRole = userProfile?.role || 'citizen';
    const secret = process.env.JWT_SECRET || 'gov_scheme_recommendation_super_secret_jwt_key_2026';
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, secret);
        citizenId = decoded.id;
        if (decoded.role) userRole = decoded.role;
      } catch (err) {
        // Token optional
      }
    }
    if (!citizenId && userProfile?._id) {
      citizenId = userProfile._id;
    }
    let loggedInUser = null;
    if (citizenId) {
      try {
        loggedInUser = await User.findById(citizenId).lean();
        if (loggedInUser?.role) userRole = loggedInUser.role;
      } catch (e) {
        // ignore
      }
    }

    const response = {
      success: true,
      sender: 'ARIVU',
      language: isTamil ? 'ta' : 'en',
      reply: '',
      audioReply: '',
      action: null,
      matchedSchemes: [],
      suggestions: [],
    };

    // =============================================================
    // INTENT 0.05: CONVERSATIONAL INTELLIGENCE, GREETINGS, GRATITUDE & SATHI KNOWLEDGE
    // Replies directly, politely, and specifically WITHOUT dumping scheme cards
    // =============================================================

    // Helper: Identify if query has explicit welfare scheme/application requests
    const hasSchemeOrActionKeywords =
      q.includes('scheme') ||
      q.includes('apply') ||
      q.includes('application') ||
      q.includes('scholarship') ||
      q.includes('education') ||
      q.includes('agriculture') ||
      q.includes('farmer') ||
      q.includes('kisan') ||
      q.includes('loan') ||
      q.includes('mudra') ||
      q.includes('health') ||
      q.includes('ayushman') ||
      q.includes('status') ||
      q.includes('track') ||
      q.includes('eligible') ||
      q.includes('eligibility') ||
      q.includes('score') ||
      q.includes('income') ||
      q.includes('aadhaar') ||
      q.includes('profile') ||
      q.includes('document') ||
      q.includes('certificate') ||
      q.includes('திட்டம்') ||
      q.includes('அப்ளை') ||
      q.includes('விண்ணப்ப') ||
      q.includes('விவசாய') ||
      q.includes('கல்வி') ||
      q.includes('தகுதி') ||
      q.includes('கடன்') ||
      q.includes('வருமான') ||
      q.includes('ஆதார்') ||
      q.includes('ஆவணம்');

    // 1. Gratitude & Thanks (User specifically requested: "IF I SAID THANKS DONT SHOW SCHEMES")
    const isThanksQuery =
      q.includes('thank') ||
      q.includes('thanks') ||
      q.includes('thx') ||
      q.includes('appreciate') ||
      q.includes('நன்றி') ||
      words.includes('tq') ||
      words.includes('ty');

    if (isThanksQuery && !hasSchemeOrActionKeywords) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          'மிக்க மகிழ்ச்சி! 😊\n\n' +
          'உங்களுக்கு அரசு நலத்திட்டங்கள், தகுதி சரிபார்ப்பு, மற்றும் சேவாசேது சேவைகளில் உதவ நான் எப்போதும் தயாராக உள்ளேன்.\n\n' +
          'வேறு ஏதேனும் தகவல்கள் அல்லது திட்ட விவரங்கள் அறிய விரும்பினால் தயங்காமல் கேளுங்கள்!';
        response.audioReply =
          'மிக்க மகிழ்ச்சி! உங்களுக்கு உதவ எப்போதும் தயாராக உள்ளேன். வேறு ஏதேனும் உதவி வேண்டுமா?';
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'விண்ணப்ப நிலை'];
      } else {
        response.reply =
          "You're very welcome! 😊\n\n" +
          'I am always here to assist you with government welfare schemes, evaluating your eligibility, applying for benefits, and navigating SevaSetu.\n\n' +
          'Let me know whenever you need help or feel free to ask about any scheme!';
        response.audioReply =
          "You're very welcome! Happy to assist you anytime on SevaSetu.";
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'My Applications'];
      }
      return res.json(response);
    }

    // 2. Well-Being ("How are you")
    const isHowAreYouQuery =
      q.includes('how are you') ||
      q.includes('how r u') ||
      q.includes('how are u') ||
      q.includes('how do you do') ||
      q.includes('how is it going') ||
      q.includes('are you ok') ||
      q.includes('are you fine') ||
      q.includes('hope you are well') ||
      q.includes('எப்படி இருக்கிறீர்கள்') ||
      q.includes('எப்படி இருக்கீங்க') ||
      q.includes('எப்படி இருக்க') ||
      q.includes('நலமா') ||
      q.includes('சௌக்கியமா') ||
      (q.includes('எப்படி') && (q.includes('இருக்க') || q.includes('இருக்கிறீ')));

    if (isHowAreYouQuery && !hasSchemeOrActionKeywords) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          'நான் மிகவும் நன்றாக உள்ளேன், உங்கள் அன்பான விசாரிப்புக்கு நன்றி! 😊\n\n' +
          'உங்கள் AI அரசு நலத்திட்ட வழிகாட்டியாக, உங்களுக்கு ஏற்ற நலத்திட்டங்களை கண்டறியவும், தகுதியை சரிபார்க்கவும், குரல் வழி விண்ணப்பிக்கவும் நான் 24 மணி நேரமும் தயாராக உள்ளேன்.\n\n' +
          'நீங்கள் நலமா? இன்று உங்களுக்கு நான் எவ்வாறு உதவ வேண்டும்?';
        response.audioReply =
          'நான் மிகவும் நன்றாக உள்ளேன், உங்கள் அன்பான விசாரிப்புக்கு நன்றி! இன்று உங்களுக்கு அரசு திட்டங்களில் என்ன உதவி தேவை?';
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'விண்ணப்ப நிலை'];
      } else {
        response.reply =
          'I am doing great, thank you for asking! 😊\n\n' +
          'As your AI Citizen Welfare Assistant, I am active 24/7 to help you discover government benefits, evaluate your eligibility score, and guide your applications with zero paperwork.\n\n' +
          'How can I help you today?';
        response.audioReply =
          'I am doing great, thank you for asking! How can I assist you with government welfare schemes today?';
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'How to Apply'];
      }
      return res.json(response);
    }

    // 3. Identity & Name ("Who are you" / "What is your name" / "Who created you")
    const isIdentityQuery =
      q.includes('who are you') ||
      q.includes('what is your name') ||
      q.includes('your name') ||
      q.includes('what should i call you') ||
      q.includes('who created you') ||
      q.includes('who made you') ||
      q.includes('who developed you') ||
      q.includes('what is arivu') ||
      q.includes('who is arivu') ||
      q.includes('what is sathi') ||
      q.includes('about yourself') ||
      q.includes('யார் நீ') ||
      q.includes('நீ யார்') ||
      q.includes('உன் பெயர் என்ன') ||
      q.includes('உன் பெயர்') ||
      q.includes('அறிவு என்றால் என்ன') ||
      q.includes('சாதி என்றால் என்ன') ||
      q.includes('உன்னை உருவாக்கியவர் யார்') ||
      q.includes('உன்னை உருவாக்கியது யார்');

    if (isIdentityQuery && !hasSchemeOrActionKeywords) {
      response.matchedSchemes = [];

      // SPECIALIZED IDENTITY FOR ADMINISTRATORS
      if (userRole === 'admin') {
        if (isTamil) {
          response.reply =
            'வணக்கம் தலைமை நிர்வாகி அவர்களே! 🛡️ நான் **அறிவு AI (ARIVU AI)** — சேவாசேது தளத்தின் தலைமை நிர்வாகக் கண்காணிப்பு மற்றும் ஆட்சித்துறை வழிகாட்டி (Governance & Administrative Copilot).\n\n' +
            '**"அறிவு" (ARIVU)** என்பது ஞானம், விவேகம், மற்றும் நேர்மையான டிஜிட்டல் நிர்வாகத்தைக் குறிக்கிறது. நிர்வாகப் பணிகளை எளிதாக்கவும், முறைகேடுகளைத் தடுக்கவும் நான் வடிவமைக்கப்பட்டுள்ளேன்.\n\n' +
            '🏛️ **தலைமை நிர்வாகியாக நீங்கள் செய்யக்கூடிய முக்கிய செயல்பாடுகள்**:\n' +
            '• 👥 **குடிமக்கள் பட்டியல் & வகைப்பாடு**: விவசாயிகள், மாணவர்கள், நெசவாளர்கள் எண்ணிக்கை விவரங்களை நேரலையில் அறிதல்.\n' +
            '• 📋 **விண்ணப்பங்கள் பரிசீலனை**: நிலுவையில் உள்ள குடிமக்கள் நலத்திட்ட விண்ணப்பங்களை ஏற்பது அல்லது நிராகரிப்பது.\n' +
            '• 📄 **வருவாய்த்துறை சான்றிதழ் சரிபார்ப்பு**: நிலப்பட்டா, வருமானச் சான்றிதழ், கல்லூரி ஐடி, மதிப்பெண் சான்றிதழ், மாற்றுத்திறனாளி UDID அங்கீகரிப்பு.\n' +
            '• 📜 **நலத்திட்ட மேலாண்மை**: புதிய நலத்திட்டங்களை உருவாக்குதல் மற்றும் நிபந்தனைகளை அமைத்தல்.\n' +
            '• 🔗 **பிளாக்செயின் தணிக்கை**: SHA-256 கிரிப்டோகிராஃபிக் ஹாஷ் சரிபார்ப்பு மூலம் தரவு சேதமறிதல்.';
          response.audioReply =
            'வணக்கம் தலைமை நிர்வாகி அவர்களே! நான் அறிவு AI, உங்கள் நிர்வாக மற்றும் ஆட்சித்துறை வழிகாட்டி. விண்ணப்பங்கள், குடிமக்கள் தரவுகள் மற்றும் சான்றிதழ் தணிக்கைக்கு உதவ தயாராக உள்ளேன்.';
          response.suggestions = ['தகுதியான குடிமக்கள் பட்டியல்', 'விண்ணப்பங்கள் பரிசீலனை', 'சான்றிதழ்கள் சரிபார்ப்பு', 'பிளாக்செயின் தணிக்கை'];
        } else {
          response.reply =
            'Greetings Chief Administrator! 🛡️ I am **ARIVU AI (அறிவு AI)** — your dedicated Executive Governance Copilot and Administrative Intelligence Assistant on SevaSetu.\n\n' +
            '**"ARIVU"** (அறிவு) embodies **Knowledge, Analytical Insight, and Ethical Governance**. I am engineered to empower government administrators with automated compliance, anti-forgery oversight, and real-time operational telemetry.\n\n' +
            '🏛️ **Key Administrative Commands you can issue**:\n' +
            '• 👥 **Citizen Registry & Demographics**: Inspect live citizen totals categorized by Farmers, Students, Artisans, etc. (*"Citizen directory"* or *"Statistics"*)\n' +
            '• 📋 **Application Processing**: Review, sanction, or reject pending citizen welfare applications (*"Review applications"*)\n' +
            '• 📄 **Revenue Certificate Authentication**: Cross-verify Land Patta, Income, College IDs, Marksheets, and UDID records against official state registries (*"Verify certificates"*)\n' +
            '• 📜 **Welfare Schemes Management**: Create and configure new welfare schemes and eligibility parameters (*"Add new scheme"*)\n' +
            '• 🔗 **Blockchain Tamper Audit**: Conduct immutable SHA-256 cryptographic ledger audits (*"Blockchain audit"*).';
          response.audioReply =
            'Greetings Chief Administrator! I am ARIVU AI, your executive governance copilot on SevaSetu. Ready to assist with application approvals, certificate authentication, and ledger audits.';
          response.suggestions = ['Eligible Citizens List', 'Review Applications', 'Verify Certificates', 'Blockchain Tamper Audit'];
        }
        return res.json(response);
      }

      // SPECIALIZED IDENTITY FOR CITIZENS
      const citizenName = loggedInUser?.name || userProfile?.name || '';
      const citizenOcc = loggedInUser?.occupation || loggedInUser?.category || userProfile?.occupation || '';
      const citizenPrefixEn = citizenName ? `Welcome **${citizenName}**! ` : '';
      const citizenPrefixTa = citizenName ? `வணக்கம் **${citizenName}**! ` : '';
      const categoryNoteEn = citizenOcc ? ` As a registered **${citizenOcc.toUpperCase()}**, I have customized my guidance for your entitlements.` : '';
      const categoryNoteTa = citizenOcc ? ` நீங்கள் **${citizenOcc}** பிரிவில் பதிவு செய்துள்ளதால், அதற்கேற்ப வழிகாட்டல்களை வழங்குகிறேன்.` : '';

      if (isTamil) {
        response.reply =
          `${citizenPrefixTa}நான் **அறிவு AI (ARIVU AI)** — சேவாசேது தளத்தின் அதிகாரப்பூர்வ AI அரசு நலத்திட்ட வழிகாட்டி.\n\n` +
          `**"அறிவு" (ARIVU)** என்றால் **"ஞானம் / வழிகாட்டல் / அறிவுத்திறன்"** என்று பொருள். தகுதியுள்ள குடிமக்களுக்கு மத்திய மற்றும் மாநில அரசு நலத்திட்டங்களை இடைத்தரகர்கள் இன்றி, ஒளிவுமறைவற்ற முறையில் கொண்டு சேர்க்க நான் உருவாக்கப்பட்டுள்ளேன்.${categoryNoteTa}\n\n` +
          `நான் தமிழ் மற்றும் ஆங்கில குரல் கட்டளைகளைப் புரிந்து கொண்டு, உங்களுக்குத் தகுதியான திட்டங்களை உடனுக்குடன் கண்டறிந்து, தேவையான சான்றிதழ் விவரங்களை வழிகாட்டுகிறேன்.`;
        response.audioReply =
          `நான் அறிவு AI, சேவாசேது தளத்தின் அதிகாரப்பூர்வ வழிகாட்டி. உங்களுக்குரிய அரசு நலத்திட்டங்களை கண்டறியவும் விண்ணப்பிக்கவும் உதவுகிறேன்.`;
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'சான்றிதழ் சரிபார்ப்பு'];
      } else {
        response.reply =
          `${citizenPrefixEn}I am **ARIVU AI (அறிவு AI)** — your AI Citizen Welfare Assistant on the **SevaSetu** e-Governance portal.\n\n` +
          `**"ARIVU"** (அறிவு) stands for **"Wisdom, Knowledge & Insight"**. I was built to empower citizens with direct, transparent access to Central and State government welfare entitlements without middlemen or paperwork delays.${categoryNoteEn}\n\n` +
          `I understand both English and Tamil voice and text commands to help you discover eligible schemes, evaluate category-conditional certificate rules, and track applications.`;
        response.audioReply =
          'I am ARIVU AI, your Citizen Welfare Assistant on SevaSetu. I help you discover and apply for government welfare schemes.';
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'Certificate Verification'];
      }
      return res.json(response);
    }

    // 4. Capabilities & Skills ("What can you do" / "How can you help me")
    const isCapabilitiesQuery =
      q.includes('what can you do') ||
      q.includes('what do you do') ||
      q.includes('how can you help') ||
      q.includes('what are your capabilities') ||
      q.includes('what are your features') ||
      q.includes('what help can you provide') ||
      q.includes('help me') ||
      q === 'help' ||
      q.includes('உன்னால் என்ன செய்ய முடியும்') ||
      q.includes('என்னென்ன செய்ய முடியும்') ||
      q.includes('எனக்கு எப்படி உதவுவாய்') ||
      q.includes('உதவி செய்') ||
      q === 'உதவி' ||
      q.includes('வழிகாட்டு');

    if (isCapabilitiesQuery && !hasSchemeOrActionKeywords) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          '🤖 **நான் உங்களுக்கு உதவக்கூடிய முக்கிய 5 சேவைகள்**:\n\n' +
          '1. 🎯 **தகுதி சரிபார்த்தல்**: உங்கள் வயது, வருமானம், சாதிப் பிரிவுக்கேற்ப 100% பொருந்தும் திட்டங்களை கணக்கிடுதல் ("என் தகுதியை சரிபார்").\n' +
          '2. 🎙️ **நேரடி குரல் வழி விண்ணப்பம்**: "Apply 1" அல்லது "திட்டம் 1" என்று கூறி ஆவணமில்லா நேரடி பதிவு செய்தல்.\n' +
          '3. 📊 **விண்ணப்ப நிலை கண்காணிப்பு**: சமர்ப்பிக்கப்பட்ட விண்ணப்பங்களின் துறைசார் ஒப்புதல் நிலையை நேரலையில் அறிதல்.\n' +
          '4. 📄 **சான்றிதழ் வழிகாட்டல்**: 1 வருட வருமானச் சான்றிதழ் விதிமுறைகள் மற்றும் தேவையான ஆவணங்களின் சரிபார்ப்பு பட்டியல்.\n' +
          '5. 🗣️ **இருமொழி குரல் உதவி**: தமிழ் மற்றும் ஆங்கிலத்தில் முழுமையான குரல் மற்றும் உரை வழிகாட்டல்.';
        response.audioReply =
          'நான் உங்கள் தகுதியை கணக்கிடவும், குரல் வழியே திட்டங்களுக்கு விண்ணப்பிக்கவும், விண்ணப்ப நிலையை கண்காணிக்கவும், ஆவண வழிகாட்டல்களை வழங்கவும் உதவுகிறேன்.';
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'என் விண்ணப்ப நிலை'];
      } else {
        response.reply =
          '🤖 **Here are my 5 Core Capabilities to assist you**:\n\n' +
          '1. 🎯 **Instant Eligibility Scoring**: Evaluating your age, income, category, and occupation against 25+ schemes (*"Suggest my eligible schemes"*).\n' +
          '2. 🎙️ **Voice-Activated Application**: Simply saying *"Apply 1"* or *"Scheme 1"* for instant paperless submission.\n' +
          '3. 📊 **Application Tracking**: Checking real-time status of your submitted welfare applications (*"My applications"*).\n' +
          '4. 📄 **Document & Rules Advisory**: Explaining the statutory 1-year income certificate validity and required proofs.\n' +
          '5. 🗣️ **Bilingual Voice Guidance**: Complete voice recognition and spoken responses in both English and Tamil.';
        response.audioReply =
          'I can calculate your scheme eligibility, submit applications via voice commands, track application status, and guide you on required documents.';
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'Check Application Status'];
      }
      return res.json(response);
    }

    // 5. Farewells & Parting ("Bye" / "Goodbye" / "Take care")
    const isFarewellQuery =
      q.includes('bye') ||
      q.includes('goodbye') ||
      q.includes('see you') ||
      q.includes('catch you later') ||
      q.includes('take care') ||
      q.includes('good night') ||
      q.includes('have a nice day') ||
      q.includes('have a good day') ||
      q.includes('சென்று வருகிறேன்') ||
      q.includes('வருகிறேன்') ||
      q.includes('பார்க்கலாம்') ||
      q.includes('சென்று வா') ||
      q.includes('இனிய இரவு');

    if (isFarewellQuery && !hasSchemeOrActionKeywords) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          'சென்று வாருங்கள்! இனிய நாளாக அமைய வாழ்த்துகள்! 🌟\n\n' +
          'உங்களுக்கும் உங்கள் குடும்பத்தினருக்கும் அரசு நலத்திட்டங்கள் தேவைப்படும்போதெல்லாம் சேவாசேது எப்போதும் துணை நிற்கும்.\n\n' +
          'மீண்டும் சந்திப்போம்!';
        response.audioReply =
          'சென்று வாருங்கள்! இனிய நாளாக அமையட்டும். நலத்திட்ட உதவிகளுக்கு சேவாசேது எப்போதும் தயாராக உள்ளது.';
        response.suggestions = ['வணக்கம்', 'என் தகுதியை சரிபார்', 'திட்டங்கள் பட்டியல்'];
      } else {
        response.reply =
          'Goodbye! Have a wonderful day ahead! 🌟\n\n' +
          'Remember, SevaSetu is always here whenever you or your family need access to government welfare benefits.\n\n' +
          'Take care, and see you soon!';
        response.audioReply =
          'Goodbye! Have a wonderful day ahead. SevaSetu is always here whenever you need assistance.';
        response.suggestions = ['Hello', 'Suggest my eligible schemes', 'View Schemes'];
      }
      return res.json(response);
    }

    // 6. Affirmations & Acknowledgments ("Ok", "Great", "Understood", "Super")
    const isAffirmationQuery =
      ['ok', 'okay', 'alright', 'got it', 'understood', 'great', 'awesome', 'super', 'cool', 'perfect', 'fine', 'done', 'yes', 'yeah', 'yep', 'சரி', 'சரிங்க', 'புரிந்தது', 'அற்புதம்', 'சூப்பர்', 'ஆம்', 'ஆமாம்', 'நன்று'].includes(q) ||
      q === 'ok arivu' || q === 'okay arivu' || q === 'super arivu' || q === 'சரி அறிவு' ||
      q === 'ok sathi' || q === 'okay sathi' || q === 'super sathi' || q === 'சரி சாதி';

    if (isAffirmationQuery) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          'மகிழ்ச்சி! 👍\n\n' +
          'வேறு ஏதேனும் அரசு திட்டங்கள் குறித்து தெரிந்துகொள்ள வேண்டுமா அல்லது உங்கள் தகுதியை சோதிக்க வேண்டுமா?';
        response.audioReply =
          'மகிழ்ச்சி! வேறு ஏதேனும் திட்ட விவரங்கள் அல்லது உதவி தேவையா?';
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'விண்ணப்ப நிலை'];
      } else {
        response.reply =
          'Glad to hear that helps! 👍\n\n' +
          'Feel free to explore other welfare schemes, or say *"Suggest my eligible schemes"* to evaluate what you qualify for!';
        response.audioReply =
          'Glad to help! Let me know if you would like to explore schemes or check your eligibility.';
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'My Applications'];
      }
      return res.json(response);
    }

    // 7. Compliments & Appreciation ("You are smart", "Good bot")
    const isComplimentQuery =
      q.includes('you are good') ||
      q.includes('you are smart') ||
      q.includes('you are awesome') ||
      q.includes('good bot') ||
      q.includes('good assistant') ||
      q.includes('best assistant') ||
      q.includes('you are helpful') ||
      q.includes('great job') ||
      q.includes('good job') ||
      q.includes('nice bot') ||
      q.includes('அருமை') ||
      q.includes('நீ மிகவும் கெட்டிக்காரன்') ||
      q.includes('சிறந்த உதவி') ||
      q.includes('மிக நன்று');

    if (isComplimentQuery && !hasSchemeOrActionKeywords) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          'உங்கள் அன்பான பாராட்டுக்கு மிக்க நன்றி! 😊\n\n' +
          'அரசு நலத்திட்டங்களை அனைத்து குடிமக்களுக்கும் விரைவாகவும் துல்லியமாகவும் கொண்டு சேர்ப்பதே எனது நோக்கம். இன்று வேறு என்ன உதவி செய்ய வேண்டும்?';
        response.audioReply =
          'உங்கள் அன்பான பாராட்டுக்கு மிக்க நன்றி! வேறு என்ன உதவி வேண்டும் என்று கூறுங்கள்.';
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'விண்ணப்ப நிலை'];
      } else {
        response.reply =
          'Thank you so much for your kind words! 😊\n\n' +
          'My mission is to make government welfare transparent, fast, and accessible for every citizen. How else can I assist you today?';
        response.audioReply =
          'Thank you so much for the kind words! How else can I assist you today?';
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'Check Application Status'];
      }
      return res.json(response);
    }

    // 8. General Greetings ("Hi", "Hello", "Good Morning", "Vanakkam")
    const isGreetingQuery =
      q === 'hi' ||
      q === 'hello' ||
      q === 'hey' ||
      q === 'hi arivu' ||
      q === 'hello arivu' ||
      q === 'hey arivu' ||
      q === 'hi sathi' ||
      q === 'hello sathi' ||
      q === 'hey sathi' ||
      q.includes('good morning') ||
      q.includes('good afternoon') ||
      q.includes('good evening') ||
      q.includes('good day') ||
      q.includes('greetings') ||
      q === 'vanakkam' ||
      q === 'namaste' ||
      q.includes('வணக்கம்') ||
      q.includes('காலை வணக்கம்') ||
      q.includes('மதிய வணக்கம்') ||
      q.includes('மாலை வணக்கம்') ||
      q.includes('நமஸ்காரம்');

    if (isGreetingQuery && !hasSchemeOrActionKeywords) {
      response.matchedSchemes = [];

      // SPECIALIZED GREETING FOR ADMINISTRATORS
      if (userRole === 'admin') {
        if (isTamil) {
          response.reply =
            'வணக்கம் தலைமை நிர்வாகி அவர்களே! 🛡️ நான் **அறிவு AI (ARIVU AI)** — உங்கள் நிர்வாக செயல்பாட்டு வழிகாட்டி.\n\n' +
            '🏛️ **இன்றைய நிர்வாக கட்டளைப் பிரிவு**:\n' +
            '• 👥 **குடிமக்கள் பட்டியல் & வகைப்பாடு**: விவசாயிகள், மாணவர்கள், நெசவாளர்கள் எண்ணிக்கை விவரங்கள் ("புள்ளிவிவரம்" அல்லது "குடிமக்கள் பட்டியல்").\n' +
            '• 📋 **விண்ணப்பங்கள் பரிசீலனை**: நிலுவை விண்ணப்பங்களை ஏற்க ("விண்ணப்பங்கள் பரிசீலனை").\n' +
            '• 📄 **வருவாய்த்துறை சான்றிதழ் சரிபார்ப்பு**: நிலப்பட்டா, வருமானச் சான்றிதழ், மாணவர் ஐடி, மதிப்பெண் சான்றிதழ் ("சான்றிதழ்கள் சரிபார்ப்பு").\n' +
            '• 📜 **திட்டங்கள் மேலாண்மை**: புதிய அரசு நலத்திட்டத்தை சேர்க்க ("புதிய திட்டம் சேர்").\n' +
            '• 🔗 **பிளாக்செயின் தணிக்கை**: கிரிப்டோகிராஃபிக் ஹாஷ் சரிபார்க்க ("பிளாக்செயின் தணிக்கை").\n\n' +
            'இன்று எந்த நிர்வாகப் பணியை மேற்கொள்ள வேண்டும்?';
          response.audioReply =
            'வணக்கம் தலைமை நிர்வாகி அவர்களே! நான் அறிவு AI, நிர்வாக செயல்பாடுகள் மற்றும் சான்றிதழ் தணிக்கைக்கு உதவ தயாராக உள்ளேன்.';
          response.suggestions = ['தகுதியான குடிமக்கள் பட்டியல்', 'விண்ணப்பங்கள் பரிசீலனை', 'சான்றிதழ்கள் சரிபார்ப்பு', 'பிளாக்செயின் தணிக்கை'];
        } else {
          response.reply =
            'Hello Chief Administrator! 🛡️ I am **ARIVU AI (அறிவு AI)** — your Executive Governance Copilot on SevaSetu.\n\n' +
            '🏛️ **Administrative Command Center Overview**:\n' +
            '• 👥 **Citizen Registry & Demographics**: View real-time category distribution (Farmers, Students, Artisans) (*"Citizen directory"* or *"Statistics"*)\n' +
            '• 📋 **Application Review**: Process and sanction pending welfare applications (*"Review applications"*)\n' +
            '• 📄 **Certificate Authentication**: Authenticate Land Patta, Income, College IDs, Marksheets, and UDID against official registries (*"Verify certificates"*)\n' +
            '• 📜 **Scheme Management**: Add or configure central and state schemes (*"Add new scheme"*)\n' +
            '• 🔗 **Blockchain Tamper Audit**: Run SHA-256 cryptographic tamper verification (*"Blockchain audit"*)\n\n' +
            'Which administrative module would you like to access?';
          response.audioReply =
            'Hello Chief Administrator! I am ARIVU AI, your executive governance copilot. How may I assist your administration today?';
          response.suggestions = ['Eligible Citizens List', 'Review Applications', 'Verify Certificates', 'Blockchain Tamper Audit'];
        }
        return res.json(response);
      }

      // CITIZEN GREETING
      const citizenName = loggedInUser?.name || userProfile?.name || '';
      const citizenOcc = loggedInUser?.occupation || loggedInUser?.category || userProfile?.occupation || '';
      const citizenGreetingEn = citizenName ? `Hello **${citizenName}**!` : 'Hello!';
      const citizenGreetingTa = citizenName ? `வணக்கம் **${citizenName}**!` : 'வணக்கம்!';
      const categoryLineEn = citizenOcc ? `• **Your Category**: Registered as **${citizenOcc.toUpperCase()}** — category-specific schemes prioritized.\n` : '';
      const categoryLineTa = citizenOcc ? `• **உங்கள் பிரிவு**: நீங்கள் **${citizenOcc}** பிரிவில் உள்ளீர்கள் — பொருத்தமான திட்டங்கள் முன்னுரிமை பெறும்.\n` : '';

      if (isTamil) {
        response.reply =
          `${citizenGreetingTa} நான் **அறிவு (ARIVU)** — உங்கள் AI அரசு நலத்திட்ட வழிகாட்டி.\n\n` +
          `நான் உங்களுக்கு உதவக்கூடியவை:\n` +
          categoryLineTa +
          `• **தகுதி சரிபார்த்தல்**: "என் தகுதியை சரிபார்" அல்லது "எனக்கான திட்டங்கள் காட்டு"\n` +
          `• **சான்றிதழ் வழிகாட்டல்**: நிலப்பட்டா, வருமானச் சான்றிதழ், மாணவர் ஆவணங்கள் தேவை குறித்த விவரங்கள்\n` +
          `• **குரல் கட்டளைகள்**: மைக்ரோஃபோன் அழுத்தி தமிழிலோ ஆங்கிலத்திலோ பேசலாம்.\n\n` +
          `இன்று நான் உங்களுக்கு எவ்வாறு உதவ வேண்டும்?`;
        response.audioReply =
          `${citizenGreetingTa} நான் அறிவு, உங்கள் அரசு நலத்திட்ட AI வழிகாட்டி. இன்று நான் உங்களுக்கு எவ்வாறு உதவ வேண்டும்?`;
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'சான்றிதழ் சரிபார்ப்பு'];
      } else {
        response.reply =
          `${citizenGreetingEn} I am **ARIVU (அறிவு)** — your AI Citizen Welfare Assistant on SevaSetu.\n\n` +
          `Here is what I can do for you:\n` +
          categoryLineEn +
          `• **Check Eligibility**: Say *"Suggest my eligible schemes"* or *"What schemes can I get?"*\n` +
          `• **Certificate Requirements**: Ask what documents or certificates you need for your category\n` +
          `• **Direct Voice Apply**: Say *"Apply 1"* or *"Scheme 1"* for instant submission.\n` +
          `• **Track Applications**: Say *"My applications"* to check review status.\n\n` +
          `How can I help you today?`;
        response.audioReply =
          `${citizenGreetingEn} I am ARIVU, your Citizen Welfare AI Assistant. How can I assist you today?`;
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'Certificate Verification'];
      }
      return res.json(response);
    }

    // 9. Official Helplines & Contact Information
    const isHelplineQuery =
      q.includes('helpline') ||
      q.includes('toll free') ||
      q.includes('customer care') ||
      q.includes('contact number') ||
      q.includes('phone number') ||
      q.includes('support email') ||
      q.includes('helpdesk') ||
      q.includes('contact us') ||
      q.includes('ஹெல்ப்லைன்') ||
      q.includes('தொலைபேசி எண்') ||
      q.includes('உதவி எண்') ||
      q.includes('தொடர்பு கொள்ள') ||
      q.includes('வாடிக்கையாளர் சேவை');

    if (isHelplineQuery) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          '📞 **அதிகாரப்பூர்வ அரசு மற்றும் சேவாசேது உதவி எண்கள் (Helplines)**:\n\n' +
          '• **மத்திய அரசு குடிமக்கள் உதவி மையம் (Toll-Free)**: `1800-11-0001` (24x7 இலவச அழைப்பு)\n' +
          '• **தமிழ்நாடு முதலமைச்சர் தனிப்பிரிவு உதவி எண்**: `1100`\n' +
          '• **TNeGA மின்னாளுமை உதவி மையம்**: `1800-425-1333`\n' +
          '• **நேரடி பணப்பரிமாற்றம் (DBT) உதவி மையம்**: `011-23343802`\n' +
          '• **சேவாசேது தொழில்நுட்ப மின்னஞ்சல்**: `support@sevasetu.gov.in`\n\n' +
          'நீங்கள் இங்கேயே என்னிடம் குரல் வழியே பேசி எந்தவொரு திட்ட விவரங்களையும் உடனடியாக அறிந்து கொள்ளலாம்!';
        response.audioReply =
          'மத்திய அரசு உதவி எண் 1800-11-0001 மற்றும் தமிழ்நாடு உதவி எண் 1100 ஆகும். சேவாசேது ஆதரவு மின்னஞ்சல் support at sevasetu.gov.in.';
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'விண்ணப்ப நிலை'];
      } else {
        response.reply =
          '📞 **Official Government Helplines & SevaSetu Support**:\n\n' +
          '• **National Citizen Welfare Helpline (Toll-Free)**: `1800-11-0001` (24x7 Accessible)\n' +
          '• **Tamil Nadu CM Special Cell Helpline**: `1100`\n' +
          '• **TNeGA e-Governance Support**: `1800-425-1333`\n' +
          '• **Direct Benefit Transfer (DBT) Mission**: `011-23343802`\n' +
          '• **SevaSetu Technical Helpdesk**: `support@sevasetu.gov.in`\n\n' +
          'You can also talk to me directly here using voice or text for instant scheme guidance!';
        response.audioReply =
          'National citizen helpline is 1800-11-0001, and Tamil Nadu helpline is 1100. SevaSetu technical support is support at sevasetu.gov.in.';
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'Check Application Status'];
      }
      return res.json(response);
    }

    // 10. Portal Charges & Fees ("Is it free?")
    const isFeeQuery =
      q.includes('is it free') ||
      q.includes('is this free') ||
      q.includes('any charge') ||
      q.includes('any fee') ||
      q.includes('application fee') ||
      q.includes('cost') ||
      q.includes('money required') ||
      q.includes('do i have to pay') ||
      q.includes('charges') ||
      q.includes('இலவசமா') ||
      q.includes('கட்டணம் உண்டா') ||
      q.includes('பணம் செலுத்த வேண்டுமா') ||
      q.includes('கட்டணம் என்ன');

    if (isFeeQuery) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          '🆓 **100% இலவச அரசு மின்னாளுமை சேவை!**\n\n' +
          '• **கட்டணம் இல்லை**: சேவாசேது தளம் மூலம் அரசு நலத்திட்டங்களுக்கு விண்ணப்பிப்பது **முற்றிலும் இலவசம்**.\n' +
          '• **இடைத்தரகர்கள் இல்லை**: எந்த ஒரு அதிகாரியிடமோ இடைத்தரகரிடமோ கட்டணம் செலுத்தத் தேவையில்லை.\n' +
          '• **நேரடி வங்கி பரிமாற்றம் (DBT)**: அனைத்து உதவித்தொகைகளும் நேரடியாக உங்கள் ஆதார் இணைக்கப்பட்ட வங்கிக் கணக்கில் எந்த பிடித்தமும் இன்றி வரவு வைக்கப்படும்.';
        response.audioReply =
          'சேவாசேது மூலம் விண்ணப்பிப்பது முற்றிலும் இலவசம். எந்த ஒரு கட்டணமும் செலுத்தத் தேவையில்லை.';
        response.suggestions = ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'விண்ணப்ப முறை'];
      } else {
        response.reply =
          '🆓 **100% Free Public e-Governance Service!**\n\n' +
          '• **Zero Application Fee**: Applying for government welfare schemes on SevaSetu is **completely free of charge**.\n' +
          '• **No Middlemen**: Never pay any agent, broker, or third party. SevaSetu connects you directly to government authorities.\n' +
          '• **Direct Benefit Transfer (DBT)**: All approved financial aid and scholarships are credited directly to your bank account without any deductions.';
        response.audioReply =
          'SevaSetu and all scheme applications are completely free of cost. There are no fees or middlemen.';
        response.suggestions = ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'How to Apply'];
      }
      return res.json(response);
    }

    // 11. Direct Benefit Transfer (DBT) Explanation
    const isDbtQuery =
      q.includes('what is dbt') ||
      q.includes('direct benefit transfer') ||
      q.includes('how do i get the money') ||
      q.includes('how money is sent') ||
      q.includes('payment method') ||
      q.includes('டிபிடி என்றால் என்ன') ||
      q.includes('நேரடி பண பரிமாற்றம்') ||
      q.includes('பணம் எப்படி வரும்');

    if (isDbtQuery) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          '💳 **நேரடி பண பரிமாற்றம் (Direct Benefit Transfer - DBT) விளக்கம்**:\n\n' +
          '• **நேரடி வங்கி கணக்கு வரவு**: அரசு மானியங்கள், உதவித்தொகைகள் மற்றும் விவசாய நிதி ஆகியவை அரசின் கருவூலத்திலிருந்து நேரடியாக உங்கள் ஆதார் இணைக்கப்பட்ட வங்கி கணக்கிற்கு அனுப்பப்படுகிறது.\n' +
          '• **இடைத்தரகர்கள் இல்லாத பாதுகாப்பு**: ரொக்க பண பரிமாற்றமோ, கமிஷன் பிடித்தமோ இன்றி 100% வெளிப்படைத்தன்மையுடன் நிதி வந்து சேர்கிறது.\n' +
          '• **தேவை**: உங்கள் வங்கி கணக்கு ஆதாருடன் இணைக்கப்பட்டிருக்க வேண்டும் (Aadhaar Seeding).';
        response.audioReply =
          'டிபிடி என்பது அரசு உதவித்தொகைகளை நேரடியாக உங்கள் ஆதார் இணைக்கப்பட்ட வங்கிக் கணக்கில் வரவு வைக்கும் பாதுகாப்பான முறையாகும்.';
        response.suggestions = ['என் தகுதியை சரிபார்', 'விவசாய திட்டங்கள்', 'கல்வி திட்டங்கள்', 'சுயவிவரம் போ'];
      } else {
        response.reply =
          '💳 **Direct Benefit Transfer (DBT) Explained**:\n\n' +
          '• **Direct to Bank Account**: Monetary welfare, scholarships, and farming subsidies are remitted directly from the Treasury to your Aadhaar-seeded bank account via PFMS.\n' +
          '• **Zero Leakage**: No cash handoffs, administrative delays, or middleman deductions.\n' +
          '• **Requirement**: Your savings bank account must be active and mapped to your 12-digit Aadhaar number for seamless DBT credit.';
        response.audioReply =
          'Direct Benefit Transfer sends monetary subsidies straight into your Aadhaar seeded bank account with zero middleman deductions.';
        response.suggestions = ['Suggest my eligible schemes', 'Agriculture Schemes', 'Education Schemes', 'Go to Profile'];
      }
      return res.json(response);
    }

    // 12. Application Processing Time & Timeline
    const isProcessingTimeQuery =
      (q.includes('how long') || q.includes('how many days') || q.includes('processing time') || q.includes('approval time') || q.includes('timeline') || q.includes('when will i get')) &&
      (q.includes('process') || q.includes('approv') || q.includes('take') || q.includes('money') || q.includes('fund') || q.includes('எத்தனை நாட்கள்') || q.includes('கால அவகாசம்') || q.includes('எப்போது'));

    if (isProcessingTimeQuery) {
      response.matchedSchemes = [];
      if (isTamil) {
        response.reply =
          '⏱️ **விண்ணப்பம் பரிசீலனை மற்றும் ஒப்புதல் கால அவகாசம்**:\n\n' +
          '1. **தானியங்கி ஆவண சரிபார்ப்பு**: உடனடி முதல் 24 மணி நேரத்திற்குள் (ஆதார் மற்றும் 1 வருட செல்லுபடியாகும் வருமானச் சான்றிதழ் சரிபார்ப்பு).\n' +
          '2. **துறைசார் அதிகாரிகள் மறுஆய்வு**: 3 முதல் 7 வேலை நாட்கள் (வட்டாட்சியர் / நலத்துறை அலுவலர் களஆய்வு).\n' +
          '3. **இறுதி ஒப்புதல் & பிளாக்செயின் பதிவு**: ஒப்புதல் பெறப்பட்டதும் 7 நாட்களுக்குள் மாற்றமுடியாத கிரிப்டோகிராஃபிக் பதிவு செய்யப்படுகிறது.\n' +
          '4. **நிதி விடுவிப்பு (DBT)**: திட்டத்தின் அட்டவணைப்படி உங்கள் வங்கிக் கணக்கில் தொகை வரவு வைக்கப்படும்.';
        response.audioReply =
          'தானியங்கி சரிபார்ப்பு 24 மணி நேரத்திலும், துறைசார் அதிகாரிகளின் மறுஆய்வு 3 முதல் 7 நாட்களிலும் நிறைவு பெறும்.';
        response.suggestions = ['என் விண்ணப்ப நிலை', 'என் தகுதியை சரிபார்', 'திட்டங்கள் பட்டியல்'];
      } else {
        response.reply =
          '⏱️ **Application Processing Timeline & Stages**:\n\n' +
          '1. **Automated Algorithmic Verification**: Instant to 24 hours (checks Aadhaar, 1-year income certificate validity, age, and criteria).\n' +
          '2. **Competent Department Review**: 3 to 7 working days (under review by the designated welfare officer/tehsildar).\n' +
          '3. **Final Approval & Blockchain Notarization**: Approved applications are permanently notarized with tamper-proof cryptographic proofs.\n' +
          '4. **DBT Fund Credit**: Direct Benefit Transfer releases funds into your Aadhaar-seeded bank account per the scheme schedule.';
        response.audioReply =
          'Automated verification completes within 24 hours, followed by 3 to 7 working days for department review.';
        response.suggestions = ['Check Application Status', 'Suggest my eligible schemes', 'View Schemes'];
      }
      return res.json(response);
    }

    // =============================================================
    // INTENT -1: ROLE-BASED WORK, FEATURES & AUTHORIZATION GOVERNOR
    // Distinguishes Citizen capabilities vs Administrative privileges
    // =============================================================
    // =============================================================
    // INTENT -1: ROLE-BASED WORK, FEATURES & AUTHORIZATION GOVERNOR
    // Distinguishes Citizen capabilities vs Administrative privileges
    // Admins NEVER receive personal scheme cards/recommendations!
    // =============================================================
    const isEligibleCitizensDirQuery =
      q.includes('eligible user') ||
      q.includes('eligible users') ||
      q.includes('eligible citizen') ||
      q.includes('eligible citizens') ||
      q.includes('eligible list') ||
      q.includes('user list') ||
      q.includes('users list') ||
      q.includes('citizen list') ||
      q.includes('citizens list') ||
      q.includes('all citizen') ||
      q.includes('all user') ||
      q.includes('தகுதியான குடிமக்கள்') ||
      q.includes('தகுதியான பயனர்கள்') ||
      q.includes('குடிமக்கள் பட்டியல்') ||
      q.includes('பயனர்கள் பட்டியல்') ||
      q.includes('தகுதி பட்டியல்');

    const isAdminCommand =
      userRole === 'admin' ||
      isEligibleCitizensDirQuery ||
      q.includes('tamper') ||
      q.includes('blockchain audit') ||
      q.includes('ledger audit') ||
      q.includes('add scheme') ||
      q.includes('new scheme') ||
      q.includes('create scheme') ||
      q.includes('approve application') ||
      q.includes('reject application') ||
      q.includes('verify citizen') ||
      q.includes('all verified user') ||
      q.includes('all verified citizen') ||
      q.includes('expired certificate') ||
      q.includes('send reminder sms') ||
      q.includes('administrative statistics') ||
      q.includes('admin stats') ||
      q.includes('admin dashboard') ||
      q.includes('சேதமறிதல்') ||
      q.includes('பிளாக்செயின் தணிக்கை') ||
      q.includes('புதிய திட்டம் சேர்') ||
      q.includes('திட்டம் உருவாக்கு') ||
      q.includes('விண்ணப்ப ஒப்புதல்') ||
      q.includes('சரிபார்க்கப்பட்ட பயனர்கள் பட்டியல்') ||
      q.includes('காலாவதியான சான்றிதழ்கள் பட்டியல்') ||
      q.includes('நினைவூட்டல் செய்தி அனுப்பு');

    // If logged-in user is an ADMIN asking for personal scheme recommendations:
    const isAdminAskingPersonalSchemes =
      userRole === 'admin' &&
      !isEligibleCitizensDirQuery &&
      (q.includes('suggest my') ||
        q.includes('my eligible') ||
        q.includes('schemes for me') ||
        q.includes('what can i apply') ||
        q.includes('am i eligible') ||
        q.includes('can i get') ||
        q.includes('எனக்கு தகுதியான') ||
        q.includes('என் தகுதி'));

    if (isAdminAskingPersonalSchemes) {
      response.matchedSchemes = [];
      response.action = { type: 'NAVIGATE', payload: { path: '/admin?tab=overview&section=eligible-citizens' } };
      response.suggestions = isTamil
        ? ['தகுதியான குடிமக்கள் பட்டியல்', 'விண்ணப்பங்கள் பரிசீலனை', 'புதிய திட்டம் சேர்', 'பிளாக்செயின் தணிக்கை']
        : ['Eligible Citizens List', 'Review Applications', 'Add New Scheme', 'Blockchain Tamper Audit'];

      if (isTamil) {
        response.reply =
          '🛡️ **தலைமை நிர்வாகி கணக்கு அறிவிப்பு**:\n\n' +
          'தனிநபர் நலத்திட்டப் பரிந்துரைகள் மற்றும் விண்ணப்பங்கள் குடிமக்களுக்கானது, நிர்வாகிகளுக்கானது அல்ல. அரசு தலைமை நிர்வாகியாக நீங்கள் நலத்திட்டங்களை நிர்வகிக்கவும், குடிமக்களின் விண்ணப்பங்களை பரிசீலிக்கவும், தகுதியான குடிமக்கள் பட்டியலை பார்வையிடவும் முடியும்.\n\n' +
          '• **தகுதியான குடிமக்கள் பட்டியல்**: அனைத்து பயனர்கள் மற்றும் அவர்களுக்குரிய திட்டங்களை பார்வையிட.\n' +
          '• **விண்ணப்பங்கள் பரிசீலனை**: நிலுவை விண்ணப்பங்களை சரிபார்த்து ஏற்க.\n' +
          '• **புதிய திட்டம் சேர்**: புதிய அரசு நலத்திட்டத்தை உருவாக்க.';
        response.audioReply =
          'நீங்கள் தலைமை நிர்வாகியாக உள்ளீர்கள். தனிநபர் திட்ட பரிந்துரைகள் நிர்வாகிகளுக்கு பொருந்தாது. தகுதியான குடிமக்கள் பட்டியல் அல்லது திட்டங்கள் மேலாண்மையை அணுகலாம்.';
      } else {
        response.reply =
          '🛡️ **Chief Administrator Account Notice**:\n\n' +
          'Personal scheme recommendations and benefit applications are designed for citizens, not administrators. As Chief Administrator, you manage government welfare schemes, inspect citizen eligibility, and approve applications.\n\n' +
          '• **Eligible Citizens Directory**: View all registered citizens and their real-time eligible schemes count.\n' +
          '• **Application Workflow**: Review and approve/reject citizen submissions.\n' +
          '• **Schemes Management**: Register and configure new government welfare schemes.';
        response.audioReply =
          'You are logged in as Chief Administrator. Personal scheme suggestions are for citizens. Say "Eligible Citizens List" to view registered citizens and their matching schemes.';
      }
      return res.json(response);
    }

    if (isAdminCommand) {
      if (userRole === 'admin') {
        // User IS authorized Administrator -> route them directly to the requested admin console feature
        response.matchedSchemes = []; // STRICT INVARIANT: Never suggest schemes for admin
        let targetPath = '/admin';
        let adminSpoken = '';
        let adminText = '';

        const isStatsOrBreakdownQuery =
          q.includes('statistic') ||
          q.includes('summary') ||
          q.includes('overview') ||
          q.includes('breakdown') ||
          q.includes('how many') ||
          q.includes('count') ||
          q.includes('புள்ளிவிவரம்') ||
          q.includes('சுருக்கம்') ||
          q.includes('எத்தனை');

        if (isStatsOrBreakdownQuery || isEligibleCitizensDirQuery) {
          targetPath = '/admin?tab=overview&section=eligible-citizens';
          let citizenCount = 120;
          let farmerCount = 45;
          let studentCount = 38;
          let artisanCount = 22;
          let otherCount = 15;
          let appCount = 64;
          let pendingAppCount = 8;
          let schemeCount = 28;

          if (mongoose.connection && mongoose.connection.readyState === 1) {
            try {
              citizenCount = await User.countDocuments({ role: { $ne: 'admin' } });
              farmerCount = await User.countDocuments({ role: { $ne: 'admin' }, $or: [{ occupation: /farmer/i }, { category: /farmer/i }] });
              studentCount = await User.countDocuments({ role: { $ne: 'admin' }, $or: [{ occupation: /student/i }, { category: /student/i }] });
              artisanCount = await User.countDocuments({ role: { $ne: 'admin' }, $or: [{ occupation: /weaver|artisan/i }, { category: /weaver|artisan/i }] });
              otherCount = Math.max(0, citizenCount - farmerCount - studentCount - artisanCount);
              appCount = await Application.countDocuments();
              pendingAppCount = await Application.countDocuments({ status: { $in: ['submitted', 'pending', 'under_review', 'Submitted'] } });
              schemeCount = await Scheme.countDocuments();
            } catch (dbErr) {
              // keep defaults
            }
          }

          adminText = isTamil
            ? `📊 **சேவாசேது நிர்வாக புள்ளிவிவரங்கள் & குடிமக்கள் வகைப்பாடு**:\n\n` +
              `• **மொத்த குடிமக்கள்**: ${citizenCount} பதிவு செய்துள்ள பயனர்கள்\n` +
              `  - 🌾 உழவர்கள் / விவசாயிகள்: **${farmerCount}**\n` +
              `  - 🎓 கல்லூரி மாணவர்கள்: **${studentCount}**\n` +
              `  - 🧵 கைவினைஞர் / நெசவாளர்கள்: **${artisanCount}**\n` +
              `  - 👥 இதர குடிமக்கள்: **${otherCount}**\n` +
              `• **நலத்திட்டங்கள்**: ${schemeCount} நேரலை அரசு திட்டங்கள்\n` +
              `• **விண்ணப்பங்கள்**: ${appCount} மொத்த விண்ணப்பங்கள் (${pendingAppCount} பரிசீலனை நிலுவை)\n\n` +
              `தலைமை நிர்வாக கண்ணோட்டம் மற்றும் தகுதியான குடிமக்கள் பட்டியல் திறக்கப்படுகிறது.`
            : `📊 **SevaSetu Administrative Statistics & Citizen Category Breakdown**:\n\n` +
              `• **Registered Citizens**: ${citizenCount} total verified accounts\n` +
              `  - 🌾 Farmers: **${farmerCount}**\n` +
              `  - 🎓 Students: **${studentCount}**\n` +
              `  - 🧵 Artisans & Weavers: **${artisanCount}**\n` +
              `  - 👥 Other Citizens: **${otherCount}**\n` +
              `• **Active Schemes**: ${schemeCount} central and state welfare programs\n` +
              `• **Citizen Applications**: ${appCount} total (${pendingAppCount} pending sanction)\n\n` +
              `Opening Chief Administrator Overview and Category Directory.`;
          adminSpoken = isTamil
            ? `மொத்தம் ${citizenCount} குடிமக்கள் பதிவு செய்துள்ளனர். இதில் ${farmerCount} விவசாயிகள், ${studentCount} மாணவர்கள், மற்றும் ${artisanCount} நெசவாளர்கள் உள்ளனர். ${pendingAppCount} விண்ணப்பங்கள் பரிசீலனையில் உள்ளன.`
            : `There are ${citizenCount} registered citizens, including ${farmerCount} farmers, ${studentCount} students, and ${artisanCount} weavers. ${pendingAppCount} applications are pending sanction.`;
        } else if (q.includes('tamper') || q.includes('blockchain') || q.includes('சேதம்') || q.includes('தணிக்கை')) {
          targetPath = '/admin?tab=tamper';
          adminText = isTamil
            ? '🛡️ **தலைமை நிர்வாகி பிளாக்செயின் தணிக்கை மையம்**:\n\nகிரிப்டோகிராஃபிக் ஹாஷ் சரிபார்ப்பு மற்றும் ஸ்மார்ட் ஒப்பந்த சேதமறிதல் பக்கம் திறக்கப்படுகிறது. அனைத்து விண்ணப்ப தரவுகளின் SHA-256 ஒருமைப்பாடு சரிபார்க்கப்படுகிறது.'
            : '🛡️ **Chief Administrator Cryptographic Audit Console**:\n\nOpening Blockchain Tamper Detection and smart contract cryptographic audit console. Verifying SHA-256 application integrity ledgers.';
          adminSpoken = isTamil
            ? 'பிளாக்செயின் தணிக்கை மற்றும் சேதமறிதல் மையம் திறக்கப்படுகிறது.'
            : 'Opening Blockchain Tamper Detection and cryptographic audit console.';
        } else if (q.includes('add scheme') || q.includes('new scheme') || q.includes('create scheme') || q.includes('புதிய திட்டம்')) {
          targetPath = '/admin?tab=schemes';
          adminText = isTamil
            ? '📜 **அரசு நலத்திட்ட மேலாண்மை மையம்**:\n\nநலத்திட்டங்களை நிர்வகிக்கவும் புதிய திட்டங்களை பதிவு செய்யவும் திட்டங்கள் பிரிவு திறக்கப்படுகிறது.'
            : '📜 **Welfare Schemes Administration Console**:\n\nNavigating to welfare schemes catalog and scheme registration manager.';
          adminSpoken = isTamil
            ? 'அரசு நலத்திட்ட மேலாண்மை பக்கம் திறக்கப்படுகிறது.'
            : 'Opening government welfare schemes administration console.';
        } else if (q.includes('application') || q.includes('விண்ணப்ப')) {
          targetPath = '/admin?tab=applications';
          let pendingAppCount = 8;
          if (mongoose.connection && mongoose.connection.readyState === 1) {
            try {
              pendingAppCount = await Application.countDocuments({ status: { $in: ['submitted', 'pending', 'under_review', 'Submitted'] } });
            } catch (e) {}
          }
          adminText = isTamil
            ? `📋 **விண்ணப்பங்கள் பரிசீலனை & ஒப்புதல் மையம்**:\n\nகுடிமக்களின் நலத்திட்ட விண்ணப்பங்களை பரிசீலித்து ஒப்புதல் அளிக்கும் பக்கம் திறக்கப்படுகிறது. தற்போது ${pendingAppCount} விண்ணப்பங்கள் அதிகாரிகளின் ஒப்புதலுக்காக காத்திருக்கின்றன.`
            : `📋 **Application Processing & Approval Workflow**:\n\nOpening the application review, automated department verification, and sanction console. Currently ${pendingAppCount} applications are awaiting review.`;
          adminSpoken = isTamil
            ? `விண்ணப்பங்கள் பரிசீலனை மற்றும் ஒப்புதல் பணிச்சூழல் திறக்கப்படுகிறது. ${pendingAppCount} விண்ணப்பங்கள் நிலுவையில் உள்ளன.`
            : `Opening application review and approval workflow. ${pendingAppCount} applications currently awaiting sanction.`;
        } else if (q.includes('certificate') || q.includes('சான்றிதழ்') || q.includes('patta') || q.includes('பட்டா') || q.includes('reminder') || q.includes('நினைவூட்டல்')) {
          targetPath = '/admin?tab=certificates';
          adminText = isTamil
            ? '📄 **வருவாய்த்துறை சான்றிதழ் தணிக்கை & அங்கீகார மையம்**:\n\nகுடிமக்கள் சமர்ப்பித்த நிலப்பட்டா, வருமானச் சான்றிதழ், மாணவர் அடையாள அட்டை, மதிப்பெண் சான்றிதழ் மற்றும் மாற்றுத்திறனாளி UDID ஆவணங்களை அரசு தரவுத்தளத்துடன் ஒப்பிட்டு அங்கீகரிக்கும் மையம் திறக்கப்படுகிறது.'
            : '📄 **Revenue Certificate Authentication & Audit Console**:\n\nOpening the Revenue Certificate Verification Hub. Administrators can authenticate submitted Land Pattas, Income Certificates (1-yr validity), College IDs, Marksheets, and UDID records against official state registries.';
          adminSpoken = isTamil
            ? 'சான்றிதழ்கள் அங்கீகாரம் மற்றும் தணிக்கை மையம் திறக்கப்படுகிறது.'
            : 'Opening revenue certificate authentication and audit console.';
        } else {
          targetPath = '/admin?tab=overview&section=eligible-citizens';
          const citizenCount = await User.countDocuments({ role: { $ne: 'admin' } });
          adminText = isTamil
            ? `👥 **தகுதியான குடிமக்கள் மற்றும் திட்டங்கள் பட்டியல்**:\n\nஅனைத்து ${citizenCount} பயனர்கள் மற்றும் அவர்களுக்கு பொருந்தும் நலத்திட்டங்களின் நேரடி பட்டியல் திறக்கப்படுகிறது.`
            : `👥 **Eligible Citizens & Schemes Directory**:\n\nOpening Chief Administrator overview and eligible citizens matching directory for all ${citizenCount} citizens.`;
          adminSpoken = isTamil
            ? 'தகுதியான குடிமக்கள் பட்டியல் திறக்கப்படுகிறது.'
            : 'Opening eligible citizens directory.';
        }

        response.reply = adminText;
        response.audioReply = adminSpoken;
        response.action = { type: 'NAVIGATE', payload: { path: targetPath } };
        response.suggestions = isTamil
          ? ['தகுதியான குடிமக்கள் பட்டியல்', 'புதிய திட்டம் சேர்', 'விண்ணப்பங்கள் பரிசீலனை', 'பிளாக்செயின் தணிக்கை']
          : ['Eligible Citizens List', 'Review Applications', 'Add New Scheme', 'Blockchain Tamper Audit'];
        return res.json(response);
      } else {
        // User is a Regular Citizen -> ENFORCE STRICT AUTHORIZATION BOUNDARY
        response.matchedSchemes = [];
        if (isTamil) {
          response.reply =
            '🔒 **நிர்வாக அங்கீகாரம் தேவை (Administrative Authorization Required)**:\n\n' +
            'நீங்கள் கோரிய செயல்பாடு (தகுதியான குடிமக்கள் பட்டியல், திட்டங்கள் சேர்த்தல், விண்ணப்பங்களை ஏற்பது, பிளாக்செயின் தணிக்கை) **அரசு தலைமை நிர்வாகிகளுக்கு (Chief Administrators) மட்டுமே அனுமதிக்கப்பட்டது**.\n\n' +
            '✅ **ஒரு குடிமகனாக நீங்கள் செய்யக்கூடிய அங்கீகரிக்கப்பட்ட சேவைகள்**:\n' +
            '1. 🎯 **தகுதி சரிபார்த்தல்**: உங்கள் சுயவிவரத்தின் அடிப்படையில் தகுதியான திட்டங்களை உடனே அறியலாம் ("என் தகுதியை சரிபார்").\n' +
            '2. 🎙️ **குரல் வழி விண்ணப்பம்**: எந்த ஆவணமும் பதிவேற்றாமல் தகுதியான திட்டங்களுக்கு நேரடியாக விண்ணப்பிக்கலாம்.\n' +
            '3. 📊 **விண்ணப்ப நிலை கண்காணிப்பு**: உங்கள் விண்ணப்பத்தின் தற்போதைய நிலையை அறியலாம் ("என் விண்ணப்ப நிலை").\n' +
            '4. 📄 **சான்றிதழ் சரிபார்ப்பு**: உங்கள் வருவாய்த்துறை சான்றிதழ்களின் செல்லுபடியாகும் காலத்தை கண்காணிக்கலாம்.\n\n' +
            'உங்களுக்கு எந்த சேவையில் உதவி தேவை?';
          response.audioReply =
            'இந்த செயல்பாடு அரசு நிர்வாகிகளுக்கு மட்டுமே அனுமதிக்கப்பட்டது. ஒரு குடிமகனாக நீங்கள் உங்களுக்குரிய தகுதியான திட்டங்களை அறியலாம், விண்ணப்பிக்கலாம் அல்லது விண்ணப்ப நிலையை கண்காணிக்கலாம்.';
          response.suggestions = ['என் தகுதியை சரிபார்', 'என் விண்ணப்ப நிலை', 'விவசாய திட்டங்கள்', 'கல்வி திட்டங்கள்'];
        } else {
          response.reply =
            '🔒 **Administrative Authorization Required**:\n\n' +
            'The requested command (inspecting citizen registries, managing welfare schemes, approving applications, or auditing cryptographic ledgers) **requires Chief Administrator credentials**.\n\n' +
            '✅ **Your Authorized Citizen Capabilities**:\n' +
            '1. 🎯 **Personalized Eligibility Evaluation**: Discover welfare schemes tailored to your demographics by asking *"Suggest my eligible schemes"*.\n' +
            '2. 🎙️ **Zero-Paperwork Voice Application**: Register directly for eligible schemes with instant auto-verification.\n' +
            '3. 📊 **Application Tracking**: Check live department review and blockchain verification status by asking *"My applications"*.\n' +
            '4. 📄 **Certificate Health Check**: Verify that your income and community certificates are current and within their 1-year validity.\n\n' +
            'How can I assist you with your citizen welfare services today?';
          response.audioReply =
            'This action is restricted to government administrators. As a citizen, you can check your scheme eligibility, apply with voice, or track your submitted applications.';
          response.suggestions = ['Suggest my eligible schemes', 'Check Application Status', 'Agriculture Schemes', 'Education Schemes'];
        }
        return res.json(response);
      }
    }

    // =============================================================
    // INTENT 0: INELIGIBILITY & REJECTION DIAGNOSTICS
    // Examples: "why i am not eligible for few schemes", "why am i not eligible",
    // "why not eligible", "why was my application rejected", "reasons for ineligibility",
    // "நான் ஏன் சில திட்டங்களுக்கு தகுதியற்றவன்", "எனக்கு ஏன் கிடைக்கவில்லை", "தகுதியில்லை ஏன்"
    // =============================================================
    const isReapplicationQuery =
      (q.includes('reapply') || q.includes('appeal') || q.includes('what to do') || q.includes('what should i do') || q.includes('மீண்டும் விண்ணப்பிக்க') || q.includes('மறு விண்ணப்பம்')) &&
      (q.includes('reject') || q.includes('நிராகரி'));

    const isIneligibilityQuery =
      !isReapplicationQuery &&
      (q.includes('not eligible') ||
        q.includes('ineligible') ||
        q.includes('why not') ||
        q.includes('why i am not') ||
        q.includes('why am i not') ||
        q.includes('disqualif') ||
        (q.includes('reject') && !q.includes('can i') && !q.includes('what should') && !q.includes('how to')) ||
        q.includes('locked') ||
        q.includes('தகுதியில்லை') ||
        q.includes('தகுதியற்ற') ||
        (q.includes('நிராகரிக்க') && !q.includes('மீண்டும்')) ||
        q.includes('கிடைக்காது') ||
        (q.includes('why') && q.includes('eligible') && (q.includes('not') || q.includes('few') || q.includes('some') || q.includes('locked'))));

    if (isIneligibilityQuery) {
      const ineligibles = diagnoseIneligibility(userProfile, q);

      if (isTamil) {
        let reasonsList = ineligibles
          .slice(0, 4)
          .map((item, i) => {
            return `### ${i + 1}. ${item.nameTa}\n• **காரணம்**: ${item.reasonTa}\n• **தீர்வு**: ${item.fixTa}`;
          })
          .join('\n\n');

        response.reply =
          `⚠️ **நீங்கள் சில திட்டங்களுக்கு தகுதி பெறாமல் இருப்பதற்கான காரணங்கள் (Exclusion Criteria)**:\n\n` +
          `அரசு நலத்திட்டங்கள் குறிப்பிட்ட சமூகப் பொருளாதார விதிகளின் அடிப்படையில் வரையறுக்கப்பட்டுள்ளன. உங்கள் சுயவிவரத்தின்படி பின்வரும் காரணங்களால் சில திட்டங்கள் உங்களுக்குப் பூட்டப்பட்டுள்ளன:\n\n` +
          `${reasonsList}\n\n` +
          `💡 **தீர்வு**: உங்கள் சுயவிவரத்தில் (Profile) வருமானம், நில அளவு அல்லது புதிய சான்றிதழ்களைப் புதுப்பிப்பதன் மூலம் கூடுதல் திட்டங்களைத் திறக்கலாம். எங்கள் **AI What-If Simulator** பக்கத்தில் உங்கள் தகுதியை சோதிக்கலாம்!`;

        response.audioReply =
          `சில அரசு திட்டங்கள் பாலினம், விவசாய நில உரிமை, மற்றும் வருமான வரம்புகளுக்கு உட்பட்டவை. இதற்கான காரணங்களை திரையில் தெளிவாக காண்கிறீர்கள்.`;
      } else {
        let reasonsList = ineligibles
          .slice(0, 4)
          .map((item, i) => {
            return `### ${i + 1}. ${item.nameEn}\n• **Ineligibility Factor**: ${item.reasonEn}\n• **Alternative / Fix**: ${item.fixEn}`;
          })
          .join('\n\n');

        response.reply =
          `⚠️ **Why You Are Not Eligible For Certain Schemes (Exclusion Factors)**:\n\n` +
          `Government welfare schemes enforce strict statutory eligibility criteria. Based on your current citizen profile demographics, here is the exact breakdown of why certain schemes remain locked:\n\n` +
          `${reasonsList}\n\n` +
          `💡 **How to Unlock More Schemes**:\n` +
          `1. **Update Profile**: If your income, occupation, or land details have changed, update them in your Profile.\n` +
          `2. **Certificate Validity**: Ensure your Income Certificate is within its 365-day validity period.\n` +
          `3. **What-If Simulator**: Visit our AI Recommender to simulate how changes in demographic variables affect your scheme match scores!`;

        response.audioReply =
          `Certain schemes are locked due to statutory criteria such as land ownership, gender restrictions, or income ceilings. The detailed reasons and alternatives are displayed below.`;
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/ai-recommender' } };
      response.suggestions = isTamil
        ? ['என் தகுதியான திட்டங்கள் காட்டு', 'சுயவிவரம் புதுப்பி', 'வருமான சான்றிதழ் சரிபார்', 'டாஷ்போர்டு போ']
        : ['Suggest my eligible schemes', 'Update Profile Details', 'Verify Income Certificate', 'Go to Dashboard'];
      return res.json(response);
    }

    // =============================================================
    // =============================================================
    // REGISTRATION & ACTION DESIRE EXTRACTION ENGINE
    // Captures all imperative, infinitive, polite, colloquial, and desire forms in Tamil, English, and Tanglish
    // Also extracts numbered selections like "apply 1", "scheme 1", "அப்ளை 1", "திட்டம் 1"
    // =============================================================
    const numberedSchemeIndex = extractNumberedSchemeIndex(q);
    const hasNumberedApply = numberedSchemeIndex !== null && numberedSchemeIndex >= 1 && numberedSchemeIndex <= EDUCATIONAL_SCHEMES_LIST.length;

    // Detect if user is asking to list / display educational schemes (and not commanding to apply for a specific number)
    const isEducationalQuery =
      !hasNumberedApply &&
      (
        q.includes('educational scheme') ||
        q.includes('educational schemes') ||
        q.includes('education scheme') ||
        q.includes('education schemes') ||
        q.includes('scholarship') ||
        q.includes('scholarships') ||
        q.includes('student scheme') ||
        q.includes('student schemes') ||
        q.includes('education') ||
        q.includes('student') ||
        q.includes('college') ||
        q.includes('school') ||
        q.includes('apprentice') ||
        q.includes('கல்வி திட்டம்') ||
        q.includes('கல்வி திட்டங்கள்') ||
        q.includes('கல்வித் திட்டம்') ||
        q.includes('கல்வித் திட்டங்கள்') ||
        q.includes('படிப்பு திட்டம்') ||
        q.includes('படிப்பு திட்டங்கள்') ||
        q.includes('மாணவர் திட்டம்') ||
        q.includes('மாணவர் திட்டங்கள்') ||
        q.includes('உதவித்தொகை') ||
        q.includes('கல்வி') ||
        q.includes('படிப்பு') ||
        q.includes('மாணவர்') ||
        q.includes('பள்ளி') ||
        q.includes('கல்லூரி') ||
        q.includes('kalvi thittam') ||
        q.includes('kalvi thittangal') ||
        q.includes('padippu thittam')
      );

    const isCertOrDocQuery =
      !hasNumberedApply &&
      (q.includes('certificate') ||
        q.includes('document') ||
        q.includes('proof') ||
        q.includes('patta') ||
        q.includes('marksheet') ||
        q.includes('college id') ||
        q.includes('udid') ||
        q.includes('disability certificate') ||
        q.includes('சான்றிதழ்') ||
        q.includes('ஆவணம்') ||
        q.includes('பட்டா') ||
        q.includes('மதிப்பெண்'));

    // =============================================================
    // INTENT 0.75: CITIZEN CATEGORY-CONDITIONAL CERTIFICATE & PROOF ADVISORY
    // Guides citizens on which certificates are strictly mandatory vs. exempted for their category
    // =============================================================
    if (isCertOrDocQuery && userRole !== 'admin') {
      response.matchedSchemes = [];
      response.action = { type: 'NAVIGATE', payload: { path: '/verification' } };

      const citizenOcc = (loggedInUser?.occupation || loggedInUser?.category || userProfile?.occupation || userProfile?.category || '').toLowerCase();
      const isFarmer = citizenOcc.includes('farmer') || citizenOcc.includes('agri') || citizenOcc.includes('விவசாயி') || citizenOcc.includes('உழவர்');
      const isStudent = citizenOcc.includes('student') || citizenOcc.includes('கல்வி') || citizenOcc.includes('மாணவர்');
      const isArtisan = citizenOcc.includes('weaver') || citizenOcc.includes('artisan') || citizenOcc.includes('நெசவாளர்') || citizenOcc.includes('கைவினை');

      if (isTamil) {
        let catSpecificTa = '';
        if (isFarmer) {
          catSpecificTa =
            '🌾 **விவசாயிகளுக்கான சான்றிதழ் விதிமுறைகள்**:\n' +
            '• **e-நிலப்பட்டா / சிட்டா (கட்டாயம்)**: அரசு நிலப் பதிவேட்டில் பதிவு செய்யப்பட்ட உங்களது விவசாய நிலப்பரப்பு.\n' +
            '• **வருமானச் சான்றிதழ்**: 1 வருட செல்லுபடி காலத்திற்குள் வழங்கப்பட்டது.\n' +
            '• 🚫 **மாணவர் ஆவணங்கள் தேவை இல்லை (Exempted)**: நீங்கள் கல்லூரி ஐடி அல்லது மதிப்பெண் சான்றிதழ் பதிவேற்றத் தேவையில்லை.\n\n';
        } else if (isStudent) {
          catSpecificTa =
            '🎓 **மாணவர்களுக்கான சான்றிதழ் விதிமுறைகள்**:\n' +
            '• **கல்லூரி மாணவர் அடையாள அட்டை (கட்டாயம்)**: கல்லூரியில் பயில்வதற்கான நேரடி சேர்க்கைச் சான்று.\n' +
            '• **உயர் கல்வி மதிப்பெண் பட்டியல் (கட்டாயம்)**: 60% அல்லது 70% தகுதி மதிப்பெண் சான்று.\n' +
            '• **வருமானச் சான்றிதழ்**: 1 வருட செல்லுபடி காலத்திற்குள் இருக்க வேண்டும்.\n' +
            '• 🚫 **நிலப்பட்டா தேவை இல்லை (Exempted)**: மாணவர்கள் நிலப்பட்டா சான்றிதழ் பதிவேற்றத் தேவையில்லை.\n\n';
        } else if (isArtisan) {
          catSpecificTa =
            '🧵 **நெசவாளர் / கைவினைஞர்களுக்கான சான்றிதழ் விதிமுறைகள்**:\n' +
            '• **கைவினைஞர் / நெசவாளர் அடையாளச் சான்று**: கைத்தறி அல்லது தொழில் வாரிய அட்டை.\n' +
            '• 🚫 **நிலப்பட்டா & மாணவர் ஆவணங்கள் தேவை இல்லை (NEVER demanded)**: விவசாய நிலப்பட்டா அல்லது கல்லூரி ஆவணங்கள் ஏதும் தேவையில்லை.\n\n';
        }

        response.reply =
          '📄 **பிரிவு வாரியான சான்றிதழ் வழிகாட்டி & ஆதார் அங்கீகாரம்**:\n\n' +
          catSpecificTa +
          '🔐 **ஆதார் மோசடி தடுப்பு பாதுகாப்பு (Anti-Forgery Protection)**:\n' +
          '• நீங்கள் உள்ளிடும் அரசு சான்றிதழ் எண், உங்களது சரிபார்க்கப்பட்ட **ஆதார் எண்ணுடன் 100% பொருந்த வேண்டும்**.\n' +
          '• பிறரின் சான்றிதழ் எண்களையோ போலி எண்களையோ பயன்படுத்தினால் கணினி தானாகவே நிராகரிக்கும் (mismatch warning).\n' +
          '• 1 வருடத்திற்கு முந்தைய வருமானச் சான்றிதழ்கள் காலாவதியானதாகக் கருதப்படும்.\n\n' +
          'சான்றிதழ்களை சரிபார்க்க அல்லது பதிவேற்ற **சரிபார்ப்புப் பக்கம்** (Verification) திறக்கப்படுகிறது.';

        response.audioReply =
          'உங்கள் பிரிவிற்கான சான்றிதழ் விதிகள் இதோ. விவசாயிகள் நிலப்பட்டாவும், மாணவர்கள் கல்லூரி ஐடியும் சரிபார்க்க வேண்டும். சான்றிதழ் சரிபார்ப்பு பக்கம் திறக்கப்படுகிறது.';
        response.suggestions = ['சான்றிதழ் சரிபார்க்க', 'என் தகுதியை சரிபார்', 'திட்டங்கள் பட்டியல்'];
      } else {
        let catSpecificEn = '';
        if (isFarmer) {
          catSpecificEn =
            '🌾 **Farmer Category Certificate Requirements**:\n' +
            '• **e-Land Patta / Chitta (Mandatory)**: Official state landholding registry record for PM-KISAN & agri grants.\n' +
            '• **Income Certificate**: Must be within the 1-year statutory validity ceiling.\n' +
            '• 🚫 **Exempted**: You are NOT required to provide College Student ID or Marksheet.\n\n';
        } else if (isStudent) {
          catSpecificEn =
            '🎓 **Student Category Certificate Requirements**:\n' +
            '• **College Student ID (Mandatory)**: Proof of active enrollment for higher education schemes.\n' +
            '• **Higher Education Marksheet (Mandatory)**: Required to substantiate the 60%+ / 70%+ academic merit cutoff.\n' +
            '• **Income Certificate**: Must be within 1-year validity for economic quota.\n' +
            '• 🚫 **Exempted**: You are NOT required to provide Land Patta records.\n\n';
        } else if (isArtisan) {
          catSpecificEn =
            '🧵 **Artisan / Weaver Category Certificate Requirements**:\n' +
            '• **Artisan / Weaver Board ID**: Proof of occupation for handloom subsidies and Mudra credit.\n' +
            '• 🚫 **Exempted**: Land Patta and College IDs are NEVER demanded for your category.\n\n';
        } else {
          catSpecificEn =
            '📄 **Citizen Certificate Requirements**:\n' +
            '• **Income Certificate**: Valid within 1 year from issue date.\n' +
            '• **Aadhaar Card**: Verified demographic identity.\n' +
            '• Relevant category proofs (Land Patta only if farmer, Student ID only if student).\n\n';
        }

        response.reply =
          '📄 **Category-Conditional Certificate Rules & Anti-Forgery Governance**:\n\n' +
          catSpecificEn +
          '🔐 **Aadhaar Anti-Forgery Protection**:\n' +
          '• Official registry records are strictly verified against your verified **Aadhaar number**.\n' +
          '• Using an arbitrary certificate number or another citizen\'s certificate is automatically blocked with an Aadhaar mismatch error.\n' +
          '• Income certificates older than 365 days are classified as EXPIRED.\n\n' +
          'Navigating to the **Certificate Verification** hub where you can authenticate or upload valid documents.';

        response.audioReply =
          'Here are the certificate rules for your category. Farmers need Land Patta while students need College ID. Navigating to Certificate Verification.';
        response.suggestions = ['Verify Certificates Now', 'Check My Eligibility', 'View Schemes'];
      }
      return res.json(response);
    }

    const hasRegisterVerb =
      !isCertOrDocQuery &&
      (hasNumberedApply ||
      // English verbs & colloquial phrases
      q.includes('apply') ||
      q.includes('register') ||
      q.includes('enroll') ||
      q.includes('avail') ||
      q.includes('signup') ||
      q.includes('sign up') ||
      q.includes('submit') ||
      q.includes('want') ||
      q.includes('need') ||
      q.includes('give me') ||
      q.includes('get me') ||
      q.includes('take loan') ||
      q.includes('take scheme') ||
      q.includes('fill application') ||
      q.includes('fill form') ||
      q.includes('opt in') ||
      q.includes('opt for') ||
      // Tamil verbs & colloquial phrases (விண்ணப்பம், பதிவு, உதவி, தேவை)
      q.includes('விண்ணப்பி') ||
      q.includes('விண்ணப்பிக்க') ||
      q.includes('விண்ணப்பம்') ||
      q.includes('பதிவு') ||
      q.includes('சேர்') ||
      q.includes('சேர்க்க') ||
      q.includes('சேர்த்து') ||
      q.includes('வேண்டும்') ||
      q.includes('வேணும்') ||
      q.includes('கொடு') ||
      q.includes('கொடுங்க') ||
      q.includes('தா') ||
      q.includes('தாங்க') ||
      q.includes('போடு') ||
      q.includes('போடணும்') ||
      q.includes('அப்ளை') ||
      q.includes('ரிஜிஸ்டர்') ||
      q.includes('பெற') ||
      q.includes('ஆசை') ||
      q.includes('விருப்ப') ||
      q.includes('வழங்கு') ||
      // Tanglish & phonetic
      q.includes('pannu') ||
      q.includes('panunga') ||
      q.includes('venum') ||
      q.includes('vendum') ||
      q.includes('kudunga'));

    // Find if a specific target scheme is identified in the query
    let targetSchemeMeta = null;
    let targetEduIndex = null;

    if (hasNumberedApply) {
      const eduScheme = EDUCATIONAL_SCHEMES_LIST[numberedSchemeIndex - 1];
      targetEduIndex = numberedSchemeIndex;
      targetSchemeMeta = SCHEME_REGISTRATION_MAP.find((s) => s.code === eduScheme.code) || eduScheme;
    } else {
      for (const item of SCHEME_REGISTRATION_MAP) {
        if (item.matchKeys.some((k) => q.includes(k))) {
          targetSchemeMeta = item;
          break;
        }
      }
    }

    if (!targetEduIndex && targetSchemeMeta) {
      const foundEdu = EDUCATIONAL_SCHEMES_LIST.find((e) => e.code === targetSchemeMeta.code);
      if (foundEdu) {
        targetEduIndex = foundEdu.index;
      }
    }

    // Contextual fallback: if user says "apply for this scheme" or "இந்த திட்டத்திற்கு விண்ணப்பி"
    if (!targetSchemeMeta && (q.includes('this') || q.includes('this scheme') || q.includes('இந்த') || q.includes('திட்டத்திற்கு') || q.includes('திட்டம்'))) {
      const elig = evaluateUserEligibility(userProfile);
      if (elig.schemes && elig.schemes.length > 0) {
        const topCode = elig.schemes[0].code;
        targetSchemeMeta = SCHEME_REGISTRATION_MAP.find((s) => s.code === topCode) || SCHEME_REGISTRATION_MAP[0];
      }
    }

    // =============================================================
    // INTENT 1: APPLIED SCHEMES & CITIZEN APPLICATIONS (STATUS CHECK ONLY)
    // Checks past submissions ONLY when user is NOT attempting to register right now
    // =============================================================
    const isTimelineQuery =
      q.includes('approval time') ||
      q.includes('processing time') ||
      q.includes('how long') ||
      q.includes('how many days') ||
      q.includes('when will it approve') ||
      q.includes('timeline') ||
      q.includes('ஒப்புதலுக்கு எத்தனை நாள்') ||
      q.includes('எப்போது ஒப்புதல்') ||
      q.includes('நேரம் ஆகும்') ||
      q.includes('கால அளவு');

    const isAppliedQuery =
      !hasRegisterVerb &&
      !isTimelineQuery &&
      (q.includes('applied') ||
        q.includes('aplied') ||
        q.includes('applyed') ||
        q.includes('my application') ||
        q.includes('my applied') ||
        q.includes('submitted application') ||
        q.includes('schemes i applied') ||
        q.includes('schemes applied') ||
        q.includes('scheme applied') ||
        q.includes('applied scheme') ||
        q.includes('application status') ||
        q.includes('check applied') ||
        q.includes('track application') ||
        q.includes('விண்ணப்பித்த') ||
        q.includes('விண்ணப்ப நிலை') ||
        q.includes('என் விண்ணப்பங்கள்') ||
        (q.includes('my scheme') && !q.includes('suggest') && !q.includes('eligible') && !q.includes('recommend')) ||
        (q.includes('scheme') && (q.includes('i apply') || q.includes('i applied') || q.includes('applied for') || q.includes('status'))) ||
        (q.includes('apply') && (q.includes('i did') || q.includes('i have') || q.includes('already') || q.includes('did i') || q.includes('have i'))) ||
        (q.includes('application') && (q.includes('status') || q.includes('show') || q.includes('list') || q.includes('track') || q.includes('check'))));

    if (isAppliedQuery) {
      let applications = [];
      if (citizenId) {
        try {
          applications = await Application.find({ citizen: citizenId })
            .populate('scheme', 'schemeName schemeCode category benefitAmount department')
            .sort({ createdAt: -1 });
        } catch (dbErr) {
          console.warn('[SATHI Applications Lookup Error]:', dbErr);
        }
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/applications' } };

      if (applications.length > 0) {
        response.matchedSchemes = applications
          .map((app) => {
            const code = app.scheme?.schemeCode || '';
            if (SCHEME_DETAILS[code]) return SCHEME_DETAILS[code];
            if (app.scheme) {
              return {
                code: app.scheme.schemeCode || 'SCHEME',
                nameEn: app.scheme.schemeName,
                nameTa: app.scheme.schemeName,
                category: app.scheme.category || 'Welfare',
                benefitEn: `Application No: ${app.applicationNumber} • Status: ${app.status.replace('_', ' ')}`,
                benefitTa: `விண்ணப்ப எண்: ${app.applicationNumber} • நிலை: ${app.status}`,
                path: '/applications',
              };
            }
            return null;
          })
          .filter(Boolean);
        if (isTamil) {
          let appBullets = applications
            .map((app, idx) => {
              const schemeCode = app.scheme?.schemeCode || '';
              const schemeName = SCHEME_DETAILS[schemeCode]?.nameTa || app.scheme?.schemeName || 'அரசு நலத்திட்டம்';
              const dateStr = app.createdAt ? new Date(app.createdAt).toLocaleDateString('ta-IN') : 'சமீபத்திய';
              const matchPct = app.aiMatchScore ? `${app.aiMatchScore}%` : 'N/A';
              let statusTa = 'சமர்ப்பிக்கப்பட்டது';
              if (app.status === 'Under_Review') statusTa = 'ஆய்வில் உள்ளது';
              if (app.status === 'Department_Verified') statusTa = 'துறை சரிபார்க்கப்பட்டது';
              if (app.status === 'Approved') statusTa = 'ஒப்புதல் அளிக்கப்பட்டது';
              if (app.status === 'Disbursed') statusTa = 'நிதி வழங்கப்பட்டது';
              if (app.status === 'Rejected') statusTa = 'நிராகரிக்கப்பட்டது';

              return (
                `### ${idx + 1}. ${schemeName}\n` +
                `• **விண்ணப்ப எண்**: \`${app.applicationNumber}\`\n` +
                `• **தற்போதைய நிலை**: **${statusTa}**\n` +
                `• **AI பொருத்த மதிப்பீடு**: ${matchPct}\n` +
                `• **சமர்ப்பித்த தேதி**: ${dateStr}`
              );
            })
            .join('\n\n');

          response.reply =
            `📋 **நீங்கள் விண்ணப்பித்த அரசு நலத்திட்டங்கள் (${applications.length})**:\n\n` +
            `${appBullets}\n\n` +
            `🔗 உங்கள் **விண்ணப்பங்கள் பக்கத்திற்கு** (Applications) அழைத்துச் செல்கிறேன். அங்கே பிளாக்செயின் சான்றுகள் மற்றும் ஒப்புதல் நிலையை முழுமையாகக் கண்காணிக்கலாம்.`;

          response.audioReply =
            `நீங்கள் விண்ணப்பித்த ${applications.length} திட்டங்களின் விபரம் மற்றும் தற்போதைய நிலை திரையில் உள்ளது.`;
        } else {
          let appBullets = applications
            .map((app, idx) => {
              const schemeName = app.scheme?.schemeName || 'Government Welfare Scheme';
              const schemeCode = app.scheme?.schemeCode || '';
              const dateStr = app.createdAt ? new Date(app.createdAt).toLocaleDateString('en-IN') : 'Recent';
              const matchPct = app.aiMatchScore ? `${app.aiMatchScore}%` : 'N/A';
              return (
                `### ${idx + 1}. ${schemeName} (${schemeCode})\n` +
                `• **Application No**: \`${app.applicationNumber}\`\n` +
                `• **Current Status**: **${app.status.replace('_', ' ')}**\n` +
                `• **AI Match Score**: ${matchPct}\n` +
                `• **Submission Date**: ${dateStr}`
              );
            })
            .join('\n\n');

          response.reply =
            `📋 **Your Applied Government Schemes (${applications.length})**:\n\n` +
            `${appBullets}\n\n` +
            `🔗 Opening your **Applications Tracking page** where you can view decentralized cryptographic hashes and download verification receipts.`;

          response.audioReply =
            `You have ${applications.length} submitted scheme applications on SevaSetu. Details and status are displayed below.`;
        }
      } else {
        if (isTamil) {
          response.reply =
            `📋 **விண்ணப்பித்த திட்டங்களின் நிலை**:\n\n` +
            `நீங்கள் இதுவரை சேவாசேது தளத்தில் **எந்த திட்டத்திற்கும் விண்ணப்பிக்கவில்லை**.\n\n` +
            `🚀 **புதிய திட்டத்திற்கு விண்ணப்பிக்கும் முறை**:\n` +
            `1. **வருமானச் சான்றிதழ்**: உங்கள் சுயவிவரத்தில் (Profile) 1 வருட செல்லுபடியாகும் சான்றிதழைச் சரிபார்க்கவும்.\n` +
            `2. **தகுதியை அறிதல்**: "என் தகுதியான திட்டங்கள் காட்டு" என்று கேட்கவும் அல்லது Schemes பக்கத்திற்கு செல்லவும்.\n` +
            `3. **விண்ணப்பி**: தகுதியான திட்ட அட்டைக்கு சென்று 'விண்ணப்பி' (Apply Now) பொத்தானை அழுத்தவும்.\n\n` +
            `உங்கள் விண்ணப்பங்கள் பக்கத்திற்கு (Applications) அழைத்துச் செல்கிறேன்.`;

          response.audioReply =
            `நீங்கள் இதுவரை எந்த திட்டத்திற்கும் விண்ணப்பிக்கவில்லை. புதிய திட்டங்களுக்கு விண்ணப்பிக்க வழிகாட்டுகிறேன்.`;
        } else {
          response.reply =
            `📋 **Applied Schemes Status**:\n\n` +
            `You have **not submitted any scheme applications** yet on the SevaSetu portal.\n\n` +
            `🚀 **How to Apply for Eligible Schemes**:\n` +
            `1. **Verify Income Certificate**: Ensure your 1-year valid Income Certificate is verified in your Profile.\n` +
            `2. **Check Eligibility**: Ask me "Suggest my eligible schemes" or visit the Schemes catalog.\n` +
            `3. **Click 'Apply Now'**: Choose any unlocked scheme card to apply directly.\n\n` +
            `Navigating you to your **Applications Portal** to monitor pending and completed submissions.`;

          response.audioReply =
            `You have not submitted any scheme applications yet. You can explore eligible schemes and apply with your verified certificate.`;
        }
      }

      response.suggestions = isTamil
        ? ['என் தகுதியான திட்டங்கள் காட்டு', 'திட்டங்கள் பட்டியல் பார்க்க', 'சுயவிவரம் போ', 'டாஷ்போர்டு போ']
        : ['Suggest my eligible schemes', 'View All Schemes', 'Go to Profile', 'Go to Dashboard'];
      return res.json(response);
    }

    // =============================================================
    // INTENT 1.25: ALL EDUCATIONAL SCHEMES (DISPLAY ALL + 1,2,3 AUDIO SPOKEN LIST)
    // "IN VOICE COMMANDS IF THEY ASK EDUCATIONAL SCHEMES DISPLAY ALL AND SPEAK IT OUT IN AUDIO EACH SCHEME WITH LIST LIKE 1,2,3"
    // =============================================================
    if (isEducationalQuery) {
      response.matchedSchemes = EDUCATIONAL_SCHEMES_LIST.map((s) => ({
        code: s.code,
        nameEn: s.nameEn,
        nameTa: s.nameTa,
        category: 'Education & Skills',
        benefitEn: s.benefitEn,
        benefitTa: s.benefitTa,
        deptEn: s.deptEn,
        deptTa: s.deptTa,
        path: '/schemes',
      }));
      response.action = { type: 'FILTER_SCHEMES', payload: { category: 'Education & Skills' } };

      if (isTamil) {
        response.reply =
          `🎓 **அனைத்து கல்வி மற்றும் உதவித்தொகை திட்டங்கள் (${EDUCATIONAL_SCHEMES_LIST.length} முக்கிய திட்டங்கள்)**:\n\n` +
          EDUCATIONAL_SCHEMES_LIST.map(
            (s) =>
              `### ${s.index}. ${s.nameTa} (\`${s.code}\`)\n` +
              `• **திட்டப் பயன்**: ${s.benefitTa}\n` +
              `• **அரசு துறை**: ${s.deptTa}`
          ).join('\n\n') +
          `\n\n🎙️ **குரல் வழியே விண்ணப்பிக்க**: நீங்கள் விரும்பும் திட்டத்திற்கு விண்ணப்பிக்க **"அப்ளை 1"** அல்லது **"திட்டம் 1"** (1 முதல் 8 வரை) என்று கூறினால், உடனடியாக உங்கள் அதிகாரப்பூர்வ விண்ணப்பம் சமர்ப்பிக்கப்படும்!`;

        response.audioReply =
          `கிடைக்கும் 8 கல்வி திட்டங்களின் பட்டியல் இதோ: ` +
          EDUCATIONAL_SCHEMES_LIST.map(
            (s) => `${s.index}. ${s.nameTa}, ${s.spokenBenefitTa}.`
          ).join(' ') +
          ` விண்ணப்பிக்க, 'அப்ளை 1' அல்லது 'திட்டம் 1' என்று கூறவும்.`;

        response.suggestions = [
          'அப்ளை 1',
          'அப்ளை 2',
          'அப்ளை 3',
          'திட்டம் 1',
          'அனைத்து திட்டங்கள்',
        ];
      } else {
        response.reply =
          `🎓 **All Available Educational & Scholarship Schemes (${EDUCATIONAL_SCHEMES_LIST.length} Flagship Initiatives)**:\n\n` +
          EDUCATIONAL_SCHEMES_LIST.map(
            (s) =>
              `### ${s.index}. ${s.nameEn} (\`${s.code}\`)\n` +
              `• **Government Benefit**: ${s.benefitEn}\n` +
              `• **Nodal Department**: ${s.deptEn}`
          ).join('\n\n') +
          `\n\n🎙️ **How to Apply via Voice**: Simply speak **"Apply 1"** or **"Scheme 1"** (1 to 8) and I will submit and register your official welfare application instantly!`;

        response.audioReply =
          `Here are all 8 educational schemes: ` +
          EDUCATIONAL_SCHEMES_LIST.map(
            (s) => `${s.index}. ${s.nameEn}, offering ${s.spokenBenefitEn}.`
          ).join(' ') +
          ` To apply, simply say Apply 1 or Scheme 1.`;

        response.suggestions = [
          'Apply 1',
          'Apply 2',
          'Apply 3',
          'Scheme 1',
          'View All Schemes',
        ];
      }

      return res.json(response);
    }

    // =============================================================
    // INTENT 1.5: DIRECT VOICE REGISTRATION & SCHEME APPLICATION ENGINE
    // Enables citizens to register for any welfare scheme entirely by voice or text!
    // Triggers if ANY registration action/desire verb is present OR if scheme is commanded
    // =============================================================
    const isRegisterIntent =
      !isAppliedQuery &&
      !isTimelineQuery &&
      !isReapplicationQuery &&
      !isEducationalQuery &&
      (hasRegisterVerb || (targetSchemeMeta && (q.includes('please') || q.includes('help') || q.includes('make') || q.includes('now') || q.includes('உதவி') || q.includes('செய்ய'))));

    if (isRegisterIntent) {
      // Check if user is asking for general registration instructions
      const isHowToQuery =
        q.includes('step') ||
        q.includes('how') ||
        q.includes('process') ||
        q.includes('முறை') ||
        q.includes('படி') ||
        q.includes('எப்படி') ||
        q.includes('வழிகாட்டு') ||
        q.includes('விளக்கு');

      // If user asks for general registration steps or no scheme is specified yet
      if (!targetSchemeMeta || (isHowToQuery && !q.includes('apply') && !q.includes('register') && !q.includes('பதிவு') && !q.includes('விண்ணப்பி'))) {
        const elig = evaluateUserEligibility(userProfile);
        const topSchemes = elig.schemes ? elig.schemes.slice(0, 3) : [];
        const dynamicSuggestions = isTamil
          ? topSchemes.map((s) => `${s.nameTa.split(' ')[0]} விண்ணப்பி`)
          : topSchemes.map((s) => `Apply for ${s.code}`);

        if (isTamil) {
          response.reply =
            `🎙️ **அறிவு (ARIVU) AI குரல் வழிகாட்டி மூலம் திட்டத்திற்கு விண்ணப்பிக்கும் முழு வழிமுறைகள்**:\n\n` +
            `குரல் கட்டளை மூலமாகவே எந்தவொரு அரசு நலத்திட்டத்திற்கும் நீங்கள் முழுமையாகப் பதிவு செய்யலாம்!\n\n` +
            `📋 **விண்ணப்பிப்பதற்கான 4 முக்கிய நிலைகள் (Registration Steps)**:\n` +
            `1. **சுயவிவரம் & ஆதார் சரிபார்ப்பு**: உங்கள் சுயவிவரத்தில் பெயர், பாலினம், முகவரி விவரங்கள் பூர்த்தியாகி இருக்க வேண்டும்.\n` +
            `2. **பிரிவு வாரியான சான்றிதழ்கள்**: விதிகளின்படி உழவர்களுக்கு நிலப்பட்டா, மாணவர்களுக்கு கல்லூரி ஐடி/மதிப்பெண், அனைவருக்கும் 1 வருட செல்லுபடியாகும் வருமானச் சான்றிதழ்.\n` +
            `3. **AI தகுதிச் சரிபார்ப்பு**: உங்கள் குடும்ப வருமானம் மற்றும் சமூகப் பொருளாதார விதிகள் தானாகச் சரிபார்க்கப்படும்.\n` +
            `4. **குரல் கட்டளை மூலம் உடனடி பதிவு**: நீங்கள் விரும்பும் திட்டத்தின் பெயரை **"அப்ளை 1"**, **"திட்டம் 1"**, **"பிரதமர் கிசான் பதிவு செய்"**, அல்லது **"Apply for Mudra Loan"** என்று கூறினால், உடனடியாக அரசு போர்ட்டலில் உங்கள் விண்ணப்பம் அதிகாரப்பூர்வமாகச் சமர்ப்பிக்கப்படும்!\n\n` +
            `நீங்கள் இப்போது எந்த திட்டத்திற்கு விண்ணப்பிக்க விரும்புகிறீர்கள்?`;

          response.audioReply =
            `அறிவு குரல் வழிகாட்டி மூலம் நீங்கள் நேரடியாக விண்ணப்பிக்கலாம். அப்ளை 1, திட்டம் 1, அல்லது பிரதமர் கிசான் என்று கட்டளையிடுங்கள்.`;
        } else {
          response.reply =
            `🎙️ **How to Register for Government Schemes Entirely by ARIVU AI Voice Assistant**:\n\n` +
            `You can now apply and officially register for welfare schemes directly using voice commands or chat!\n\n` +
            `📋 **4-Step Guided Registration Process**:\n` +
            `1. **Citizen Profile & Aadhaar Verification**: Ensure your demographic details (age, occupation, location) are updated.\n` +
            `2. **Category-Conditional Certificates**: Land Patta for farmers, College ID/Marksheet for students, and a 1-year valid Income Certificate for DBT schemes.\n` +
            `3. **AI Real-time Eligibility Match**: ARIVU AI verifies your profile against the scheme's statutory criteria.\n` +
            `4. **Instant Voice Submission**: Simply say **"Apply 1"**, **"Scheme 1"**, **"Apply for PM-Kisan"**, or **"Register for Mudra Loan"**, and ARIVU AI will submit your application and generate your official Application Number immediately!\n\n` +
            `Which scheme would you like to register for right now?`;

          response.audioReply =
            `You can register for any government scheme entirely by voice. Simply tell me Apply 1, Scheme 1, or Apply for PM-Kisan to submit your application now.`;
        }

        response.suggestions = dynamicSuggestions.length > 0 ? dynamicSuggestions : (isTamil
          ? ['அப்ளை 1', 'திட்டம் 1', 'பிரதமர் கிசான் விண்ணப்பி', 'என் சான்றிதழ் சரிபார்']
          : ['Apply 1', 'Scheme 1', 'Apply for PM-KISAN', 'Check Income Certificate']);
        return res.json(response);
      }

      // Friendly display names with Scheme number if applicable
      const schemeTitleEn = targetEduIndex ? `Scheme ${targetEduIndex}: ${targetSchemeMeta.nameEn}` : targetSchemeMeta.nameEn;
      const schemeTitleTa = targetEduIndex ? `திட்டம் ${targetEduIndex}: ${targetSchemeMeta.nameTa}` : targetSchemeMeta.nameTa;

      // A specific scheme is targeted!
      // STEP 1: Check Citizen Login
      if (!citizenId) {
        response.reply = isTamil
          ? `⚠️ **குடிமக்கள் உள்நுழைவு தேவை (Login Required)**:\n\n` +
            `**${schemeTitleTa}** திட்டத்திற்கு அதிகாரப்பூர்வமாக விண்ணப்பித்து பதிவு எண் பெற, உங்கள் சேவாசேது குடிமக்கள் கணக்கில் உள்நுழைய வேண்டும்.\n\n` +
            `உள்நுழைவுப் பக்கத்திற்கு (Login) அழைத்துச் செல்கிறேன். உள்நுழைந்த பிறகு, குரல் வழியாகவே "அப்ளை ${targetEduIndex || 1}" என்று கூறி 1 வினாடியில் பதிவு செய்துவிடலாம்!`
          : `⚠️ **Citizen Login Required**:\n\n` +
            `To officially submit an application for **${schemeTitleEn}** to the department, you must be logged into your verified citizen account.\n\n` +
            `Opening the **Login page** for you now. Once logged in, simply tell me *"Apply ${targetEduIndex || 1}"* to register instantly!`;

        response.audioReply = isTamil
          ? `${schemeTitleTa} திட்டத்திற்கு விண்ணப்பிக்க உள்நுழைவு அவசியம். உள்நுழைவு பக்கத்திற்கு செல்கிறோம்.`
          : `Please log in to your citizen account to register for ${schemeTitleEn}. Opening login page now.`;
        response.action = { type: 'NAVIGATE', payload: { path: '/login' } };
        response.suggestions = isTamil ? ['உள்நுழைவு போ', 'திட்டங்கள் பட்டியல்'] : ['Go to Login', 'View Schemes'];
        return res.json(response);
      }

      // Fetch citizen details and scheme document
      const citizenUser = await User.findById(citizenId);
      let schemeDoc = await Scheme.findOne({ schemeCode: targetSchemeMeta.code });
      if (!schemeDoc) {
        schemeDoc = await Scheme.findOne({
          $or: [
            { schemeName: { $regex: targetSchemeMeta.code, $options: 'i' } },
            { schemeCode: { $regex: targetSchemeMeta.code, $options: 'i' } },
          ],
        });
      }

      // STEP 2: Check if already applied
      if (schemeDoc) {
        const existingApp = await Application.findOne({
          citizen: citizenId,
          scheme: schemeDoc._id,
        });

        if (existingApp) {
          const appDate = existingApp.createdAt
            ? new Date(existingApp.createdAt).toLocaleDateString(isTamil ? 'ta-IN' : 'en-IN')
            : 'Recent';
          response.reply = isTamil
            ? `ℹ️ **நீங்கள் ஏற்கனவே விண்ணப்பித்துள்ளீர்கள்!**\n\n` +
              `**${schemeTitleTa}** திட்டத்திற்கான உங்கள் அதிகாரப்பூர்வ விண்ணப்பம் ஏற்கனவே சமர்ப்பிக்கப்பட்டு செயல்பாட்டில் உள்ளது.\n\n` +
              `• **விண்ணப்ப எண்**: \`${existingApp.applicationNumber}\`\n` +
              `• **தற்போதைய நிலை**: **${existingApp.status.replace('_', ' ')}**\n` +
              `• **சமர்ப்பிக்கப்பட்ட தேதி**: ${appDate}\n\n` +
              `ஒப்புதல் நிலை மற்றும் சரிபார்ப்பு குறிப்புகளைக் காண உங்கள் **விண்ணப்பங்கள் பக்கத்திற்கு** (Applications) அழைத்துச் செல்கிறேன்.`
            : `ℹ️ **You Have Already Registered For This Scheme!**\n\n` +
              `Your official application for **${schemeTitleEn}** is already on file with the department.\n\n` +
              `• **Application Number**: \`${existingApp.applicationNumber}\`\n` +
              `• **Current Status**: **${existingApp.status.replace('_', ' ')}**\n` +
              `• **Submission Date**: ${appDate}\n\n` +
              `Opening your **Applications Tracking page** so you can view verification progress and department review notes.`;

          response.audioReply = isTamil
            ? `நீங்கள் ஏற்கனவே ${schemeTitleTa} திட்டத்திற்கு பதிவு செய்துள்ளீர்கள். விண்ணப்ப எண் ${existingApp.applicationNumber}. நிலை ${existingApp.status}.`
            : `You have already registered for ${schemeTitleEn} under application number ${existingApp.applicationNumber}. Current status is ${existingApp.status}.`;
          response.action = { type: 'NAVIGATE', payload: { path: '/applications' } };
          response.suggestions = isTamil
            ? ['என் விண்ணப்பங்கள்', 'மற்ற திட்டங்கள்', 'டாஷ்போர்டு போ']
            : ['My Applications', 'Explore Schemes', 'Dashboard'];
          return res.json(response);
        }
      }

      if (!schemeDoc) {
        schemeDoc = await Scheme.findOne();
      }

      // STEP 3: Enforce Unified Eligibility + Conditional Aadhaar-Authenticated Certificate Gate
      const cert = citizenUser?.incomeCertificate || {};
      const evalResult = schemeDoc && citizenUser ? evaluateSchemeEligibility(schemeDoc, citizenUser) : {
        isEligible: false,
        canApply: false,
        allCriteriaPassed: false,
        allCertificatesValid: false,
        matchScore: 0,
        failedCriteria: [{ name: 'Profile', detail: 'Citizen profile could not be loaded.' }],
        missingOrInvalidCertificates: [],
      };

      if (!evalResult.canApply) {
        if (!evalResult.allCriteriaPassed) {
          const firstFail = evalResult.failedCriteria[0];
          const reasonList = evalResult.failedCriteria.map((f) => f.detail).join(' | ');
          response.reply = isTamil
            ? `❌ **தகுதி வரம்பு பூர்த்தி செய்யப்படவில்லை (${schemeTitleTa})**:\n\n` +
              `${firstFail?.detail || 'இந்த திட்டத்திற்கான தகுதி நிபந்தனைகள் உங்கள் சுயவிவரத்துடன் பொருந்தவில்லை.'}\n\n` +
              `தகுதி சரிபார்ப்பு விவரங்களை **திட்டங்கள்** பக்கத்தில் காணலாம்.`
            : `❌ **Eligibility Condition Not Met for ${schemeTitleEn}**:\n\n` +
              `${reasonList}\n\n` +
              `Citizens who do not meet all scheme criteria cannot apply. Please explore matching schemes for your category (**${citizenUser?.occupation || 'Citizen'}**).`;

          response.audioReply = isTamil
            ? `${schemeTitleTa} திட்டத்திற்கான தகுதி நிபந்தனைகள் பொருந்தவில்லை.`
            : `You do not meet the eligibility criteria for ${schemeTitleEn}.`;
          response.action = { type: 'NAVIGATE', payload: { path: '/schemes' } };
          response.suggestions = isTamil ? ['திட்டங்கள் பட்டியல்', 'என் சுயவிவரம்'] : ['Explore Schemes', 'My Profile'];
          return res.json(response);
        }

        const firstMissingCert = evalResult.missingOrInvalidCertificates[0];
        const targetProfileTab = firstMissingCert?.profileTab || 'income';
        const certSummaryEn = firstMissingCert?.detail || 'Required Aadhaar-authenticated certificate is missing, pending, or expired.';
        const certSummaryTa = `${firstMissingCert?.name || 'சான்றிதழ்'}: ${certSummaryEn}`;

        response.reply = isTamil
          ? `⚠️ **சான்றிதழ் சரிபார்ப்பு தேவை (Verification Required)**:\n\n` +
            `**${schemeTitleTa}** திட்டத்திற்கு விண்ணப்பிக்க, கீழ்க்கண்ட ஆதார் இணைக்கப்பட்ட சான்றிதழ் கட்டாயமாகும்:\n\n` +
            `🔍 **தற்போதைய நிலை**: ${certSummaryTa}\n\n` +
            `📋 **அடுத்த படி**: உங்கள் **சுயவிவரப் பக்கத்திற்கு** (Profile -> ${targetProfileTab}) அழைத்துச் செல்கிறேன். சான்றிதழை அங்கீகரித்த பின் உடனே விண்ணப்பிக்கலாம்!`
          : `⚠️ **Certificate Verification Required for ${schemeTitleEn}**:\n\n` +
            `To apply under Direct Benefit Transfer rules, this scheme requires verified, Aadhaar-authenticated documents:\n\n` +
            `🔍 **Blocker**: ${certSummaryEn}\n\n` +
            `📋 **Next Step**: Opening your **Citizen Profile** (${targetProfileTab} section) so you can upload and authenticate your certificate with Aadhaar!`;

        response.audioReply = isTamil
          ? `${schemeTitleTa} திட்டத்திற்கு விண்ணப்பிக்க தேவையான சான்றிதழை ஆதார் உடன் சரிபார்க்கவும். சுயவிவர பக்கத்திற்கு செல்கிறோம்.`
          : `Required certificate verification is pending for ${schemeTitleEn}. Opening your profile certificate tab now.`;
        response.action = { type: 'NAVIGATE', payload: { path: `/profile?tab=${targetProfileTab}` } };
        response.suggestions = isTamil
          ? ['சுயவிவரம் போ', 'சான்றிதழ் விதிகள்', 'பிற திட்டங்கள்']
          : ['Verify Certificate', 'Certificate Rules', 'Other Schemes'];
        return res.json(response);
      }

      // STEP 4: Submit Official Application in MongoDB!
      const calculatedScore = evalResult.matchScore || 91;

      const uploadedDocuments = [];
      if (citizenUser.isAadhaarVerified) {
        uploadedDocuments.push({
          docType: 'AADHAAR_IDENTITY',
          documentName: `UIDAI Aadhaar (${citizenUser.aadhaarMasked})`,
          verified: true,
        });
      }
      if ((evalResult.needsIncomeCert || citizenUser.hasValidIncomeCertificate?.()) && cert.certificateNumber) {
        uploadedDocuments.push({
          docType: 'INCOME_CERTIFICATE',
          documentName: cert.certificateNumber,
          documentUrl: cert.documentUrl || '',
          verified: true,
        });
      }
      if ((evalResult.needsLandCert || citizenUser.hasValidLandCertificate?.()) && citizenUser.landCertificate?.pattaNumber) {
        uploadedDocuments.push({
          docType: 'LAND_PATTA',
          documentName: citizenUser.landCertificate.pattaNumber,
          documentUrl: citizenUser.landCertificate.documentUrl || '',
          verified: true,
        });
      }
      if ((evalResult.needsCollegeId || citizenUser.hasValidCollegeId?.()) && citizenUser.collegeIdCard?.idCardNumber) {
        uploadedDocuments.push({
          docType: 'COLLEGE_ID_CARD',
          documentName: citizenUser.collegeIdCard.idCardNumber,
          documentUrl: citizenUser.collegeIdCard.documentUrl || '',
          verified: true,
        });
      }
      if ((evalResult.needsEducation || citizenUser.hasValidMarksheet?.()) && citizenUser.marksheetCertificate?.marksheetNumber) {
        uploadedDocuments.push({
          docType: 'MARKSHEET_CERTIFICATE',
          documentName: citizenUser.marksheetCertificate.marksheetNumber,
          documentUrl: citizenUser.marksheetCertificate.documentUrl || '',
          verified: true,
        });
      }
      if ((evalResult.needsDisabilityCert || citizenUser.hasValidDisabilityCertificate?.()) && citizenUser.disabilityCertificate?.udidNumber) {
        uploadedDocuments.push({
          docType: 'DISABILITY_CERTIFICATE',
          documentName: citizenUser.disabilityCertificate.udidNumber,
          documentUrl: citizenUser.disabilityCertificate.documentUrl || '',
          verified: true,
        });
      }

      const newApplication = await Application.create({
        citizen: citizenUser._id,
        scheme: schemeDoc._id,
        status: 'Submitted',
        submissionNotes: `Submitted & Officially Registered via ARIVU AI Bilingual Voice Assistant (Voice Command: ${targetEduIndex ? 'Scheme ' + targetEduIndex : targetSchemeMeta.code})`,
        aiMatchScore: calculatedScore,
        uploadedDocuments,
      });

      const appNum = newApplication.applicationNumber;
      const dateStr = new Date(newApplication.createdAt).toLocaleDateString(isTamil ? 'ta-IN' : 'en-IN');

      if (isTamil) {
        response.reply =
          `🎉 **அறிவு (ARIVU) AI குரல் வழிகாட்டி மூலம் விண்ணப்பம் வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!**\n\n` +
          `வாழ்த்துகள் **${citizenUser.name || 'குடிமகன்'}**! **${schemeTitleTa}** திட்டத்திற்கான உங்கள் அதிகாரப்பூர்வ அரசு விண்ணப்பம் வெற்றிகரமாகச் சமர்ப்பிக்கப்பட்டது!\n\n` +
          `📋 **அதிகாரப்பூர்வ பதிவு விவரங்கள் (Registration Summary)**:\n` +
          `• **விண்ணப்ப எண்**: \`${appNum}\`\n` +
          `• **விண்ணப்ப நிலை**: **சமர்ப்பிக்கப்பட்டது (Submitted - Under Department Review)**\n` +
          `• **இணைக்கப்பட்ட சான்றிதழ்**: \`${cert.certificateNumber || 'Verified 1-Yr Proof'}\`\n` +
          `• **AI தகுதிப் பொருத்தம்**: **${calculatedScore}% பொருத்தம்**\n` +
          `• **திட்டப் பயன்**: ${targetSchemeMeta.benefitTa}\n` +
          `• **சமர்ப்பித்த தேதி**: ${dateStr}\n\n` +
          `🔗 அதிகாரப்பூர்வ ரசீதைப் பெறவும் நிலையைத் தணிக்கை செய்யவும் உங்கள் **விண்ணப்பங்கள் பக்கத்திற்கு** (Applications) அழைத்துச் செல்கிறேன்.`;

        response.audioReply =
          `வாழ்த்துகள் ${citizenUser.name || ''}! ${schemeTitleTa} திட்டத்திற்கு நீங்கள் வெற்றிகரமாக பதிவு செய்யப்பட்டீர்கள். உங்கள் விண்ணப்ப எண் ${appNum}. துறை ஆய்விற்காக விண்ணப்பங்கள் பக்கத்திற்கு செல்கிறோம்.`;
      } else {
        response.reply =
          `🎉 **Application Registered Successfully via ARIVU AI Voice Assistant!**\n\n` +
          `Congratulations **${citizenUser.name || 'Citizen'}**! Your official welfare application for **${schemeTitleEn}** has been successfully registered and dispatched to the department portal.\n\n` +
          `📋 **Official Registration Details**:\n` +
          `• **Application Number**: \`${appNum}\`\n` +
          `• **Submission Status**: **Submitted (Under Department Review)**\n` +
          `• **Verified Proof Attached**: Revenue Income Certificate (\`${cert.certificateNumber || 'Verified 1-Yr Proof'}\`)\n` +
          `• **AI Match Score**: **${calculatedScore}% Matched**\n` +
          `• **Government Benefit**: ${targetSchemeMeta.benefitEn}\n` +
          `• **Registration Date**: ${dateStr}\n\n` +
          `🔗 Navigating you to your **Applications Tracking Portal** where you can monitor real-time approval stages, audit blockchain hashes, and download verified receipts!`;

        response.audioReply =
          `Congratulations ${citizenUser.name || ''}! You have been successfully registered for ${schemeTitleEn}. Your application number is ${appNum}. Navigating to your applications tracking page now.`;
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/applications' } };
      response.matchedSchemes = [SCHEME_DETAILS[targetSchemeMeta.code] || targetSchemeMeta];
      response.suggestions = isTamil
        ? ['விண்ணப்பங்கள் சரிபார்', 'மற்ற திட்டங்கள்', 'டாஷ்போர்டு போ']
        : ['Track Application', 'Explore More Schemes', 'Go to Dashboard'];
      return res.json(response);
    }

    // =============================================================
    // INTENT 1.8: SPECIFIC PERCENTAGE MATCHING SCHEMES
    // Handles requests like: "100% match schemes", "schemes with above 80% match",
    // "which scheme has 100% match", "90% match schemes", "100% பொருத்தம் உள்ள திட்டங்கள்",
    // "80% மேல் உள்ள திட்டங்கள்", "100 சதவீத பொருத்தம்", "95% match"
    // =============================================================
    const combinedMsg = `${rawMessage} ${q}`;
    const pctRegex = /(\d{1,3})\s*(%|percent|percentage|சதவீதம்|சதவிகிதம்|சதவீத|சதவிகித)/i;
    const pctMatch = combinedMsg.match(pctRegex);
    let requestedPct = pctMatch ? parseInt(pctMatch[1], 10) : null;
    if (requestedPct === null) {
      if (
        combinedMsg.includes('100%') ||
        combinedMsg.includes('100 percent') ||
        combinedMsg.includes('100 சதவீதம்') ||
        combinedMsg.includes('100 சதவீத') ||
        combinedMsg.includes('நூறு சதவீதம்') ||
        (combinedMsg.includes('100') && (combinedMsg.includes('match') || combinedMsg.includes('score') || combinedMsg.includes('பொருத்த') || combinedMsg.includes('தகுதி')))
      ) {
        requestedPct = 100;
      } else if (
        combinedMsg.includes('90%') ||
        combinedMsg.includes('90 percent') ||
        combinedMsg.includes('90 சதவீதம்') ||
        combinedMsg.includes('90 சதவீத') ||
        (combinedMsg.includes('90') && (combinedMsg.includes('match') || combinedMsg.includes('score') || combinedMsg.includes('பொருத்த') || combinedMsg.includes('தகுதி')))
      ) {
        requestedPct = 90;
      } else if (
        combinedMsg.includes('80%') ||
        combinedMsg.includes('80 percent') ||
        combinedMsg.includes('80 சதவீதம்') ||
        combinedMsg.includes('80 சதவீத') ||
        (combinedMsg.includes('80') && (combinedMsg.includes('match') || combinedMsg.includes('score') || combinedMsg.includes('பொருத்த') || combinedMsg.includes('தகுதி')))
      ) {
        requestedPct = 80;
      } else if (
        combinedMsg.includes('70%') ||
        combinedMsg.includes('70 percent') ||
        combinedMsg.includes('70 சதவீதம்') ||
        combinedMsg.includes('70 சதவீத') ||
        (combinedMsg.includes('70') && (combinedMsg.includes('match') || combinedMsg.includes('score') || combinedMsg.includes('பொருத்த') || combinedMsg.includes('தகுதி')))
      ) {
        requestedPct = 70;
      } else if (
        combinedMsg.includes('60%') ||
        combinedMsg.includes('60 percent') ||
        combinedMsg.includes('60 சதவீதம்') ||
        combinedMsg.includes('60 சதவீத') ||
        (combinedMsg.includes('60') && (combinedMsg.includes('match') || combinedMsg.includes('score') || combinedMsg.includes('பொருத்த') || combinedMsg.includes('தகுதி')))
      ) {
        requestedPct = 60;
      } else if (
        combinedMsg.includes('50%') ||
        combinedMsg.includes('50 percent') ||
        combinedMsg.includes('50 சதவீதம்') ||
        combinedMsg.includes('50 சதவீத') ||
        (combinedMsg.includes('50') && (combinedMsg.includes('match') || combinedMsg.includes('score') || combinedMsg.includes('பொருத்த') || combinedMsg.includes('தகுதி')))
      ) {
        requestedPct = 50;
      }
    }

    const isPercentageQuery =
      requestedPct !== null &&
      (combinedMsg.includes('%') ||
        combinedMsg.includes('percent') ||
        combinedMsg.includes('percentage') ||
        combinedMsg.includes('சதவீத') ||
        combinedMsg.includes('சதவிகித') ||
        combinedMsg.includes('match') ||
        combinedMsg.includes('score') ||
        combinedMsg.includes('eligible') ||
        combinedMsg.includes('scheme') ||
        combinedMsg.includes('பொருத்த') ||
        combinedMsg.includes('தகுதி') ||
        combinedMsg.includes('திட்ட'));

    if (isPercentageQuery) {
      const isAboveOrEqual =
        q.includes('above') ||
        q.includes('greater') ||
        q.includes('more than') ||
        q.includes('at least') ||
        q.includes('over') ||
        q.includes('exceed') ||
        q.includes('higher') ||
        q.includes('plus') ||
        q.includes('மேல்') ||
        q.includes('அதிகமாக') ||
        q.includes('அதிகம்') ||
        q.includes('குறைந்தது') ||
        q.includes('மற்றும் அதற்கு மேற்பட்ட');

      // Fetch citizen details
      let citizenUser = null;
      if (citizenId) {
        try {
          citizenUser = await User.findById(citizenId);
        } catch (e) {
          // ignore
        }
      }
      if (!citizenUser && userProfile) {
        citizenUser = userProfile;
      }

      // Fetch all active schemes from database
      let allDbSchemes = [];
      try {
        allDbSchemes = await Scheme.find({ isActive: true });
      } catch (dbErr) {
        console.warn('[SATHI Scheme Fetch Error]:', dbErr);
      }

      // Calculate real-time AI eligibility match score for each scheme
      const evaluatedSchemes = allDbSchemes.map((scheme) => {
        let score = 75;
        let reasons = [];
        let isEligible = true;

        if (typeof scheme.evaluateEligibility === 'function' && citizenUser) {
          const evalRes = scheme.evaluateEligibility(citizenUser);
          score = evalRes.matchScore;
          reasons = evalRes.reasons;
          isEligible = evalRes.isEligible;
        }

        const meta = SCHEME_DETAILS[scheme.schemeCode] || {
          code: scheme.schemeCode,
          nameEn: scheme.schemeName,
          nameTa: scheme.schemeName,
          category: scheme.category || 'Welfare',
          benefitEn: scheme.benefits || `Benefit up to ₹${scheme.benefitAmount}`,
          benefitTa: `பயன் தொகை ₹${scheme.benefitAmount}`,
          deptEn: scheme.department,
          deptTa: scheme.department,
        };

        return {
          ...meta,
          matchScore: score,
          isEligible,
          primaryReason: reasons[0] || 'Demographic criteria align with scheme rules.',
        };
      });

      // Sort descending by match score
      evaluatedSchemes.sort((a, b) => b.matchScore - a.matchScore);

      // Filter according to target criteria
      let matchedTargetSchemes = [];
      if (requestedPct === 100) {
        // Strict 100% match
        matchedTargetSchemes = evaluatedSchemes.filter((s) => s.matchScore === 100);
      } else if (isAboveOrEqual) {
        // Above or equal to requested threshold
        matchedTargetSchemes = evaluatedSchemes.filter((s) => s.matchScore >= requestedPct);
      } else {
        // Specific exact tier (within +/- 3%)
        matchedTargetSchemes = evaluatedSchemes.filter((s) => Math.abs(s.matchScore - requestedPct) <= 3);
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/ai-recommender' } };

      if (matchedTargetSchemes.length > 0) {
        // CASE 1: MATCHING SCHEMES EXIST -> SHOW ALL OF THEM (No arbitrary slicing!)
        response.matchedSchemes = matchedTargetSchemes;

        if (isTamil) {
          const schemeItems = matchedTargetSchemes
            .map((s, idx) => {
              return `### ${idx + 1}. ${s.nameTa} (${s.code})\n• **AI தகுதிப் பொருத்தம்**: 🔥 **${s.matchScore}% பொருத்தம்**\n• **துறை**: ${s.deptTa}\n• **அரசு நிதிப் பயன்**: ${s.benefitTa}\n• **முக்கிய தகுதிக் காரணி**: ${s.primaryReason}`;
            })
            .join('\n\n');

          response.reply =
            `🎯 **${requestedPct}% ${isAboveOrEqual ? 'மற்றும் அதற்கு மேல்' : ''} பொருத்தம் உள்ள அனைத்து அரசு திட்டங்கள் (${matchedTargetSchemes.length})**:\n\n` +
            `உங்கள் சுயவிவரத் தகுதிக்கேற்ப துல்லியமாக ${requestedPct}% பொருந்தும் அனைத்து அரசு நலத்திட்டங்களின் விவரம் கீழே கொடுக்கப்பட்டுள்ளது:\n\n` +
            `${schemeItems}\n\n` +
            `💡 **குரல் வழி நேரடி பதிவு**: இந்த திட்டங்களுக்கு நீங்கள் நேரடியாக குரல் வழியாகவே "விண்ணப்பி" என்று கூறி 1 வினாடியில் பதிவு செய்யலாம்!`;

          response.audioReply =
            `உங்கள் சுயவிவரத்திற்கு ${requestedPct}% பொருத்தம் உள்ள ${matchedTargetSchemes.length} திட்டங்கள் கண்டறியப்பட்டுள்ளன. அனைத்து விவரங்களும் திரையில் உள்ளன.`;
        } else {
          const schemeItems = matchedTargetSchemes
            .map((s, idx) => {
              return `### ${idx + 1}. ${s.nameEn} (${s.code})\n• **AI Match Score**: 🔥 **${s.matchScore}% Matched**\n• **Department**: ${s.deptEn}\n• **Government Benefit**: ${s.benefitEn}\n• **Primary Qualification Driver**: ${s.primaryReason}`;
            })
            .join('\n\n');

          response.reply =
            `🎯 **All Welfare Schemes Matching ${requestedPct}% ${isAboveOrEqual ? 'or Higher' : ''} (${matchedTargetSchemes.length})**:\n\n` +
            `Here is the complete list of all welfare schemes that meet your ${requestedPct}% criteria:\n\n` +
            `${schemeItems}\n\n` +
            `💡 **Instant Voice Registration**: You can register for any of these schemes entirely by voice right now! Simply say *"Apply for [Scheme Name]"*.`;

          response.audioReply =
            `Found ${matchedTargetSchemes.length} schemes with ${requestedPct}% match for your citizen profile. Complete details are listed on screen.`;
        }

        response.suggestions = isTamil
          ? matchedTargetSchemes.slice(0, 3).map((s) => `${s.nameTa.split(' ')[0]} விண்ணப்பி`)
          : matchedTargetSchemes.slice(0, 3).map((s) => `Apply for ${s.code}`);
        return res.json(response);
      } else {
        // CASE 2: NO SCHEMES MEET THAT PERCENTAGE -> EXPLICITLY INFORM THE CITIZEN & SHOW TOP AVAILABLE ALTERNATIVES!
        const topAvailable = evaluatedSchemes.slice(0, 3);
        response.matchedSchemes = topAvailable;

        const topAvailableListTa = topAvailable
          .map((s, idx) => `• **${s.nameTa}**: **${s.matchScore}% பொருத்தம்** (${s.benefitTa})`)
          .join('\n');
        const topAvailableListEn = topAvailable
          .map((s, idx) => `• **${s.nameEn}**: **${s.matchScore}% Match** (${s.benefitEn})`)
          .join('\n');

        if (isTamil) {
          response.reply =
            `ℹ️ **தகவல்: உங்கள் சுயவிவரத்திற்கு ${requestedPct}% பொருத்தம் உள்ள திட்டங்கள் எதுவும் தற்போது கிடைக்கவில்லை.**\n\n` +
            `சேவாசேது தளத்திலுள்ள அனைத்து 12 அரசு நலத்திட்டங்களின் தகுதி விதிகளையும் பரிசீலித்ததில், உங்கள் தற்போதைய விவரங்களுடன் ${requestedPct}% அடைந்த திட்டங்கள் எதுவும் இல்லை.\n\n` +
            `📊 **உங்களுக்கு அதிகபட்சமாக பொருந்தும் மாற்றுத் திட்டங்கள் (Highest Matching Available)**:\n` +
            `${topAvailableListTa}\n\n` +
            `💡 **${requestedPct}% தகுதி மதிப்பெண்ணைப் பெறுவது எப்படி?**:\n` +
            `1. **வருமானச் சான்றிதழ்**: உங்கள் சுயவிவரத்தில் 1 வருட செல்லுபடியாகும் வருவாய்த்துறை சான்றிதழைச் சரிபார்க்கவும்.\n` +
            `2. **நிலம் & தொழில் விவரங்கள்**: விவசாய நிலம், குடும்ப வருமானம் அல்லது கல்வி விவரங்களை சுயவிவரத்தில் புதுப்பிக்கவும்.\n` +
            `3. **AI சிமுலேட்டர்**: எங்கள் AI பரிந்துரை பக்கத்திற்குச் சென்று மாறிகளை மாற்றி உங்கள் தகுதி மதிப்பெண்ணை 100% ஆக உயர்த்தி சோதிக்கலாம்!`;

          response.audioReply =
            `உங்கள் சுயவிவரத்திற்கு ${requestedPct}% பொருத்தம் உள்ள திட்டங்கள் எதுவும் கிடைக்கவில்லை. அதிகபட்ச பொருத்தம் உள்ள திட்டங்கள் திரையில் காட்டப்பட்டுள்ளன.`;
        } else {
          response.reply =
            `ℹ️ **Notice: No schemes currently match at ${requestedPct}% for your profile.**\n\n` +
            `We evaluated all 12 welfare schemes against your verified citizen profile, and currently no scheme meets the ${requestedPct}% threshold.\n\n` +
            `📊 **Your Highest Matching Available Schemes**:\n` +
            `${topAvailableListEn}\n\n` +
            `💡 **How to Unlock ${requestedPct}% Match Scores**:\n` +
            `1. **Income Certificate**: Ensure your 1-Year Revenue Income Certificate is verified in your Profile.\n` +
            `2. **Profile Demographics**: Update your occupation, annual household income, or land details if changed.\n` +
            `3. **AI Simulator**: Open the **AI Recommender & Simulator** to test how updating parameters unlocks 100% eligibility!`;

          response.audioReply =
            `No schemes currently match at ${requestedPct}% for your profile. Your highest matching schemes are displayed on screen.`;
        }

        response.suggestions = isTamil
          ? ['என் அதிகபட்ச தகுதியான திட்டங்கள்', 'சுயவிவரம் புதுப்பி', 'AI சிமுலேட்டர் பார்க்க']
          : ['My Highest Matching Schemes', 'Update Profile Details', 'Open AI Simulator'];
        return res.json(response);
      }
    }

    // =============================================================
    // INTENT 1.9: CITIZEN KNOWLEDGE & PROCESS FAQS (TRAINED AI RESPONSES)
    // Direct expert answers to process questions without generic fallbacks!
    // =============================================================

    // 1. AI Match Score Calculation & How to Reach 100%
    const isMatchScoreFaq =
      (combinedMsg.includes('match score') ||
        combinedMsg.includes('ai score') ||
        combinedMsg.includes('eligibility score') ||
        combinedMsg.includes('calculate match') ||
        combinedMsg.includes('scoring') ||
        combinedMsg.includes('why not 100') ||
        combinedMsg.includes('reach 100') ||
        combinedMsg.includes('get 100') ||
        combinedMsg.includes('increase match') ||
        combinedMsg.includes('தகுதி மதிப்பெண்') ||
        combinedMsg.includes('மதிப்பெண் எவ்வாறு') ||
        combinedMsg.includes('100% பெறுவது') ||
        combinedMsg.includes('மதிப்பெண் என்றால்')) &&
      (combinedMsg.includes('what') ||
        combinedMsg.includes('how') ||
        combinedMsg.includes('why') ||
        combinedMsg.includes('explain') ||
        combinedMsg.includes('work') ||
        combinedMsg.includes('calculate') ||
        combinedMsg.includes('get') ||
        combinedMsg.includes('உயர்த்து') ||
        combinedMsg.includes('எப்படி') ||
        combinedMsg.includes('என்ன') ||
        combinedMsg.includes('ஏன்'));

    if (isMatchScoreFaq) {
      if (isTamil) {
        response.reply =
          '📊 **AI தகுதி மதிப்பெண் (Match Score) எவ்வாறு கணக்கிடப்படுகிறது & 100% பெறுவது எப்படி?**\n\n' +
          '• **துல்லியமான கணக்கீட்டு முறை (Scikit-Learn ML)**: சேவாசேது AI எஞ்சின் உங்கள் வயது (30%), குடும்ப ஆண்டு வருமானம் (35%), பாலினம்/சாதிப் பிரிவு (20%), தொழில்/நில அளவு (25%) மற்றும் **1 வருட செல்லுபடியாகும் வருவாய்த்துறை சான்றிதழ்** ஆகியவற்றை பகுப்பாய்வு செய்து 0 முதல் 100% வரை துல்லியமாக கணக்கிடுகிறது.\n\n' +
          '💡 **உங்கள் தகுதி மதிப்பெண்ணை 100% ஆக உயர்த்துவது எப்படி?**:\n' +
          '1. **வருமானச் சான்றிதழ்**: 365 நாட்களுக்குள் வழங்கப்பட்ட சரிபார்க்கப்பட்ட வருமானச் சான்றிதழை சுயவிவரத்தில் இணைக்கவும்.\n' +
          '2. **சுயவிவரப் புதுப்பிப்பு**: உங்கள் கல்வி நிலை, நில உடைமை அல்லது தொழில் விவரங்களை Profile-ல் முழுமையாக்குங்கள்.\n' +
          '3. **AI சிமுலேட்டர் (What-If Simulator)**: AI Recommender பக்கத்திற்கு சென்று மாறிகளை மாற்றி எந்தெந்த மாற்றங்கள் 100% தகுதியைத் தரும் என்பதை நேரலையில் சோதிக்கலாம்!';
        response.audioReply =
          'AI தகுதி மதிப்பெண் வயது, வருமானம், சான்றிதழ் மற்றும் தொழில் அடிப்படையில் கணக்கிடப்படுகிறது. சுயவிவரத்தை முழுமையாக்குவதன் மூலம் 100% தகுதியை அடையலாம்.';
      } else {
        response.reply =
          '📊 **How the AI Match Score is Calculated & How to Reach 100%**\n\n' +
          '• **Multi-Factor Feature Weights (Scikit-Learn ML)**: Our Machine Learning & rules engine evaluates Age (30%), Household Income (35%), Verified 1-Yr Revenue Certificate, Gender/Social Category (20%), and Occupation/Land Assets (25%) against statutory welfare rules.\n\n' +
          '💡 **How to Elevate Your Match Score to 100%**:\n' +
          '1. **Valid Income Certificate**: Ensure your Revenue Department Certificate is within its 365-day statutory validity window.\n' +
          '2. **Demographic Profile Accuracy**: Complete all educational, land area, and employment fields in your Profile.\n' +
          '3. **AI What-If Simulator**: Navigate to our AI Recommender to interactively test how demographic adjustments unlock 100% qualification across schemes!';
        response.audioReply =
          'Match scores are computed using income, age, verified certificates, and demographics. Complete your profile to achieve 100% match scores.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/ai-recommender' } };
      response.suggestions = isTamil
        ? ['100% பொருத்தம் உள்ள திட்டங்கள்', 'AI சிமுலேட்டர் பார்க்க', 'சுயவிவரம் புதுப்பி']
        : ['100% Matching Schemes', 'Open AI Simulator', 'Update Profile'];
      return res.json(response);
    }

    // 2. Application Approval Timelines & Verification Stages
    const isTimelineFaq =
      combinedMsg.includes('approval time') ||
      combinedMsg.includes('processing time') ||
      combinedMsg.includes('how long') ||
      combinedMsg.includes('how many days') ||
      combinedMsg.includes('when will it approve') ||
      combinedMsg.includes('when will my application') ||
      combinedMsg.includes('timeline') ||
      combinedMsg.includes('ஒப்புதலுக்கு எத்தனை நாள்') ||
      combinedMsg.includes('எப்போது ஒப்புதல் கிடைக்கும்') ||
      combinedMsg.includes('நேரம் ஆகும்') ||
      combinedMsg.includes('கால அளவு');

    if (isTimelineFaq) {
      if (isTamil) {
        response.reply =
          '⏱️ **அரசு நலத்திட்ட விண்ணப்ப ஒப்புதல் கால அட்டவணை (Approval Timelines)**:\n\n' +
          '1. **சமர்ப்பிப்பு (Day 1)**: சாதி AI வழியாக விண்ணப்பம் சமர்ப்பிக்கப்பட்டு உடனடி ஒப்புகை எண் (APP-XXXXXX-XXXX) மற்றும் பிளாக்செயின் SHA-256 முத்திரை உருவாக்கப்படுகிறது.\n' +
          '2. **துறை ஆய்வு (Days 2 - 4)**: சம்பந்தப்பட்ட அரசுத் துறை அதிகாரிகள் வருவாய்த்துறை ஆவணங்களை டிஜிட்டல் முறையில் சரிபார்க்கின்றனர் (Under_Review).\n' +
          '3. **இறுதி ஒப்புதல் (Days 5 - 7)**: மாவட்ட நல அலுவலர் ஒப்புதல் வழங்கி (Department_Verified / Approved) நிதி விடுவிப்புக்கு உத்தரவிடுகிறார்.\n\n' +
          'உங்கள் விண்ணப்பங்கள் பக்கத்தில் (Applications) நேரலை ஒப்புதல் நிலையை எந்த நேரத்திலும் கண்காணிக்கலாம்.';
        response.audioReply =
          'விண்ணப்பங்கள் பொதுவாக 3 முதல் 7 வேலை நாட்களுக்குள் சரிபார்க்கப்பட்டு ஒப்புதல் அளிக்கப்படும். விண்ணப்பங்கள் பக்கத்தில் கண்காணிக்கலாம்.';
      } else {
        response.reply =
          '⏱️ **Statutory Application Approval Timelines & Verification Stages**:\n\n' +
          '1. **Instant Submission (Day 1)**: Application is registered, assigned an official number (`APP-XXXXXX-XXXX`), and committed with an immutable SHA-256 audit proof.\n' +
          '2. **Departmental Verification (Days 2 - 4)**: Concerned welfare nodal officers verify Revenue Income proof and demographic eligibility (`Under_Review`).\n' +
          '3. **District Sanction & Approval (Days 5 - 7)**: Sanction order is approved (`Approved`), and disbursal is scheduled via DBT.\n\n' +
          'You can monitor real-time audit milestones in your Applications tracking portal.';
        response.audioReply =
          'Applications typically undergo departmental review and approval within 3 to 7 working days. You can track status on the applications page.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/applications' } };
      response.suggestions = isTamil
        ? ['என் விண்ணப்பங்கள் பார்க்க', 'திட்டங்கள் பட்டியல்', 'டாஷ்போர்டு போ']
        : ['Track My Applications', 'View All Schemes', 'Go to Dashboard'];
      return res.json(response);
    }

    // 3. Direct Benefit Transfer (DBT) & Cash Disbursal Mechanism
    const isDbtFaq =
      combinedMsg.includes('dbt') ||
      combinedMsg.includes('direct benefit transfer') ||
      combinedMsg.includes('money credit') ||
      combinedMsg.includes('disburs') ||
      combinedMsg.includes('bank transfer') ||
      combinedMsg.includes('when will money come') ||
      combinedMsg.includes('credit date') ||
      combinedMsg.includes('பணம் எப்போது வரும்') ||
      combinedMsg.includes('பணம் எவ்வாறு வரும்') ||
      combinedMsg.includes('நேரடி வங்கி பரிமாற்றம்') ||
      combinedMsg.includes('வங்கி கணக்கில்');

    if (isDbtFaq) {
      if (isTamil) {
        response.reply =
          '💳 **நேரடி வங்கிப் பரிமாற்றம் (DBT - Direct Benefit Transfer) விதிமுறைகள்**:\n\n' +
          '• திட்டத்தின் நிதி உதவி மற்றும் மானியங்கள் இடைத்தரகர்கள் இன்றி உங்கள் **ஆதார் இணைக்கப்பட்ட வங்கிக் கணக்கிற்கு (Aadhaar Seeding)** நேரடியாக செலுத்தப்படும் (PFMS - Public Financial Management System).\n' +
          '• **முக்கிய தவணை அட்டவணைகள்**:\n' +
          '  - **பிரதமர் கிசான்**: ஆண்டுக்கு 3 தவணைகள் (தலா ₹2,000 - ஏப்ரல், ஆகஸ்ட், டிசம்பர்).\n' +
          '  - **புதுமைப் பெண்**: கல்லூரி மாணவிகளுக்கு மாதந்தோறும் 1ஆம் தேதி ₹1,000.\n' +
          '  - **முத்ரா கடன்**: நேரடி வங்கி அங்கீகரிக்கப்பட்ட வணிகக் கடன் வழங்கல்.\n' +
          '• உங்கள் வங்கி கணக்கில் NPCI ஆதார் இணைப்பு உள்ளதா என்பதை Profile-ல் சரிபார்க்கவும்.';
        response.audioReply =
          'அரசு நிதி உதவி நேரடி வங்கி பரிமாற்றம் மூலம் ஆதார் இணைக்கப்பட்ட உங்கள் வங்கி கணக்கிற்கு நேரடியாக செலுத்தப்படும்.';
      } else {
        response.reply =
          '💳 **Direct Benefit Transfer (DBT) & Cash Disbursal Mechanism**:\n\n' +
          '• All welfare financial benefits, grants, and subsidies are transferred with zero commission directly to your **Aadhaar-seeded bank account** via the Public Financial Management System (PFMS).\n' +
          '• **Key Disbursal Schedules**:\n' +
          '  - **PM-KISAN**: ₹2,000 credited every 4 months (April, August, December).\n' +
          '  - **Pudhumai Penn**: ₹1,000 disbursed on the 1st of every month during college term.\n' +
          '  - **PMMY Mudra Loans**: Sanctioned directly to borrower commercial or regional rural bank account.\n' +
          '• Ensure your bank account has active NPCI Aadhaar-mapping for smooth DBT credits.';
        response.audioReply =
          'Government subsidies are sent via Direct Benefit Transfer directly into your Aadhaar-linked bank account without middlemen.';
      }

      response.suggestions = isTamil
        ? ['என் விண்ணப்பங்கள்', 'சுயவிவரம் பார்க்க', 'திட்டங்கள் பட்டியல்']
        : ['Check Applications', 'View Profile', 'Explore Schemes'];
      return res.json(response);
    }

    // 4. Aadhaar Seeding & NPCI Bank Account Linkage
    const isAadhaarSeedingFaq =
      combinedMsg.includes('aadhaar seed') ||
      combinedMsg.includes('seed aadhaar') ||
      combinedMsg.includes('link bank with aadhaar') ||
      combinedMsg.includes('npci') ||
      combinedMsg.includes('bank seeding') ||
      combinedMsg.includes('ஆதார் இணைப்பு') ||
      combinedMsg.includes('வங்கி ஆதார் இணைப்பு') ||
      combinedMsg.includes('என்பிசிஐ');

    if (isAadhaarSeedingFaq) {
      if (isTamil) {
        response.reply =
          '🏦 **வங்கி கணக்கில் ஆதார் இணைப்பு (Aadhaar Seeding & NPCI Mapping)**:\n\n' +
          '• **ஆதார் இணைப்பு என்றால் என்ன?**: உங்கள் வங்கிக் கணக்கு தேசிய கொடுப்பனவு கழகத்தின் (NPCI) மைய தரவுத்தளத்தில் இணைக்கப்பட்டிருக்க வேண்டும். அப்போது மட்டுமே DBT அரசு மானியங்கள் உங்கள் கணக்கிற்கு நேரடியாக வரும்.\n' +
          '• **சரிபார்க்கும் முறை**: உங்கள் வங்கி கிளைக்கு சென்று "NPCI Aadhaar Seeding Mandate Form" பூர்த்தி செய்து சமர்ப்பிக்கலாம் அல்லது வங்கி மொபைல் செயலியில் சரிபார்க்கலாம்.\n' +
          '• சேவாசேது சுயவிவரத்தில் உங்கள் ஆதார் எண்ணை சரிபார்த்து உறுதி செய்யவும்.';
        response.audioReply =
          'அரசு நலத்திட்ட நிதி பெற உங்கள் வங்கி கணக்கு ஆதார் மற்றும் என்பிசிஐ தரவுத்தளத்துடன் இணைக்கப்பட்டிருக்க வேண்டும்.';
      } else {
        response.reply =
          '🏦 **Aadhaar Seeding & NPCI Bank Account Mapping Guidelines**:\n\n' +
          '• **What is Aadhaar Seeding?**: Unlike simple bank KYC, Aadhaar Seeding connects your bank account to the NPCI (National Payments Corporation of India) mapper to receive government DBT payments directly.\n' +
          '• **How to Verify / Link**: Visit your home bank branch and submit the "NPCI Aadhaar Seeding Consent Form" or enable DBT seeding via your bank’s Internet/Mobile Banking portal.\n' +
          '• Ensure your citizen profile contains the same 12-digit Aadhaar number.';
        response.audioReply =
          'To receive direct welfare subsidies, ensure your bank account is seeded with Aadhaar on the NPCI mapper.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/profile' } };
      response.suggestions = isTamil
        ? ['சுயவிவரம் பார்க்க', 'விண்ணப்பங்கள் சரிபார்', 'திட்டங்கள் பார்க்க']
        : ['View Profile', 'Track Applications', 'Explore Schemes'];
      return res.json(response);
    }

    // 5. Application Rejection, Appeals & Re-application Rules
    const isRejectionFaq =
      (combinedMsg.includes('reject') || combinedMsg.includes('நிராகரி')) &&
      (combinedMsg.includes('what to do') ||
        combinedMsg.includes('can i reapply') ||
        combinedMsg.includes('reapply') ||
        combinedMsg.includes('appeal') ||
        combinedMsg.includes('again') ||
        combinedMsg.includes('என்ன செய்வது') ||
        combinedMsg.includes('மறு விண்ணப்பம்') ||
        combinedMsg.includes('மீண்டும் விண்ணப்பிக்க'));

    if (isRejectionFaq) {
      if (isTamil) {
        response.reply =
          '⚠️ **விண்ணப்பம் நிராகரிக்கப்பட்டால் என்ன செய்வது? (Appeal & Re-application)**:\n\n' +
          '1. **நிராகரிப்பு காரணத்தை அறிக**: உங்கள் விண்ணப்பங்கள் பக்கத்தில் (Applications) அதிகாரி குறிப்பிட்ட நிராகரிப்புக் குறிப்பை (Remarks) படிக்கவும்.\n' +
          '2. **குறைபாட்டை சரிசெய்யுங்கள்**: காலாவதியான வருமானச் சான்றிதழ், விடுபட்ட பட்டா அல்லது தவறான குடும்ப விவரங்களை சுயவிவரத்தில் புதுப்பிக்கவும்.\n' +
          '3. **மீண்டும் விண்ணப்பிக்கலாம்**: குறைபாடுகளை சரிசெய்த பின் எந்த தாமதமும் இன்றி அதே திட்டத்திற்கு மீண்டும் விண்ணப்பிக்க முழு உரிமை உண்டு!\n' +
          '4. **மேல்முறையீடு**: மாவட்ட குறைதீர்க்கும் அலுவலர் அல்லது 1800-425-1333 உதவி எண்ணில் முறையிடலாம்.';
        response.audioReply =
          'விண்ணப்பம் நிராகரிக்கப்பட்டால் குறைபாடுகளை சுயவிவரத்தில் சரிசெய்து உடனடியாக மீண்டும் விண்ணப்பிக்கலாம்.';
      } else {
        response.reply =
          '⚠️ **What to Do If Your Application is Rejected (Appeal & Re-Application)**:\n\n' +
          '1. **Inspect Rejection Remarks**: Open your Applications page and review the specific statutory grounds noted by the scrutiny officer.\n' +
          '2. **Rectify Discrepancies**: If rejected due to an expired income certificate, income mismatch, or land records, update them in your Citizen Profile.\n' +
          '3. **Re-apply Immediately**: Citizens are fully permitted to re-apply once necessary documents and demographics are rectified—there is no waiting penalty!\n' +
          '4. **Grievance Appeal**: You can also lodge an administrative grievance with the District Welfare Officer.';
        response.audioReply =
          'If rejected, check the official remarks, correct your profile or documents, and you can re-apply immediately.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/applications' } };
      response.suggestions = isTamil
        ? ['விண்ணப்பங்கள் பார்க்க', 'சுயவிவரம் புதுப்பி', 'AI சிமுலேட்டர்']
        : ['Check Applications', 'Update Profile', 'AI Simulator'];
      return res.json(response);
    }

    // 6. Document Formats & Proof Upload Specifications
    const isDocSpecFaq =
      (combinedMsg.includes('document') || combinedMsg.includes('file') || combinedMsg.includes('format') || combinedMsg.includes('ஆவணம்') || combinedMsg.includes('கோப்பு')) &&
      (combinedMsg.includes('format') ||
        combinedMsg.includes('size') ||
        combinedMsg.includes('allowed') ||
        combinedMsg.includes('pdf') ||
        combinedMsg.includes('original') ||
        combinedMsg.includes('வடிவம்') ||
        combinedMsg.includes('அளவு') ||
        combinedMsg.includes('அசல்'));

    if (isDocSpecFaq) {
      if (isTamil) {
        response.reply =
          '📄 **ஆவண பதிவேற்ற விதிமுறைகள் மற்றும் கோப்பு வடிவங்கள் (Document Specifications)**:\n\n' +
          '• **அனுமதிக்கப்பட்ட வடிவங்கள்**: PDF, JPEG, JPG, PNG.\n' +
          '• **அதிகபட்ச கோப்பு அளவு**: ஒவ்வொரு ஆவணமும் அதிகபட்சம் **5 MB** வரை இருக்கலாம்.\n' +
          '• **முக்கிய சான்றிதழ்கள்**:\n' +
          '  - **வருமான சான்றிதழ்**: வட்டாட்சியரால் வழங்கப்பட்டு QR குறியீடு அல்லது மின்-கையொப்பம் கொண்டிருக்க வேண்டும் (1 வருட செல்லுபடி).\n' +
          '  - **ஆதார் அட்டை**: தெளிவான இருபுற நகல்.\n' +
          '• சுயவிவரப் பக்கத்தில் (Profile) எந்த நேரத்திலும் சான்றிதழ்களைப் பதிவேற்றி சரிபார்க்கலாம்.';
        response.audioReply =
          'PDF மற்றும் JPEG வடிவங்களில் 5 MB வரை சான்றிதழ்களை சுயவிவரப் பக்கத்தில் பதிவேற்றலாம்.';
      } else {
        response.reply =
          '📄 **Document Upload Specifications & Supported Formats**:\n\n' +
          '• **Supported File Types**: PDF, JPEG, JPG, PNG.\n' +
          '• **Maximum File Size**: Up to **5 MB** per document.\n' +
          '• **Verification Standards**:\n' +
          '  - **Income Certificate**: Must be digitally signed by Tahsildar with verifiable QR code within 365 days.\n' +
          '  - **Aadhaar Card**: Clear legible scan showing 12-digit UID and address.\n' +
          '• You can upload and instantly verify your certificates in your Citizen Profile.';
        response.audioReply =
          'Documents are accepted in PDF and JPEG formats up to 5 MB. You can upload them in your profile.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/profile' } };
      response.suggestions = isTamil
        ? ['சுயவிவரம் சென்று பதிவேற்ற', 'திட்டங்கள் பட்டியல்', 'என் தகுதியை சரிபார்']
        : ['Upload to Profile', 'View Schemes', 'Check My Eligibility'];
      return res.json(response);
    }

    // 7. ARIVU AI Voice Assistant Capabilities
    const isArivuVoiceFaq =
      combinedMsg.includes('what can arivu do') ||
      combinedMsg.includes('what can sathi do') ||
      combinedMsg.includes('how to use voice') ||
      combinedMsg.includes('voice command') ||
      combinedMsg.includes('can arivu apply') ||
      combinedMsg.includes('can sathi apply') ||
      combinedMsg.includes('அறிவு என்ன செய்யும்') ||
      combinedMsg.includes('சாதி என்ன செய்யும்') ||
      combinedMsg.includes('குரல் கட்டளை');

    if (isArivuVoiceFaq) {
      if (isTamil) {
        response.reply =
          '🎙️ **அறிவு (ARIVU) AI குரல் வழிகாட்டியின் திறன்கள் மற்றும் பயன்பாட்டு முறைகள்**:\n\n' +
          '1. **நேரடி குரல் வழி பதிவு**: "புதுமை பெண் விண்ணப்பி" அல்லது "முத்ரா கடன் வேண்டும்" என்று கூறினால் ஒரே வினாடியில் உங்கள் விண்ணப்பம் பதிவு செய்யப்படும்!\n' +
          '2. **சதவீத வாரியான திட்டங்கள்**: "100% பொருத்தம் உள்ள திட்டங்கள்" அல்லது "80% மேல் உள்ள திட்டங்கள்" என்று கேட்டால் துல்லியமாகப் பட்டியலிடும்.\n' +
          '3. **தகுதி மற்றும் விலக்கு காரணங்கள்**: "நான் ஏன் தகுதியில்லை?" என்று கேட்டால் காரணங்களையும் மாற்றுத் திட்டங்களையும் விளக்கும்.\n' +
          '4. **தள வழிசெலுத்தல்**: "டாஷ்போர்டு போ", "விண்ணப்பங்கள் காட்டு", "பிளாக்செயின் திற" என எந்தப் பக்கத்திற்கும் உடனடி வழிகாட்டுதல்.';
        response.audioReply =
          'அறிவு AI மூலம் திட்டங்களை கண்டறியலாம், தகுதியை சரிபார்க்கலாம், மற்றும் குரல் கட்டளை மூலம் நேரடியாக விண்ணப்பிக்கலாம்.';
      } else {
        response.reply =
          '🎙️ **What ARIVU AI Voice Assistant Can Do For You**:\n\n' +
          '1. **End-to-End Voice Registration**: Simply say *"Apply for Pudhumai Penn"* or *"Register for Mudra Loan"* to submit official applications instantly!\n' +
          '2. **Percentage-Based Matching**: Ask *"Show 100% match schemes"* or *"Schemes with above 80% match"* to see all qualifying schemes.\n' +
          '3. **Ineligibility Diagnostics**: Ask *"Why am I not eligible?"* for transparent exclusion reasons and upgrade steps.\n' +
          '4. **Hands-Free Navigation**: Speak commands like *"Go to Dashboard"*, *"Open Applications"*, or *"Switch to Tamil"*.';
        response.audioReply =
          'ARIVU AI allows you to discover schemes, evaluate match scores, navigate pages, and register entirely by voice in English and Tamil.';
      }

      response.suggestions = isTamil
        ? ['100% பொருத்தம் உள்ள திட்டங்கள்', 'என் தகுதியை சரிபார்', 'விண்ணப்பங்கள் காட்டு']
        : ['100% Matching Schemes', 'Check My Eligibility', 'Track Applications'];
      return res.json(response);
    }

    // 8. PM-KISAN & PM-KUSUM Farmer Criteria
    if (
      (q.includes('pm kisan') || q.includes('kisan') || q.includes('பிரதமர் கிசான்') || q.includes('விவசாயி')) &&
      (q.includes('rule') || q.includes('eligible') || q.includes('who can') || q.includes('patta') || q.includes('land') || q.includes('விதி') || q.includes('நிலம்') || q.includes('யாருக்கு'))
    ) {
      if (isTamil) {
        response.reply =
          '🌾 **பிரதமர் கிசான் (PM-KISAN) தகுதி விதிமுறைகள்**:\n\n' +
          '• **தகுதி**: சொந்தமாக விவசாய நிலம் (பட்டா/சிட்டா) வைத்துள்ள சிறு மற்றும் குறு விவசாய குடும்பங்கள்.\n' +
          '• **நிதி உதவி**: ஆண்டுக்கு ₹6,000 (தலா ₹2,000 வீதம் 3 தவணைகள்) நேரடியாக வங்கி கணக்கில் செலுத்தப்படும்.\n' +
          '• **தகுதியற்றவர்கள்**: நிறுவன நில உரிமையாளர்கள், அரசு ஊழியர்கள், மாத ஓய்வூதியம் ₹10,000க்கு மேல் பெறுவோர், மற்றும் வருமான வரி செலுத்துவோர்.\n' +
          '• உங்கள் சுயவிவரத்தில் விவசாய நில அளவு மற்றும் பட்டா எண்ணை பதிவு செய்ய வேண்டும்.';
        response.audioReply =
          'பிரதமர் கிசான் திட்டத்தில் சொந்த நிலம் வைத்துள்ள சிறு விவசாயிகளுக்கு ஆண்டுக்கு ₹6,000 நேரடி வங்கி நிதி கிடைக்கிறது.';
      } else {
        response.reply =
          '🌾 **PM-KISAN Eligibility & Landholding Governance Rules**:\n\n' +
          '• **Eligibility**: Small & marginal farmer families who hold cultivable land registered in official state revenue records (Patta/Chitta).\n' +
          '• **Financial Benefit**: ₹6,000 per year directly to bank account via DBT in 3 installments of ₹2,000.\n' +
          '• **Statutory Exclusions**: Institutional landholders, government employees, professionals (Doctors/Lawyers/Engineers), income tax payees, or pensioners receiving >₹10,000/month.\n' +
          '• Update your Land Area and Revenue Patta in your Citizen Profile to qualify.';
        response.audioReply =
          'PM-KISAN provides 6,000 rupees annual income support to landholding farmers with registered patta records.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/schemes' } };
      response.suggestions = isTamil
        ? ['விவசாய திட்டங்கள்', 'சுயவிவரம் போ', 'என் தகுதியை சரிபார்']
        : ['View Agriculture Schemes', 'Go to Profile', 'Check My Eligibility'];
      return res.json(response);
    }

    // 9. Pudhumai Penn Scheme & Higher Education Verification
    if (
      (q.includes('pudhumai') || q.includes('புதுமை பெண்') || q.includes('1000 ரூபாய்')) &&
      (q.includes('rule') || q.includes('eligible') || q.includes('who') || q.includes('school') || q.includes('விதி') || q.includes('பள்ளி') || q.includes('யாருக்கு') || q.includes('மாணவி'))
    ) {
      if (isTamil) {
        response.reply =
          '🎓 **புதுமைப் பெண் திட்டம் (மூவலூர் ராமாமிர்தம் அம்மையார் நினைவு திட்டம்) தகுதிகள்**:\n\n' +
          '• **நிபந்தனை**: தமிழ்நாட்டில் அரசுப் பள்ளிகளில் 6 முதல் 12-ஆம் வகுப்பு வரை தொடர்ந்து பயின்ற மாணவிகளுக்கு மட்டுமே இத்திட்டம் பொருந்தும்.\n' +
          '• **உதவித்தொகை**: இளங்கலை பட்டப்படிப்பு (BA, BSc, BCom, BE, MBBS) அல்லது பட்டயப்படிப்பு (Diploma/ITI) முடியும் வரை **மாதந்தோறும் ₹1,000** வங்கிக் கணக்கில் நேரடியாக செலுத்தப்படும்.\n' +
          '• **விண்ணப்பிக்க தேவை**: அரசுப் பள்ளி மாற்றுச் சான்றிதழ் (TC) மற்றும் கல்லூரியில் சேர்க்கை உறுதிச் சான்று.';
        response.audioReply =
          'அரசுப் பள்ளிகளில் 6 முதல் 12 வரை பயின்ற மாணவிகள் கல்லூரி முடிக்கும் வரை மாதம் ₹1,000 புதுமைப் பெண் உதவித்தொகை வழங்கப்படுகிறது.';
      } else {
        response.reply =
          '🎓 **Pudhumai Penn Higher Education Assurance Guidelines**:\n\n' +
          '• **Statutory Requirement**: Strictly reserved for female students who studied continuously from Classes 6 to 12 in Tamil Nadu Government Schools.\n' +
          '• **Monthly Benefit**: **₹1,000 per month** directly transferred into the student’s bank account until completion of Undergraduate degrees (Arts/Science/Engineering/Medical) or Diploma courses.\n' +
          '• **Verification**: School EMIS record and active College Bonafide/Admission enrollment proof.';
        response.audioReply =
          'Pudhumai Penn provides 1,000 rupees monthly financial assistance for girls who attended government schools from classes 6 to 12.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/schemes' } };
      response.suggestions = isTamil
        ? ['புதுமை பெண் விண்ணப்பி', 'கல்வி உதவித்தொகை', 'சுயவிவரம் போ']
        : ['Apply for Pudhumai Penn', 'View Scholarships', 'Go to Profile'];
      return res.json(response);
    }

    // 10. Pradhan Mantri Mudra Yojana (PMMY) Loan Rules
    if (
      (q.includes('mudra') || q.includes('முத்ரா')) &&
      (q.includes('rule') || q.includes('limit') || q.includes('interest') || q.includes('collateral') || q.includes('shishu') || q.includes('tarun') || q.includes('விதி') || q.includes('கடன்'))
    ) {
      if (isTamil) {
        response.reply =
          '💼 **பிரதான் மந்திரி முத்ரா கடன் திட்டம் (PMMY) வழிகாட்டுதல்கள்**:\n\n' +
          '• **3 கடன் பிரிவுகள்**:\n' +
          '  1. **சிசு (Shishu)**: ₹50,000 வரை புதிய மற்றும் மிகச் சிறு தொழில்களுக்கு.\n' +
          '  2. **கிஷோர் (Kishore)**: ₹50,000 முதல் ₹5 இலட்சம் வரை தொழில் விரிவாக்கத்திற்கு.\n' +
          '  3. **தருண் (Tarun)**: ₹5 இலட்சம் முதல் ₹10 இலட்சம் வரை நன்கு இயங்கும் நிறுவனங்களுக்கு.\n' +
          '• **பிணை தேவையில்லை (Collateral-Free)**: எந்த அசையும்/அசையா சொத்துக்களையும் அடமானம் வைக்க வேண்டிய அவசியமில்லை.\n' +
          '• அனைத்து வணிக வங்கிகள், ஊரக வங்கிகள் மற்றும் கூட்டுறவு வங்கிகளில் விண்ணப்பிக்கலாம்.';
        response.audioReply =
          'முத்ரா திட்டம் பிணையின்றி ₹10 இலட்சம் வரை சிசு, கிஷோர், தருண் பிரிவுகளில் சிறு வணிகக் கடன்களை வழங்குகிறது.';
      } else {
        response.reply =
          '💼 **Pradhan Mantri Mudra Yojana (PMMY) Loan Framework**:\n\n' +
          '• **Loan Brackets**:\n' +
          '  1. **Shishu**: Loans up to ₹50,000 for nascent entrepreneurs and vendors.\n' +
          '  2. **Kishore**: Loans from ₹50,000 up to ₹5 Lakhs for operational scaling.\n' +
          '  3. **Tarun**: Loans from ₹5 Lakhs up to ₹10 Lakhs for established enterprises.\n' +
          '• **Collateral-Free**: No physical asset or mortgage security required under the Credit Guarantee Fund.\n' +
          '• Sanctioned through Scheduled Commercial Banks, RRBs, and Small Finance Banks.';
        response.audioReply =
          'Mudra loans offer collateral-free credit up to 10 Lakhs under Shishu, Kishore, and Tarun brackets.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/schemes' } };
      response.suggestions = isTamil
        ? ['முத்ரா கடன் விண்ணப்பி', 'தொழில் திட்டங்கள்', 'என் தகுதியை சரிபார்']
        : ['Apply for Mudra Loan', 'Business Schemes', 'Check My Eligibility'];
      return res.json(response);
    }

    // 11. Ayushman Bharat (PM-JAY) Free Healthcare & Cashless Rules
    if (
      (q.includes('ayushman') || q.includes('pmjay') || q.includes('ஆயுஷ்மான்') || q.includes('மருத்துவ காப்பீடு')) &&
      (q.includes('hospital') || q.includes('card') || q.includes('rule') || q.includes('cashless') || q.includes('limit') || q.includes('மருத்துவமனை') || q.includes('அட்டை') || q.includes('விதி'))
    ) {
      if (isTamil) {
        response.reply =
          '🏥 **ஆயுஷ்மான் பாரத் (AB-PMJAY) இலவச மருத்துவக் காப்பீடு வழிகாட்டுதல்கள்**:\n\n' +
          '• **காப்பீட்டுத் தொகை**: ஒரு குடும்பத்திற்கு ஆண்டுக்கு **₹5,00,000 வரை** இலவச ரொக்கமில்லா (Cashless) சிகிச்சை.\n' +
          '• **மருத்துவமனைகள்**: நாடு முழுவதும் உள்ள 28,000க்கும் மேற்பட்ட அரசு மற்றும் அங்கீகரிக்கப்பட்ட தனியார் மருத்துவமனைகளில் செல்லுபடியாகும்.\n' +
          '• **சிகிச்சைகள்**: அறுவை சிகிச்சைகள், ICU பராமரிப்பு, மருந்துகள், மற்றும் மருத்துவமனைக்கு முந்தைய 3 நாட்கள் மற்றும் பிந்தைய 15 நாட்கள் செலவுகள் உட்பட 1,900+ சிகிச்சைகள் இலவசம்.\n' +
          '• ஆயுஷ்மான் பாரத் கோல்டன் அட்டை (Golden Card) மூலம் உடனடியாக அனுமதிக்கப்படலாம்.';
        response.audioReply =
          'ஆயுஷ்மான் பாரத் குடும்பத்திற்கு ஆண்டுக்கு ₹5 இலட்சம் வரை அங்கீகரிக்கப்பட்ட மருத்துவமனைகளில் இலவச சிகிச்சையை வழங்குகிறது.';
      } else {
        response.reply =
          '🏥 **Ayushman Bharat PM-JAY Cashless Hospitalization Guidelines**:\n\n' +
          '• **Coverage Limit**: **₹5,00,000 per family per year** for secondary and tertiary hospital care with zero co-pay.\n' +
          '• **Empanelled Hospitals**: Accepted across 28,000+ public and empanelled private super-specialty hospitals nationwide.\n' +
          '• **Covered Packages**: 1,949 medical and surgical packages covering room rent, diagnostic tests, surgeon fees, medicines, and 15-day post-hospitalization care.\n' +
          '• Access is cashless and paperless with an Ayushman Golden Card.';
        response.audioReply =
          'Ayushman Bharat PM-JAY provides 5 lakh rupees per year per family in free cashless hospitalization across empanelled hospitals.';
      }

      response.action = { type: 'NAVIGATE', payload: { path: '/schemes' } };
      response.suggestions = isTamil
        ? ['ஆயுஷ்மான் விவரம்', 'மருத்துவ திட்டங்கள்', 'என் தகுதியை சரிபார்']
        : ['Ayushman Details', 'Healthcare Schemes', 'Check My Eligibility'];
      return res.json(response);
    }

    // =============================================================
    // INTENT 2: ELIGIBILITY & RECOMMENDATION QUERIES
    // Examples: "suggest my elgible schemes", "what schemes am i eligible for",
    // "recommend schemes for me", "which scheme can i get", "check eligibility",
    // "எனக்கான திட்டங்கள்", "என் தகுதியை சரிபார்", "எனக்கு என்ன திட்டம் கிடைக்கும்"
    // =============================================================
    const isEligibilityQuery =
      !isAppliedQuery &&
      (q.includes('eligible') ||
        q.includes('eligibility') ||
        q.includes('suggest') ||
        q.includes('recommend') ||
        q.includes('my scheme') ||
        q.includes('fit for me') ||
        q.includes('can i get') ||
        q.includes('qualify') ||
        q.includes('what can i apply') ||
        q.includes('which scheme') ||
        q.includes('தகுதி') ||
        q.includes('பரிந்துரை') ||
        q.includes('எனக்கு என்ன') ||
        q.includes('எனக்கான') ||
        (q.includes('scheme') && (q.includes('for me') || q.includes('my') || q.includes('get'))));

    if (isEligibilityQuery) {
      if (userRole === 'admin') {
        response.matchedSchemes = [];
        response.action = {
          type: 'NAVIGATE',
          payload: { path: '/admin?tab=overview&section=eligible-citizens' },
        };
        response.reply = isTamil
          ? `🛡️ **நிர்வாகி அறிவிப்பு**: நீங்கள் முதன்மை திட்ட நிர்வாகியாக (Chief Administrator) உள்நுழைந்துள்ளீர்கள். தனிநபர் நலத்திட்ட பரிந்துரைகள் பொதுமக்களுக்கானவை. தகுதியுடைய குடிமக்கள் மற்றும் அவர்களின் பொருந்தக்கூடிய திட்டங்களின் முழுமையான பட்டியலை பார்வையிட **குடிமக்கள் தகுதி மேலாண்மை** பகுதிக்கு அழைத்துச் செல்கிறேன்.`
          : `🛡️ **Administrator Authority Notice**: You are logged in as the **Chief Scheme Administrator**. Personal scheme eligibility and welfare recommendations apply exclusively to registered citizens. Opening the **Eligible Citizens & Schemes Directory** in the Admin Overview to monitor and audit citizen eligibility across all 50 statutory schemes.`;
        response.audioReply = isTamil
          ? `நிர்வாகிகளுக்கான தகுதியான குடிமக்கள் மற்றும் திட்டங்கள் பகுதிக்கு செல்கிறோம்.`
          : `Opening the Eligible Citizens Directory in the Administrator Dashboard.`;
        response.suggestions = isTamil
          ? ['தகுதியான குடிமக்கள் பட்டியல்', 'விண்ணப்பங்கள் பரிசீலனை', 'புதிய திட்டம் சேர்', 'பிளாக்செயின் தணிக்கை']
          : ['Eligible Citizens List', 'Review Applications', 'Add New Scheme', 'Blockchain Tamper Audit'];
        return res.json(response);
      }

      const evaluation = evaluateUserEligibility(userProfile);
      response.matchedSchemes = evaluation.schemes;
      response.action = { type: 'NAVIGATE', payload: { path: '/ai-recommender' } };

      if (isTamil) {
        let schemeBullets = evaluation.schemes
          .map((s, i) => `${i + 1}. **${s.nameTa}**: ${s.benefitTa}`)
          .join('\n\n');

        response.reply =
          `🎯 **உங்கள் சுயவிவரத்திற்கான தகுதி வாய்ந்த அனைத்து திட்டங்கள் (${evaluation.schemes.length})**:\n\n` +
          `${schemeBullets}\n\n` +
          `🔍 **AI பரிந்துரை சிமுலேட்டருக்கு** அழைத்துச் செல்கிறேன். அங்கே 94.2% துல்லியத்துடன் உங்கள் முழு தகுதி மதிப்பெண்களைக் காணலாம்!`;

        response.audioReply =
          `உங்கள் தகுதிக்கேற்ப ${evaluation.schemes.length} முக்கிய திட்டங்கள் கண்டறியப்பட்டுள்ளன. கூடுதல் விவரங்களுக்கு AI பரிந்துரை பக்கத்திற்கு செல்கிறோம்.`;
      } else {
        let schemeBullets = evaluation.schemes
          .map((s, i) => `${i + 1}. **${s.nameEn}**: ${s.benefitEn}`)
          .join('\n\n');

        response.reply =
          `🎯 **All Schemes You Are Eligible For (${evaluation.schemes.length})**:\n\n` +
          `${schemeBullets}\n\n` +
          `🚀 Navigating you to the **AI Recommender & Simulator** where you can view your real-time match percentages and decision drivers!`;

        response.audioReply =
          `Found ${evaluation.schemes.length} government schemes matched to your profile. Navigating to the AI Recommender for complete analysis.`;
      }

      response.suggestions = isTamil
        ? ['விவசாய திட்டங்கள்', 'கல்வி உதவித்தொகை', 'மகளிர் நலத்திட்டம்', 'சுயவிவரம் புதுப்பி']
        : ['Agriculture Schemes', 'Scholarships', 'Women Schemes', 'Update Profile'];
      return res.json(response);
    }

    // =============================================================
    // INTENT 2: DIRECT PORTAL NAVIGATION COMMANDS
    // =============================================================
    if (q.includes('profile') || q.includes('account') || q.includes('சுயவிவர') || q.includes('என் விவரம்')) {
      response.reply = isTamil
        ? 'உங்கள் சுயவிவரப் பக்கத்திற்கு (Profile) அழைத்துச் செல்கிறேன். அங்கே உங்கள் ஆதார், வருமானச் சான்றிதழ் எண், பாலினம், புகைப்படம் மற்றும் தொடர்பு விவரங்களை புதுப்பிக்கலாம்.'
        : 'Navigating directly to your Citizen Profile page. You can manage your Aadhaar, demographics, avatar, and upload verified certificates.';
      response.audioReply = isTamil ? 'சுயவிவரப் பக்கத்திற்கு செல்கிறோம்.' : 'Opening your Citizen Profile.';
      response.action = { type: 'NAVIGATE', payload: { path: '/profile' } };
      response.suggestions = isTamil
        ? ['வருமான சான்றிதழ் சரிபார்', 'என் தகுதியான திட்டங்கள்', 'டாஷ்போர்டு போ']
        : ['Verify Certificate', 'Check Eligibility', 'Go to Dashboard'];
      return res.json(response);
    }

    if (q.includes('dashboard') || q.includes('டாஷ்போர்டு') || q.includes('முகப்பு') || q.includes('home page')) {
      response.reply = isTamil
        ? 'உங்கள் குடிமக்கள் டாஷ்போர்டிற்கு அழைத்துச் செல்கிறேன். உங்கள் விண்ணப்ப நிலை, AI தகுதி மதிப்பெண்கள் மற்றும் திட்டங்களின் நிலையை ஒரே பார்வையில் காணலாம்.'
        : 'Navigating to your Citizen Dashboard to review verified status, pending applications, and AI match scores.';
      response.audioReply = isTamil ? 'குடிமக்கள் டாஷ்போர்டிற்கு செல்கிறோம்.' : 'Opening your Citizen Dashboard.';
      response.action = { type: 'NAVIGATE', payload: { path: '/dashboard' } };
      response.suggestions = isTamil
        ? ['புதிய திட்டம் விண்ணப்பி', 'பிளாக்செயின் சரிபார்', 'AI பரிந்துரை']
        : ['Explore Schemes', 'Audit Blockchain', 'AI Recommender'];
      return res.json(response);
    }

    if (q.includes('blockchain') || q.includes('ledger') || q.includes('audit') || q.includes('பிளாக்செயின்') || q.includes('லெட்ஜர்') || q.includes('தணிக்கை')) {
      response.reply = isTamil
        ? 'வெளிப்படையான பிளாக்செயின் லெட்ஜர் பக்கத்திற்கு அழைத்துச் செல்கிறேன். சொலிடிட்டி ஸ்மார்ட் ஒப்பந்தத்தில் பதிவான கிரிப்டோகிராஃபிக் சரிபார்ப்பு ஹாஷ்களை அங்கே தணிக்கை செய்யலாம்.'
        : 'Opening the Blockchain Audit Ledger. All cryptographic hashes, zero-PII proofs, and smart contract commitments are publicly verifiable here.';
      response.audioReply = isTamil ? 'பிளாக்செயின் லெட்ஜர் பக்கத்திற்கு செல்கிறோம்.' : 'Opening the Blockchain Audit Ledger.';
      response.action = { type: 'NAVIGATE', payload: { path: '/blockchain' } };
      response.suggestions = isTamil
        ? ['திட்டங்கள் பட்டியல்', 'என் விண்ணப்பங்கள்', 'AI பரிந்துரை']
        : ['View Schemes', 'My Applications', 'AI Recommender'];
      return res.json(response);
    }

    if (q.includes('application') || q.includes('status') || q.includes('track') || q.includes('விண்ணப்பங்கள்') || q.includes('விண்ணப்ப நிலை') || q.includes('விண்ணப்பங்களின் நிலை')) {
      response.reply = isTamil
        ? 'உங்கள் விண்ணப்பங்கள் (Applications) பக்கத்திற்கு அழைத்துச் செல்கிறேன். அங்கே நீங்கள் சமர்ப்பித்த விண்ணப்பங்களின் ஒப்புதல் நிலை மற்றும் கண்காணிப்பு தகவல்களைக் காணலாம்.'
        : 'Opening your Applications Tracking page to check review status, approvals, and disbursement logs.';
      response.audioReply = isTamil ? 'உங்கள் விண்ணப்பங்கள் பக்கத்திற்கு செல்கிறோம்.' : 'Opening your Applications page.';
      response.action = { type: 'NAVIGATE', payload: { path: '/applications' } };
      response.suggestions = isTamil
        ? ['புதிய திட்டம் விண்ணப்பி', 'டாஷ்போர்டு போ', 'சான்றிதழ் சரிபார்']
        : ['Apply for Scheme', 'Go to Dashboard', 'Verify Certificate'];
      return res.json(response);
    }

    // =============================================================
    // INTENT 3: LANGUAGE SWITCH COMMANDS
    // =============================================================
    if (
      (q.includes('tamil') && (q.includes('switch') || q.includes('change') || q.includes('set') || q.includes('language') || q.includes('speak') || q.includes('to'))) ||
      q.includes('தமிழில் மாற்று') ||
      q.includes('தமிழுக்கு மாற்று') ||
      q.includes('தமிழுக்கு') ||
      q.includes('தமிழ் மொழி')
    ) {
      response.reply = 'சேவாசேது தளம் முழுமையாக தமிழுக்கு மாற்றப்பட்டது! இனி அனைத்து விவரங்களும் ஆடியோ வழிகாட்டல்களும் தமிழில் இயங்கும்.';
      response.audioReply = 'சேவாசேது தளம் தமிழுக்கு மாற்றப்பட்டது. உங்களுக்கு எவ்வாறு உதவ வேண்டும்?';
      response.action = { type: 'SWITCH_LANGUAGE', payload: { lang: 'ta' } };
      response.suggestions = ['விவசாய திட்டங்கள் காட்டு', 'மகளிர் உரிமை தொகை', 'என் தகுதியை சரிபார்'];
      return res.json(response);
    }

    if (
      (q.includes('english') && (q.includes('switch') || q.includes('change') || q.includes('set') || q.includes('language') || q.includes('speak') || q.includes('to'))) ||
      q.includes('ஆங்கிலத்தில் மாற்று') ||
      q.includes('ஆங்கிலம்')
    ) {
      response.reply = 'SevaSetu portal language has been successfully switched to English. How can ARIVU AI assist you further?';
      response.audioReply = 'Portal switched to English. How may I assist you today?';
      response.action = { type: 'SWITCH_LANGUAGE', payload: { lang: 'en' } };
      response.suggestions = ['Show Agriculture Schemes', 'Women Welfare Benefits', 'Audit Blockchain'];
      return res.json(response);
    }

    // =============================================================
    // INTENT 4: CATEGORY & WELFARE SECTOR FILTERING
    // =============================================================

    // Agriculture & Farmers
    if (
      q.includes('agriculture') ||
      q.includes('farmer') ||
      q.includes('farming') ||
      q.includes('crop') ||
      q.includes('kisan') ||
      q.includes('kusum') ||
      q.includes('solar pump') ||
      q.includes('land') ||
      q.includes('விவசாய') ||
      q.includes('பயிர்') ||
      q.includes('நிலம்') ||
      q.includes('உழவர்')
    ) {
      const agriSchemes = [SCHEME_DETAILS['PM-KISAN'], SCHEME_DETAILS['PM-KUSUM-SOLAR']];
      response.matchedSchemes = agriSchemes;
      response.action = { type: 'FILTER_SCHEMES', payload: { category: 'Agriculture' } };

      if (isTamil) {
        response.reply =
          'விவசாயிகளுக்கான முக்கிய அரசு நலத்திட்டங்கள்:\n\n' +
          '1. **பிரதமர் கிசான் சம்மான் நிதி (PM-KISAN)**: சிறு மற்றும் குறு விவசாயிகளுக்கு ஆண்டுக்கு ₹6,000 மூன்று தவணைகளில் நேரடி வங்கி கணக்கில் செலுத்தப்படுகிறது.\n' +
          '2. **பிரதமர் குசும் சூரிய சக்தி பம்ப் திட்டம் (PM-KUSUM)**: விவசாய பாசனத்திற்கான சூரிய சக்தி பம்புகள் அமைக்க 60% வரை அரசு மூலதன மானியம் வழங்குகிறது.\n\n' +
          'திட்டங்களின் முழு விவரங்களை காண அரசு திட்டங்கள் பக்கத்திற்கு வடிகட்டி அழைத்துச் செல்கிறேன்.';
        response.audioReply =
          'விவசாயிகளுக்கு பிரதமர் கிசான் மற்றும் குசும் சூரிய சக்தி பம்ப் திட்டங்கள் கிடைக்கின்றன. விவரங்களை திரையில் காண்கிறீர்கள்.';
      } else {
        response.reply =
          'Here are the flagship welfare schemes for Farmers and Agriculture:\n\n' +
          '1. **PM-Kisan Samman Nidhi (PM-KISAN)**: Income support of ₹6,000 per year directly to bank accounts via Direct Benefit Transfer.\n' +
          '2. **PM-KUSUM Solar Pump Scheme**: Up to 60% capital subsidy for installing standalone and grid-connected solar agricultural pumps.\n\n' +
          'Filtering to Agriculture schemes catalog for you now.';
        response.audioReply =
          'Here are key agricultural schemes including PM-Kisan and PM-Kusum solar subsidy. Details are displayed below.';
      }

      response.suggestions = isTamil
        ? ['PM-KISAN விவரம்', 'சூரிய சக்தி பம்ப் மானியம்', 'என் தகுதியை சரிபார்']
        : ['PM-KISAN Details', 'Apply for PM-KUSUM', 'Check My Eligibility'];
      return res.json(response);
    }

    // Women & Child Development
    if (
      q.includes('women') ||
      q.includes('female') ||
      q.includes('girl') ||
      q.includes('mother') ||
      q.includes('pudhumai') ||
      q.includes('standup') ||
      q.includes('பெண்') ||
      q.includes('மகளிர்') ||
      q.includes('தாய்') ||
      q.includes('புதுமை')
    ) {
      const womenSchemes = [SCHEME_DETAILS['TN-MOOVALUR-PUDHUMAI'], SCHEME_DETAILS['STANDUP-INDIA-WOMEN']];
      response.matchedSchemes = womenSchemes;
      response.action = { type: 'FILTER_SCHEMES', payload: { category: 'Women & Child Development' } };

      if (isTamil) {
        response.reply =
          'மகளிர் நலம் மற்றும் அதிகாரமளித்தலுக்கான முக்கிய திட்டங்கள்:\n\n' +
          '1. **புதுமைப் பெண் திட்டம் (உயர்கல்வி உறுதி)**: அரசுப் பள்ளிகளில் பயின்ற மாணவிகள் கல்லூரி அல்லது பட்டயப்படிப்பு பயில மாதம் ₹1,000 நேரடி வங்கிப் பரிமாற்றம்.\n' +
          '2. **ஸ்டாண்ட்-அப் இந்தியா திட்டம்**: மகளிர் தொழில்முனைவோர் புதிய உற்பத்தி அல்லது சேவை நிறுவனங்கள் தொடங்க ₹10 இலட்சம் முதல் ₹1 கோடி வரை பிணையில்லா வங்கி கடன் உதவி.';
        response.audioReply =
          'மகளிர் நலனுக்காக புதுமை பெண் உயர்கல்வி உதவித்தொகை மற்றும் ஸ்டாண்ட் அப் இந்தியா தொழில் கடன் திட்டங்கள் உள்ளன.';
      } else {
        response.reply =
          'Key initiatives empowering Women & Girls:\n\n' +
          '1. **Pudhumai Penn Scheme (Higher Education)**: ₹1,000 per month financial aid for female students who studied in government schools until graduation.\n' +
          '2. **Stand-Up India Scheme for Women**: Facilitates loans from ₹10 Lakhs to ₹1 Crore per bank branch for women entrepreneurs setting up greenfield ventures.';
        response.audioReply =
          'Here are key women welfare initiatives including Pudhumai Penn and Stand-Up India entrepreneurship financing.';
      }

      response.suggestions = isTamil
        ? ['புதுமை பெண் விண்ணப்பி', 'ஸ்டாண்ட் அப் இந்தியா கடன்', 'கல்வி உதவித்தொகை']
        : ['Pudhumai Penn Details', 'Stand-Up India Loan', 'View Scholarships'];
      return res.json(response);
    }

    // Education, Students, Scholarships, Skills
    if (
      q.includes('student') ||
      q.includes('scholarship') ||
      q.includes('education') ||
      q.includes('college') ||
      q.includes('school') ||
      q.includes('skill') ||
      q.includes('apprentice') ||
      q.includes('மாணவர்') ||
      q.includes('கல்வி') ||
      q.includes('பள்ளி') ||
      q.includes('கல்லூரி') ||
      q.includes('பயிற்சி')
    ) {
      response.matchedSchemes = EDUCATIONAL_SCHEMES_LIST.map((s) => ({
        code: s.code,
        nameEn: s.nameEn,
        nameTa: s.nameTa,
        category: 'Education & Skills',
        benefitEn: s.benefitEn,
        benefitTa: s.benefitTa,
        deptEn: s.deptEn,
        deptTa: s.deptTa,
        path: '/schemes',
      }));
      response.action = { type: 'FILTER_SCHEMES', payload: { category: 'Education & Skills' } };

      if (isTamil) {
        response.reply =
          `🎓 **அனைத்து கல்வி மற்றும் உதவித்தொகை திட்டங்கள் (${EDUCATIONAL_SCHEMES_LIST.length} முக்கிய திட்டங்கள்)**:\n\n` +
          EDUCATIONAL_SCHEMES_LIST.map(
            (s) =>
              `### ${s.index}. ${s.nameTa} (\`${s.code}\`)\n` +
              `• **திட்டப் பயன்**: ${s.benefitTa}\n` +
              `• **அரசு துறை**: ${s.deptTa}`
          ).join('\n\n') +
          `\n\n🎙️ **குரல் வழியே விண்ணப்பிக்க**: நீங்கள் விரும்பும் திட்டத்திற்கு விண்ணப்பிக்க **"அப்ளை 1"** அல்லது **"திட்டம் 1"** (1 முதல் 8 வரை) என்று கூறினால், உடனடியாக உங்கள் அதிகாரப்பூர்வ விண்ணப்பம் சமர்ப்பிக்கப்படும்!`;

        response.audioReply =
          `கிடைக்கும் 8 கல்வி திட்டங்களின் பட்டியல் இதோ: ` +
          EDUCATIONAL_SCHEMES_LIST.map(
            (s) => `${s.index}. ${s.nameTa}, ${s.spokenBenefitTa}.`
          ).join(' ') +
          ` விண்ணப்பிக்க, 'அப்ளை 1' அல்லது 'திட்டம் 1' என்று கூறவும்.`;

        response.suggestions = [
          'அப்ளை 1',
          'அப்ளை 2',
          'அப்ளை 3',
          'திட்டம் 1',
          'அனைத்து திட்டங்கள்',
        ];
      } else {
        response.reply =
          `🎓 **All Available Educational & Scholarship Schemes (${EDUCATIONAL_SCHEMES_LIST.length} Flagship Initiatives)**:\n\n` +
          EDUCATIONAL_SCHEMES_LIST.map(
            (s) =>
              `### ${s.index}. ${s.nameEn} (\`${s.code}\`)\n` +
              `• **Government Benefit**: ${s.benefitEn}\n` +
              `• **Nodal Department**: ${s.deptEn}`
          ).join('\n\n') +
          `\n\n🎙️ **How to Apply via Voice**: Simply speak **"Apply 1"** or **"Scheme 1"** (1 to 8) and I will submit and register your official welfare application instantly!`;

        response.audioReply =
          `Here are all 8 educational schemes: ` +
          EDUCATIONAL_SCHEMES_LIST.map(
            (s) => `${s.index}. ${s.nameEn}, offering ${s.spokenBenefitEn}.`
          ).join(' ') +
          ` To apply, simply say Apply 1 or Scheme 1.`;

        response.suggestions = [
          'Apply 1',
          'Apply 2',
          'Apply 3',
          'Scheme 1',
          'View All Schemes',
        ];
      }

      return res.json(response);
    }

    // Business, MSME, Street Vendors, Loans
    if (
      q.includes('business') ||
      q.includes('loan') ||
      q.includes('mudra') ||
      q.includes('shop') ||
      q.includes('vendor') ||
      q.includes('hawker') ||
      q.includes('credit') ||
      q.includes('தொழில்') ||
      q.includes('வணிகம்') ||
      q.includes('கடன்') ||
      q.includes('வியாபாரம்')
    ) {
      const bizSchemes = [SCHEME_DETAILS['PMMY-MUDRA'], SCHEME_DETAILS['PM-SVANIDHI']];
      response.matchedSchemes = bizSchemes;
      response.action = { type: 'FILTER_SCHEMES', payload: { category: 'Business & Entrepreneurship' } };

      if (isTamil) {
        response.reply =
          'தொழில்முனைவோர் மற்றும் சிறு வணிகர்களுக்கான கடன் திட்டங்கள்:\n\n' +
          '1. **பிரதான் மந்திரி முத்ரா திட்டம் (PMMY)**: சிசு, கிஷோர், தருண் பிரிவுகளில் ₹10 இலட்சம் வரை எந்த பிணையும் இன்றி வணிகக் கடன்.\n' +
          '2. **பிரதமர் சுவநிதி திட்டம் (PM SVANidhi)**: சாலையோர வியாபாரிகளுக்கு ₹10,000 முதல் ₹50,000 வரை 7% வட்டி மானியத்துடன் மூலதனக் கடன்.';
        response.audioReply =
          'சிறு தொழில்களுக்கு முத்ரா கடன் மற்றும் சாலையோர வியாபாரிகளுக்கு சுவநிதி கடன் திட்டங்கள் உள்ளன.';
      } else {
        response.reply =
          'Business Credit and Entrepreneurship Loan Schemes:\n\n' +
          '1. **Pradhan Mantri Mudra Yojana (PMMY)**: Collateral-free institutional credit up to ₹10 Lakhs across Shishu, Kishore, and Tarun categories.\n' +
          '2. **PM SVANidhi Scheme**: Affordable working capital loans from ₹10,000 to ₹50,000 with 7% interest subsidy for street vendors.';
        response.audioReply =
          'Business credit schemes include Mudra collateral-free loans and PM SVANidhi working capital.';
      }

      response.suggestions = isTamil
        ? ['முத்ரா கடன் வட்டி விகிதம்', 'சுவநிதி விண்ணப்பிக்க', 'என் தகுதியை சரிபார்']
        : ['Mudra Loan Eligibility', 'Apply for PM SVANidhi', 'Check My Eligibility'];
      return res.json(response);
    }

    // Healthcare & Insurance
    if (
      q.includes('health') ||
      q.includes('hospital') ||
      q.includes('insurance') ||
      q.includes('ayushman') ||
      q.includes('pmjay') ||
      q.includes('medical') ||
      q.includes('மருத்துவம்') ||
      q.includes('சுகாதாரம்') ||
      q.includes('காப்பீடு') ||
      q.includes('மருத்துவமனை')
    ) {
      const healthSchemes = [SCHEME_DETAILS['PM-AB-PMJAY']];
      response.matchedSchemes = healthSchemes;
      response.action = { type: 'FILTER_SCHEMES', payload: { category: 'Healthcare & Wellness' } };

      if (isTamil) {
        response.reply =
          'மருத்துவம் மற்றும் சுகாதார நலத்திட்டங்கள்:\n\n' +
          '• **ஆயுஷ்மான் பாரத் - பிரதமர் ஜன் ஆரோக்கிய திட்டம் (AB-PMJAY)**: ஒரு குடும்பத்திற்கு ஆண்டுக்கு ₹5,00,000 வரை அரசு மற்றும் தனியார் அங்கீகரிக்கப்பட்ட மருத்துவமனைகளில் இலவச ரொக்கமில்லா சிகிச்சை பெறலாம்.\n' +
          '• அறுவை சிகிச்சைகள், மருந்துகள், பரிசோதனைகள் அனைத்தும் மருத்துவ அட்டை மூலம் இலவசம்.';
        response.audioReply =
          'ஆயுஷ்மான் பாரத் திட்டம் மூலம் குடும்பத்திற்கு ஆண்டுக்கு ஐந்து இலட்சம் ரூபாய் வரை இலவச மருத்துவ சிகிச்சை பெறலாம்.';
      } else {
        response.reply =
          'Healthcare & Medical Protection Schemes:\n\n' +
          '• **Ayushman Bharat - PM-JAY**: Offers free, fully cashless healthcare coverage up to ₹5,00,000 per family per year across 28,000+ empanelled hospitals.\n' +
          '• Covers 1,949 medical and surgical procedures with zero out-of-pocket costs.';
        response.audioReply =
          'Ayushman Bharat PMJAY provides five lakh rupees per year in free cashless hospitalization across empanelled hospitals.';
      }

      response.suggestions = isTamil
        ? ['ஆயுஷ்மான் அட்டை பெறுவது எப்படி', 'மருத்துவமனை பட்டியல்', 'என் தகுதியை சரிபார்']
        : ['How to get Ayushman Card', 'Empanelled Hospitals', 'Check My Eligibility'];
      return res.json(response);
    }

    // Housing & Social Welfare
    if (
      q.includes('house') ||
      q.includes('home') ||
      q.includes('housing') ||
      q.includes('awas') ||
      q.includes('disability') ||
      q.includes('pension') ||
      q.includes('divyang') ||
      q.includes('வீடு') ||
      q.includes('ஓய்வூதியம்') ||
      q.includes('மாற்றுத்திறனாளி')
    ) {
      const socSchemes = [SCHEME_DETAILS['PMAY-GRAMIN'], SCHEME_DETAILS['PM-DIVYANG-PENSION']];
      response.matchedSchemes = socSchemes;
      response.action = { type: 'FILTER_SCHEMES', payload: { category: 'Social Welfare & Housing' } };

      if (isTamil) {
        response.reply =
          'வீட்டுவசதி மற்றும் சமூகப் பாதுகாப்புத் திட்டங்கள்:\n\n' +
          '1. **பிரதமர் ஊரக வீட்டுவசதி திட்டம் (PMAY-G)**: வீடற்ற ஏழை மக்களுக்கு கான்கிரீட் வீடு கட்ட ₹1,20,000 முதல் ₹1,32,000 வரை நேரடி நிதி மானியம்.\n' +
          '2. **தேசிய மாற்றுத்திறனாளிகள் ஓய்வூதிய திட்டம்**: 40% அல்லது அதற்கு மேற்பட்ட குறைபாடுடைய நபர்களுக்கு மாதம் ₹1,500 முதல் ₹3,000 வரை நேரடி ஓய்வூதியம்.';
        response.audioReply =
          'வீடு கட்ட பிரதமரின் ஊரக வீட்டுவசதி திட்டம் மற்றும் மாற்றுத்திறனாளிகளுக்கு மாத ஓய்வூதிய திட்டம் உள்ளன.';
      } else {
        response.reply =
          'Housing & Inclusive Social Welfare Initiatives:\n\n' +
          '1. **PMAY-Gramin Housing**: Direct financial grant of ₹1.2 Lakh to ₹1.32 Lakhs to construct a permanent all-weather pucca house.\n' +
          '2. **National Disability Pension (Divyangjan)**: Monthly direct cash pension assistance from ₹1,500 to ₹3,000 for persons with 40%+ disability.';
        response.audioReply =
          'Social welfare initiatives include PMAY pucca housing grants and monthly disability pensions.';
      }

      response.suggestions = isTamil
        ? ['வீட்டு மானியம் விண்ணப்பிக்க', 'ஓய்வூதிய தகுதி', 'என் தகுதியை சரிபார்']
        : ['Apply for Housing Grant', 'Disability Pension Criteria', 'Check My Eligibility'];
      return res.json(response);
    }

    // =============================================================
    // INTENT 5: CITIZEN FAQS, CERTIFICATES & PROCESSES
    // =============================================================

    // Required Documents / Proofs
    if (q.includes('document') || q.includes('proof') || q.includes('ஆவணம்') || q.includes('சான்றிதழ் என்ன தேவை')) {
      if (isTamil) {
        response.reply =
          '**அரசு நலத்திட்டங்களுக்கு பொதுவாக தேவைப்படும் ஆவணங்கள்**:\n\n' +
          '1. **ஆதார் அட்டை (Aadhaar)**: அடையாள சரிபார்ப்பு மற்றும் வங்கி நேரடி பரிமாற்றத்திற்கு (DBT).\n' +
          '2. **வருமானச் சான்றிதழ் (Income Certificate)**: 1 வருடத்திற்குள் வருவாய்த்துறை வட்டாட்சியரால் வழங்கப்பட்டது.\n' +
          '3. **சாதிச் சான்றிதழ் (Community Certificate)**: SC/ST/OBC திட்டங்களுக்கான நிரந்தரச் சான்று.\n' +
          '4. **வங்கி கணக்கு புத்தகம் (Bank Passbook)**: IFSC குறியீட்டுடன் கூடிய ஆதார் இணைக்கப்பட்ட சேமிப்புக் கணக்கு.\n' +
          '5. **குடும்ப அட்டை (Ration / Smart Card)**: குடும்ப உறுப்பினர்கள் மற்றும் வசிப்பிட முகவரி சரிபார்ப்பு.';
        response.audioReply =
          'ஆதார் அட்டை, வருமான சான்றிதழ், சாதி சான்றிதழ், ரேஷன் கார்டு மற்றும் வங்கி கணக்கு புத்தகம் தேவைப்படும் ஆவணங்களாகும்.';
      } else {
        response.reply =
          '**Mandatory Documents Commonly Required for Welfare Schemes**:\n\n' +
          '1. **Aadhaar Card**: Primary demographic identification and DBT bank seeding.\n' +
          '2. **Income Certificate**: Issued within the last 365 days by Tahsildar/Revenue Authority.\n' +
          '3. **Community/Caste Certificate**: Permanent certificate for category-reserved schemes (SC/ST/OBC).\n' +
          '4. **Bank Passbook**: Active savings account with IFSC linked to Aadhaar for Direct Benefit Transfer.\n' +
          '5. **Smart Ration Card**: Proof of residence and family household composition.';
        response.audioReply =
          'Key documents required are Aadhaar card, income certificate, community certificate, ration card, and bank passbook.';
      }

      response.suggestions = isTamil
        ? ['சுயவிவரத்தில் ஆவணம் இணைக்க', 'என் தகுதியை சரிபார்', 'திட்டங்கள் பார்க்க']
        : ['Upload to Profile', 'Check My Eligibility', 'View Schemes'];
      return res.json(response);
    }

    // How to Apply / Application Steps
    if (q.includes('how to apply') || q.includes('apply step') || q.includes('எப்படி விண்ணப்பிப்பது') || q.includes('விண்ணப்பிக்க வழி')) {
      if (isTamil) {
        response.reply =
          '**சேவாசேது தளத்தில் நலத்திட்டங்களுக்கு விண்ணப்பிக்கும் முறை**:\n\n' +
          '1. **சுயவிவரம் சரிபார்**: உங்கள் சுயவிவரத்தில் (Profile) ஆதார் மற்றும் வருமான சான்றிதழ் விவரங்களை பூர்த்தி செய்யுங்கள்.\n' +
          '2. **AI பரிந்துரை பாருங்கள்**: AI Recommender பக்கத்திற்கு சென்று உங்களுக்கான சிறந்த திட்டங்களை கண்டறியுங்கள்.\n' +
          '3. **திட்டத்தைத் தேர்வு செய்க**: Schemes பக்கத்தில் "விண்ணப்பி" (Apply) பொத்தானை அழுத்துங்கள்.\n' +
          '4. **பிளாக்செயினில் சரிபார்**: விண்ணப்பம் சமர்ப்பிக்கப்பட்டதும் பிளாக்செயின் பக்கத்தில் கிரிப்டோகிராஃபிக் ஒப்புதலை கண்காணிக்கலாம்.';
        response.audioReply =
          'சுயவிவரத்தை பூர்த்தி செய்து, திட்டங்கள் பக்கத்தில் விண்ணப்பி பொத்தானை கிளிக் செய்து எளிதாக விண்ணப்பிக்கலாம்.';
      } else {
        response.reply =
          '**Step-by-Step Guide to Applying on SevaSetu**:\n\n' +
          '1. **Complete Profile**: Ensure your demographics and income certificate are verified in your Profile.\n' +
          '2. **Check Match Scores**: Visit the AI Recommender to find which schemes you qualify for with highest probability.\n' +
          '3. **Submit Application**: In the Schemes catalog, click "Apply Now" on any unlocked scheme card.\n' +
          '4. **Track on Blockchain**: View your decentralized zero-PII commitment hash in the Blockchain Audit Ledger.';
        response.audioReply =
          'Complete your profile, choose an eligible scheme in the catalog, and click apply to submit your application.';
      }

      response.suggestions = isTamil
        ? ['திட்டங்கள் பட்டியல்', 'சுயவிவரம் போ', 'AI பரிந்துரை']
        : ['View Schemes', 'Go to Profile', 'AI Recommender'];
      return res.json(response);
    }

    // Blockchain Security & Data Safety
    if (q.includes('safety') || q.includes('security') || q.includes('privacy') || q.includes('பாதுகாப்பு') || q.includes('ரகசியம்')) {
      if (isTamil) {
        response.reply =
          '**சேவாசேது தரவுப் பாதுகாப்பு மற்றும் பிளாக்செயின் வெளிப்படைத்தன்மை**:\n\n' +
          '• உங்கள் தனிப்பட்ட தகவல்கள் (PII) பிளாக்செயினில் ஒருபோதும் சேமிக்கப்படாது.\n' +
          '• ஒவ்வொரு சரிபார்ப்பும் SHA-256 கிரிப்டோகிராஃபிக் ஹாஷ்களாக மட்டுமே ஸ்மார்ட் ஒப்பந்தத்தில் பதிவு செய்யப்படுகிறது.\n' +
          '• எந்த அரசு அதிகாரியும் இடைத்தரகரும் உங்கள் தரவை முறைகேடாக மாற்ற இயலாது; 100% பாதுகாப்பானது.';
        response.audioReply =
          'சேவாசேதுவில் உங்கள் தனிப்பட்ட தகவல்கள் கிரிப்டோகிராஃபிக் முறையில் முழுமையாக பாதுகாக்கப்படுகின்றன.';
      } else {
        response.reply =
          '**Enterprise-Grade Security & Zero-PII Blockchain Architecture**:\n\n' +
          '• Your sensitive Personally Identifiable Information (PII) is never written directly to the public blockchain.\n' +
          '• Only irreversible SHA-256 cryptographic proof hashes are notarized into our Ethereum/Solidity smart contracts.\n' +
          '• This guarantees 100% tamper-proof auditability without compromising citizen privacy or data sovereignty.';
        response.audioReply =
          'Your personal data is protected with zero-PII cryptographic proofs stored securely on the blockchain.';
      }

      response.suggestions = isTamil
        ? ['பிளாக்செயின் தணிக்கை பார்க்க', 'சுயவிவரம் போ', 'திட்டங்கள் பட்டியல்']
        : ['Audit Blockchain', 'Go to Profile', 'View Schemes'];
      return res.json(response);
    }


    // What is SevaSetu / About Portal
    if (q.includes('what is sevasetu') || q.includes('about') || q.includes('who are you') || q.includes('யார் நீ') || q.includes('சேவாசேது என்றால் என்ன')) {
      if (isTamil) {
        response.reply =
          'நான் **அறிவு AI (ARIVU AI)** — சேவாசேது தளத்தின் அதிகாரப்பூர்வ AI வழிகாட்டி.\n\n' +
          '**சேவாசேது (SevaSetu)** என்பது தகுதியுள்ள இந்திய குடிமக்களுக்கு மத்திய மற்றும் மாநில அரசு நலத்திட்டங்களை உடனடியாகவும் வெளிப்படையாகவும் சென்றடைய உருவாக்கப்பட்ட AI மற்றும் பிளாக்செயின் தளம்.\n\n' +
          'நான் உங்களுக்கு திட்டங்களை தேடவும், தகுதியை கணக்கிடவும், பக்கங்களுக்கு வழிகாட்டவும், தமிழ்/ஆங்கில குரல் கட்டளைகளை நிறைவேற்றவும் உதவுகிறேன்.';
        response.audioReply =
          'நான் அறிவு AI, உங்கள் அரசு நலத்திட்ட AI வழிகாட்டி. அரசு திட்டங்களை கண்டறியவும் தகுதியை சரிபார்க்கவும் உதவுகிறேன்.';
      } else {
        response.reply =
          'I am **ARIVU AI (அறிவு AI)** — your AI Citizen Welfare Assistant.\n\n' +
          '**SevaSetu** is an intelligent e-Governance gateway connecting citizens directly to Central and State welfare entitlements without middlemen, powered by Machine Learning recommendations and tamper-proof Blockchain auditing.\n\n' +
          'You can speak or type to me in English or Tamil to navigate, explore schemes, or evaluate your eligibility.';
        response.audioReply =
          'I am ARIVU AI, your Citizen Welfare AI Assistant. I help you discover government benefits, verify eligibility, and navigate the portal.';
      }

      response.suggestions = isTamil
        ? ['விவசாய திட்டங்கள்', 'கல்வி உதவித்தொகை', 'என் தகுதியை சரிபார்', 'டாஷ்போர்டு போ']
        : ['Agriculture Schemes', 'Scholarships', 'Check Eligibility', 'Go to Dashboard'];
      return res.json(response);
    }

    // =============================================================
    // INTENT 6: INTELLIGENT SEMANTIC FALLBACK & DIRECT QUESTION ANSWERING
    // (If query asks about schemes/benefits -> returns eligible welfare suggestions.
    //  If query is general/open question -> answers directly WITHOUT dumping scheme cards)
    // =============================================================
    const isSchemeQuery =
      q.includes('scheme') ||
      q.includes('benefit') ||
      q.includes('subsidy') ||
      q.includes('grant') ||
      q.includes('loan') ||
      q.includes('scholarship') ||
      q.includes('eligible') ||
      q.includes('qualify') ||
      q.includes('welfare') ||
      q.includes('திட்டம்') ||
      q.includes('மானியம்') ||
      q.includes('உதவித்தொகை') ||
      q.includes('கடன்') ||
      q.includes('தகுதி');

    if (isSchemeQuery) {
      const evaluation = evaluateUserEligibility(userProfile);
      response.matchedSchemes = evaluation.schemes.slice(0, 3);

      if (isTamil) {
        response.reply =
          `நீங்கள் கேட்ட கேள்வி: "${rawMessage}"\n\n` +
          `சேவாசேதுவில் கிடைக்கக்கூடிய முக்கிய அரசு நலத்திட்டங்கள் மற்றும் தகுதி வழிகாட்டல்கள்:\n` +
          `• **விவசாய திட்டங்கள்**: பிரதமர் கிசான் (ஆண்டுக்கு ₹6,000) மற்றும் குசும் சோலார் பம்ப் மானியம்.\n` +
          `• **கல்வி உதவித்தொகை**: உயர்கல்வி போஸ்ட் மெட்ரிக் கட்டண விலக்கு மற்றும் புதுமைப் பெண் திட்டம்.\n` +
          `• **சிறு வணிகக் கடன்**: முத்ரா பிணையில்லா கடன் மற்றும் சுவநிதி திட்டம்.\n` +
          `• **இலவச மருத்துவம்**: ஆயுஷ்மான் பாரத் ₹5 இலட்சம் வரை மருத்துவக் காப்பீடு.\n\n` +
          `உங்கள் தகுதிக்கேற்ப துல்லியமாக அறிய "என் தகுதியை சரிபார்" என்று கேட்கலாம்.`;
        response.audioReply =
          `உங்கள் கேள்விக்கான அரசு நலத்திட்டங்கள் மற்றும் வழிகாட்டல்களை திரையில் காண்கிறீர்கள்.`;
      } else {
        response.reply =
          `Regarding your question: "${rawMessage}"\n\n` +
          `Here are popular government welfare opportunities available on SevaSetu:\n` +
          `• **Agriculture**: PM-KISAN (₹6,000/yr direct income support) & PM-KUSUM Solar pump subsidy.\n` +
          `• **Higher Education**: Post-Matric fee waivers, PMKVY skill certification, and Begum Hazrat Mahal.\n` +
          `• **Business Loans**: Mudra collateral-free credit up to ₹10L and PM SVANidhi micro-loans.\n` +
          `• **Free Healthcare**: Ayushman Bharat up to ₹5,00,000 per family per year.\n\n` +
          `You can ask me: **"Suggest my eligible schemes"** to evaluate your exact profile match!`;
        response.audioReply =
          `Here are key government welfare schemes. Ask me to suggest your eligible schemes for personalized matching.`;
      }

      response.suggestions = isTamil
        ? ['என் தகுதியை சரிபார்', 'விவசாய திட்டங்கள்', 'கல்வி திட்டங்கள்', 'சுயவிவரம் போ']
        : ['Suggest my eligible schemes', 'Agriculture Schemes', 'Education Schemes', 'Go to Dashboard'];
    } else {
      // General question / unknown question: reply directly to what was asked without dumping schemes!
      response.matchedSchemes = [];

      if (isTamil) {
        response.reply =
          `நீங்கள் கேட்ட கேள்வி: "${rawMessage}"\n\n` +
          `உங்கள் கேள்வியை புரிந்து கொண்டேன். நான் சேவாசேதுவின் AI அரசு நலத்திட்ட வழிகாட்டி (ARIVU AI).\n\n` +
          `நான் உங்களுக்கு உதவக்கூடிய முக்கிய சேவைகள்:\n` +
          `• 🎯 **தகுதி சரிபார்த்தல்**: "என் தகுதியை சரிபார்" என்று கூறி உங்களுக்கு ஏற்ற திட்டங்களை அறியலாம்.\n` +
          `• 📂 **துறைசார் திட்டங்கள்**: கல்வி, விவசாயம், மகளிர் நலம், முத்ரா தொழில் கடன்.\n` +
          `• 🎙️ **குரல் வழி விண்ணப்பம்**: "Apply 1" அல்லது "திட்டம் 1" என்று கூறி ஆவணமில்லா நேரடி விண்ணப்பம் செய்யலாம்.\n` +
          `• 📊 **விண்ணப்ப நிலை**: "என் விண்ணப்ப நிலை" என்று கூறி பரிசீலனை நிலையை அறியலாம்.\n\n` +
          `உங்களுக்கு எந்த குறிப்பிட்ட அரசு நலத்திட்டம் அல்லது சேவை குறித்த விவரங்கள் தேவை என்பதை தெரிவிக்கவும்!`;
        response.audioReply =
          `உங்கள் கேள்வி குறித்து புரிந்து கொண்டேன். அரசு திட்டங்கள், தகுதி சரிபார்ப்பு அல்லது விண்ணப்ப நிலைக்கு எவ்வாறு உதவ வேண்டும் என்று கூறுங்கள்.`;
      } else {
        response.reply =
          `Regarding your question: "${rawMessage}"\n\n` +
          `I understand your inquiry. I am **ARIVU AI**, your dedicated Citizen Welfare Assistant on SevaSetu.\n\n` +
          `Here is how I can best assist you:\n` +
          `• 🎯 **Check Eligibility**: Ask *"Suggest my eligible schemes"* to evaluate programs tailored to your profile.\n` +
          `• 📂 **Explore Sectors**: Ask about *Agriculture, Higher Education, Women Welfare, Business Loans, or Healthcare*.\n` +
          `• 🎙️ **Voice Application**: Say *"Apply 1"* or *"Scheme 1"* for instant paperless registration.\n` +
          `• 📊 **Track Status**: Say *"My applications"* to check ongoing department verification.\n\n` +
          `Please let me know which government scheme or service you would like to explore!`;
        response.audioReply =
          `I heard your question. Let me know if you would like me to evaluate your eligible schemes, explore specific sectors, or track an application.`;
      }

      response.suggestions = isTamil
        ? ['என் தகுதியை சரிபார்', 'கல்வி திட்டங்கள்', 'விவசாய திட்டங்கள்', 'விண்ணப்ப நிலை']
        : ['Suggest my eligible schemes', 'Education Schemes', 'Agriculture Schemes', 'Check Application Status'];
    }

    // INVARIANT: An administrator must NEVER receive personal citizen scheme cards or recommendations!
    if (userRole === 'admin') {
      response.matchedSchemes = [];
      if (response.action?.payload?.path === '/ai-recommender') {
        response.action = { type: 'NAVIGATE', payload: { path: '/admin?tab=overview&section=eligible-citizens' } };
      }
      if (!response.suggestions || response.suggestions.some((s) => s.toLowerCase().includes('agriculture') || s.toLowerCase().includes('scholarship') || s.toLowerCase().includes('விவசாய'))) {
        response.suggestions = isTamil
          ? ['தகுதியான குடிமக்கள் பட்டியல்', 'விண்ணப்பங்கள் பரிசீலனை', 'புதிய திட்டம் சேர்', 'பிளாக்செயின் தணிக்கை']
          : ['Eligible Citizens List', 'Review Applications', 'Add New Scheme', 'Blockchain Tamper Audit'];
      }
    }

    return res.json(response);
  } catch (error) {
    console.error('[ARIVU Assistant Error]:', error);
    return res.status(500).json({
      success: false,
      reply: 'An error occurred while processing your request with ARIVU AI. Please try again.',
      audioReply: 'An error occurred. Please try again.',
      error: error.message,
    });
  }
};

// Backward-compatible alias for existing callers
exports.handleSathiChat = exports.handleArivuChat;
