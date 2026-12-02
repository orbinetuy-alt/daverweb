import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { collection, doc, getFirestore, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyCj6nyM8iqeXLEPNp46M_j-CW7aCTYM60A',
  authDomain: 'daver-inmobiliaria-65e82.firebaseapp.com',
  projectId: 'daver-inmobiliaria-65e82',
  storageBucket: 'daver-inmobiliaria-65e82.firebasestorage.app',
  messagingSenderId: '936144386163',
  appId: '1:936144386163:web:10b999ab6dcc9456bcd206'
});

export const db = getFirestore(app);

export function subscribeProperties(onChange, onError) {
  return onSnapshot(collection(db, 'properties'), snapshot => {
    onChange(snapshot.docs.map(item => ({ id: item.id, ...item.data() })).filter(property => property.title));
  }, onError);
}

export function subscribeProperty(id, onChange, onError) {
  return onSnapshot(doc(db, 'properties', id), snapshot => {
    onChange(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null);
  }, onError);
}
