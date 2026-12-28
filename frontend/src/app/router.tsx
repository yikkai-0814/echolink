/**
 * All screens and which roles may open them.
 *
 *   /                      picture login (children)        public
 *   /staff/login           password login (staff)          public
 *   /child                 child home                      CHILD
 *   /child/learn           unit choice -> learning session CHILD
 *   /child/learn/:unitId   Receptive Learning Engine       CHILD
 *   /child/numbers         numbers session                CHILD
 *   /child/talk            communication board (AAC)       CHILD
 *   /teacher               dashboard + approval queue      TEACHER, ADMIN
 *   /teacher/students      students table (search, sort)   TEACHER, ADMIN
 *   /teacher/students/:id  progress, settings, board       TEACHER (own students), ADMIN
 *   /teacher/content       content library / builder       TEACHER, ADMIN
 *   /teacher/reports       printable class report          TEACHER, ADMIN
 *   /admin/*               user management                 ADMIN
 *
 * Every /child screen sits inside ProfileProvider, which loads the child's
 * bundle once and applies the sensory settings.
 *
 * Staff pages are loaded lazily (their own JS chunks, with the charts
 * library), so a child's tablet never downloads or parses them to show the
 * child screens.
 */
import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { ErrorPage } from './ErrorPage';
import { RequireRole } from './RequireRole';
import { ProfileProvider } from './ProfileProvider';
import { ChildHome } from './ChildHome';
import { PictureLogin } from '../features/auth/PictureLogin';
import { StaffLogin } from '../features/auth/StaffLogin';
import { UnitPicker } from '../features/learning/UnitPicker';
import { LearningEngine, NumbersSession } from '../features/learning/LearningEngine';
import { CommunicationBoard } from '../features/aac/CommunicationBoard';

const TeacherDashboard = lazy(() => import('../features/progress/TeacherDashboard').then((m) => ({ default: m.TeacherDashboard })));
const StudentsPage = lazy(() => import('../features/progress/StudentsPage').then((m) => ({ default: m.StudentsPage })));
const StudentPage = lazy(() => import('../features/progress/StudentPage').then((m) => ({ default: m.StudentPage })));
const ReportsPage = lazy(() => import('../features/progress/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const ContentBuilder = lazy(() => import('../features/content/ContentBuilder').then((m) => ({ default: m.ContentBuilder })));
const AdminHome = lazy(() => import('../features/admin/AdminHome').then((m) => ({ default: m.AdminHome })));

/** While a staff page's code loads: the staff background, so nothing flashes. */
const staff = (page: ReactNode) => <Suspense fallback={<div className="staff-theme min-h-full" />}>{page}</Suspense>;

export const router = createBrowserRouter([
  {
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <PictureLogin /> },
      { path: '/staff/login', element: <StaffLogin /> },
      {
        path: '/child',
        element: (
          <RequireRole roles={['CHILD']}>
            <ProfileProvider />
          </RequireRole>
        ),
        children: [
          { index: true, element: <ChildHome /> },
          { path: 'learn', element: <UnitPicker /> },
          { path: 'learn/:unitId', element: <LearningEngine /> },
          { path: 'numbers', element: <NumbersSession /> },
          { path: 'talk', element: <CommunicationBoard /> },
        ],
      },
      {
        path: '/teacher',
        element: (
          <RequireRole roles={['TEACHER', 'ADMIN']}>
            <Outlet />
          </RequireRole>
        ),
        children: [
          { index: true, element: staff(<TeacherDashboard />) },
          { path: 'students', element: staff(<StudentsPage />) },
          { path: 'students/:id', element: staff(<StudentPage />) },
          { path: 'content', element: staff(<ContentBuilder />) },
          { path: 'reports', element: staff(<ReportsPage />) },
        ],
      },
      {
        path: '/admin',
        element: (
          <RequireRole roles={['ADMIN']}>
            {staff(<AdminHome />)}
          </RequireRole>
        ),
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
