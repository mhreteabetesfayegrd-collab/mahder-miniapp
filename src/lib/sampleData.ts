import type { Language, MahderDocument } from '../types/document';
import { addDaysToIso, getTodayIso } from './ethiopianCalendar';

export function buildSampleDocuments(language: Language, todayIso: string = getTodayIso()): MahderDocument[] {
  const now = new Date().toISOString();
  const isAm = language === 'am';

  return [
    {
      id: 'sample_bank_wallet',
      category: 'bank',
      title: isAm ? 'የባንክና ቴሌብር (ምሳሌ)' : 'Bank & Mobile Wallet (Sample)',
      primaryNumberLabel: isAm ? 'የሂሳብ ቁጥር' : 'Account Number',
      primaryNumber: '1000-0000-1234',
      holderName: isAm ? 'አበበ ከበደ (ምሳሌ)' : 'Abebe Kebede (Sample)',
      issuer: isAm ? 'ምሳሌ ባንክ · ቦሌ ቅርንጫፍ' : 'Sample Bank · Bole Branch',
      tags: isAm ? ['ባንክ', 'ዕለታዊ'] : ['bank', 'daily'],
      notes: isAm
        ? 'ይህ የምሳሌ ካርድ ነው — እባክዎ በራስዎ ቁጥር ይተኩት ወይም ያጥፉት።'
        : 'Fake placeholder card to test copy, mask, and QR features. Replace or delete anytime.',
      customFields: [
        {
          id: 'cf_sample_wallet',
          label: isAm ? 'ሞባይል ዋሌት ስልክ' : 'Mobile Wallet Phone',
          value: '0900 00 00 00',
          sensitive: true,
        },
        {
          id: 'cf_sample_swift',
          label: isAm ? 'ቅርንጫፍ ማስታወሻ' : 'Branch Note',
          value: isAm ? 'ቦሌ መድኃኔዓለም' : 'Bole Medhanialem',
        },
      ],
      payments: [],
      attachments: [],
      pinned: true,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_housing_rent',
      category: 'housing',
      title: isAm ? 'የቤት ኪራይና መብራት (ምሳሌ)' : 'Apartment Rent & Utility (Sample)',
      primaryNumberLabel: isAm ? 'የቆጣሪ ቁጥር' : 'Meter / Ref No.',
      primaryNumber: 'MTR-004819',
      holderName: isAm ? 'አበበ ከበደ (ምሳሌ)' : 'Abebe Kebede (Sample)',
      issuer: isAm ? 'ሰሚት አካባቢ · የግል ማስታወሻ' : 'Summit Area · Personal note',
      issueDateIso: addDaysToIso(todayIso, -180),
      expiryDateIso: addDaysToIso(todayIso, 185),
      expiryRemindDays: 30,
      tags: isAm ? ['ቤት', 'ወርሃዊ'] : ['house', 'monthly'],
      notes: isAm
        ? 'የቤት ኪራይና የወርሃዊ ወጪ ማስታወሻ። እውነተኛ መረጃ አይደለም።'
        : 'Example recurring payment reminder so you can try Mark Paid and Ethiopian calendar rollover.',
      customFields: [],
      payments: [
        {
          id: 'pay_sample_rent',
          title: isAm ? 'ወርሃዊ የቤት ኪራይ' : 'Monthly Apartment Rent',
          amount: 18000,
          currency: 'ETB',
          dueDateIso: addDaysToIso(todayIso, 5),
          recurrence: 'monthly',
          status: 'unpaid',
          remindDaysBefore: 7,
          history: [],
        },
      ],
      attachments: [],
      pinned: false,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_passport',
      category: 'travel',
      title: isAm ? 'የፓስፖርት ቅጂ (ምሳሌ)' : 'Passport Copy (Sample)',
      primaryNumberLabel: isAm ? 'የፓስፖርት ቁጥር' : 'Passport Number',
      primaryNumber: 'EP0000000',
      holderName: isAm ? 'አበበ ከበደ (ምሳሌ)' : 'Abebe Kebede (Sample)',
      issuer: isAm ? 'አዲስ አበባ (የግል ቅጂ)' : 'Addis Ababa (personal copy)',
      issueDateIso: addDaysToIso(todayIso, -1800),
      expiryDateIso: addDaysToIso(todayIso, 18),
      expiryRemindDays: 30,
      tags: isAm ? ['ጉዞ'] : ['travel'],
      notes: isAm
        ? 'ለጉዞ ቦታ መያዣና ቀን ማስታወሻ የተቀመጠ የምሳሌ ቅጂ።'
        : 'Sample expiry set 18 days from today so you can preview urgent alerts in both calendars.',
      customFields: [
        {
          id: 'cf_sample_place',
          label: isAm ? 'የትውልድ ቦታ' : 'Place of Birth',
          value: isAm ? 'አዲስ አበባ' : 'Addis Ababa',
        },
      ],
      payments: [],
      attachments: [],
      pinned: false,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_vehicle',
      category: 'vehicle',
      title: isAm ? 'የመኪና ሊብሬና ቦሎ (ምሳሌ)' : 'Vehicle Libre & Bolo (Sample)',
      primaryNumberLabel: isAm ? 'ታርጋ ቁጥር' : 'Plate Number',
      primaryNumber: 'Code 2 · AA-00000',
      holderName: isAm ? 'አበበ ከበደ (ምሳሌ)' : 'Abebe Kebede (Sample)',
      issuer: isAm ? 'ሲልቨር ኮሮላ · የግል ማስታወሻ' : 'Silver Corolla · Personal note',
      issueDateIso: addDaysToIso(todayIso, -303),
      expiryDateIso: addDaysToIso(todayIso, 62),
      expiryRemindDays: 30,
      tags: isAm ? ['መኪና'] : ['car'],
      notes: isAm
        ? 'የምርመራና የቦሎ ማስታወሻ። እውነተኛ የመኪና መረጃ አይደለም።'
        : 'Annual inspection and insurance payment reminder example. Contains no real vehicle info.',
      customFields: [
        {
          id: 'cf_sample_ins',
          label: isAm ? 'ኢንሹራንስ ፖሊሲ' : 'Insurance Policy',
          value: 'POL-SAMPLE-2019',
        },
      ],
      payments: [
        {
          id: 'pay_sample_bolo',
          title: isAm ? 'የቦሎና ኢንሹራንስ ክፍያ' : 'Annual Bolo & Insurance',
          amount: 6500,
          currency: 'ETB',
          dueDateIso: addDaysToIso(todayIso, 22),
          recurrence: 'yearly',
          status: 'unpaid',
          remindDaysBefore: 30,
          history: [],
        },
      ],
      attachments: [],
      pinned: false,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_health',
      category: 'health',
      title: isAm ? 'የጤናና የደም ዓይነት (ምሳሌ)' : 'Health & Blood Type (Sample)',
      primaryNumberLabel: isAm ? 'የካርድ ቁጥር' : 'Card Number',
      primaryNumber: 'HL-00042',
      holderName: isAm ? 'አበበ ከበደ (ምሳሌ)' : 'Abebe Kebede (Sample)',
      issuer: isAm ? 'ምሳሌ ክሊኒክ' : 'Sample Family Clinic',
      expiryDateIso: addDaysToIso(todayIso, 210),
      expiryRemindDays: 30,
      tags: isAm ? ['ጤና', 'ቤተሰብ'] : ['health', 'family'],
      notes: isAm
        ? 'በድንገተኛ ጊዜ የሚረዳ የግል ማስታወሻ።'
        : 'Handy reference card for clinics and family emergencies.',
      customFields: [
        {
          id: 'cf_sample_blood',
          label: isAm ? 'የደም ዓይነት' : 'Blood Type',
          value: 'O+',
        },
        {
          id: 'cf_sample_emerg',
          label: isAm ? 'የአደጋ ጊዜ ስልክ' : 'Emergency Contact',
          value: '0900 11 22 33',
          sensitive: true,
        },
      ],
      payments: [],
      attachments: [],
      pinned: false,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
