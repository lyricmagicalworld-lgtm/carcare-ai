import { createClient } from 'npm:@supabase/supabase-js@2';
import { GoogleGenAI } from 'npm:@google/genai@^3.6.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MODEL_ID = 'gemini-4-hydrogen';

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'כותרת קצרה וברורה בעברית המסכמת את החשבונית או התקלה (עד 60 תווים).',
    },
    input_type: {
      type: 'string',
      enum: ['חשבונית מוסך', 'תיאור נורת אזהרה / תקלה', 'הצעת מחיר / בדיקה'],
      description: 'סיווג סוג הפנייה.',
    },
    what_was_done: {
      type: 'string',
      description:
        'הסבר פשוט ובהיר בעברית מה בוצע במוסך (אם זו חשבונית) או מה משמעות התקלה / נורת האזהרה (אם זה תיאור בעיה).',
    },
    urgency: {
      type: 'string',
      enum: ['נמוכה', 'בינונית', 'גבוהה'],
      description:
        'רמת הדחיפות: נמוכה (תחזוקה שוטפת / הושלם), בינונית (מומלץ לבדוק בימים הקרובים), או גבוהה (בטיחותי / דורש טיפול מיידי).',
    },
    price_fairness: {
      type: 'string',
      description:
        'הערכת הוגנות מחיר בשוק הישראלי בש״ח אם צוין מחיר בחשבונית, או טווח עלות משוער בש״ח אם לא צוין מחיר.',
    },
    next_steps: {
      type: 'string',
      description: 'המלצה פרקטית וברורה לנהג להמשך (מה לבדוק, מתי לפנות למוסך, על מה להקפיד).',
    },
    key_points: {
      type: 'array',
      items: { type: 'string' },
      description: '2 עד 4 נקודות תמציתיות ושימושיות בעברית על החלקים, הבדיקות או סימני האזהרה.',
    },
    suggested_category: {
      type: 'string',
      enum: ['טיפול תקופתי', 'בלמים/צמיגים', 'תיקון תקלה', 'ביטוח/טסט'],
      description: 'הקטגוריה המתאימה ביותר לתיעוד בהיסטוריית הטיפולים.',
    },
    detected_cost_ils: {
      type: 'integer',
      description: 'הסכום הכולל בש״ח מתוך החשבונית כמספר שלם (או 0 אם לא צוין סכום).',
    },
  },
  required: [
    'title',
    'input_type',
    'what_was_done',
    'urgency',
    'price_fairness',
    'next_steps',
    'key_points',
    'suggested_category',
  ],
};

const SYSTEM_INSTRUCTION = `אתה יועץ תחזוקת רכב מומחה של CarCare AI עבור נהגים בישראל.
תפקידך לנתח טקסט מחשבוניות מוסך, הצעות מחיר או תיאורים של נורות אזהרה ותקלות רכב, ולהסביר אותם בעברית פשוטה, אמינה, בגובה העיניים וללא ז'רגון מיותר.

הנחיות:
- התאם הערכות מחיר והוגנות לשוק המוסכים בישראל (בש״ח, כולל מע״מ כשמקובל).
- קבע את urgency בדיוק לאחד מהערכים: "נמוכה", "בינונית", או "גבוהה".
  - חשבונית על טיפול שכבר בוצע ותקין לרוב תהיה "נמוכה" (אלא אם מצוינת בעיה דחופה שנותרה פתוחה).
  - נורה כתומה / תקלה לא בטיחותית מיידית תהיה לרוב "בינונית".
  - תקלות בטיחות (בלמים לא תקינים, נורה אדומה, התחממות מנוע, סכנת נסיעה) יהיו "גבוהה".
- החזר תמיד JSON תקני התואם בדיוק לסכמה שהוגדרה.`;

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function normalizeUrgency(value: unknown): 'נמוכה' | 'בינונית' | 'גבוהה' {
  const raw = String(value ?? '').trim();
  if (raw.includes('גבוה')) return 'גבוהה';
  if (raw.includes('בינונ')) return 'בינונית';
  if (raw.includes('נמוכ')) return 'נמוכה';
  return 'בינונית';
}

