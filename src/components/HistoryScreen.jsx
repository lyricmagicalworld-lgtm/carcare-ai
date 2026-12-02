import { useState } from 'react';
import { Calendar, Gauge, Loader2, MapPin, Plus, Trash2, Wrench } from 'lucide-react';
import { CATEGORY_STYLES, TREATMENT_CATEGORIES } from '../data/seedData';
import { formatCurrency, formatHebrewDate, formatKm } from '../utils/formatters';
import AddTreatmentModal from './AddTreatmentModal';

export default function HistoryScreen({
  vehicle,
  treatments,
  onAddTreatment,
  onDeleteTreatment,
}) {
  const [selectedCategory, setSelectedCategory] = useState('הכל');
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const isModalOpen = manualModalOpen;

  const sortedTreatments = [...treatments].sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  const filteredTreatments =
    selectedCategory === 'הכל'
      ? sortedTreatments
      : sortedTreatments.filter((t) => t.category === selectedCategory);

  const filteredTotalCost = filteredTreatments.reduce(
    (sum, t) => sum + (Number(t.cost) || 0),
    0
  );

  function handleCloseModal() {
    setManualModalOpen(false);
  }

  async function handleDeleteClick(treatmentId) {
    setDeletingId(treatmentId);
    try {
      await onDeleteTreatment(treatmentId);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Header & Add Button */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">היסטוריית טיפולים</h2>
          <p className="text-xs text-slate-500">
            {vehicle.name} · {filteredTreatments.length} רשומות · סה״כ מסונן:{' '}
            <span className="font-bold text-slate-800">{formatCurrency(filteredTotalCost)}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setManualModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>הוסף טיפול חדש</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="סינון טיפולים לפי קטגוריה"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {['הכל', ...TREATMENT_CATEGORIES].map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                isSelected
                  ? 'border-sky-600 bg-sky-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Treatments List */}
      <div className="space-y-3">
        {filteredTreatments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Wrench className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-slate-700">
              לא נמצאו טיפולים בקטגוריה זו
            </p>
            <p className="mt-1 text-xs text-slate-500">
              אפשר לבחור קטגוריה אחרת או להוסיף תיעוד טיפול חדש.
            </p>
          </div>
        ) : (
          filteredTreatments.map((item) => {
            const catStyle =
              CATEGORY_STYLES[item.category] || CATEGORY_STYLES['טיפול תקופתי'];
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${catStyle.badge}`}
                      >
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatHebrewDate(item.date)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-base font-extrabold text-slate-900">
                      {formatCurrency(item.cost)}
                    </span>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDeleteClick(item.id)}
                      aria-label={`מחק טיפול: ${item.title}`}
                      title="מחק רשומה"
                      className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-rose-500" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Gauge className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                    {formatKm(item.odometer)}
                  </span>
                  {item.garage && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                      {item.garage}
                    </span>
                  )}
                </div>

                {item.notes && (
                  <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
                    {item.notes}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>

      {isModalOpen && (
        <AddTreatmentModal
          vehicle={vehicle}
          initialValues={{
            category:
              selectedCategory !== 'הכל'
                ? selectedCategory
                : TREATMENT_CATEGORIES[0],
          }}
          onClose={handleCloseModal}
          onSubmitTreatment={onAddTreatment}
        />
      )}
    </div>
  );
}
