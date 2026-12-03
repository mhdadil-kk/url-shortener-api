import {
  AuthResponseDto,
  LoginRequestDto,
  RegisterRequestDto,
  RegisterResponseDto,
  ResendOtpRequestDto,
  ResendOtpResponseDto,
  UserResponseDto,
  VerifyOtpRequestDto,
} from '../../dtos/auth.dto.js';
import { UserEntity } from '../../types/user.types.js';

export interface IAuthService {
  register(input: RegisterRequestDto): Promise<RegisterResponseDto>;
  verifyOtp(input: VerifyOtpRequestDto): Promise<AuthResponseDto>;
  resendOtp(input: ResendOtpRequestDto): Promise<ResendOtpResponseDto>;
  login(input: LoginRequestDto): Promise<AuthResponseDto>;
  getProfile(user: UserEntity): UserResponseDto;
}
