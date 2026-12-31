import { RouterProvider } from 'react-router-dom';
import { ToastProvider } from '../hooks/useToast';
import { AppProvider } from './AppContext';
import { ToastContainer } from '../components/ui/ToastContainer';
import { router } from './router';

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <RouterProvider router={router} />
        <ToastContainer />
      </AppProvider>
    </ToastProvider>
  );
}
