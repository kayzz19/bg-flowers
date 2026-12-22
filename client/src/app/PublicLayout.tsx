import { isStaticDemo } from '../shared/config/dataMode';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { catalogApi } from '../entities/catalog/api';
import { CatalogProvider } from '../features/catalog/CatalogProvider';
import { demoCatalogApi } from '../mocks/catalog';
import { useScrollReveal } from '../shared/motion/useScrollReveal';
import { BloomToTop } from '../shared/ui/BloomToTop/BloomToTop';
import { Footer } from '../widgets/footer/Footer';
import { Header } from '../widgets/header/Header';

function RouteContent({ animate }: { animate: boolean }) {
  const [animateEntry] = useState(animate);

  return (
    <div data-motion-page={animateEntry ? '' : undefined}>
      <Outlet />
    </div>
  );
}

export function PublicLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const main = useRef<HTMLElement>(null);
  const skipLink = useRef<HTMLAnchorElement>(null);
  useScrollReveal(main);

  useEffect(() => {
    if (previousPath.current === pathname) {
      return;
    }

    previousPath.current = pathname;
    main.current?.focus({ preventScroll: true });
    if (navigationType !== 'POP') {
      window.scrollTo(0, 0);
    }
  }, [navigationType, pathname]);

  return (
    <CatalogProvider
      api={isStaticDemo ? demoCatalogApi : catalogApi}
      isDemo={isStaticDemo}
    >
      <div className="site-layout">
        <a className="skip-link" href="#main-content" ref={skipLink}>
          К основному содержимому
        </a>
        <Header />
        <main id="main-content" ref={main} tabIndex={-1}>
          <RouteContent key={pathname} animate={navigationType !== 'POP'} />
        </main>
        <Footer />
        <BloomToTop focusTarget={skipLink} />
      </div>
    </CatalogProvider>
  );
}
