import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from './app/App';
import './app/styles/global.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Не найден контейнер приложения.');
}

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