const VALID_CATEGORIES = new Set([
  'טיפול תקופתי',
  'בלמים/צמיגים',
  'תיקון תקלה',
  'ביטוח/טסט',
]);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'נדרשת התחברות לחשבון כדי להפעיל את מנתח ה-AI.' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: 'הגדרות Supabase חסרות בסביבת השרת.' }, 500);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'פג תוקף ההתחברות או שאין הרשאה. התחברו מחדש ונסו שוב.' }, 401);
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return jsonResponse(
        { error: 'מפתח GEMINI_API_KEY אינו מוגדר ב-Secrets של Supabase.' },
        500
      );
    }

    let body: { text?: unknown; vehicle?: Record<string, unknown> } = {};
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: 'גוף הבקשה אינו JSON תקין.' }, 400);
    }

    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) {
      return jsonResponse({ error: 'יש להזין טקסט של חשבונית או תיאור תקלה.' }, 400);
    }
    if (text.length > 8000) {
      return jsonResponse({ error: 'הטקסט ארוך מדי (מקסימום 8,000 תווים).' }, 400);
    }

    const vehicle = body.vehicle && typeof body.vehicle === 'object' ? body.vehicle : null;
    const vehicleContextParts: string[] = [];
    if (vehicle?.makeModel || vehicle?.name) {
      vehicleContextParts.push(`דגם רכב: ${String(vehicle.makeModel || vehicle.name)}`);
    }
    if (vehicle?.year) {
      vehicleContextParts.push(`שנת ייצור: ${String(vehicle.year)}`);
    }
    if (vehicle?.odometer !== undefined && vehicle?.odometer !== null) {
      vehicleContextParts.push(`קילומטראז׳ נוכחי: ${Number(vehicle.odometer).toLocaleString('he-IL')} ק״מ`);
    }

    const userPrompt = [
      vehicleContextParts.length > 0 ? `פרטי הרכב:\n${vehicleContextParts.join(' | ')}` : '',
      `הטקסט לניתוח:\n${text}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });

    const interaction = await ai.interactions.create({
      model: MODEL_ID,
      system_instruction: SYSTEM_INSTRUCTION,
      input: userPrompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ANALYSIS_RESPONSE_SCHEMA,
      },
      generation_config: {
        max_output_tokens: 1500,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return jsonResponse({ error: 'המודל לא החזיר תשובה. נסו שוב.' }, 502);
    }

    const parsed = JSON.parse(rawText);

    const normalized = {
      title: String(parsed.title || 'ניתוח חשבונית / תקלה').trim(),
      input_type: String(parsed.input_type || 'ניתוח CarCare AI').trim(),
      what_was_done: String(parsed.what_was_done || '').trim(),
      urgency: normalizeUrgency(parsed.urgency),
      price_fairness: String(parsed.price_fairness || '').trim(),
      next_steps: String(parsed.next_steps || '').trim(),
      key_points: Array.isArray(parsed.key_points)
        ? parsed.key_points.map((item: unknown) => String(item).trim()).filter(Boolean)
        : [],
      suggested_category: VALID_CATEGORIES.has(String(parsed.suggested_category))
        ? String(parsed.suggested_category)
        : 'תיקון תקלה',
      detected_cost_ils:
        typeof parsed.detected_cost_ils === 'number' && parsed.detected_cost_ils > 0
          ? Math.round(parsed.detected_cost_ils)
          : null,
      model: MODEL_ID,
    };

    return jsonResponse(normalized, 200);
  } catch (err) {
    console.error('analyze-receipt error:', err);
    const message = err instanceof Error ? err.message : 'שגיאה פנימית בשרת הניתוח.';
    return jsonResponse({ error: `שגיאה בניתוח מול Gemini: ${message}` }, 500);
  }
});
