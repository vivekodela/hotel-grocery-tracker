export type RoleType = 'admin' | 'manager' | 'staff';

export interface UserRoleRow {
  id?: string;
  user_id: string;
  email: string;
  role: RoleType;
  branch_ids?: string[] | null;
}

export class UserRole {
  id?: string;
  userId: string;
  email: string;
  role: RoleType;
  branchIds: string[];

  constructor(data: UserRoleRow) {
    this.id = data.id;
    this.userId = data.user_id;
    this.email = (data.email ?? '').trim().toLowerCase();
    this.role = data.role;
    this.branchIds = Array.isArray(data.branch_ids) ? data.branch_ids : [];
  }

  get branchId(): string | null {
    return this.branchIds[0] ?? null;
  }

  get isAdmin(): boolean {
    return this.role === 'admin';
  }

  toRecord(): UserRoleRow {
    return {
      ...(this.id ? { id: this.id } : {}),
      user_id: this.userId,
      email: this.email,
      role: this.role,
      branch_ids: this.branchIds,
    };
  }
}
