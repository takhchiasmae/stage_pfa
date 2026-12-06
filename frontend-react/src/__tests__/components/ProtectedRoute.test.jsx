import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../../components/ProtectedRoute';
import useAuthStore from '../../store/useAuthStore';

describe('ProtectedRoute & useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('redirects unauthenticated users to /login', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects reader to /403 when admin is required', () => {
    useAuthStore.getState().login({ username: 'lecteur', role: 'reader' }, 'fake-jwt');

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/403" element={<div>Forbidden 403</div>} />
          <Route element={<ProtectedRoute requireAdmin={true} />}>
            <Route path="/admin" element={<div>Admin Panel</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Forbidden 403')).toBeInTheDocument();
  });

  it('allows analyst on analyst-protected routes', () => {
    useAuthStore.getState().login({ username: 'analyste', role: 'analyst' }, 'fake-jwt');

    render(
      <MemoryRouter initialEntries={['/upload']}>
        <Routes>
          <Route path="/403" element={<div>Forbidden 403</div>} />
          <Route element={<ProtectedRoute allowedRoles={['analyst']} />}>
            <Route path="/upload" element={<div>Upload Page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Upload Page')).toBeInTheDocument();
  });

  it('allows admin on any role-restricted route', () => {
    useAuthStore.getState().login({ username: 'admin', role: 'admin' }, 'fake-jwt');

    render(
      <MemoryRouter initialEntries={['/upload']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['analyst']} />}>
            <Route path="/upload" element={<div>Upload Page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Upload Page')).toBeInTheDocument();
  });
});
