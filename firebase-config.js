// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBIfZ761SlRwdxOXIL0lF0y59UXPQzZ64k",
    authDomain: "rpworld-34d9f.firebaseapp.com",
    projectId: "rpworld-34d9f",
    storageBucket: "rpworld-34d9f.firebasestorage.app",
    messagingSenderId: "837815099592",
    appId: "1:837815099592:web:b9adac56939cf28bc685fd",
    measurementId: "G-VL3EMJS5FQ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, analytics, auth, db };
