import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { ERROR_CODES, ERROR_MESSAGES, SUCCESS_MESSAGES } from '../constants/messages.js';
import {
  AuthResponseDto,
  LoginRequestDto,
  RegisterRequestDto,
  RegisterResponseDto,
  ResendOtpRequestDto,
  ResendOtpResponseDto,
  UserResponseDto,
  VerifyOtpRequestDto,
} from '../dtos/auth.dto.js';
import { IOtpRepository } from '../interfaces/repositories/IOtpRepository.js';
import { IUserRepository } from '../interfaces/repositories/IUserRepository.js';
import { IAuthService } from '../interfaces/services/IAuthService.js';
import { IEmailService } from '../interfaces/services/IEmailService.js';
import { UserMapper } from '../mappers/user.mapper.js';
import { UserEntity } from '../types/user.types.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../utils/app-error.js';
import { signToken } from '../utils/token.js';

export class AuthService implements IAuthService {
  private static readonly SALT_ROUNDS = 12;
  private static readonly OTP_EXPIRY_MINUTES = 10;
  private static readonly RESEND_COOLDOWN_SECONDS = 60;
  private static readonly MAX_OTP_ATTEMPTS = 5;

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly otpRepository: IOtpRepository,
    private readonly emailService: IEmailService
  ) {}

  private generateOtpCode(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  private async issueAndSendOtp(email: string): Promise<void> {
    await this.otpRepository.deleteByEmail(email);
    const rawOtp = this.generateOtpCode();
    const otpHash = await bcrypt.hash(rawOtp, 10);
    const expiresAt = new Date(Date.now() + AuthService.OTP_EXPIRY_MINUTES * 60 * 1000);

    await this.otpRepository.create({
      email,
      otpHash,
      attempts: 0,
      expiresAt,
      lastResentAt: new Date(),
    });

    await this.emailService.sendOtpEmail(email, rawOtp);
  }

  public async register(input: RegisterRequestDto): Promise<RegisterResponseDto> {
    const { email, password } = input;
    const existingUser = await this.userRepository.findByEmail(email);

    if (existingUser) {
      if (existingUser.isVerified) {
        throw new ConflictError(
          ERROR_MESSAGES.EMAIL_ALREADY_EXISTS,
          ERROR_CODES.EMAIL_ALREADY_EXISTS
        );
      }

      const passwordHash = await bcrypt.hash(password, AuthService.SALT_ROUNDS);
      await this.userRepository.updatePasswordHash(existingUser.id, passwordHash);
      await this.issueAndSendOtp(email);

      return {
        email,
        message: SUCCESS_MESSAGES.REGISTER_PENDING_RESENT,
      };
    }

    const passwordHash = await bcrypt.hash(password, AuthService.SALT_ROUNDS);
    await this.userRepository.create({
      email,
      passwordHash,
      isVerified: false,
    });

    await this.issueAndSendOtp(email);

    return {
      email,
      message: SUCCESS_MESSAGES.REGISTER_INITIATED,
    };
  }

  public async verifyOtp(input: VerifyOtpRequestDto): Promise<AuthResponseDto> {
    const { email, otp } = input;
    const otpRecord = await this.otpRepository.findByEmail(email);

    if (!otpRecord) {
      throw new BadRequestError(ERROR_MESSAGES.OTP_NOT_FOUND);
    }

    if (new Date() > otpRecord.expiresAt) {
      await this.otpRepository.deleteById(otpRecord.id);
      throw new BadRequestError(ERROR_MESSAGES.OTP_EXPIRED);
    }

    if (otpRecord.attempts >= AuthService.MAX_OTP_ATTEMPTS) {
      await this.otpRepository.deleteById(otpRecord.id);
      throw new TooManyRequestsError(ERROR_MESSAGES.OTP_TOO_MANY_ATTEMPTS);
    }

    const isMatch = await bcrypt.compare(otp, otpRecord.otpHash);
    if (!isMatch) {
      const updatedOtp = await this.otpRepository.incrementAttempts(otpRecord.id);
      const currentAttempts = updatedOtp?.attempts ?? otpRecord.attempts + 1;
      const remaining = Math.max(0, AuthService.MAX_OTP_ATTEMPTS - currentAttempts);
      throw new BadRequestError(
        `Invalid verification code. You have ${remaining} attempt(s) remaining.`
      );
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundError(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    const verifiedUser = (await this.userRepository.markVerified(user.id)) ?? {
      ...user,
      isVerified: true,
    };

    await this.otpRepository.deleteById(otpRecord.id);

    const token = signToken({ userId: verifiedUser.id });

    return {
      user: UserMapper.toResponseDto(verifiedUser),
      token,
    };
  }

  public async resendOtp(input: ResendOtpRequestDto): Promise<ResendOtpResponseDto> {
    const { email } = input;
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new NotFoundError(ERROR_MESSAGES.ACCOUNT_NOT_FOUND_FOR_EMAIL);
    }

    if (user.isVerified) {
      throw new BadRequestError(ERROR_MESSAGES.ACCOUNT_ALREADY_VERIFIED);
    }

    const existingOtp = await this.otpRepository.findByEmail(email);
    if (existingOtp) {
      const elapsedSeconds = Math.floor(
        (Date.now() - existingOtp.lastResentAt.getTime()) / 1000
      );
      if (elapsedSeconds < AuthService.RESEND_COOLDOWN_SECONDS) {
        const remaining = AuthService.RESEND_COOLDOWN_SECONDS - elapsedSeconds;
        throw new TooManyRequestsError(
          `Please wait ${remaining} seconds before requesting a new code.`
        );
      }
    }

    await this.issueAndSendOtp(email);

    return { message: SUCCESS_MESSAGES.OTP_RESENT };
  }

  public async login(input: LoginRequestDto): Promise<AuthResponseDto> {
    const { email, password } = input;
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    if (!user.isVerified) {
      throw new ForbiddenError(ERROR_MESSAGES.EMAIL_NOT_VERIFIED);
    }

    const token = signToken({ userId: user.id });

    return {
      user: UserMapper.toResponseDto(user),
      token,
    };
  }

  public getProfile(user: UserEntity): UserResponseDto {
    return UserMapper.toResponseDto(user);
  }
}
