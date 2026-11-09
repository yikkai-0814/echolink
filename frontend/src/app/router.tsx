/**
 * All screens and which roles may open them.
 *
 *   /                 picture login (children)        public
 *   /staff/login      password login (staff)          public
 *   /child/*          child interface                 CHILD
 *   /teacher/*        teacher portal                  TEACHER, ADMIN
 *   /admin/*          user management                 ADMIN
 */
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RequireRole } from './RequireRole';
import { ChildHome } from './ChildHome';
import { PictureLogin } from '../features/auth/PictureLogin';
import { StaffLogin } from '../features/auth/StaffLogin';
import { TeacherDashboard } from '../features/progress/TeacherDashboard';
import { AdminHome } from '../features/admin/AdminHome';

export const router = createBrowserRouter([
  { path: '/', element: <PictureLogin /> },
  { path: '/staff/login', element: <StaffLogin /> },
  {
    path: '/child',
    element: (
      <RequireRole roles={['CHILD']}>
        <ChildHome />
      </RequireRole>
    ),
  },
  {
    path: '/teacher',
    element: (
      <RequireRole roles={['TEACHER', 'ADMIN']}>
        <TeacherDashboard />
      </RequireRole>
    ),
  },
  {
    path: '/admin',
    element: (
      <RequireRole roles={['ADMIN']}>
        <AdminHome />
      </RequireRole>
    ),
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
