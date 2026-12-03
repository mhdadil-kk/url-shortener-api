import { AuthController } from '../controllers/auth.controller.js';
import { UrlController } from '../controllers/url.controller.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { OtpRepository } from '../repositories/otp.repository.js';
import { UrlRepository } from '../repositories/url.repository.js';
import { UserRepository } from '../repositories/user.repository.js';
import { AuthService } from '../services/auth.service.js';
import { EmailService } from '../services/email.service.js';
import { UrlService } from '../services/url.service.js';

// Repositories
export const userRepository = new UserRepository();
export const otpRepository = new OtpRepository();
export const urlRepository = new UrlRepository();

// Infrastructure Services
export const emailService = new EmailService();

// Application Services
export const authService = new AuthService(userRepository, otpRepository, emailService);
export const urlService = new UrlService(urlRepository);

// Controllers
export const authController = new AuthController(authService);
export const urlController = new UrlController(urlService);

// Middleware
export const authenticate = createAuthMiddleware(userRepository);
