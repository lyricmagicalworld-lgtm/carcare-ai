import { Suspense, lazy, useState } from 'react';
import { Calendar, Gauge, Loader2, MapPin, Plus, Trash2, Wrench } from 'lucide-react';
import { CATEGORY_STYLES, TREATMENT_CATEGORIES } from '../data/seedData';
import { formatCurrency, formatHebrewDate, formatKm } from '../utils/formatters';
import LoadingFallback from './LoadingFallback';
import { ActionButton, ScreenNavBar } from './ui';

const AddTreatmentModal = lazy(() => import('./AddTreatmentModal'));

export default function HistoryScreen({
  vehicle,
  treatments,
  onAddTreatment,
  onDeleteTreatment,
  onBackToDashboard,
}) {
  const [selectedCategory, setSelectedCategory] = useState('הכל');
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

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

  async function handleConfirmDelete(treatmentId) {
    setDeletingId(treatmentId);
    try {
      await onDeleteTreatment(treatmentId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <ScreenNavBar
        onBack={onBackToDashboard}
        backLabel="חזרה למסך הראשי"
        locationLabel={`היסטוריית טיפולים · ${vehicle.name}`}
      />

      {/* Top Header & Add Button */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">היסטוריית טיפולים</h2>
          <p className="mt-1 text-xs text-slate-500">
            {vehicle.name} · {filteredTreatments.length} רשומות · סה״כ מסונן:{' '}
            <span className="font-bold text-slate-800">{formatCurrency(filteredTotalCost)}</span>
          </p>
        </div>

        <ActionButton variant="primary" onClick={() => setManualModalOpen(true)}>
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>הוסף טיפול חדש</span>
        </ActionButton>
      </div>

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="סינון טיפולים לפי קטגוריה"
        className="flex items-center gap-2.5 overflow-x-auto pb-1"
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
              className={`inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                isSelected
                  ? 'border-sky-600 bg-sky-600 text-white shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Treatments List */}
      <div className="space-y-4">
        {filteredTreatments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Wrench className="mx-auto h-8 w-8 text-slate-400" strokeWidth={2} aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-slate-800">
              לא נמצאו טיפולים בקטגוריה זו
            </p>
            <p className="mt-1 text-xs text-slate-500">
              אפשר לבחור קטגוריה אחרת או להוסיף תיעוד טיפול חדש.
            </p>
            <div className="mt-5 flex justify-center">
              <ActionButton variant="secondary" onClick={() => setManualModalOpen(true)}>
                <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>הוסף טיפול ראשון</span>
              </ActionButton>
            </div>
          </div>
        ) : (
          filteredTreatments.map((item) => {
            const catStyle =
              CATEGORY_STYLES[item.category] || CATEGORY_STYLES['טיפול תקופתי'];
            const isConfirming = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${catStyle.badge}`}
                      >
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} aria-hidden="true" />
                        {formatHebrewDate(item.date)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <span className="text-lg font-extrabold text-slate-900">
                      {formatCurrency(item.cost)}
                    </span>

                    {isConfirming ? (
                      <div className="flex items-center gap-2">
                        <ActionButton
                          variant="dangerSolid"
                          disabled={isDeleting}
                          onClick={() => handleConfirmDelete(item.id)}
                        >
                          {isDeleting ? (
                            <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                          )}
                          <span>{isDeleting ? 'מוחק...' : 'אשר מחיקה'}</span>
                        </ActionButton>
                        <ActionButton
                          variant="secondary"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          ביטול
                        </ActionButton>
                      </div>
                    ) : (
                      <ActionButton
                        variant="danger"
                        disabled={Boolean(deletingId)}
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`מחק טיפול: ${item.title}`}
                      >
                        <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>מחק</span>
                      </ActionButton>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Gauge className="h-4 w-4 shrink-0 text-sky-600" strokeWidth={2} aria-hidden="true" />
                    {formatKm(item.odometer)}
                  </span>
                  {item.garage && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 shrink-0 text-teal-600" strokeWidth={2} aria-hidden="true" />
                      {item.garage}
                    </span>
                  )}
                </div>

                {item.notes && (
                  <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                    {item.notes}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>

      {manualModalOpen && (
        <Suspense fallback={<LoadingFallback variant="modal" message="טוען טופס טיפול..." />}>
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
        </Suspense>
      )}
    </div>
  );
}
