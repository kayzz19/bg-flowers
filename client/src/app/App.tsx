import { Route, Routes } from 'react-router';
import { AdminPage } from '../pages/admin/AdminPage';
import { HomePage } from '../pages/public/HomePage';
import { InformationPage, NotFoundPage } from '../pages/public/InformationPage';
import { routes } from '../shared/config/routes';
import { PublicLayout } from './PublicLayout';

export function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route
          path={routes.bouquets}
          element={<InformationPage section="bouquets" />}
        />
        <Route
          path={routes.about}
          element={<InformationPage section="about" />}
        />
        <Route
          path={routes.search}
          element={<InformationPage section="search" />}
        />
        <Route
          path={routes.favorites}
          element={<InformationPage section="favorites" />}
        />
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
      <Route path={routes.admin}>
        <Route index element={<AdminPage />} />
        <Route path="login" element={<AdminPage />} />
        <Route path="products" element={<AdminPage />} />
        <Route path="promotions" element={<AdminPage />} />
      </Route>
    </Routes>
  );
}
