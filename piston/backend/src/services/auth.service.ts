import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config/env';
import { UserRepository } from '../repositories/user.repository';
import { UnauthorizedError, ValidationError } from '../utils/errors';
import { JWTPayload, User } from '../types';

export class AuthService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  async register(userData: {
    username: string;
    email: string;
    password: string;
    full_name?: string;
  }): Promise<{ user: Omit<User, 'password_hash'>; token: string }> {
    // Check if user exists
    const existingUser = await this.userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new ValidationError('Email already registered');
    }

    const existingUsername = await this.userRepository.findByUsername(userData.username);
    if (existingUsername) {
      throw new ValidationError('Username already taken');
    }

    // Hash password
    const password_hash = await bcrypt.hash(userData.password, 10);

    // Generate user_code
    const user_code = `USER${Date.now()}`;

    // Create user
    const user = await this.userRepository.create({
      username: userData.username,
      email: userData.email,
      password_hash,
      full_name: userData.full_name,
      user_code,
    });

    // Generate JWT token
    const token = this.generateToken(user);

    // Return user without password
    const { password_hash: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword as Omit<User, 'password_hash'>, token };
  }

  async login(email: string, password: string): Promise<{ user: Omit<User, 'password_hash'>; token: string }> {
    // Find user
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Tài khoản không tồn tại. Vui lòng đăng ký tài khoản mới.');
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw new UnauthorizedError('Mật khẩu không chính xác');
    }

    // Check if user is active
    if (!user.is_active) {
      throw new UnauthorizedError('Account is deactivated');
    }

    // Update last login
    await this.userRepository.updateLastLogin(user.user_id);

    // Generate JWT token
    const token = this.generateToken(user);

    // Return user without password
    const { password_hash: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword as Omit<User, 'password_hash'>, token };
  }

  private generateToken(user: User): string {
    const payload: JWTPayload = {
      userId: user.user_id,
      username: user.username,
      role: user.role,
      email: user.email,
    };

    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    } as SignOptions);
  }
}
