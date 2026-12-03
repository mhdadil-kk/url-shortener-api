/// <reference path="../types/express.d.ts" />
import { Request, Response } from 'express';
import { ERROR_CODES, ERROR_MESSAGES, SUCCESS_MESSAGES } from '../constants/messages.js';
import { CreateUrlRequestDto } from '../dtos/url.dto.js';
import { IUrlService } from '../interfaces/services/IUrlService.js';
import { HttpStatusCode } from '../types/http.js';
import { BadRequestError, UnauthorizedError } from '../utils/app-error.js';
import { asyncHandler } from '../utils/async-handler.js';

export class UrlController {
  constructor(private readonly urlService: IUrlService) {}

  public createUrl = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError(
        ERROR_MESSAGES.AUTHENTICATION_REQUIRED,
        ERROR_CODES.AUTHENTICATION_REQUIRED
      );
    }

    const url = await this.urlService.createUrl(req.body as CreateUrlRequestDto, req.user.id);

    res.status(HttpStatusCode.CREATED).json({
      status: 'success',
      message: SUCCESS_MESSAGES.URL_CREATED,
      data: {
        url,
      },
    });
  });

  public getUserUrls = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError(
        ERROR_MESSAGES.AUTHENTICATION_REQUIRED,
        ERROR_CODES.AUTHENTICATION_REQUIRED
      );
    }

    const urls = await this.urlService.getUserUrls(req.user.id);

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      results: urls.length,
      data: {
        urls,
      },
    });
  });

  public getUrlById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError(
        ERROR_MESSAGES.AUTHENTICATION_REQUIRED,
        ERROR_CODES.AUTHENTICATION_REQUIRED
      );
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) {
      throw new BadRequestError(ERROR_MESSAGES.URL_ID_REQUIRED);
    }

    const url = await this.urlService.getUrlById(id, req.user.id);

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      data: {
        url,
      },
    });
  });

  public deleteUrl = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError(
        ERROR_MESSAGES.AUTHENTICATION_REQUIRED,
        ERROR_CODES.AUTHENTICATION_REQUIRED
      );
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) {
      throw new BadRequestError(ERROR_MESSAGES.URL_ID_REQUIRED);
    }

    await this.urlService.deleteUrl(id, req.user.id);

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      message: SUCCESS_MESSAGES.URL_DELETED,
    });
  });

  public redirectUrl = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const shortCode = Array.isArray(req.params.shortCode)
      ? req.params.shortCode[0]
      : req.params.shortCode;

    if (!shortCode) {
      throw new BadRequestError(ERROR_MESSAGES.SHORT_CODE_REQUIRED);
    }

    const originalUrl = await this.urlService.getOriginalUrlAndTrackClick(shortCode);

    res.redirect(302, originalUrl);
  });
}
