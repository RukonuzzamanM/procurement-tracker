// ক্রয় ট্র্যাকার — সেটিং
// Firebase কনসোলের Project settings → Your apps → Web app থেকে firebaseConfig-এর মান নিচে বসান।
// (এই মানগুলো গোপন নয়; আসল নিরাপত্তা দেয় firestore.rules। SETUP_BN.md দেখুন।)
export const APP_VER = '1.55.0';
export const APP_NAME = {bn: 'ক্রয় ট্র্যাকার', en: 'Procurement Tracker'};

export const FB = {
  firebaseConfig: {
    apiKey: 'AIzaSyCC9hHW2XPQq4mghkv2RJpcBBfOiwpOecw',
    authDomain: 'proc-tracker-csd.firebaseapp.com',
    projectId: 'proc-tracker-csd',
    appId: '1:177644723722:web:c37068289496888cbec9f3',
  },
  appCheckSiteKey: '',   // ঐচ্ছিক: reCAPTCHA v3 site key
  minPassword: 8,
  idleMinutes: 30,       // এত মিনিট কিছু না করলে নিজে থেকে লগআউট
};

// ডেভেলপারের তথ্য (About পাতায় দেখায়)
export const DEV = {
  nameBn: 'মোঃ রুকনুজ্জামান',
  nameEn: 'Md. Rukonuzzaman',
  email: 'mrzaman22@gmail.com',
};
