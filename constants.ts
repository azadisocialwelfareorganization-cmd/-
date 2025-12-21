import { AppSettings, Leader, AzadiEvent, Expenditure, Donation } from './types';

export const INITIAL_SETTINGS: AppSettings = {
  nameBn: 'আজাদী সমাজ কল্যাণ সংঘ',
  nameEn: 'Azadi Social Welfare Organization',
  sloganBn: 'ঐক্য, শিক্ষা, শান্তি, সেবা ও ক্রীড়া',
  sloganEn: 'Unity, Education, Peace, Service & Sports',
  addressBn: 'ওয়ার্ড নং ১৭, ১নং রাস্তা, মিরবক্সটুলা, সিলেট',
  addressEn: 'Ward No. 17, Road No. 1, Mirboxtula, Sylhet',
  phone: '+880 1711-975488',
  email: 'azadisocialwelfareorganization@gmail.com',
  estBn: 'স্থাপিতঃ ১০ জুন ১৯৮৮ ইং',
  estEn: 'Established: 10 June 1988',
  logoUrl: 'https://images.unsplash.com/photo-1590076202481-acdf52445e69?q=80&w=400&auto=format&fit=crop', // Professional Lotus Placeholder
  flagUrl: 'https://picsum.photos/seed/azadi-flag/200/120',
  showDonationStats: true,
  showExpenditureStats: true,
  savedLetterContent: '',
  savedLetterLeaderId: '1',
  // Home Page Defaults
  homeHeaderUrl: 'https://images.unsplash.com/photo-1542332213-31f87348057f?q=80&w=2070&auto=format&fit=crop',
  homeHeroTitleBn: 'শিক্ষা ও মানবতার সেবায় এক অনন্য অঙ্গীকার',
  homeHeroTitleEn: 'A Unique Commitment to Education and Humanity',
  homeHeroSubBn: '১৯৮৮ সাল থেকে আজাদী সমাজ কল্যাণ সংঘ সিলেটের মিরবক্সটুলা এলাকায় ঐক্য, শিক্ষা, শান্তি, সেবা ও ক্রীড়ার মূলমন্ত্র নিয়ে আর্তমানবতার সেবায় নিয়োজিত এক আদর্শ সংগঠন।',
  homeHeroSubEn: 'Since 1988, Azadi Social Welfare Organization has been working in the Mirboxtula area of Sylhet with the motto of Unity, Education, Peace, Service, and Sports.',
  // Donation Page Defaults
  donationCalligraphyUrl: 'https://images.unsplash.com/photo-1590076202481-acdf52445e69?q=80&w=2000&auto=format&fit=crop',
  donationHeroTitleBn: 'মানবতার সেবায় আপনার হাত বাড়িয়ে দিন',
  donationHeroTitleEn: 'Extend Your Helping Hand for Humanity',
  donationHeroSubBn: 'প্রতিটি ক্ষুদ্র অবদান সমাজে বড় পরিবর্তন আনে',
  donationHeroSubEn: 'Every small contribution brings big changes in society',
  donationPaymentTitleBn: 'পেমেন্ট করার পদ্ধতি',
  donationPaymentTitleEn: 'Payment Methods',
  donationPaymentSubBn: 'নিচে দেওয়া ফর্মে আপনার পেমেন্টের সঠিক তথ্য দিন যেন আমরা দ্রুত আপনার অনুদানটি যাচাই করতে পারি।',
  donationPaymentSubEn: 'Please provide correct payment details in the form below so we can verify your donation quickly.',
  // About Page CMS Properties
  aboutHeroTitleBn: 'আমাদের কথা',
  aboutHeroTitleEn: 'About Us',
  aboutHeroTagBn: 'সেবা ও কল্যাণে আমাদের অবিরাম পথচলা',
  aboutHeroTagEn: 'Our Journey for Service and Welfare',
  aboutIntroTitleBn: 'সংস্থার পরিচিতি',
  aboutIntroTitleEn: 'Organization Overview',
  aboutIntroParaBn: 'আজাদী সমাজ কল্যাণ সংঘ একটি সম্পূর্ণ অরাজনৈতিক, স্বেচ্ছাসেবী ও জনকল্যাণমূলক সংগঠন। ১৯৮৮ সাল থেকে আমরা সিলেটের মিরবক্সটুলা এলাকায় শিক্ষা, স্বাস্থ্য ও আর্তমানবতার সেবায় কাজ করে আসছি। আমাদের মূল লক্ষ্য হচ্ছে একটি সুন্দর, শিক্ষিত ও সুশৃঙ্খল সমাজ গঠন করা যেখানে মানুষের মৌলিক অধিকারসমূহ সুনিশ্চিত থাকবে।',
  aboutIntroParaEn: 'Azadi Social Welfare Organization is a completely non-political, voluntary, and public welfare organization. Since 1988, we have been working for education, health, and humanitarian service in the Mirboxtula area of Sylhet. Our main goal is to build a beautiful, educated, and disciplined society where the fundamental rights of people are ensured.',
  aboutPillarsTitleBn: 'আমাদের স্লোগানের পাঁচটি স্তম্ভ',
  aboutPillarsTitleEn: 'Five Pillars of Our Slogan',
  aboutPillars: [
    { id: 'p1', iconName: 'Unity', titleBn: 'ঐক্য', titleEn: 'Unity', descBn: 'সামাজিক উন্নয়নে সকলের সম্মিলিত শক্তি ও ঐক্যবদ্ধ প্রচেষ্টা।', descEn: 'Combined strength and united efforts for social development.' },
    { id: 'p2', iconName: 'Education', titleBn: 'শিক্ষা', titleEn: 'Education', descBn: 'মনবতার মূল হাতিয়ার হিসেবে সুশিক্ষা ও নৈতিকতার প্রসার।', descEn: 'Spreading quality education and ethics as the key tool of humanity.' },
    { id: 'p3', iconName: 'Peace', titleBn: 'শান্তি', titleEn: 'Peace', descBn: 'সমাজে শৃঙ্খলা বজায় রাখা এবং বিবাদমুক্ত ভ্রাতৃত্ব প্রতিষ্ঠা।', descEn: 'Maintaining discipline and establishing a conflict-free brotherhood.' },
    { id: 'p4', iconName: 'Service', titleBn: 'সেবা', titleEn: 'Service', descBn: 'দুস্থ ও অসহায় মানুষের পাশে দাঁড়িয়ে নিঃস্বার্থ সেবা প্রদান।', descEn: 'Providing selfless service to the poor and helpless.' },
    { id: 'p5', iconName: 'Sports', titleBn: 'ক্রীড়া', titleEn: 'Sports', descBn: 'তরুণ সমাজকে অবক্ষয় থেকে বাঁচাতে খেলাধুলার সুস্থ পরিবেশ।', descEn: 'A healthy environment for sports to save the youth from moral decay.' }
  ],
  aboutMissionTitleBn: 'আমাদের মিশন',
  aboutMissionTitleEn: 'Our Mission',
  aboutMissionDescBn: 'শিক্ষা সহায়তা, দারিদ্র্য বিমোচন এবং দুর্যোগকালীন ত্রাণ বিতরণের মাধ্যমে সমাজের অনগ্রসর জনগোষ্ঠীর জীবনযাত্রার মান উন্নয়ন করা।',
  aboutMissionDescEn: 'To improve the standard of living of the backward population through education aid, poverty alleviation, and disaster relief.',
  aboutVisionTitleBn: 'আমাদের ভিশন',
  aboutVisionTitleEn: 'Our Vision',
  aboutVisionDescBn: 'একটি আলোকিত, বৈষম্যহীন এবং আত্মনির্ভরশীল ডিজিটাল বাংলাদেশ বিনির্মাণে অন্যতম প্রধান সহযোগী সামাজিক সংগঠন হিসেবে কাজ করা।',
  aboutVisionDescEn: 'To work as one of the leading associate social organizations in building an enlightened, non-discriminatory, and self-reliant Digital Bangladesh.',
  aboutHistoryTitleBn: 'আমাদের ইতিহাস',
  aboutHistoryTitleEn: 'Our History',
  aboutHistoryPara1Bn: '১৯৮৮ সালের ১০ই জুন (২৭শে জৈষ্ঠ ১৩৯৫ বাংলা) মিরবক্সটুলা এলাকার একদল সমাজসচেতন উদ্যমী তরুণের হাত ধরে এই সংগঠনের পথচলা শুরু হয়।',
  aboutHistoryPara1En: 'On June 10, 1988 (27th Joishtho 1395 Bangla), the journey of this organization started with a group of socially conscious energetic youths.',
  aboutHistoryPara2Bn: 'দীর্ঘ তিন দশকেরও বেশি সময় ধরে আমরা অসংখ্য আর্তমানবতার সেবা, বিনামূল্যে স্বাস্থ্যসেবা, শিক্ষা বৃত্তি এবং যুব উন্নয়নে ভূমিকা রেখে চলেছি। আমাদের প্রতিটি কার্যক্রম স্বচ্ছতা এবং সততার সাথে পরিচালিত হয়।',
  aboutHistoryPara2En: 'For more than three decades, we have played a role in humanitarian service, free healthcare, scholarships, and youth development. Every activity is conducted with transparency and integrity.',
  aboutActivitiesTitleBn: 'আমাদের কার্যক্রম',
  aboutActivitiesTitleEn: 'Our Activities',
  aboutActivitiesBn: 'সামাজিক জনকল্যাণমূলক কাজ\nদরিদ্র ও মেধাবী শিক্ষার্থীদের সহায়তা\nধর্মীয় ও নৈতিক চরিত্রের উন্নয়ন\nক্রীড়া ও সাংস্কৃতিক কার্যক্রম\nকমিউনিটি সার্ভিস ও ত্রাণ সহায়তা',
  aboutActivitiesEn: 'Social Welfare Activities\nAssistance to Poor & Meritorious Students\nReligious & Moral Development\nSports & Cultural Programs\nCommunity Service & Disaster Relief',
  aboutContactTitleBn: 'যোগাযোগ ও তথ্য',
  aboutContactTitleEn: 'Contact Information',
  socialFb: 'https://facebook.com',
  socialYt: 'https://youtube.com',
  socialWa: 'https://whatsapp.com',
  showMonthlyStats: true,
  showYearlyStats: true,
  showTotalStats: true,
  showExpenseStats: true,
  // Letter Head Specific Defaults
  lhShowWatermark: true,
  lhStampUrl: '',
  lhSignatureUrl: '',
  lhSignatureType: 'draw',
  lhUseAutoStamp: true,
  lhContentBn: 'বিষয়: ........................................................\n\nজনাব,\nযথাযথ সম্মান প্রদর্শন পূর্বক বিনীত নিবেদন এই যে, আমাদের সংগঠনের পক্ষ থেকে আপনাকে সাদর আমন্ত্রণ জানানো হচ্ছে। আমরা বিশ্বাস করি আপনার উপস্থিতি আমাদের কার্যক্রমকে আরও গতিশীল করবে।\n\nধন্যবাদান্তে,\nআজাদী সমাজ কল্যাণ সংঘ।',
  lhContentEn: 'Subject: ........................................................\n\nDear Sir/Madam,\nWith due respect, we would like to inform you that our organization is inviting you to join our upcoming initiative. We believe your participation will greatly benefit our community goals.\n\nBest Regards,\nAzadi Social Welfare Organization.',
};

