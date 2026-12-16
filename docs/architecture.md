# ארכיטקטורת מערכת — CarCare AI

מסמך זה מתאר את זרימת הנתונים המרכזית ואת מבנה בסיס הנתונים של אפליקציית **CarCare AI**.

---

## זרימת נתונים מקצה לקצה

```mermaid
flowchart LR
  SPA["React SPA (Vite + Tailwind RTL)"] -->|"אימות משתמש (JWT)"| Auth["Supabase Auth"]
  SPA -->|"CRUD רכבים, טיפולים ותזכורות"| DB["Supabase PostgreSQL (RLS)"]
  SPA -->|"קריאת POST מאומתת"| Edge["Edge Function: analyze-receipt"]
  Edge -->|"אימות טוקן משתמש"| Auth
  Edge -->|"ניתוח מובנה (JSON Schema)"| Gemini["Gemini API"]
  Gemini -->|"סיכום, דחיפות, הערכת מחיר והמלצות"| Edge
  Edge -->|"תוצאה מובנית בעברית"| SPA
```

### תיאור הרכיבים בזרימה

1. **React SPA (`src/`)**: ממשק משתמש בעברית (RTL מלא) עם חלוקת צ'אנקים (`React.lazy` + `Suspense`), אימות טפסים בצד לקוח ועדכון מד אוץ אוטומטי בעת הזנת טיפול חדש.
2. **Supabase Auth & PostgreSQL**: אימות משתמשים מבוסס סשן ו-JWT, ושמירת הנתונים תחת מדיניות Row-Level Security (`user_id`).
3. **Edge Function (`supabase/functions/analyze-receipt`)**: מאמתת את זהות המשתמש מול Supabase Auth, מוסיפה הקשר של הרכב הפעיל, ושולחת את טקסט החשבונית או תיאור התקלה ל-Gemini API בצורה מאובטחת (ללא חשיפת מפתח ה-API לדפדפן).
4. **Gemini API**: מחזירה פלט JSON מובנה הכולל כותרת, סוג פנייה, פירוט העבודה, רמת דחיפות, הערכת הוגנות מחיר, צעדים להמשך, קטגוריה מומלצת ועלות שזוהתה.

---

## מבנה הטבלאות והקשרים בבסיס הנתונים

לכל רכב בטבלת `vehicles` קיים קשר **אחד-לרבים (1:N)** אל תיעוד הטיפולים (`maintenance_logs`) ואל התזכורות (`reminders`).

```mermaid
erDiagram
  vehicles ||--o{ maintenance_logs : "1:N לרכב יש טיפולים רבים"
  vehicles ||--o{ reminders : "1:N לרכב יש תזכורות רבות"

  vehicles {
    bigint id PK
    uuid user_id
    text nickname
    text make_model
    int year
    int current_km
    text license_plate_dummy
  }

  maintenance_logs {
    bigint id PK
    bigint vehicle_id FK
    uuid user_id
    date service_date
    int km_at_service
    text category
    int cost
    text ai_summary
    text raw_receipt_text
  }

  reminders {
    bigint id PK
    bigint vehicle_id FK
    uuid user_id
    text title
    date due_date
    int due_km
    boolean is_completed
  }
```

### פירוט הטבלאות

- **`vehicles`**: מייצגת רכב בבעלות המשתמש (`user_id`), וכוללת כינוי (`nickname`), יצרן ודגם (`make_model`), שנת ייצור (`year`), קילומטראז' עדכני (`current_km`) ומספר רישוי דמה (`license_plate_dummy`).
- **`maintenance_logs`**: משויכת לרכב ספציפי דרך `vehicle_id` (קשר `1:N`). שומרת תאריך טיפול (`service_date`), קילומטראז' בעת הטיפול (`km_at_service`), קטגוריה (`category`), עלות (`cost`), סיכום קצר (`ai_summary`) והערות/טקסט חשבונית (`raw_receipt_text`). שמירת טיפול עם `km_at_service` גבוה מ-`current_km` מעדכנת אוטומטית את `vehicles.current_km`.
- **`reminders`**: משויכת לרכב ספציפי דרך `vehicle_id` (קשר `1:N`). תומכת במעקב לפי תאריך (`due_date`) או לפי יעד קילומטראז' (`due_km`), ובסימון השלמה (`is_completed`).

---

## תמיכה בעברית (RTL) ונגישות לפי ת״י 5568 (WCAG 2.0 AA)

הממשק מותאם באופן מלא לשפה העברית ולדרישות התקן הישראלי לנגישות אתרים (**ת״י 5568**) ברמת **WCAG 2.0 AA**:

