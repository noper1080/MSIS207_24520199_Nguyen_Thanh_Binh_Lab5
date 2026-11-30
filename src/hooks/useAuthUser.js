import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase.js';

/** Current Firebase user, or null when signed out. */
export function useAuthUser() {
  const [user, setUser] = useState(() => auth.currentUser);

  // onAuthStateChanged returns its own unsubscribe, used as the cleanup.
  useEffect(() => onAuthStateChanged(auth, setUser), []);

  return user;
}
