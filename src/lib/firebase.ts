import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyB4dJzkbXCOHspIAz84o4VttkvvNb1PuNY",
  authDomain: "mou-finance.firebaseapp.com",
  projectId: "mou-finance",
  storageBucket: "mou-finance.firebasestorage.app",
  messagingSenderId: "717254894874",
  appId: "1:717254894874:android:9830a7717154971b3638a3",
  measurementId: "G-45WTT4T215"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
