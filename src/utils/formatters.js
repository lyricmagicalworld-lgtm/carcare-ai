export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return `${num.toLocaleString('he-IL')} ₪`;
}

export function formatKm(km) {
  const num = Number(km) || 0;
  return `${num.toLocaleString('he-IL')} ק"מ`;
}

export function formatHebrewDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('he-IL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getReminderStatus(reminder, currentOdometer) {
  if (reminder.type === 'km' && typeof reminder.dueKm === 'number') {
    const remainingKm = reminder.dueKm - currentOdometer;
    if (remainingKm <= 0) {
      return {
        label: `חריגה של ${formatKm(Math.abs(remainingKm))}`,
        targetText: `יעד: ${formatKm(reminder.dueKm)}`,
        urgency: 'high',
      };
    }
    if (remainingKm <= 2000) {
      return {
        label: `מועד קרוב: בעוד ${formatKm(remainingKm)}`,
        targetText: `יעד: ${formatKm(reminder.dueKm)}`,
        urgency: 'medium',
      };
    }
    return {
      label: `תקין: בעוד ${formatKm(remainingKm)}`,
      targetText: `יעד: ${formatKm(reminder.dueKm)}`,
      urgency: 'normal',
    };
  }

  if (reminder.type === 'date' && reminder.dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(`${reminder.dueDate}T00:00:00`);
    const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        label: `באיחור של ${Math.abs(diffDays)} ימים`,
        targetText: `תאריך יעד: ${formatHebrewDate(reminder.dueDate)}`,
        urgency: 'high',
      };
    }
    if (diffDays === 0) {
      return {
        label: 'דחוף — היום!',
        targetText: `תאריך יעד: ${formatHebrewDate(reminder.dueDate)}`,
        urgency: 'high',
      };
    }
    if (diffDays <= 21) {
      return {
        label: `מועד קרוב: בעוד ${diffDays} ימים`,
        targetText: `תאריך יעד: ${formatHebrewDate(reminder.dueDate)}`,
        urgency: 'medium',
      };
    }
    return {
      label: `תקין: בעוד ${diffDays} ימים`,
      targetText: `תאריך יעד: ${formatHebrewDate(reminder.dueDate)}`,
      urgency: 'normal',
    };
  }

  return {
    label: 'ממתין לעדכון',
    targetText: '',
    urgency: 'normal',
  };
}
