/// <reference path="../types/express.d.ts" />
import { Request, Response } from 'express';
import { env } from '../config/env.js';
import { ERROR_CODES, ERROR_MESSAGES, SUCCESS_MESSAGES } from '../constants/messages.js';
import {
  LoginRequestDto,
  RegisterRequestDto,
  ResendOtpRequestDto,
  VerifyOtpRequestDto,
} from '../dtos/auth.dto.js';
import { IAuthService } from '../interfaces/services/IAuthService.js';
import { HttpStatusCode } from '../types/http.js';
import { UnauthorizedError } from '../utils/app-error.js';
import { asyncHandler } from '../utils/async-handler.js';

export class AuthController {
  constructor(private readonly authService: IAuthService) {}

  private getCookieOptions() {
    return {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: (env.NODE_ENV === 'production' ? 'none' : 'lax') as 'none' | 'lax',
    };
  }

  public register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body as RegisterRequestDto);

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      message: result.message,
      data: {
        email: result.email,
      },
    });
  });

  public verifyOtp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { user, token } = await this.authService.verifyOtp(req.body as VerifyOtpRequestDto);

    res.cookie('token', token, {
      ...this.getCookieOptions(),
      maxAge: 2 * 60 * 60 * 1000,
    });

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      message: SUCCESS_MESSAGES.EMAIL_VERIFIED,
      data: {
        user,
        token,
      },
    });
  });

  public resendOtp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.resendOtp(req.body as ResendOtpRequestDto);

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      message: result.message,
    });
  });

  public login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { user, token } = await this.authService.login(req.body as LoginRequestDto);

    res.cookie('token', token, {
      ...this.getCookieOptions(),
      maxAge: 2 * 60 * 60 * 1000,
    });

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      message: SUCCESS_MESSAGES.LOGIN_SUCCESS,
      data: {
        user,
        token,
      },
    });
  });

  public getMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError(
        ERROR_MESSAGES.AUTHENTICATION_REQUIRED,
        ERROR_CODES.AUTHENTICATION_REQUIRED
      );
    }

    const user = this.authService.getProfile(req.user);

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      data: {
        user,
      },
    });
  });

  public logout = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    res.clearCookie('token', this.getCookieOptions());

    res.status(HttpStatusCode.OK).json({
      status: 'success',
      message: SUCCESS_MESSAGES.LOGOUT_SUCCESS,
    });
  });
}
