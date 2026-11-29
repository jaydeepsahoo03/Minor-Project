import { Response } from 'express';
import { AuthService } from '../services/AuthService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  login = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { username, password } = req.body;
      const result = await this.authService.login(username, password);
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(401).json({ success: false, error: error.message });
    }
  };

  me = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const user = this.authService.getCurrentUser(req.user.id);
      res.json({ success: true, user });
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };

  updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const fullName = req.body.fullName || req.body.name;
      const { email, phone, profilePicture } = req.body;
      const user = this.authService.updateProfile(req.user.id, { fullName, email, phone, profilePicture });
      res.json({ success: true, message: 'Profile updated successfully', user });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  forgotPassword = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { email } = req.body;
      const result = await this.authService.forgotPassword(email);
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  resetPassword = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { token, newPassword } = req.body;
      await this.authService.resetPassword(token, newPassword);
      res.json({ success: true, message: 'Password has been reset successfully. You can now login with your new password.' });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  logout = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    res.json({ success: true, message: 'Logged out successfully' });
  };
}
