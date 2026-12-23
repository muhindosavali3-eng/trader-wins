import { Navigation } from './components/Navigation';
import { AppProvider, useAppState } from './context/AppContext';
import { Accueil } from './pages/Accueil';
import { Broker } from './pages/Broker';
import { Scanner } from './pages/Scanner';

function AppShell() {
  const { activePage } = useAppState();

  return (
    <div className="min-h-screen bg-[#060A13] text-[#F8FAFC]">
      <Navigation />

      <main className="lg:pl-64 min-h-screen">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
          {activePage === 'accueil' && <Accueil />}
          {activePage === 'broker' && <Broker />}
          {activePage === 'scanner' && <Scanner />}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
