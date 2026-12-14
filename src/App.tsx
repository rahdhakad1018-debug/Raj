import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { useSoreaStore } from './store/useSoreaStore';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SoreaAmbientStage } from './components/three/SoreaAmbientStage';
import { TopNav } from './components/layout/TopNav';
import { Footer } from './components/layout/Footer';
import { HomePage } from './components/home/HomePage';
import { ExperiencesPage } from './components/pages/ExperiencesPage';
import { StudioPage } from './components/pages/StudioPage';
import { OnlinePage } from './components/pages/OnlinePage';
import { ServicesPage } from './components/pages/ServicesPage';
import { PricingPage } from './components/pages/PricingPage';
import { BookingPage } from './components/pages/BookingPage';
import { CoachesPage } from './components/pages/CoachesPage';
import { AccountPage } from './components/pages/AccountPage';
import { FaqsLegalPage } from './components/pages/FaqsLegalPage';
import { LiveClassroomPage } from './components/live/LiveClassroomPage';
import { HostDashboard } from './components/host/HostDashboard';

function getCurrentRoute() {
  if (typeof window === 'undefined') return { pathname: '/', search: '' };
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

export default function App() {
  const [route, setRoute] = useState(getCurrentRoute);
  const activeMode = useSoreaStore((s) => s.activeMode);
  const syncAuthUser = useSoreaStore((s) => s.syncAuthUser);
  const setScrollProgress = useSoreaStore((s) => s.setScrollProgress);

  const navigate = (to: string) => {
    const url = new URL(to, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setRoute({ pathname: url.pathname, search: url.search });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPop = () => setRoute(getCurrentRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      void syncAuthUser(
        fbUser
          ? {
              uid: fbUser.uid,
              displayName: fbUser.displayName,
              email: fbUser.email,
              emailVerified: fbUser.emailVerified,
            }
          : null,
      );
    });
    return unsubscribe;
  }, [syncAuthUser]);

  // Lightweight scroll progress listener writing directly to Zustand (no React re-render)
  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setScrollProgress(progress);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [setScrollProgress]);

  const { pathname, search } = route;
  const showAmbientStage = pathname === '/' || pathname === '/studio' || pathname === '/experiences' || pathname === '/online' || pathname === '/coaches';
  const isLiveRoom = pathname.startsWith('/live/');
  const liveBookingId = isLiveRoom ? pathname.replace('/live/', '').split('/')[0] : '';
  const initialBookTab = search.includes('tab=enquiry') ? 'enquiry' : 'calendar';

  const renderPage = () => {
    if (pathname === '/') return <HomePage navigate={navigate} />;
    if (pathname.startsWith('/experiences')) return <ExperiencesPage navigate={navigate} />;
    if (pathname.startsWith('/studio')) return <StudioPage navigate={navigate} />;
    if (pathname.startsWith('/online')) return <OnlinePage navigate={navigate} />;
    if (pathname.startsWith('/services')) return <ServicesPage navigate={navigate} />;
    if (pathname.startsWith('/pricing')) return <PricingPage navigate={navigate} />;
    if (pathname.startsWith('/book')) return <BookingPage navigate={navigate} initialTab={initialBookTab} />;
    if (pathname.startsWith('/coaches')) return <CoachesPage navigate={navigate} />;
    if (pathname.startsWith('/account')) return <AccountPage navigate={navigate} />;
    if (isLiveRoom) return <LiveClassroomPage bookingId={liveBookingId} navigate={navigate} />;
    if (pathname.startsWith('/faqs') || pathname.startsWith('/legal')) return <FaqsLegalPage />;
    if (pathname.startsWith('/host')) return <HostDashboard currentPath={pathname} navigate={navigate} />;
    return <HomePage navigate={navigate} />;
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col relative isolate" data-studio-mode={activeMode}>
        {showAmbientStage && <SoreaAmbientStage />}
        {!isLiveRoom && <TopNav currentPath={pathname} navigate={navigate} />}
        <main className="flex-1 relative z-10">{renderPage()}</main>
        {!isLiveRoom && (
          <div className="relative z-10">
            <Footer navigate={navigate} />
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
