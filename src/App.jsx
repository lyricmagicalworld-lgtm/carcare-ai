import { useCallback, useEffect, useState } from 'react';
import AddVehicleModal from './components/AddVehicleModal';
import AnalyzerScreen from './components/AnalyzerScreen';
import DashboardScreen from './components/DashboardScreen';
import Header from './components/Header';
import HistoryScreen from './components/HistoryScreen';
import MobileNav from './components/MobileNav';
import {
  loadAppState,
  resetAppStateToDemo,
  saveAppState,
} from './utils/storage';

export default function App() {
  const [appState, setAppState] = useState(() => loadAppState());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [prefillDraft, setPrefillDraft] = useState(null);

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  const activeVehicle =
    appState.vehicles.find((v) => v.id === appState.activeVehicleId) ||
    appState.vehicles[0];

  const activeTreatments = appState.treatments.filter(
    (t) => t.vehicleId === activeVehicle.id
  );

  const activeReminders = appState.reminders.filter(
    (r) => r.vehicleId === activeVehicle.id
  );

  function handleSelectVehicle(vehicleId) {
    setAppState((prev) => ({
      ...prev,
      activeVehicleId: vehicleId,
    }));
  }

  function handleAddVehicle(newVehicleData) {
    const id = `car-${Date.now()}`;
    const newVehicle = { id, ...newVehicleData };
    setAppState((prev) => ({
      ...prev,
      vehicles: [...prev.vehicles, newVehicle],
      activeVehicleId: id,
    }));
  }

  function handleUpdateOdometer(vehicleId, newOdometer) {
    setAppState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === vehicleId ? { ...v, odometer: newOdometer } : v
      ),
    }));
  }

  function handleAddTreatment(newTreatmentData) {
    const newTreatment = {
      id: `tr-${Date.now()}`,
      ...newTreatmentData,
    };

    setAppState((prev) => {
      const updatedVehicles = prev.vehicles.map((v) => {
        if (
          v.id === newTreatment.vehicleId &&
          newTreatment.odometer > v.odometer
        ) {
          return { ...v, odometer: newTreatment.odometer };
        }
        return v;
      });

      return {
        ...prev,
        vehicles: updatedVehicles,
        treatments: [newTreatment, ...prev.treatments],
      };
    });
  }

  function handleDeleteTreatment(treatmentId) {
    setAppState((prev) => ({
      ...prev,
      treatments: prev.treatments.filter((t) => t.id !== treatmentId),
    }));
  }

  function handleAddReminder(newReminderData) {
    const newReminder = {
      id: `rem-${Date.now()}`,
      ...newReminderData,
    };
    setAppState((prev) => ({
      ...prev,
      reminders: [newReminder, ...prev.reminders],
    }));
  }

  function handleCompleteReminder(reminderId) {
    setAppState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== reminderId),
    }));
  }

  function handleResetDemo() {
    const fresh = resetAppStateToDemo();
    setAppState(fresh);
    setActiveTab('dashboard');
  }

  function handleLogFromAnalysis(draft) {
    setPrefillDraft(draft);
    setActiveTab('history');
  }

  const handleClearPrefillDraft = useCallback(() => {
    setPrefillDraft(null);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pb-10">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        vehicles={appState.vehicles}
        activeVehicleId={activeVehicle.id}
        onSelectVehicle={handleSelectVehicle}
        onOpenAddVehicle={() => setIsAddVehicleOpen(true)}
        onResetDemo={handleResetDemo}
      />

      <main className="mx-auto max-w-4xl px-4 py-5">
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
            prefillDraft={prefillDraft}
            onClearPrefillDraft={handleClearPrefillDraft}
          />
        )}

        {activeTab === 'analyzer' && (
          <AnalyzerScreen
            vehicle={activeVehicle}
            onLogTreatmentFromAnalysis={handleLogFromAnalysis}
          />
        )}
      </main>

      <MobileNav activeTab={activeTab} onTabChange={setActiveTab} />

      <AddVehicleModal
        isOpen={isAddVehicleOpen}
        onClose={() => setIsAddVehicleOpen(false)}
        onAddVehicle={handleAddVehicle}
      />
    </div>
  );
}
