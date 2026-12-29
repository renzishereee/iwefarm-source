import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      throw UnsupportedError(
        'DefaultFirebaseOptions have not been configured for web - '
        'you can reconfigure this by running the FlutterFire CLI again.',
      );
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      case TargetPlatform.macOS:
        return macos;
      case TargetPlatform.windows:
        return windows;
      case TargetPlatform.linux:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for linux - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyAfMVMNefFmdIauPj36OMqnPKlezh3MO4k',
    appId: '1:945507966234:android:0bf2d4ce6971df27f5e0a3',
    messagingSenderId: '945507966234',
    projectId: 'sam-ngoc',
    storageBucket: 'sam-ngoc.firebasestorage.app',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'AIzaSyBxFlHVJrxCxHefHWMK3cjhVjabBh9JaTc',
    appId: '1:945507966234:ios:c7aaada25fe7c80bf5e0a3',
    messagingSenderId: '945507966234',
    projectId: 'sam-ngoc',
    storageBucket: 'sam-ngoc.firebasestorage.app',
    iosBundleId: 'com.enochtech.samngoclinh',
  );

  static const FirebaseOptions macos = FirebaseOptions(
    apiKey: 'AIzaSyBxFlHVJrxCxHefHWMK3cjhVjabBh9JaTc',
    appId: '1:945507966234:ios:249fa814d50781e7f5e0a3',
    messagingSenderId: '945507966234',
    projectId: 'sam-ngoc',
    storageBucket: 'sam-ngoc.firebasestorage.app',
    iosBundleId: 'no',
  );

  static const FirebaseOptions windows = FirebaseOptions(
    apiKey: 'AIzaSyC4w-nu4wfTUcxMSjiDehTuV7tDp62NS8g',
    appId: '1:945507966234:web:dabe8e4f8e69d23af5e0a3',
    messagingSenderId: '945507966234',
    projectId: 'sam-ngoc',
    authDomain: 'sam-ngoc.firebaseapp.com',
    storageBucket: 'sam-ngoc.firebasestorage.app',
    measurementId: 'G-6186TJSRSL',
  );

}
