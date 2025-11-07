// src/js/auth.js

import { auth } from './firebase-config.js';

// Function to handle user registration
export const registerUser = (email, password) => {
    return auth.createUserWithEmailAndPassword(email, password)
        .then(userCredential => {
            // User registered successfully
            const user = userCredential.user;
            console.log('User registered:', user);
            return user;
        })
        .catch(error => {
            console.error('Error registering user:', error);
            throw error;
        });
};

// Function to handle user login
export const loginUser = (email, password) => {
    return auth.signInWithEmailAndPassword(email, password)
        .then(userCredential => {
            // User logged in successfully
            const user = userCredential.user;
            console.log('User logged in:', user);
            return user;
        })
        .catch(error => {
            console.error('Error logging in user:', error);
            throw error;
        });
};

export const logoutUser = () => {
  if (!window.FB || !window.FB.auth) return Promise.reject(new Error('Firebase not configured'));
  return window.FB.signOutUser();
};