
export type Language = 'bn' | 'en';
export type Role = 'ADMIN' | 'MODERATOR' | 'VIEWER';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
}

export interface Leader {
  id: string;
  nameBn: string;
  nameEn: string;
  designationBn: string;
  designationEn: string;
  photoUrl: string;
  messageBn: string;
  messageEn: string;
  phone: string;
  order: number;
}

export interface AzadiEvent {
  id: string;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  descriptionEn: string;
  date: string;
  locationBn: string;
  locationEn: string;
  imageUrl: string;
  status: 'upcoming' | 'completed';
}

export interface Donation {
  id: string;
  donorName: string;
  amount: number;
  transactionId: string;
  paymentMethod: string;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
  phone: string;
  purpose: string;
  anonymous: boolean;
  email?: string;
  proofUrl?: string;
  createdAt?: any;
}

// Added Pillar interface for AppSettings
export interface Pillar {
  id: string;
  iconName: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
}

export interface AppSettings {
  nameBn: string;
  nameEn: string;
  sloganBn: string;
  sloganEn: string;
  addressBn: string;
  addressEn: string;
  phone: string;
  email: string;
  estBn: string;
  estEn: string;
  logoUrl: string;
  flagUrl: string;
  // Letterhead Assets
  lhStampBn: string;
  lhStampEn: string;
  lhSignatureBn: string;
  lhSignatureEn: string;
  lhContentBn: string;
  lhContentEn: string;
  // Home Page Dynamic Content
  homeHeaderUrl: string;
  homeHeroTitleBn: string;
  homeHeroTitleEn: string;
  homeHeroSubBn: string;
  homeHeroSubEn: string;
  // Donation Page Content
  donationCalligraphyUrl: string;
  donationHeroTitleBn: string;
  donationHeroTitleEn: string;
  donationHeroSubBn: string;
  donationHeroSubEn: string;
  // Added properties used in constants.ts to resolve "does not exist in type" errors
  showDonationStats: boolean;
  showExpenditureStats: boolean;
  savedLetterContent: string;
  savedLetterLeaderId: string;
  donationPaymentTitleBn: string;
  donationPaymentTitleEn: string;
  donationPaymentSubBn: string;
  donationPaymentSubEn: string;
  aboutHeroTitleBn: string;
  aboutHeroTitleEn: string;
  aboutHeroTagBn: string;
  aboutHeroTagEn: string;
  aboutIntroTitleBn: string;
  aboutIntroTitleEn: string;
  aboutIntroParaBn: string;
  aboutIntroParaEn: string;
  aboutPillarsTitleBn: string;
  aboutPillarsTitleEn: string;
  aboutPillars: Pillar[];
  aboutMissionTitleBn: string;
  aboutMissionTitleEn: string;
  aboutMissionDescBn: string;
  aboutMissionDescEn: string;
  aboutVisionTitleBn: string;
  aboutVisionTitleEn: string;
  aboutVisionDescBn: string;
  aboutVisionDescEn: string;
  aboutHistoryTitleBn: string;
  aboutHistoryTitleEn: string;
  aboutHistoryPara1Bn: string;
  aboutHistoryPara1En: string;
  aboutHistoryPara2Bn: string;
  aboutHistoryPara2En: string;
  aboutActivitiesTitleBn: string;
  aboutActivitiesTitleEn: string;
  aboutActivitiesBn: string;
  aboutActivitiesEn: string;
  aboutContactTitleBn: string;
  aboutContactTitleEn: string;
  socialFb: string;
  socialYt: string;
  socialWa: string;
  showMonthlyStats: boolean;
  showYearlyStats: boolean;
  showTotalStats: boolean;
  showExpenseStats: boolean;
  lhShowWatermark: boolean;
  lhStampUrl: string;
  lhSignatureUrl: string;
  lhSignatureType: string;
  lhUseAutoStamp: boolean;
}
