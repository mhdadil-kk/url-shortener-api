import { Router } from 'express';
import { urlController } from '../di/container.js';

export const redirectRouter = Router();

redirectRouter.get('/:shortCode', urlController.redirectUrl);
