import { supabase } from '../lib/supabaseClient';

/**
 * Translate common Supabase/network error messages into clear Hebrew for the UI.
 */
export function translateSupabaseError(error, fallback = 'אירעה שגיאה בתקשורת עם השרת. נסו שוב.') {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'אין חיבור לאינטרנט כרגע. בדקו את החיבור לרשת ונסו שוב.';
  }
  if (!error) return fallback;
  const msg = String(error.message || error.error_description || error).toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return 'האימייל או הסיסמה אינם נכונים. בדקו את הפרטים ונסו שוב.';
  }
  if (msg.includes('email not confirmed')) {
    return 'יש לאשר את כתובת האימייל לפני ההתחברות (בדקו את תיבת הדואר הנכנס או הספאם).';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'כתובת האימייל כבר רשומה במערכת. עברו ללשונית "התחברות".';
  }
  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return 'הסיסמה חייבת להכיל לפחות 6 תווים.';
  }
  if (msg.includes('unable to validate email address') || msg.includes('invalid email')) {
    return 'כתובת האימייל שהוזנה אינה תקינה.';
  }
  if (msg.includes('jwt expired') || msg.includes('invalid jwt') || msg.includes('unauthorized')) {
    return 'פג תוקף החיבור לחשבון. התנתקו והתחברו מחדש כדי להמשיך.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('429')) {
    return 'בוצעו יותר מדי ניסיונות בזמן קצר. המתינו מספר שניות ונסו שוב.';
  }
  if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('aborted')) {
    return 'הבקשה ארכה זמן רב מדי. בדקו את החיבור לרשת ונסו שוב.';
  }
  if (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('functionsfetcherror') ||
    msg.includes('load failed')
  ) {
    return 'בעיית חיבור לרשת. בדקו את החיבור לאינטרנט ונסו שוב.';
  }
  if (msg.includes('row-level security') || msg.includes('permission denied')) {
    return 'אין הרשאה לבצע פעולה זו. ודאו שאתם מחוברים לחשבון.';
  }
  if (
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('internal server error') ||
    msg.includes('service unavailable')
  ) {
    return 'שרת השירות אינו זמין כרגע. נסו שוב בעוד מספר רגעים.';
  }

  return error.message ? `${fallback} (${error.message})` : fallback;
}

export function mapVehicleFromDb(row) {
  const nickname = row.nickname?.trim() || '';
  const makeModel = row.make_model?.trim() || '';
  let displayName = 'רכב ללא שם';
  if (nickname && makeModel) {
    displayName = nickname === makeModel ? nickname : `${nickname} (${makeModel})`;
  } else if (nickname || makeModel) {
    displayName = nickname || makeModel;
  }

  return {
    id: row.id,
    userId: row.user_id,
    nickname,
    makeModel,
    name: displayName,
    year: Number(row.year) || new Date().getFullYear(),
    odometer: Number(row.current_km) || 0,
    plate: row.license_plate_dummy?.trim() || '00-000-00 (דמה)',
  };
}

export function mapTreatmentFromDb(row) {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    userId: row.user_id,
    date: row.service_date,
    odometer: Number(row.km_at_service) || 0,
    category: row.category || 'טיפול תקופתי',
    cost: Number(row.cost) || 0,
    title: row.ai_summary?.trim() || 'טיפול רכב',
    notes: row.raw_receipt_text?.trim() || '',
    rawReceiptText: row.raw_receipt_text?.trim() || '',
    aiSummary: row.ai_summary?.trim() || '',
  };
}

export function mapReminderFromDb(row) {
  const dueKm = row.due_km !== null && row.due_km !== undefined ? Number(row.due_km) : null;
  const dueDate = row.due_date || null;

  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    userId: row.user_id,
    title: row.title,
    type: dueKm !== null && !dueDate ? 'km' : 'date',
    dueDate,
    dueKm,
    isCompleted: Boolean(row.is_completed),
    notes: '',
  };
}

export async function fetchUserAppData(userId) {
  const [vehiclesRes, logsRes, remindersRes] = await Promise.all([
    supabase
      .from('vehicles')
      .select('id, user_id, nickname, make_model, year, current_km, license_plate_dummy')
      .eq('user_id', userId)
      .order('id', { ascending: true }),
    supabase
      .from('maintenance_logs')
      .select('id, vehicle_id, user_id, service_date, km_at_service, category, cost, raw_receipt_text, ai_summary')
      .eq('user_id', userId)
      .order('service_date', { ascending: false }),
    supabase
      .from('reminders')
      .select('id, vehicle_id, user_id, title, due_date, due_km, is_completed')
      .eq('user_id', userId)
      .eq('is_completed', false)
      .order('id', { ascending: false }),
  ]);

  if (vehiclesRes.error) throw vehiclesRes.error;
  if (logsRes.error) throw logsRes.error;
  if (remindersRes.error) throw remindersRes.error;

  return {
    vehicles: (vehiclesRes.data || []).map(mapVehicleFromDb),
    treatments: (logsRes.data || []).map(mapTreatmentFromDb),
    reminders: (remindersRes.data || []).map(mapReminderFromDb),
  };
}

