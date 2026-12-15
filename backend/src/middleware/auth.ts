import type { Request, Response, NextFunction } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';

export interface AuthenticatedAdmin {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  role: 'super_admin' | 'admin' | 'editor';
}

declare global {
  namespace Express {
    interface Request {
      adminUser?: AuthenticatedAdmin;
    }
  }
}

/**
 * Verifies the Supabase Auth JWT from Authorization: Bearer <token>
 * and checks that the user is an active row in public.admin_users.
 */
export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Invalid authorization token' });
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data: userData, error: userError } = await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      res.status(401).json({ error: 'Invalid or expired session' });
      return;
    }

    const { data: adminRow, error: adminError } = await supabase
      .from('admin_users')
      .select('id, user_id, email, full_name, role, is_active')
      .eq('user_id', userData.user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (adminError || !adminRow) {
      res.status(403).json({ error: 'Forbidden: administrator access required' });
      return;
    }

    req.adminUser = {
      id: adminRow.id,
      user_id: adminRow.user_id,
      email: adminRow.email,
      full_name: adminRow.full_name,
      role: adminRow.role,
    };

    next();
  } catch (err) {
    next(err);
  }
}
