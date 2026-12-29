import admin from 'firebase-admin';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

let firebaseApp = null;

const initializeFirebase = () => {
  try {
    if (firebaseApp) {
      return firebaseApp;
    }

    let serviceAccount = null;

    if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      const serviceAccountFile = fs.readFileSync(
        process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
        'utf8'
      );
      serviceAccount = JSON.parse(serviceAccountFile);
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
    }

    if (serviceAccount) {
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id
      });
    } else if (process.env.FIREBASE_PROJECT_ID) {
      firebaseApp = admin.initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID
      });
    } else {
      console.warn('Firebase configuration not found. Push notifications will be disabled.');
      return null;
    }

    console.log('✅ Firebase Admin SDK initialized successfully');
    return firebaseApp;
  } catch (error) {
    console.error('❌ Firebase initialization error:', error.message);
    return null;
  }
};

const getMessaging = () => {
  const app = initializeFirebase();
  if (!app) {
    return null;
  }
  return admin.messaging();
};

const isFirebaseConfigured = () => {
  return firebaseApp !== null || 
         process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
         process.env.FIREBASE_SERVICE_ACCOUNT_KEY || 
         process.env.FIREBASE_PROJECT_ID;
};

export { initializeFirebase, getMessaging, isFirebaseConfigured };
export default { initializeFirebase, getMessaging, isFirebaseConfigured };
