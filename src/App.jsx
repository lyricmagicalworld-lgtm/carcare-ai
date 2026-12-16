import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Footer from './components/Footer';
import Header from './components/Header';
import LoadingFallback from './components/LoadingFallback';
import MobileNav from './components/MobileNav';
import { ErrorAlert, StatusToast } from './components/ui';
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

const AccessibilityModal = lazy(() => import('./components/AccessibilityModal'));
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
  const [statusMessage, setStatusMessage] = useState('');
  const [isRetryingAction, setIsRetryingAction] = useState(false);
  const [isSeedingDemo, setIsSeedingDemo] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [isAccessibilityOpen, setIsAccessibilityOpen] = useState(false);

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

  const showSuccessToast = useCallback((message) => {
    setStatusMessage(message);
  }, []);

  useEffect(() => {
    if (!statusMessage) return undefined;
    const timer = setTimeout(() => setStatusMessage(''), 4500);
    return () => clearTimeout(timer);
  }, [statusMessage]);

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
    showSuccessToast(`הרכב "${created.nickname || `${created.make} ${created.model}`}" נוסף בהצלחה.`);
  }

  async function handleUpdateOdometer(vehicleId, newOdometer) {
    if (!userId) return;
    setActionError(null);
    const updated = await updateVehicleOdometer(userId, vehicleId, newOdometer);
    setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? updated : v)));
    showSuccessToast('מד האוץ עודכן בהצלחה.');
  }

  async function handleAddTreatment(newTreatmentData) {
    if (!userId) return;
    setActionError(null);
    const created = await createMaintenanceLog(userId, newTreatmentData);
    setTreatments((prev) => [created, ...prev]);
    showSuccessToast('הטיפול נשמר בהיסטוריית הרכב.');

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
      showSuccessToast('רשומת הטיפול נמחקה בהצלחה.');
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
    showSuccessToast('התזכורת נוספה בהצלחה.');
  }

  async function handleCompleteReminder(reminderId) {
    if (!userId) return;
    setActionError(null);
    try {
      await completeReminder(userId, reminderId);
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
      showSuccessToast('התזכורת סומנה כבוצעה והוסרה מהרשימה.');
    } catch (err) {
      setActionError({
        message: translateSupabaseError(err, 'לא ניתן לסמן את התזכורת כבוצעה.'),
        guidance: 'בדקו את החיבור לאינטרנט ונסו שוב.',
        onRetry: () => handleCompleteReminder(reminderId),
      });
    }
  }

  const accessibilityModalNode = isAccessibilityOpen && (
    <Suspense fallback={<LoadingFallback variant="modal" message="טוען הצהרת נגישות..." />}>
      <AccessibilityModal
        isOpen={isAccessibilityOpen}
        onClose={() => setIsAccessibilityOpen(false)}
      />
    </Suspense>
  );

  if (authLoading) {
    return <LoadingFallback variant="fullscreen" message="טוען את CarCare AI..." />;
  }

  if (!session) {
    return (
      <>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-sky-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
        >
          דלג לתוכן הראשי
        </a>
        <Suspense fallback={<LoadingFallback variant="fullscreen" message="טוען מסך התחברות..." />}>
          <AuthScreen
            initialError={sessionError}
            onRetrySession={checkSession}
            onOpenAccessibility={() => setIsAccessibilityOpen(true)}
          />
        </Suspense>
        {accessibilityModalNode}
      </>
    );
  }

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-sky-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
      >
        דלג לתוכן הראשי
      </a>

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

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8"
      >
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
            <Loader2 className="h-8 w-8 animate-spin text-sky-700" strokeWidth={2} aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-800">טוען נתונים מהענן...</p>
            <p className="mt-1 text-xs font-medium text-slate-600">מביא את הרכבים, הטיפולים והתזכורות שלך</p>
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

      <Footer
        onOpenAccessibility={() => setIsAccessibilityOpen(true)}
        className={activeVehicle && !dataLoading && !dataError ? 'pb-24 md:pb-0' : ''}
      />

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

      {accessibilityModalNode}
      <StatusToast message={statusMessage} onDismiss={() => setStatusMessage('')} />
    </div>
  );
}
