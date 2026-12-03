import { Router } from 'express';
import { authController, authenticate } from '../di/container.js';
import {
  loginSchema,
  registerSchema,
  resendOtpSchema,
  verifyOtpSchema,
} from '../dtos/auth.dto.js';
import { validateRequest } from '../middleware/validate.js';

export const authRouter = Router();

authRouter.post('/register', validateRequest(registerSchema), authController.register);
authRouter.post('/verify-otp', validateRequest(verifyOtpSchema), authController.verifyOtp);
authRouter.post('/resend-otp', validateRequest(resendOtpSchema), authController.resendOtp);
authRouter.post('/login', validateRequest(loginSchema), authController.login);

authRouter.get('/me', authenticate, authController.getMe);
authRouter.post('/logout', authenticate, authController.logout);
