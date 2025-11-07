// This file handles interactions with Firestore, including reading and writing data to the database.

import { getFirestore, collection, getDocs, addDoc } from "https://www.gstatic.com/firebasejs/9.1.0/firebase-firestore.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.1.0/firebase-app.js";
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export const getTimetable = async () => {
    const timetableCollection = collection(db, 'timetable');
    const timetableSnapshot = await getDocs(timetableCollection);
    const timetableList = timetableSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return timetableList;
};

export const addTimetableEntry = async (entry) => {
    const timetableCollection = collection(db, 'timetable');
    const docRef = await addDoc(timetableCollection, entry);
    return docRef.id;
};