// Armazenamento local com a mesma forma de uso do Firestore que o app já
// tinha (doc/collection/query/onSnapshot/setDoc/...), mas gravando no
// localStorage deste aparelho. Substitui o Firestore porque o login do
// Firebase estava desativado; sem autenticação válida as gravações na
// nuvem falhavam. Os dados ficam neste aparelho, separados por usuário
// nas consultas que já filtravam por userId/uid.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DocData = Record<string, any>;

const DB_KEY = 'bv_local_db_v1';

export interface LocalDocRef {
  kind: 'doc';
  path: string;
  id: string;
}

export interface LocalCollectionRef {
  kind: 'collection';
  path: string;
}

interface WhereConstraint {
  kind: 'where';
  field: string;
  op: string;
  value: unknown;
}

interface OrderConstraint {
  kind: 'orderBy';
  field: string;
  direction: 'asc' | 'desc';
}

export interface LocalQuery {
  kind: 'query';
  collectionPath: string;
  constraints: Array<WhereConstraint | OrderConstraint>;
}

export const db = { local: true } as const;

function loadDb(): Record<string, DocData> {
  try {
    const raw = localStorage.getItem(DB_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveDb(data: Record<string, DocData>): void {
  localStorage.setItem(DB_KEY, JSON.stringify(data));
}

type Listener = () => void;
const listeners = new Set<Listener>();

function notify(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // listener de tela já desmontada
    }
  });
}

export function doc(_db: unknown, ...segments: string[]): LocalDocRef {
  const path = segments.join('/');
  return { kind: 'doc', path, id: segments[segments.length - 1] };
}

export function collection(_db: unknown, ...segments: string[]): LocalCollectionRef {
  return { kind: 'collection', path: segments.join('/') };
}

export function where(field: string, op: string, value: unknown): WhereConstraint {
  return { kind: 'where', field, op, value };
}

export function orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): OrderConstraint {
  return { kind: 'orderBy', field, direction };
}

export function query(
  ref: LocalCollectionRef,
  ...constraints: Array<WhereConstraint | OrderConstraint>
): LocalQuery {
  return { kind: 'query', collectionPath: ref.path, constraints };
}

export function serverTimestamp(): { seconds: number; nanoseconds: number } {
  const now = Date.now();
  return { seconds: Math.floor(now / 1000), nanoseconds: (now % 1000) * 1_000_000 };
}

function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

function docSnapshot(path: string) {
  const data = loadDb()[path];
  return {
    id: path.split('/').pop() || path,
    exists: () => data !== undefined,
    data: () => clone(data) as DocData,
  };
}

function matches(data: DocData, c: WhereConstraint): boolean {
  const actual = data[c.field];
  switch (c.op) {
    case '==':
      return actual === c.value;
    case '!=':
      return actual !== c.value;
    case '>':
      return (actual as string) > (c.value as string);
    case '>=':
      return (actual as string) >= (c.value as string);
    case '<':
      return (actual as string) < (c.value as string);
    case '<=':
      return (actual as string) <= (c.value as string);
    case 'array-contains':
      return Array.isArray(actual) && actual.includes(c.value);
    default:
      return true;
  }
}

function querySnapshot(q: LocalQuery | LocalCollectionRef) {
  const collectionPath = q.kind === 'query' ? q.collectionPath : q.path;
  const constraints = q.kind === 'query' ? q.constraints : [];
  const prefix = `${collectionPath}/`;
  const all = loadDb();
  let rows = Object.keys(all)
    .filter((path) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
    .map((path) => ({ id: path.slice(prefix.length), data: all[path] }));

  for (const c of constraints) {
    if (c.kind === 'where') {
      rows = rows.filter((r) => matches(r.data, c));
    }
  }
  for (const c of constraints) {
    if (c.kind === 'orderBy') {
      const dir = c.direction === 'desc' ? -1 : 1;
      rows.sort((a, b) => {
        const av = String(a.data[c.field] ?? '');
        const bv = String(b.data[c.field] ?? '');
        return av < bv ? -dir : av > bv ? dir : 0;
      });
    }
  }

  const docs = rows.map((r) => ({
    id: r.id,
    exists: () => true,
    data: () => clone(r.data),
  }));
  return { docs, empty: docs.length === 0, size: docs.length };
}

export async function getDoc(ref: LocalDocRef) {
  return docSnapshot(ref.path);
}

export async function getDocs(q: LocalQuery | LocalCollectionRef) {
  return querySnapshot(q);
}

export async function setDoc(
  ref: LocalDocRef,
  data: DocData,
  options?: { merge?: boolean }
): Promise<void> {
  const all = loadDb();
  all[ref.path] = options?.merge ? { ...(all[ref.path] || {}), ...clone(data) } : clone(data);
  saveDb(all);
  notify();
}

export async function updateDoc(ref: LocalDocRef, data: DocData): Promise<void> {
  const all = loadDb();
  if (!all[ref.path]) {
    throw new Error('Registro não encontrado neste aparelho.');
  }
  all[ref.path] = { ...all[ref.path], ...clone(data) };
  saveDb(all);
  notify();
}

export async function deleteDoc(ref: LocalDocRef): Promise<void> {
  const all = loadDb();
  delete all[ref.path];
  // Apaga também subcoleções do documento (ex.: users/<uid>/private/info).
  const prefix = `${ref.path}/`;
  Object.keys(all)
    .filter((path) => path.startsWith(prefix))
    .forEach((path) => delete all[path]);
  saveDb(all);
  notify();
}

export function onSnapshot(
  ref: LocalDocRef,
  onNext: (snap: ReturnType<typeof docSnapshot>) => void,
  onError?: (err: Error) => void
): () => void;
export function onSnapshot(
  ref: LocalQuery | LocalCollectionRef,
  onNext: (snap: ReturnType<typeof querySnapshot>) => void,
  onError?: (err: Error) => void
): () => void;
export function onSnapshot(
  ref: LocalDocRef | LocalQuery | LocalCollectionRef,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onNext: (snap: any) => void,
  _onError?: (err: Error) => void
): () => void {
  const emit = () => {
    onNext(ref.kind === 'doc' ? docSnapshot(ref.path) : querySnapshot(ref));
  };
  emit();
  listeners.add(emit);
  return () => {
    listeners.delete(emit);
  };
}

export function writeBatch(_db: unknown) {
  const ops: Array<() => Promise<void>> = [];
  return {
    set(ref: LocalDocRef, data: DocData) {
      ops.push(() => setDoc(ref, data));
    },
    update(ref: LocalDocRef, data: DocData) {
      ops.push(() => updateDoc(ref, data));
    },
    delete(ref: LocalDocRef) {
      ops.push(() => deleteDoc(ref));
    },
    async commit(): Promise<void> {
      for (const op of ops) {
        await op();
      }
    },
  };
}