export async function analyzeReceiptWithGemini(text, vehicle) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('אין חיבור לאינטרנט כרגע. בדקו את החיבור לרשת ונסו שוב.');
  }

  let invokeResult;
  try {
    invokeResult = await supabase.functions.invoke('analyze-receipt', {
      body: {
        text,
        vehicle: vehicle
          ? {
              name: vehicle.name,
              makeModel: vehicle.makeModel,
              year: vehicle.year,
              odometer: vehicle.odometer,
            }
          : null,
      },
    });
  } catch (err) {
    throw new Error(
      translateSupabaseError(err, 'לא ניתן להתחבר לשרת הניתוח (analyze-receipt). נסו שוב.')
    );
  }

  const { data, error } = invokeResult || {};

  if (error) {
    let serverMessage = '';
    const status = error.context?.status;

    try {
      if (error.context && typeof error.context.clone === 'function') {
        const cloned = error.context.clone();
        const errBody = await cloned.json();
        serverMessage = errBody?.error || '';
      } else if (error.context && typeof error.context.json === 'function') {
        const errBody = await error.context.json();
        serverMessage = errBody?.error || '';
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }

    if (serverMessage) {
      throw new Error(serverMessage);
    }

    if (status === 401) {
      throw new Error('פג תוקף ההתחברות או שאין הרשאה. התנתקו והתחברו מחדש ונסו שוב.');
    }
    if (status === 429) {
      throw new Error('בוצעו יותר מדי בקשות ניתוח בזמן קצר. המתינו מספר שניות ונסו שוב.');
    }
    if (typeof status === 'number' && status >= 500) {
      throw new Error('שרת הניתוח נתקל בתקלה זמנית. נסו שוב בעוד מספר רגעים.');
    }

    const rawMsg = String(error.message || '').toLowerCase();
    if (
      rawMsg.includes('failed to send a request') ||
      rawMsg.includes('failed to fetch') ||
      rawMsg.includes('functionsfetcherror')
    ) {
      throw new Error(
        'לא ניתן להגיע לפונקציית השרת analyze-receipt. בדקו את החיבור לאינטרנט או נסו שוב בעוד רגע.'
      );
    }

    throw new Error(translateSupabaseError(error, 'אירעה שגיאה בניתוח הטקסט מול Gemini AI.'));
  }

  if (data && typeof data === 'object' && typeof data.error === 'string' && data.error) {
    throw new Error(data.error);
  }

  if (!data || typeof data !== 'object' || !data.what_was_done) {
    throw new Error('התקבלה תשובה חלקית או לא תקינה משרת הניתוח. נסו שוב.');
  }

  return data;
}

export async function createVehicle(userId, vehicleInput) {
  const payload = {
    user_id: userId,
    nickname: vehicleInput.nickname.trim() || vehicleInput.makeModel.trim(),
    make_model: vehicleInput.makeModel.trim(),
    year: Number(vehicleInput.year),
    current_km: Math.round(Number(vehicleInput.odometer) || 0),
    license_plate_dummy: vehicleInput.plate?.trim() || '00-999-00 (דמה)',
  };

  const { data, error } = await supabase
    .from('vehicles')
    .insert(payload)
    .select('id, user_id, nickname, make_model, year, current_km, license_plate_dummy')
    .single();

  if (error) throw error;
  return mapVehicleFromDb(data);
}

export async function updateVehicleOdometer(userId, vehicleId, newOdometer) {
  const { data, error } = await supabase
    .from('vehicles')
    .update({ current_km: Math.round(Number(newOdometer)) })
    .eq('id', vehicleId)
    .eq('user_id', userId)
    .select('id, user_id, nickname, make_model, year, current_km, license_plate_dummy')
    .single();

  if (error) throw error;
  return mapVehicleFromDb(data);
}

export async function createMaintenanceLog(userId, treatmentInput) {
  const payload = {
    user_id: userId,
    vehicle_id: treatmentInput.vehicleId,
    service_date: treatmentInput.date,
    km_at_service: Math.round(Number(treatmentInput.odometer) || 0),
    category: treatmentInput.category,
    cost: Math.round(Number(treatmentInput.cost) || 0),
    ai_summary: treatmentInput.title.trim(),
    raw_receipt_text: treatmentInput.notes?.trim() || '',
  };

  const { data, error } = await supabase
    .from('maintenance_logs')
    .insert(payload)
    .select('id, vehicle_id, user_id, service_date, km_at_service, category, cost, raw_receipt_text, ai_summary')
    .single();

  if (error) throw error;
  return mapTreatmentFromDb(data);
}

