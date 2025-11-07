// This file contains the configuration settings for connecting to Firebase.
// Replace with your Firebase config. Keep project keys private.
const firebaseConfig = {
  apiKey: "AIzaSyBnTaQ8KTbQO0ImkGVse3L1U2vT-udpTQU",
  authDomain: "time-table-f53da.firebaseapp.com",
  projectId: "time-table-f53da",
  storageBucket: "time-table-f53da.firebasestorage.app",
  messagingSenderId: "262227078787",
  appId: "1:262227078787:web:37f6c3dfc3ad08e4c235b6"
};

(function initFirebase() {
  try {
    if (typeof firebase === 'undefined') {
      console.error('Firebase SDK not found. Make sure compat SDKs are included before firebase-config.js');
      return;
    }

    // Prevent double init
    if (!firebase.apps || firebase.apps.length === 0) {
      firebase.initializeApp(firebaseConfig);
      console.info('Firebase initialized (compat).');
    } else {
      console.info('Firebase already initialized.');
    }

    // debug: show effective options
    try {
      console.info('Firebase app options:', firebase.app().options);
    } catch (e) {
      console.warn('Could not read firebase.app().options', e);
    }

    // expose helpers on window.FB
    window.FB = {
      app: firebase.app(),
      auth: firebase.auth(),
      db: firebase.firestore()
    };

    // helper wrappers with clearer error messages
    window.FB.registerWithEmail = async (email, password, displayName, role, className) => {
      try {
        const userCred = await window.FB.auth.createUserWithEmailAndPassword(email, password);
        if (displayName) {
          await userCred.user.updateProfile({ displayName });
        }
        await window.FB.db.collection('users').doc(userCred.user.uid).set({
          name: displayName || null,
          email,
          role: role || 'student',
          class: className || null,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        return userCred;
      } catch (err) {
        console.error('registerWithEmail error', err);
        if (err.code === 'auth/configuration-not-found') {
          throw new Error('Auth not configured: enable Email/Password sign-in and add your domain to Authorized domains in Firebase Console.');
        }
        throw err;
      }
    };

    window.FB.loginWithEmail = async (email, password) => {
      try {
        return await window.FB.auth.signInWithEmailAndPassword(email, password);
      } catch (err) {
        console.error('loginWithEmail error', err);
        if (err.code === 'auth/configuration-not-found') {
          throw new Error('Auth not configured: enable Email/Password sign-in and add your domain to Authorized domains in Firebase Console.');
        }
        throw err;
      }
    };

    window.FB.signOutUser = () => window.FB.auth.signOut();

    window.FB.addSessionToDB = (session) => {
      return window.FB.db.collection('sessions').add({
        ...session,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    };

    window.FB.subscribeToSessions = (cb) => {
      return window.FB.db.collection('sessions').orderBy('createdAt','desc').onSnapshot(cb);
    };

    // sanity log when auth is ready
    window.FB.auth.onAuthStateChanged((user) => {
      console.info('Auth state changed. User:', user ? user.uid : null);
    });

  } catch (err) {
    console.error('Firebase initialization error:', err);
  }
})();