- **כיווניות (RTL) ופריסה לוגית**: העמוד מוגדר עם `lang="he"` ו-`dir="rtl"` בקובץ `index.html`. עיצוב הריווחים והיישור עושה שימוש במאפייני CSS לוגיים (`start`/`end`, `ps`/`pe`, `text-start`), ואייקונים כיווניים מותאמים לכיוון הקריאה העברי. שדות אימייל, טלפון, קישורים ומספרי רישוי נשמרים בכיווניות `dir="ltr"`.
- **ניגודיות וקריאות במובייל**: כל זוגות הצבעים (טקסט, כפתורים, תגי סטטוס וטקסט משני) עומדים ביחס ניגודיות AA (לפחות 4.5:1 לטקסט רגיל), וכל שדות הקלט, הבחירה והטקסט מוגדרים בגודל גופן של לפחות `16px` (`text-base`) למניעת זום אוטומטי בטלפונים ניידים.
- **ניווט מקלדת, פוקוס ותגיות נגישות**: קיים קישור "דלג לתוכן הראשי", תמיכה מלאה בניווט עם `Tab` / `Shift+Tab` / `Escape` ומסגרת מיקוד בולטת (`focus-visible`), לכידת מיקוד אוטומטית בחלונות קופצים (`ModalDialog`) והחזרת המיקוד בסגירתם, וכן תיאורי `aria-label` לכפתורי אייקון בלבד.
- **שגיאות טקסטואליות והיררכיית כותרות**: שגיאות אימות בטפסים והתראות תזכורות מוצגות בטקסט מפורש ואייקון (ולא בצבע בלבד), לצד היררכיית כותרות סמנטית תקינה (`h1` ראשי ולאחריו `h2`, `h3`, `h4`).
- **הצהרת נגישות**: בתחתית המסך (`Footer`) מופיע כפתור ייעודי הפותח חלון "הצהרת נגישות" בעברית (`AccessibilityModal`) עם פירוט ההתאמות ופרטי יצירת קשר לדוגמה.

## כיסוי ששת מצבי הממשק (6 UI States)

כל מסכי האפליקציה (`DashboardScreen`, `HistoryScreen`, `AnalyzerScreen`, `AuthScreen`) וכל פעולות השמירה והמחיקה מכסים באופן מלא את ששת מצבי הממשק בעברית מלאה (RTL) ובהתאם לתקן ת״י 5568 AA:

1. **טעינה (Loading)**: חיווי טעינה ברור (`LoadingFallback` / ספינר עם טקסט מפורש כמו "טוען נתונים מהענן..." או "מנתח קבלה...") בזמן שליפת נתונים מ-Supabase, המתנה לפונקציית `analyze-receipt` ושמירת טפסים (תוך השבתת כפתורי השליחה למניעת לחיצה כפולה).
2. **ריק (Empty)**: מסכי מצב ריק ידידותיים עם הסבר וכפתור פעולה ישיר (CTA) כשאין רכבים (`EmptyVehiclesState`), כשאין היסטוריית טיפולים או תוצאות סינון (`HistoryScreen`), וכשאין תזכורות פעילות (`DashboardScreen`).
3. **שגיאה (Error)**: רכיב `ErrorAlert` עם `role="alert"` המציג הודעת שגיאה מפורשת בעברית, הנחיה להמשך פעולה וכפתור "נסה שוב" בכל שגיאת תקשורת מול Supabase או `analyze-receipt`.
4. **הצלחה (Success)**: רכיב `StatusToast` נגיש עם `role="status"` ו-`aria-live="polite"` המציג משוב ברור על כל פעולה שהצליחה (הוספת רכב, שמירת טיפול, עדכון קילומטראז׳, מחיקת טיפול, הוספת/השלמת תזכורת וניתוח חשבונית).
5. **אימות (Validation)**: הודעות שגיאה טקסטואליות ממוקדות עם `aria-invalid` ו-`aria-describedby` מתחת לשדות לא-תקינים בכל הטפסים (`AuthScreen`, `AddVehicleModal`, `AddTreatmentModal`, עדכון קילומטראז׳ ותזכורות).
6. **אישור לפני פעולה הרסנית (Confirmation)**: שימוש ברכיב `ConfirmDialog` המבוסס על `ModalDialog` ("בטוח שרוצים למחוק...?" עם כפתורי "ביטול" ו"אישור מחיקה") לפני מחיקת רשומות טיפול, ללא שימוש ב-`window.confirm`.

## שליפת פרטי רכב ממאגר משרד התחבורה (`data.gov.il`)

בחלון הוספת רכב (`AddVehicleModal`) קיים כפתור "שלוף פרטים לפי לוחית" המתחבר ל-API הרשמי של משרד התחבורה (`VITE_GOV_VEHICLE_API_URL`, משאב `053cea08-09bc-40ec-8f7a-156f0677aff3`):
- מנקה מקפים ממספר הרישוי ושולח בקשת `GET` עם `filters={"mispar_rechev": <מספר>}`.
- ממלא אוטומטית יצרן ודגם (`tozeret_nm` + `kinuy_mishari`) ושנת ייצור (`shnat_yitzur`), ומציג הודעת הצלחה עם סוג הדלק (`sug_delek_nm`) ותוקף הטסט (`tokef_dt`).
