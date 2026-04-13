import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDN4pWyYnMLPeWQxn5rhn3fvsO1FZ5M9d8",
  authDomain: "mou-finance.firebaseapp.com",
  projectId: "mou-finance",
  storageBucket: "mou-finance.firebasestorage.app",
  messagingSenderId: "717254894874",
  appId: "1:717254894874:web:5ee82c3cd328a2343638a3",
  measurementId: "G-45WTT4T215"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
