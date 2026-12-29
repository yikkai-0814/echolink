import { Router } from 'express';
import * as auth from '../controllers/authController';
import { authenticate } from '../middleware/authenticate';
import { requireRole } from '../middleware/requireRole';

export const authRoutes = Router();

authRoutes.get('/avatars', auth.avatars); // public: picture login screen
authRoutes.post('/child-login', auth.childLogin); // public
authRoutes.post('/login', auth.staffLogin); // public
authRoutes.get('/me', authenticate, auth.me); // any logged-in role
authRoutes.post('/password', authenticate, requireRole('TEACHER', 'ADMIN'), auth.changePassword); // own password
