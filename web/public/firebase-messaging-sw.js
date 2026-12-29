importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

const firebaseConfig = {
    apiKey: 'AIzaSyC4w-nu4wfTUcxMSjiDehTuV7tDp62NS8g',
    authDomain: 'sam-ngoc.firebaseapp.com',
    projectId: 'sam-ngoc',
    storageBucket: 'sam-ngoc.firebasestorage.app',
    messagingSenderId: '945507966234',
    appId: '1:945507966234:web:7bed8d4aa419e932f5e0a3',
    measurementId: 'G-W6E7313NG5'
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);
    const notificationTitle = payload.notification?.title || 'Background Message Title';
    const notificationOptions = {
        body: payload.notification?.body || 'Background Message body.',
        icon: payload.notification?.icon
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
});
