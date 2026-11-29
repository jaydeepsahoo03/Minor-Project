import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/UserRepository';
import { config } from '../config';
import { UserResponse, UserRole } from '../types';

export class AuthService {
  private userRepo: UserRepository;

  constructor() {
    this.userRepo = new UserRepository();
  }

  async login(username: string, password: string): Promise<{ token: string; user: UserResponse }> {
    const user = this.userRepo.findByUsername(username);
    if (!user) {
      throw new Error('Invalid username or password');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new Error('Invalid username or password');
    }

    const payload = {
      id: user.id,
      username: user.username,
      role: user.role
    };

    const token = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as any
    });

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role,
        email: user.email,
        phone: user.phone,
        profilePicture: user.profile_picture,
        createdAt: user.created_at
      }
    };
  }

  getCurrentUser(id: number): UserResponse {
    const user = this.userRepo.findById(id);
    if (!user) {
      throw new Error('User not found');
    }

    return {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role,
      email: user.email,
      phone: user.phone,
      profilePicture: user.profile_picture,
      createdAt: user.created_at
    };
  }

  updateProfile(
    id: number,
    data: { fullName: string; email?: string | null; phone?: string | null; profilePicture?: string | null }
  ): UserResponse {
    if (!data.fullName || data.fullName.trim().length < 2) {
      throw new Error('Full Name must be at least 2 characters long');
    }

    if (data.email && data.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.email.trim())) {
        throw new Error('Please provide a valid email address');
      }
    }

    const updated = this.userRepo.updateProfile(id, data);
    return {
      id: updated.id,
      username: updated.username,
      fullName: updated.full_name,
      role: updated.role,
      email: updated.email,
      phone: updated.phone,
      profilePicture: updated.profile_picture,
      createdAt: updated.created_at
    };
  }

  async forgotPassword(email: string): Promise<{ message: string; resetToken?: string; resetUrl?: string }> {
    const genericMessage = 'If the provided email is registered, password recovery instructions have been prepared.';
    if (!email || !email.trim()) {
      return { message: genericMessage };
    }

    const user = this.userRepo.findByEmail(email.trim());
    if (!user) {
      // Do not disclose whether email exists
      return { message: genericMessage };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString().replace('T', ' ').substring(0, 19);

    this.userRepo.setResetToken(user.id, resetToken, expires);

    console.log(`[InsightCart Security] Password reset requested for user "${user.username}". Reset token: ${resetToken}`);

    return {
      message: genericMessage,
      resetToken,
      resetUrl: `${config.publicBaseUrl}/login?resetToken=${resetToken}`
    };
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    if (!token || !token.trim()) {
      throw new Error('Reset token is required');
    }

    if (!newPassword || newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }

    const user = this.userRepo.findByResetToken(token.trim());
    if (!user) {
      throw new Error('Invalid or expired password reset token');
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(newPassword, salt);

    this.userRepo.updatePassword(user.id, passwordHash);
    console.log(`[InsightCart Security] Password reset successful for user "${user.username}".`);
  }
}
