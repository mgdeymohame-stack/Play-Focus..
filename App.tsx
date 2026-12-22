import { useState } from 'react';
import { Header, BottomNav } from '@/components/shared';
import { WelcomePermissions } from '@/components/WelcomePermissions';
import { ProximityWatcher } from '@/components/ProximityWatcher';
import { ThemeProvider, useTheme } from '@/lib/theme';
import HomePage from '@/pages/customer/HomePage';
import LocationsPage from '@/pages/customer/LocationsPage';
import BookingPage from '@/pages/customer/BookingPage';
import LoyaltyPage from '@/pages/customer/LoyaltyPage';
import GalleryPage from '@/pages/customer/GalleryPage';
import ReviewsPage from '@/pages/customer/ReviewsPage';
import AdminPage from '@/pages/AdminPage';

type CustomerView = 'home' | 'locations' | 'booking' | 'loyalty' | 'gallery' | 'reviews';

function CustomerApp() {
  const [view, setView] = useState<CustomerView | 'admin'>('home');
  const [welcomeDone, setWelcomeDone] = useState(() => localStorage.getItem('playfocus_welcome_done') === '1');
  const { theme } = useTheme();

  const navigate = (k: string) => setView(k as CustomerView);
  const goAdmin = () => setView('admin');

  if (!welcomeDone) {
    return <WelcomePermissions onDone={() => setWelcomeDone(true)} />;
  }

  if (view === 'admin') {
    return <AdminPage onExit={() => setView('home')} />;
  }

  return (
    <div className="min-h-screen" style={{ background: theme.bg_color }}>
      <Header onAdmin={goAdmin} />
      <main className="mx-auto min-h-[calc(100vh-140px)] max-w-lg animate-fade-in pb-20">
        {view === 'home' && <HomePage onNavigate={navigate} />}
        {view === 'locations' && <LocationsPage onBook={() => setView('booking')} />}
        {view === 'booking' && <BookingPage />}
        {view === 'loyalty' && <LoyaltyPage />}
        {view === 'gallery' && <GalleryPage />}
        {view === 'reviews' && <ReviewsPage />}
      </main>
      <BottomNav active={view} onNavigate={navigate} />
      <ProximityWatcher />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <CustomerApp />
    </ThemeProvider>
  );
}
