import type { App } from 'firebase-admin/app';
import type { Firestore } from 'firebase-admin/firestore';

let firestore: Firestore | undefined;
let firebaseApp: App | undefined;

export async function getOtpFirebaseApp(): Promise<App> {
  if (firebaseApp) return firebaseApp;

  const rawAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!rawAccount) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');

  let account: { project_id?: unknown; client_email?: unknown; private_key?: unknown };
  try {
    account = JSON.parse(rawAccount) as typeof account;
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.');
  }
  if (
    typeof account.project_id !== 'string' ||
    typeof account.client_email !== 'string' ||
    typeof account.private_key !== 'string'
  ) {
    throw new Error('Firebase service account JSON is missing required fields.');
  }

  const { cert, getApps, initializeApp } = await import('firebase-admin/app');
  const appName = 'fahhemny-whatsapp-otp';
  firebaseApp = getApps().find((candidate) => candidate.name === appName) ?? initializeApp(
    {
      credential: cert({
        projectId: account.project_id,
        clientEmail: account.client_email,
        privateKey: account.private_key,
      }),
      projectId: account.project_id,
    },
    appName,
  );
  return firebaseApp;
}

export async function getOtpFirestore(): Promise<Firestore> {
  if (firestore) return firestore;
  const [{ getFirestore }, app] = await Promise.all([
    import('firebase-admin/firestore'),
    getOtpFirebaseApp(),
  ]);
  firestore = getFirestore(app);
  return firestore;
}
