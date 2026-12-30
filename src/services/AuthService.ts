import { supabase } from '@/lib/supabase';
import { UserRole } from '@/models/entities/UserRole';
import { UserRolesCollection } from '@/models/collections/UserRolesCollection';

export interface AuthSessionState {
  userId: string;
  email: string;
  userRole: UserRole | null;
  isAdmin: boolean;
}

export class AuthService {
  static async signIn(email: string, password: string): Promise<void> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }

  static async getCurrentSession(): Promise<AuthSessionState | null> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const userRole = await UserRolesCollection.getByUserId(session.user.id);
    return {
      userId: session.user.id,
      email: session.user.email ?? '',
      userRole,
      isAdmin: userRole?.isAdmin ?? false,
    };
  }

  static async signOut(): Promise<void> {
    await supabase.auth.signOut();
  }
}
