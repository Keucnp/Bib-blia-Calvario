// Login local da Bíblia Calvário.
//
// O login por e-mail/senha do Firebase estava desativado no console do
// projeto (PASSWORD_LOGIN_DISABLED) e não há acesso ao console para ativar.
// Por isso a conta passou a ser local: cadastro, entrada e sessão ficam
// neste aparelho (localStorage), a senha é guardada só como hash PBKDF2
// com salt, e os dados de cada usuário ficam separados por uid no
// armazenamento local. Não há sincronização entre dispositivos nem
// recuperação de senha por e-mail.

export interface LocalUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  emailVerified: true;
}

interface LocalAccount {
  uid: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

const ACCOUNTS_KEY = 'bv_local_accounts_v1';
const SESSION_KEY = 'bv_local_session_v1';

function loadAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: LocalAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function toUser(account: LocalAccount): LocalUser {
  return {
    uid: account.uid,
    email: account.email,
    displayName: account.name,
    photoURL: '',
    emailVerified: true,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validateEmail(email: string): string {
  const clean = normalizeEmail(email);
  if (!clean) throw new Error('Informe seu e-mail.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    throw new Error('Informe um e-mail válido.');
  }
  return clean;
}

function validatePassword(password: string): void {
  if (!password) throw new Error('Informe sua senha.');
  if (password.length < 6) {
    throw new Error('A senha deve ter pelo menos 6 caracteres.');
  }
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getSessionUser(): LocalUser | null {
  try {
    const uid = localStorage.getItem(SESSION_KEY);
    if (!uid) return null;
    const account = loadAccounts().find((a) => a.uid === uid);
    return account ? toUser(account) : null;
  } catch {
    return null;
  }
}

export async function registerLocal(
  name: string,
  email: string,
  password: string
): Promise<LocalUser> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Informe seu nome.');
  const cleanEmail = validateEmail(email);
  validatePassword(password);

  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    throw new Error('Este e-mail já está cadastrado neste aparelho. Toque em "Já tenho uma conta" para entrar.');
  }

  const salt = randomHex(16);
  const account: LocalAccount = {
    uid: `local_${randomHex(12)}`,
    name: cleanName.slice(0, 100),
    email: cleanEmail,
    salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };
  accounts.push(account);
  saveAccounts(accounts);
  localStorage.setItem(SESSION_KEY, account.uid);
  return toUser(account);
}

export async function loginLocal(email: string, password: string): Promise<LocalUser> {
  const cleanEmail = validateEmail(email);
  if (!password) throw new Error('Informe sua senha.');

  const account = loadAccounts().find((a) => a.email === cleanEmail);
  if (!account) {
    throw new Error('E-mail não cadastrado neste aparelho. Toque em "Criar nova conta" para se cadastrar.');
  }
  const hash = await hashPassword(password, account.salt);
  if (hash !== account.passwordHash) {
    throw new Error('Senha incorreta. Confira e tente de novo.');
  }
  localStorage.setItem(SESSION_KEY, account.uid);
  return toUser(account);
}

export function logoutLocal(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function updateLocalDisplayName(uid: string, name: string): LocalUser | null {
  const accounts = loadAccounts();
  const account = accounts.find((a) => a.uid === uid);
  if (!account) return null;
  account.name = name.trim().slice(0, 100) || 'Leitor';
  saveAccounts(accounts);
  return toUser(account);
}

export function deleteLocalAccount(uid: string): void {
  saveAccounts(loadAccounts().filter((a) => a.uid !== uid));
  if (localStorage.getItem(SESSION_KEY) === uid) {
    localStorage.removeItem(SESSION_KEY);
  }
}
