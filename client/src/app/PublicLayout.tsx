import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { Header } from '../widgets/header/Header';
import { Footer } from '../widgets/footer/Footer';

export function PublicLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const main = useRef<HTMLElement>(null);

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
    <div className="site-layout">
      <a className="skip-link" href="#main-content">
        К основному содержимому
      </a>
      <Header />
      <main id="main-content" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
