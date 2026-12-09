import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Header from './components/Header';
import LoadingFallback from './components/LoadingFallback';
import MobileNav from './components/MobileNav';
import { ErrorAlert } from './components/ui';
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

const AddVehicleModal = lazy(() => import('./components/AddVehicleModal'));
const AnalyzerScreen = lazy(() => import('./components/AnalyzerScreen'));
const AuthScreen = lazy(() => import('./components/AuthScreen'));
const DashboardScreen = lazy(() => import('./components/DashboardScreen'));
const EmptyVehiclesState = lazy(() => import('./components/EmptyVehiclesState'));
const HistoryScreen = lazy(() => import('./components/HistoryScreen'));

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');

  const [vehicles, setVehicles] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [activeVehicleId, setActiveVehicleId] = useState(null);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [actionError, setActionError] = useState(null); // { message, guidance, onRetry }
  const [isRetryingAction, setIsRetryingAction] = useState(false);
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

  const checkSession = useCallback(async () => {
    setSessionError('');
    setAuthLoading(true);
    try {
      const {
        data: { session: initialSession },
        error,
      } = await supabase.auth.getSession();
      if (error) {
        setSessionError(translateSupabaseError(error, 'שגיאה בבדיקת מצב ההתחברות.'));
      }
      setSession(initialSession ?? null);
      if (initialSession?.user?.id) {
        loadUserData(initialSession.user.id);
      }
    } catch (err) {
      setSessionError(translateSupabaseError(err, 'שגיאה בבדיקת מצב ההתחברות.'));
    } finally {
      setAuthLoading(false);
    }
  }, [loadUserData]);

  useEffect(() => {
    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession }, error }) => {
        if (!isMounted) return;
        if (error) {
          setSessionError(translateSupabaseError(error, 'שגיאה בבדיקת מצב ההתחברות.'));
        }
        setSession(initialSession ?? null);
        setAuthLoading(false);
        if (initialSession?.user?.id) {
          loadUserData(initialSession.user.id);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setSessionError(translateSupabaseError(err, 'שגיאה בבדיקת מצב ההתחברות.'));
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession ?? null);
      setSessionError('');
      setAuthLoading(false);

      if (nextSession?.user?.id) {
        loadUserData(nextSession.user.id);
      } else {
        setVehicles([]);
        setTreatments([]);
        setReminders([]);
        setActiveVehicleId(null);
        setDataError('');
        setActionError(null);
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

  async function handleRetryAction() {
    if (!actionError?.onRetry) return;
    setIsRetryingAction(true);
    try {
      await actionError.onRetry();
    } finally {
      setIsRetryingAction(false);
    }
  }

  async function handleSignOut() {
    setActionError(null);
    setIsSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      setActionError({
        message: translateSupabaseError(err, 'לא ניתן להתנתק כרגע.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
        onRetry: handleSignOut,
      });
    } finally {
      setIsSigningOut(false);
    }
  }

  async function handleSeedDemoData() {
    if (!userId) return;
    setActionError(null);
    setIsSeedingDemo(true);
    try {
      const seeded = await seedDemoVehicleData(userId);
      setVehicles(seeded.vehicles);
      setTreatments(seeded.treatments);
      setReminders(seeded.reminders);
      setActiveVehicleId(seeded.vehicles[0]?.id ?? null);
      setActiveTab('dashboard');
    } catch (err) {
      setActionError({
        message: translateSupabaseError(err, 'לא ניתן לטעון נתוני דמה לרכב.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב, או בחרו ב"הוסף רכב משלך".',
        onRetry: handleSeedDemoData,
      });
    } finally {
      setIsSeedingDemo(false);
    }
  }

  async function handleAddVehicle(newVehicleData) {
    if (!userId) return;
    setActionError(null);
    const created = await createVehicle(userId, newVehicleData);
    setVehicles((prev) => [...prev, created]);
    setActiveVehicleId(created.id);
  }

  async function handleUpdateOdometer(vehicleId, newOdometer) {
    if (!userId) return;
    setActionError(null);
    const updated = await updateVehicleOdometer(userId, vehicleId, newOdometer);
    setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? updated : v)));
  }

  async function handleAddTreatment(newTreatmentData) {
    if (!userId) return;
    setActionError(null);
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
        setActionError({
          message: translateSupabaseError(err, 'הטיפול נשמר, אך עדכון מד האוץ של הרכב נכשל.'),
          guidance: 'ניתן לעדכן את מד האוץ ידנית מתוך הדשבורד הראשי או לנסות שוב כעת.',
          onRetry: () => handleUpdateOdometer(targetVehicle.id, created.odometer).then(() => setActionError(null)),
        });
      }
    }
  }

  async function handleDeleteTreatment(treatmentId) {
    if (!userId) return;
    setActionError(null);
    try {
      await deleteMaintenanceLog(userId, treatmentId);
      setTreatments((prev) => prev.filter((t) => t.id !== treatmentId));
    } catch (err) {
      setActionError({
        message: translateSupabaseError(err, 'לא ניתן למחוק את רשומת הטיפול.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
        onRetry: () => handleDeleteTreatment(treatmentId),
      });
    }
  }

  async function handleAddReminder(newReminderData) {
    if (!userId) return;
    setActionError(null);
    const created = await createReminder(userId, newReminderData);
    setReminders((prev) => [created, ...prev]);
  }

  async function handleCompleteReminder(reminderId) {
    if (!userId) return;
    setActionError(null);
    try {
      await completeReminder(userId, reminderId);
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
    } catch (err) {
      setActionError({
        message: translateSupabaseError(err, 'לא ניתן לסמן את התזכורת כבוצעה.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
        onRetry: () => handleCompleteReminder(reminderId),
      });
    }
  }

  if (authLoading) {
    return <LoadingFallback variant="fullscreen" message="טוען את CarCare AI..." />;
  }

  if (!session) {
    return (
      <Suspense fallback={<LoadingFallback variant="fullscreen" message="טוען מסך התחברות..." />}>
        <AuthScreen initialError={sessionError} onRetrySession={checkSession} />
      </Suspense>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 pb-28 md:pb-12">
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

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {actionError && (
          <div className="mb-6">
            <ErrorAlert
              message={actionError.message}
              guidance={actionError.guidance}
              onRetry={actionError.onRetry ? handleRetryAction : undefined}
              isRetrying={isRetryingAction}
              onDismiss={() => setActionError(null)}
            />
          </div>
        )}

        {dataLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-xs">
            <Loader2 className="h-8 w-8 animate-spin text-sky-600" strokeWidth={2} aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-700">טוען נתונים מהענן...</p>
            <p className="mt-1 text-xs text-slate-500">מביא את הרכבים, הטיפולים והתזכורות שלך</p>
          </div>
        ) : dataError ? (
          <ErrorAlert
            title="שגיאה בטעינת הנתונים"
            message={dataError}
            guidance="בדקו את החיבור לאינטרנט ונסו לטעון שוב. אם הבעיה נמשכת, התנתקו והתחברו מחדש."
            onRetry={() => userId && loadUserData(userId)}
            isRetrying={dataLoading}
          />
        ) : !activeVehicle ? (
          <Suspense fallback={<LoadingFallback message="טוען מסך..." />}>
            <EmptyVehiclesState
              isSeeding={isSeedingDemo}
              onSeedDemoData={handleSeedDemoData}
              onOpenAddVehicle={() => setIsAddVehicleOpen(true)}
            />
          </Suspense>
        ) : (
          <Suspense fallback={<LoadingFallback message="טוען מסך..." />}>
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
                onBackToDashboard={() => setActiveTab('dashboard')}
              />
            )}

            {activeTab === 'analyzer' && (
              <AnalyzerScreen
                vehicle={activeVehicle}
                onAddTreatment={handleAddTreatment}
                onNavigateHistory={() => setActiveTab('history')}
                onBackToDashboard={() => setActiveTab('dashboard')}
              />
            )}
          </Suspense>
        )}
      </main>

      {activeVehicle && !dataLoading && !dataError && (
        <MobileNav activeTab={activeTab} onTabChange={setActiveTab} />
      )}

      {isAddVehicleOpen && (
        <Suspense fallback={<LoadingFallback variant="modal" message="טוען טופס רכב..." />}>
          <AddVehicleModal
            isOpen={isAddVehicleOpen}
            onClose={() => setIsAddVehicleOpen(false)}
            onAddVehicle={handleAddVehicle}
          />
        </Suspense>
      )}
    </div>
  );
}
