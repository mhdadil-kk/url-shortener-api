import { Router } from 'express';
import { authenticate, urlController } from '../di/container.js';
import { createUrlSchema } from '../dtos/url.dto.js';
import { validateRequest } from '../middleware/validate.js';

export const urlRouter = Router();

urlRouter.use(authenticate);

urlRouter.post('/', validateRequest(createUrlSchema), urlController.createUrl);
urlRouter.get('/', urlController.getUserUrls);
urlRouter.get('/:id', urlController.getUrlById);
urlRouter.delete('/:id', urlController.deleteUrl);
