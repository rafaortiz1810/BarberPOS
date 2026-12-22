// ✅ Sistema de Roles y Permisos
export enum UserRole {
  SUPERADMIN = 'SUPERADMIN',  // Acceso total
  ADMIN = 'ADMIN',             // Admin pero no puede cambiar usuarios/roles
  BARBER = 'BARBER',           // Solo puede ver sus ventas
  CONTADOR = 'CONTADOR',       // Solo reportes, no puede crear ventas
}

// Permisos por rol
export const rolePermissions: Record<UserRole, string[]> = {
  [UserRole.SUPERADMIN]: [
    'view:sales',
    'create:sales',
    'edit:sales',
    'delete:sales',
    'view:reports',
    'create:reports',
    'manage:expenses',
    'manage:services',
    'manage:products',
    'manage:users',
    'manage:settings',
    'view:audit_log',
    'create:backup',
  ],
  [UserRole.ADMIN]: [
    'view:sales',
    'create:sales',
    'edit:sales',
    'delete:sales',
    'view:reports',
    'create:reports',
    'manage:expenses',
    'manage:services',
    'manage:products',
    'view:audit_log',
    'create:backup',
  ],
  [UserRole.BARBER]: [
    'view:own_sales',
    'create:sales',
  ],
  [UserRole.CONTADOR]: [
    'view:sales',
    'view:reports',
    'view:audit_log',
  ],
};

// Verificar si un rol tiene un permiso
export function hasPermission(role: UserRole, permission: string): boolean {
  return rolePermissions[role]?.includes(permission) ?? false;
}
