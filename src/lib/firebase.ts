// Este arquivo mantinha a integração com o Firebase. O login por
// e-mail/senha estava desativado no Firebase Console do projeto
// (PASSWORD_LOGIN_DISABLED), então o app passou a usar login e dados
// locais neste aparelho (ver localAuth.ts e localFirestore.ts).
// O nome do arquivo foi mantido para não quebrar os imports existentes;
// nada aqui chama o Firebase.

export { db } from './localFirestore';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'teste2512@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): { error: string; operationType: OperationType; path: string | null } {
  const info = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.warn('Erro de dados locais:', JSON.stringify(info));
  return info;
}

export async function testConnection(): Promise<boolean> {
  return true;
}

export function createId(prefix = 'bv'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
