import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, X } from 'lucide-react';
import AddVehicleModal from './components/AddVehicleModal';
import AnalyzerScreen from './components/AnalyzerScreen';
import AuthScreen from './components/AuthScreen';
import DashboardScreen from './components/DashboardScreen';
import EmptyVehiclesState from './components/EmptyVehiclesState';
import Header from './components/Header';
import HistoryScreen from './components/HistoryScreen';
import MobileNav from './components/MobileNav';
import { supabase } from './lib/supabaseClient';
import {
  completeReminder,
  createMaintenanceLog,
  createReminder,
  createVehicle,
  deleteMaintenanceLog,
  fetchUserAppData,
  seedDemoVehicleData,
  translateSupabaseError,
  updateVehicleOdometer,
} from './utils/supabaseService';

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [vehicles, setVehicles] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [activeVehicleId, setActiveVehicleId] = useState(null);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isSeedingDemo, setIsSeedingDemo] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);

  const loadUserData = useCallback(async (userId) => {
    setDataLoading(true);
    setDataError('');
    try {
      const data = await fetchUserAppData(userId);
      setVehicles(data.vehicles);
      setTreatments(data.treatments);
      setReminders(data.reminders);
      setActiveVehicleId((prevId) => {
        if (prevId && data.vehicles.some((v) => v.id === prevId)) {
          return prevId;
        }
        return data.vehicles[0]?.id ?? null;
      });
    } catch (err) {
      setDataError(translateSupabaseError(err, 'לא ניתן לטעון את נתוני הרכבים מהשרת.'));
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession }, error }) => {
        if (!isMounted) return;
        if (error) {
          setActionError(translateSupabaseError(error, 'שגיאה בבדיקת מצב ההתחברות.'));
        }
        setSession(initialSession ?? null);
        setAuthLoading(false);
        if (initialSession?.user?.id) {
          loadUserData(initialSession.user.id);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setActionError(translateSupabaseError(err, 'שגיאה בבדיקת מצב ההתחברות.'));
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession ?? null);
      setAuthLoading(false);

      if (nextSession?.user?.id) {
        loadUserData(nextSession.user.id);
      } else {
        setVehicles([]);
        setTreatments([]);
        setReminders([]);
        setActiveVehicleId(null);
        setDataError('');
        setActionError('');
        setActiveTab('dashboard');
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserData]);

  const userId = session?.user?.id;
  const activeVehicle =
    vehicles.find((v) => v.id === activeVehicleId) || vehicles[0] || null;

  const activeTreatments = activeVehicle
    ? treatments.filter((t) => t.vehicleId === activeVehicle.id)
    : [];

  const activeReminders = activeVehicle
    ? reminders.filter((r) => r.vehicleId === activeVehicle.id && !r.isCompleted)
    : [];

  function handleSelectVehicle(vehicleId) {
    setActiveVehicleId(vehicleId);
  }

  async function handleSignOut() {
    setActionError('');
    setIsSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      setActionError(translateSupabaseError(err, 'לא ניתן להתנתק כרגע. נסו שוב.'));
    } finally {
      setIsSigningOut(false);
    }
  }

  async function handleSeedDemoData() {
    if (!userId) return;
    setActionError('');
    setIsSeedingDemo(true);
    try {
      const seeded = await seedDemoVehicleData(userId);
      setVehicles(seeded.vehicles);
      setTreatments(seeded.treatments);
      setReminders(seeded.reminders);
      setActiveVehicleId(seeded.vehicles[0]?.id ?? null);
      setActiveTab('dashboard');
    } catch (err) {
      setActionError(translateSupabaseError(err, 'לא ניתן לטעון נתוני דמה לרכב. נסו שוב.'));
    } finally {
      setIsSeedingDemo(false);
    }
  }

  async function handleAddVehicle(newVehicleData) {
    if (!userId) return;
    setActionError('');
    const created = await createVehicle(userId, newVehicleData);
    setVehicles((prev) => [...prev, created]);
    setActiveVehicleId(created.id);
  }

  async function handleUpdateOdometer(vehicleId, newOdometer) {
    if (!userId) return;
    setActionError('');
    const updated = await updateVehicleOdometer(userId, vehicleId, newOdometer);
    setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? updated : v)));
  }

  async function handleAddTreatment(newTreatmentData) {
    if (!userId) return;
    setActionError('');
    const created = await createMaintenanceLog(userId, newTreatmentData);
    setTreatments((prev) => [created, ...prev]);

    const targetVehicle = vehicles.find((v) => v.id === created.vehicleId);
    if (targetVehicle && created.odometer > targetVehicle.odometer) {
      try {
        const updatedVehicle = await updateVehicleOdometer(
          userId,
          targetVehicle.id,
          created.odometer
        );
        setVehicles((prev) =>
          prev.map((v) => (v.id === targetVehicle.id ? updatedVehicle : v))
        );
      } catch (err) {
        setActionError(
          translateSupabaseError(err, 'הטיפול נשמר, אך עדכון מד האוץ של הרכב נכשל.')
        );
      }
    }
  }

  async function handleDeleteTreatment(treatmentId) {
    if (!userId) return;
    setActionError('');
    try {
      await deleteMaintenanceLog(userId, treatmentId);
      setTreatments((prev) => prev.filter((t) => t.id !== treatmentId));
    } catch (err) {
      setActionError(translateSupabaseError(err, 'לא ניתן למחוק את רשומת הטיפול.'));
    }
  }

  async function handleAddReminder(newReminderData) {
    if (!userId) return;
    setActionError('');
    const created = await createReminder(userId, newReminderData);
    setReminders((prev) => [created, ...prev]);
  }

  async function handleCompleteReminder(reminderId) {
    if (!userId) return;
    setActionError('');
    try {
      await completeReminder(userId, reminderId);
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
    } catch (err) {
      setActionError(translateSupabaseError(err, 'לא ניתן לסמן את התזכורת כבוצעה.'));
    }
  }

  if (authLoading) {
    return (
      <div dir="rtl" className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4">
        <Loader2 className="h-8 w-8 animate-spin text-sky-600" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-slate-700">טוען את CarCare AI...</p>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 pb-24 md:pb-10">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        vehicles={vehicles}
        activeVehicleId={activeVehicle?.id ?? null}
        onSelectVehicle={handleSelectVehicle}
        onOpenAddVehicle={() => setIsAddVehicleOpen(true)}
        userEmail={session.user?.email}
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />

      <main className="mx-auto max-w-4xl px-4 py-5">
        {actionError && (
          <div
            role="alert"
            className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError('')}
              aria-label="סגור הודעת שגיאה"
              className="rounded-md p-0.5 text-rose-500 hover:bg-rose-100 hover:text-rose-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {dataLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-xs">
            <Loader2 className="h-8 w-8 animate-spin text-sky-600" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-700">טוען נתונים מהענן...</p>
            <p className="mt-1 text-xs text-slate-500">מביא את הרכבים, הטיפולים והתזכורות שלך</p>
          </div>
        ) : dataError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs"
          >
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600" aria-hidden="true" />
            <h2 className="mt-2 text-base font-bold text-slate-900">שגיאה בטעינת הנתונים</h2>
            <p className="mt-1 text-xs text-rose-700">{dataError}</p>
            <button
              type="button"
              onClick={() => userId && loadUserData(userId)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>נסה שוב</span>
            </button>
          </div>
        ) : !activeVehicle ? (
          <EmptyVehiclesState
            isSeeding={isSeedingDemo}
            onSeedDemoData={handleSeedDemoData}
            onOpenAddVehicle={() => setIsAddVehicleOpen(true)}
          />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardScreen
                vehicle={activeVehicle}
                treatments={activeTreatments}
                reminders={activeReminders}
                onUpdateOdometer={handleUpdateOdometer}
                onAddReminder={handleAddReminder}
                onCompleteReminder={handleCompleteReminder}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'history' && (
              <HistoryScreen
                vehicle={activeVehicle}
                treatments={activeTreatments}
                onAddTreatment={handleAddTreatment}
                onDeleteTreatment={handleDeleteTreatment}
              />
            )}

            {activeTab === 'analyzer' && (
              <AnalyzerScreen
                vehicle={activeVehicle}
                onAddTreatment={handleAddTreatment}
                onNavigateHistory={() => setActiveTab('history')}
              />
            )}
          </>
        )}
      </main>

      {activeVehicle && !dataLoading && !dataError && (
        <MobileNav activeTab={activeTab} onTabChange={setActiveTab} />
      )}

      <AddVehicleModal
        isOpen={isAddVehicleOpen}
        onClose={() => setIsAddVehicleOpen(false)}
        onAddVehicle={handleAddVehicle}
      />
    </div>
  );
}
