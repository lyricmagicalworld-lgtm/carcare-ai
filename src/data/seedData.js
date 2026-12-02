export const TREATMENT_CATEGORIES = [
  'טיפול תקופתי',
  'בלמים/צמיגים',
  'תיקון תקלה',
  'ביטוח/טסט',
];

export const CATEGORY_STYLES = {
  'טיפול תקופתי': {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    bar: 'bg-sky-500',
  },
  'בלמים/צמיגים': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-amber-500',
  },
  'תיקון תקלה': {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    bar: 'bg-rose-500',
  },
  'ביטוח/טסט': {
    badge: 'bg-teal-50 text-teal-700 border-teal-200',
    bar: 'bg-teal-500',
  },
};

function offsetDateISO(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0];
}

function currentYearDateISO(month, day) {
  const now = new Date();
  const year = now.getFullYear();
  const candidate = new Date(year, month - 1, day);
  if (candidate > now) {
    // Keep historical records in the past within the current year if possible, or earlier in the year
    const past = new Date(now);
    past.setDate(now.getDate() - 35);
    return past.toISOString().split('T')[0];
  }
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function createInitialSeedData() {
  return {
    activeVehicleId: 'car-family-2018',
    vehicles: [
      {
        id: 'car-family-2018',
        name: 'רכב משפחתי (טויוטה קורולה)',
        year: 2018,
        plate: '00-123-00 (דמה)',
        fuelType: 'בנזין 1.6',
        odometer: 95000,
        color: 'כסוף מטאלי',
      },
      {
        id: 'car-compact-2021',
        name: 'רכב משני (יונדאי i20)',
        year: 2021,
        plate: '00-456-00 (דמה)',
        fuelType: 'בנזין 1.0 טורבו',
        odometer: 58400,
        color: 'לבן פנינה',
      },
    ],
    treatments: [
      {
        id: 'tr-1',
        vehicleId: 'car-family-2018',
        date: currentYearDateISO(9, 14),
        category: 'בלמים/צמיגים',
        title: 'החלפת רפידות בלם קדמיות ואיזון גלגלים',
        odometer: 92400,
        cost: 1150,
        garage: 'מוסך הצפון המורשה',
        notes: 'רפידות מקוריות + בדיקת עובי צלחות בלם (תקינות).',
      },
      {
        id: 'tr-2',
        vehicleId: 'car-family-2018',
        date: currentYearDateISO(5, 3),
        category: 'טיפול תקופתי',
        title: 'טיפול 90,000 ק"מ — שמן, מסננים ונוזל בלמים',
        odometer: 89800,
        cost: 980,
        garage: 'מרכז שירות דרך',
        notes: 'החלפת שמן סינתטי מלא 5W30, מסנן שמן, מסנן אוויר ומסנן מזגן.',
      },
      {
        id: 'tr-3',
        vehicleId: 'car-family-2018',
        date: currentYearDateISO(2, 18),
        category: 'תיקון תקלה',
        title: 'החלפת מצבר 60Ah ובדיקת טעינת אלטרנטור',
        odometer: 86200,
        cost: 720,
        garage: 'חשמל רכב אקספרס',
        notes: 'מצבר חדש עם אחריות ל-24 חודשים. טעינה נמדדה תקינה (14.2V).',
      },
      {
        id: 'tr-4',
        vehicleId: 'car-compact-2021',
        date: currentYearDateISO(7, 10),
        category: 'טיפול תקופתי',
        title: 'טיפול 55,000 ק"מ שנתי',
        odometer: 55100,
        cost: 840,
        garage: 'מוסך השלום',
        notes: 'החלפת שמן מנוע, פילטר שמן ובדיקת מערכת קירור.',
      },
      {
        id: 'tr-5',
        vehicleId: 'car-compact-2021',
        date: currentYearDateISO(3, 22),
        category: 'ביטוח/טסט',
        title: 'מבחן רישוי שנתי (טסט) ואגרת רישוי',
        odometer: 51900,
        cost: 1380,
        garage: 'מכון רישוי מרכז',
        notes: 'עבר טסט במכה ראשונה ללא הערות.',
      },
    ],
    reminders: [
      {
        id: 'rem-1',
        vehicleId: 'car-family-2018',
        title: 'מבחן רישוי שנתי (טסט)',
        type: 'date',
        dueDate: offsetDateISO(19),
        dueKm: null,
        category: 'ביטוח/טסט',
        notes: 'לוודא ביטוח חובה בתוקף, מגבים תקינים ואפוד זוהר ברכב.',
      },
      {
        id: 'rem-2',
        vehicleId: 'car-family-2018',
        title: 'טיפול גדול 100,000 ק"מ',
        type: 'km',
        dueDate: null,
        dueKm: 100000,
        category: 'טיפול תקופתי',
        notes: 'כולל החלפת שמן, פילטרים, בדיקת מצתים ורצועת אביזרים.',
      },
      {
        id: 'rem-3',
        vehicleId: 'car-compact-2021',
        title: 'טיפול 60,000 ק"מ',
        type: 'km',
        dueDate: null,
        dueKm: 60000,
        category: 'טיפול תקופתי',
        notes: 'בדיקת בלמים ונוזל קירור במסגרת הטיפול.',
      },
    ],
  };
}

export const ANALYZER_PRESETS = [
  {
    id: 'preset-service-100k',
    label: 'חשבונית טיפול 100,000',
    text: 'חשבונית מוסך: טיפול 100,000 ק"מ, החלפת שמן מנוע סינתטי 5W30 (4.2 ליטר), מסנן שמן מקורי, מסנן אוויר, מסנן מזגן פחם פעיל, בדיקת בלמים ונוזלים. סה"כ לתשלום כולל מע"מ: 1,190 ש"ח.',
  },
  {
    id: 'preset-check-engine',
    label: 'נורת בדוק מנוע (כתומה)',
    text: 'נדלקה הבוקר נורת אזהרה כתומה בצורת מנוע (Check Engine) בלוח השעונים. הרכב נוסע כרגיל אבל מרגיש קצת רעידות קלות בעמידה ברמזור.',
  },
  {
    id: 'preset-brakes',
    label: 'חשבונית בלמים וצלחות',
    text: 'החלפת סט רפידות בלם קדמיות + זוג צלחות בלם קדמיות מאווררות + ניקוז אוויר והוספת נוזל בלמים DOT4 + עבודה. סה"כ: 1,680 ש"ח.',
  },
  {
    id: 'preset-tpms-battery',
    label: 'נורת לחץ אוויר בצמיגים',
    text: 'נדלקה נורת צמיג צהובה עם סימן קריאה באמצע הנסיעה. בדקתי ויזואלית ואין פנצ׳ר בולט, אבל הרגשתי משיכה קלה ימינה.',
  },
];
