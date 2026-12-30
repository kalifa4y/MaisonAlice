import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useTimeTheme } from './hooks/useTimeTheme';
import { localDB } from './lib/supabase';
import { Pack, DeliveryZone, StoreSettings } from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LuxuryHeader } from './components/ui/LuxuryHeader';
import { HeroSection } from './components/sections/HeroSection';
import { PackShowcase } from './components/sections/PackShowcase';
import { HowItWorksSection } from './components/sections/HowItWorksSection';
import { BamakoDeliveryPaymentSection } from './components/sections/BamakoDeliveryPaymentSection';
import { Footer } from './components/sections/Footer';
import { OrderDrawer } from './components/order/OrderDrawer';

// Heavy subtrees are code-split: the 3D scene (~130 kB gzip) and the admin
// dashboard only download when actually shown (store visitors never pay for the admin).
const Confectionery3DScene = lazy(() =>
  import('./components/3d/Confectionery3DScene').then((m) => ({ default: m.Confectionery3DScene }))
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

gsap.registerPlugin(ScrollTrigger);
// Entry-level phones can drop frames heavily: let animations finish in wall-clock
// time instead of crawling (default smoothing slows playback 15x beyond 500 ms gaps).
gsap.ticker.lagSmoothing(1000, 33);

export function App() {
  const {
    currentTheme,
    currentPeriod,
    autoPeriod,
    isManualOverride,
    onSelectRealm,
    currentTimeFormatted
  } = useTimeTheme();

  const [currentView, setCurrentView] = useState<'store' | 'admin'>(() => {
    return window.location.hash === '#admin' ? 'admin' : 'store';
  });

  const [packs, setPacks] = useState<Pack[]>(() => localDB.getPacks());
  const [zones, setZones] = useState<DeliveryZone[]>(() => localDB.getZones());
  const [settings, setSettings] = useState<StoreSettings>(() => localDB.getSettings());

  const [isOrderDrawerOpen, setIsOrderDrawerOpen] = useState(false);
  const [selectedPackForOrder, setSelectedPackForOrder] = useState<Pack | null>(null);

  const mainRef = useRef<HTMLElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const isFirstVeilRun = useRef(true);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#admin') {
        setCurrentView('admin');
      } else {
        setCurrentView('store');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Realm transition veil: a card-suit wipe covers the instant CSS theme swap
  // (and the 3D pirouette starts under it), so the change reads as one gesture.
  useEffect(() => {
    if (isFirstVeilRun.current) {
      isFirstVeilRun.current = false;
      return;
    }
    const veil = veilRef.current;
    if (!veil) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
      tl.set(veil, { autoAlpha: 1, scaleY: 0, transformOrigin: 'bottom' })
        .to(veil, { scaleY: 1, duration: 0.45 })
        .fromTo(
          veil.querySelector('span'),
          { scale: 0.8, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(1.6)' },
          '-=0.15'
        )
        .to(veil, { scaleY: 0, transformOrigin: 'top', duration: 0.55, ease: 'power3.out' }, '+=0.12')
        .set(veil, { autoAlpha: 0 });
    });
    return () => ctx.revert();
  }, [currentPeriod]);

  // Scroll reveals: GSAP + ScrollTrigger fade/rise for every [data-reveal] block.
  useEffect(() => {
    if (currentView !== 'store') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        const delay = parseFloat(el.dataset.revealDelay || '0') || 0;
        gsap.fromTo(
          el,
          { y: 36, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.9,
            delay,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true }
          }
        );
      });
      ScrollTrigger.refresh();
    }, mainRef);

    return () => ctx.revert();
  }, [currentView]);

  const refreshData = () => {
    setPacks(localDB.getPacks());
    setZones(localDB.getZones());
    setSettings(localDB.getSettings());
  };

  const handleOpenOrder = (pack?: Pack) => {
    if (pack) {
      setSelectedPackForOrder(pack);
    } else if (packs.length > 0) {
      setSelectedPackForOrder(packs[0]);
    }
    setIsOrderDrawerOpen(true);
  };

  const handleExplorePacks = () => {
    const el = document.getElementById('packs-showcase');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navigateToStore = () => {
    window.history.pushState('', document.title, window.location.pathname + window.location.search);
    setCurrentView('store');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentView === 'admin') {
    return (
      <ErrorBoundary
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-theme-bg text-theme-text px-4">
            <div className="text-center space-y-3">
              <p className="font-serif text-xl">L'espace administrateur n'a pas pu se charger.</p>
              <button
                type="button"
                onClick={navigateToStore}
                className="px-5 py-2.5 rounded-full bg-theme-primary text-white text-sm font-semibold cursor-pointer"
              >
                Retour à la boutique
              </button>
            </div>
          </div>
        }
      >
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-theme-bg text-theme-text-muted text-sm">
              Chargement de l'espace administrateur…
            </div>
          }
        >
          <AdminDashboard
            currentTheme={currentTheme}
            onBackToStore={navigateToStore}
            onRefreshData={refreshData}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <div className="relative min-h-screen selection:bg-theme-primary selection:text-white font-sans text-theme-text overflow-x-hidden">
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <Confectionery3DScene currentTheme={currentTheme} />
        </Suspense>
      </ErrorBoundary>

      {/* Realm transition veil (card-suit wipe) */}
      <div
        ref={veilRef}
        aria-hidden="true"
        className="fixed inset-0 z-[60] pointer-events-none invisible flex items-center justify-center"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${currentTheme.colors.primary} 0%, ${currentTheme.colors.bg} 78%)`
        }}
      >
        <span
          className="font-serif leading-none text-white/90 select-none"
          style={{ fontSize: '26vmin', textShadow: '0 10px 60px rgba(0,0,0,0.45)' }}
        >
          {currentTheme.cardSuitSymbol}
        </span>
      </div>

      <LuxuryHeader
        onOpenOrder={() => handleOpenOrder()}
        currentTheme={currentTheme}
        currentPeriod={currentPeriod}
        currentTimeFormatted={currentTimeFormatted}
        autoPeriod={autoPeriod}
        isManualOverride={isManualOverride}
        onSelectRealm={onSelectRealm}
      />

      <main ref={mainRef} className="relative z-10">
        <HeroSection
          onOpenOrder={() => handleOpenOrder()}
          onExplorePacks={handleExplorePacks}
        />

        <PackShowcase
          packs={packs}
          currentTheme={currentTheme}
          onSelectPack={(pack) => handleOpenOrder(pack)}
        />

        <HowItWorksSection onOpenOrder={() => handleOpenOrder()} />

        <BamakoDeliveryPaymentSection onOpenOrder={() => handleOpenOrder()} />
      </main>

      <Footer currentTheme={currentTheme} settings={settings} />

      <OrderDrawer
        isOpen={isOrderDrawerOpen}
        onClose={() => setIsOrderDrawerOpen(false)}
        selectedPack={selectedPackForOrder}
        packs={packs}
        zones={zones}
        settings={settings}
        currentTheme={currentTheme}
        onOrderCreated={() => {
          refreshData();
        }}
      />
    </div>
  );
}

export default App;
