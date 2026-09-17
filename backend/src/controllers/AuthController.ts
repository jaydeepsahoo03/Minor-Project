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

  logout = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    res.json({ success: true, message: 'Logged out successfully' });
  };
}
