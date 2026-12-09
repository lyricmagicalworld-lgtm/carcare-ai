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