export async function deleteMaintenanceLog(userId, treatmentId) {
  const { error } = await supabase
    .from('maintenance_logs')
    .delete()
    .eq('id', treatmentId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function createReminder(userId, reminderInput) {
  const payload = {
    user_id: userId,
    vehicle_id: reminderInput.vehicleId,
    title: reminderInput.title.trim(),
    due_date: reminderInput.type === 'date' ? reminderInput.dueDate : null,
    due_km: reminderInput.type === 'km' ? Math.round(Number(reminderInput.dueKm)) : null,
    is_completed: false,
  };

  const { data, error } = await supabase
    .from('reminders')
    .insert(payload)
    .select('id, vehicle_id, user_id, title, due_date, due_km, is_completed')
    .single();

  if (error) throw error;
  return mapReminderFromDb(data);
}

export async function completeReminder(userId, reminderId) {
  const { error } = await supabase
    .from('reminders')
    .update({ is_completed: true })
    .eq('id', reminderId)
    .eq('user_id', userId);

  if (error) throw error;
}

function offsetDateISO(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0];
}

function pastDateWithinCurrentYear(daysAgo) {
  const now = new Date();
  const d = new Date(now);
  d.setDate(now.getDate() - daysAgo);
  if (d.getFullYear() < now.getFullYear()) {
    return `${now.getFullYear()}-01-15`;
  }
  return d.toISOString().split('T')[0];
}

/**
 * Seed 1 sample vehicle, 3 maintenance logs, and 2 reminders for a newly registered user.
 */
export async function seedDemoVehicleData(userId) {
  const vehicle = await createVehicle(userId, {
    nickname: 'רכב משפחתי',
    makeModel: 'טויוטה קורולה',
    year: 2018,
    odometer: 95000,
    plate: '00-123-00 (דמה)',
  });

  const logsPayload = [
    {
      user_id: userId,
      vehicle_id: vehicle.id,
      service_date: pastDateWithinCurrentYear(28),
      km_at_service: 92400,
      category: 'בלמים/צמיגים',
      cost: 1150,
      ai_summary: 'החלפת רפידות בלם קדמיות ואיזון גלגלים',
      raw_receipt_text: 'מוסך הצפון המורשה · רפידות מקוריות + בדיקת עובי צלחות בלם (תקינות).',
    },
    {
      user_id: userId,
      vehicle_id: vehicle.id,
      service_date: pastDateWithinCurrentYear(95),
      km_at_service: 89800,
      category: 'טיפול תקופתי',
      cost: 980,
      ai_summary: 'טיפול 90,000 ק"מ — שמן, מסננים ונוזל בלמים',
      raw_receipt_text: 'מרכז שירות דרך · החלפת שמן סינתטי מלא 5W30, מסנן שמן, מסנן אוויר ומסנן מזגן.',
    },
    {
      user_id: userId,
      vehicle_id: vehicle.id,
      service_date: pastDateWithinCurrentYear(165),
      km_at_service: 86200,
      category: 'תיקון תקלה',
      cost: 720,
      ai_summary: 'החלפת מצבר 60Ah ובדיקת טעינת אלטרנטור',
      raw_receipt_text: 'חשמל רכב אקספרס · מצבר חדש עם אחריות ל-24 חודשים. טעינה נמדדה תקינה (14.2V).',
    },
  ];

  const remindersPayload = [
    {
      user_id: userId,
      vehicle_id: vehicle.id,
      title: 'מבחן רישוי שנתי (טסט)',
      due_date: offsetDateISO(19),
      due_km: null,
      is_completed: false,
    },
    {
      user_id: userId,
      vehicle_id: vehicle.id,
      title: 'טיפול גדול 100,000 ק"מ',
      due_date: null,
      due_km: 100000,
      is_completed: false,
    },
  ];

  const [logsRes, remindersRes] = await Promise.all([
    supabase
      .from('maintenance_logs')
      .insert(logsPayload)
      .select('id, vehicle_id, user_id, service_date, km_at_service, category, cost, raw_receipt_text, ai_summary'),
    supabase
      .from('reminders')
      .insert(remindersPayload)
      .select('id, vehicle_id, user_id, title, due_date, due_km, is_completed'),
  ]);

  if (logsRes.error) throw logsRes.error;
  if (remindersRes.error) throw remindersRes.error;

  return {
    vehicles: [vehicle],
    treatments: (logsRes.data || []).map(mapTreatmentFromDb),
    reminders: (remindersRes.data || []).map(mapReminderFromDb),
  };
}
