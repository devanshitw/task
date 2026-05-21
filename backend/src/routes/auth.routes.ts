import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validate } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import { registerValidator, loginValidator, refreshTokenValidator, logoutValidator } from '../validators/auth.validator';

const router = Router();
const authController = new AuthController();

router.post('/register', validate(registerValidator), authController.register.bind(authController));
router.post('/login', validate(loginValidator), authController.login.bind(authController));
router.post('/refresh', validate(refreshTokenValidator), authController.refreshToken.bind(authController));
router.post('/logout', authenticate, validate(logoutValidator), authController.logout.bind(authController));
router.post('/logout-all', authenticate, authController.logoutAll.bind(authController));
router.get('/profile', authenticate, authController.getProfile.bind(authController));

export default router;