export const MOCK_LEADERS: Leader[] = [
  {
    id: '1',
    nameBn: 'মোঃ আব্দুর রহমান',
    nameEn: 'Md. Abdur Rahman',
    designationBn: 'সভাপতি',
    designationEn: 'President',
    photoUrl: 'https://picsum.photos/seed/leader1/400/500',
    messageBn: 'আমরা সমাজ ও আর্তমানবতার সেবায় নিবেদিত।',
    messageEn: 'We are dedicated to serving society and humanity.',
    phone: '01711-975488',
    order: 1
  }
];

export const MOCK_EVENTS: AzadiEvent[] = [
  {
    id: 'e1',
    titleBn: 'শীতব বস্ত্র বিতরণ ২০২৪',
    titleEn: 'Winter Clothes Distribution 2024',
    descriptionBn: 'শীতকালীন সময়ে দরিদ্রদের মাঝে কম্বল ও গরম কাপড় বিতরণ।',
    descriptionEn: 'Distributing blankets and winter clothes to the needy.',
    date: '২০ ডিসেম্বর ২০২৪',
    locationBn: 'মিরবক্সটুলা, সিলেট',
    locationEn: 'Mirboxtula, Sylhet',
    imageUrl: 'https://picsum.photos/seed/event1/800/400',
    status: 'upcoming'
  }
];

