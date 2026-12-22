import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
} from 'react-router';
import { AboutPage } from '../pages/public/AboutPage';
import { FavoritesPage, SearchPage } from '../pages/public/AssortmentPage';
import { BouquetsPage } from '../pages/public/BouquetsPage';
import { HomePage } from '../pages/public/HomePage';
import { InformationPage, NotFoundPage } from '../pages/public/InformationPage';
import { routes } from '../shared/config/routes';
import { PublicLayout } from './PublicLayout';

export const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path={routes.bouquets} element={<BouquetsPage />} />
        <Route path={routes.about} element={<AboutPage />} />
        <Route path={routes.search} element={<SearchPage />} />
        <Route path={routes.favorites} element={<FavoritesPage />} />
        <Route
          path={routes.deliveryPayment}
          element={<InformationPage section="deliveryPayment" />}
        />
        <Route
          path={routes.reviews}
          element={<InformationPage section="reviews" />}
        />
        <Route path={routes.faq} element={<InformationPage section="faq" />} />
        <Route
          path={routes.contact}
          element={<InformationPage section="contact" />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route
        path={`${routes.admin}/*`}
        hydrateFallbackElement={
          <main className="container" role="status">
            Загружаем панель…
          </main>
        }
        lazy={async () => ({
          Component: (await import('../pages/admin/AdminPage')).AdminPage,
        })}
      />
    </>,
  ),
);
