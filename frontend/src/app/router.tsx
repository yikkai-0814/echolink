/**
 * All screens and which roles may open them.
 *
 *   /                      picture login (children)        public
 *   /staff/login           password login (staff)          public
 *   /child                 child home                      CHILD
 *   /child/learn           unit choice -> learning session CHILD
 *   /child/learn/:unitId   Receptive Learning Engine       CHILD
 *   /child/talk            communication board (AAC)       CHILD
 *   /teacher               dashboard + approval queue      TEACHER, ADMIN
 *   /teacher/students/:id  progress, settings, board       TEACHER (own students), ADMIN
 *   /teacher/content       content builder                 TEACHER, ADMIN
 *   /admin/*               user management                 ADMIN
 *
 * Every /child screen sits inside ProfileProvider, which loads the child's
 * bundle once and applies the sensory settings.
 */
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { RequireRole } from './RequireRole';
import { ProfileProvider } from './ProfileProvider';
import { ChildHome } from './ChildHome';
import { PictureLogin } from '../features/auth/PictureLogin';
import { StaffLogin } from '../features/auth/StaffLogin';
import { UnitPicker } from '../features/learning/UnitPicker';
import { LearningEngine } from '../features/learning/LearningEngine';
import { CommunicationBoard } from '../features/aac/CommunicationBoard';
import { TeacherDashboard } from '../features/progress/TeacherDashboard';
import { StudentPage } from '../features/progress/StudentPage';
import { ContentBuilder } from '../features/content/ContentBuilder';
import { AdminHome } from '../features/admin/AdminHome';

export const router = createBrowserRouter([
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
      { index: true, element: <TeacherDashboard /> },
      { path: 'students/:id', element: <StudentPage /> },
      { path: 'content', element: <ContentBuilder /> },
    ],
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