export const MOCK_EXPENDITURES: Expenditure[] = [
  {
    id: 'ex1',
    purposeBn: 'শিক্ষা সহায়তা',
    purposeEn: 'Education Support',
    amount: 15000,
    date: '2024-05-10',
    detailsBn: 'মেধাবী ও দরিদ্র শিক্ষার্থীদের বই এবং বেতন প্রদান।',
    detailsEn: 'Books and tuition fees for meritorious poor students.'
  },
  {
    id: 'ex2',
    purposeBn: 'চিকিৎসা সহায়তা',
    purposeEn: 'Medical Support',
    amount: 8000,
    date: '2024-04-15',
    detailsBn: 'জরুরী অস্ত্রোপচারের জন্য আর্থিক সহায়তা।',
    detailsEn: 'Financial assistance for emergency surgery.'
  },
  {
    id: 'ex3',
    purposeBn: 'শীতবস্ত্র বিতরণ',
    purposeEn: 'Winter Cloth Distribution',
    amount: 12000,
    date: '2024-01-20',
    detailsBn: '২০০ জন অসহায় মানুষের মাঝে কম্বল বিতরণ।',
    detailsEn: 'Blanket distribution among 200 helpless people.'
  }
];

export const MOCK_DONATIONS: Donation[] = [
  {
    id: 'D1',
    donorName: 'আহমেদ চৌধুরী',
    amount: 5000,
    transactionId: 'BK123456789',
    paymentMethod: 'Bkash',
    date: new Date().toISOString(),
    status: 'approved',
    phone: '01700000000',
    purpose: 'সাধারণ তহবিল',
    anonymous: false
  },
  {
    id: 'D2',
    donorName: 'Anonymous Donor',
    amount: 10000,
    transactionId: 'NG987654321',
    paymentMethod: 'Nagad',
    date: new Date().toISOString(),
    status: 'approved',
    phone: '01800000000',
    purpose: 'শিক্ষা সহায়তা',
    anonymous: true
  }
];
