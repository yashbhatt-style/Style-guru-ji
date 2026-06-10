/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut as fbSignOut } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import firebaseConfig from "../firebase-applet-config.json";

// We check if the config represents a dummy/mock setup. If so, we operate in responsive-simulation mode.
export const isRealFirebase = 
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== "mock-api-key" && 
  firebaseConfig.projectId !== "mock-project-id" &&
  firebaseConfig.projectId !== "remixed-project-id" &&
  !firebaseConfig.projectId.includes("remixed") &&
  !firebaseConfig.apiKey.includes("remixed");

let firebaseApp;
let firestoreDb: any = null;
let firebaseAuth: any = null;
let firebaseStorage: any = null;

if (isRealFirebase) {
  try {
    firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
    firebaseAuth = getAuth(firebaseApp);
    firebaseStorage = getStorage(firebaseApp);
  } catch (error) {
    console.error("Firebase Initialization Failed, shifting to offline simulation:", error);
  }
}

export const db = firestoreDb;
export const auth = firebaseAuth;
export const storage = firebaseStorage;

export { GoogleAuthProvider, signInWithPopup, fbSignOut };

// Error logger for troubleshooting required by Firebase Skill Guidelines
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentAuthUser = auth ? auth.currentUser : null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentAuthUser?.uid || null,
      email: currentAuthUser?.email || null,
      emailVerified: currentAuthUser?.emailVerified || null,
      isAnonymous: currentAuthUser?.isAnonymous || null,
      tenantId: currentAuthUser?.tenantId || null,
    },
    operationType,
    path
  };
  console.error('Firestore Error Payload: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
