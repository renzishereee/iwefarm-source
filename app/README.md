# Mobile app

Flutter app for Android and iOS.

```bash
flutter pub get
flutter run \
  --dart-define=APP_ENV=dev \
  --dart-define=API_BASE_URL=http://127.0.0.1:8081/api \
  --dart-define=MEDIA_BASE_URL=http://127.0.0.1:8081 \
  --dart-define=SOCKET_URL=http://127.0.0.1:8081
```

On the Android emulator, use `10.0.2.2` instead of `127.0.0.1`.

Release builds use the same `--dart-define` values with the production addresses (`flutter build appbundle`, `flutter build ipa`). An Android release also needs `android/key.properties` with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`. An iOS release needs the Apple signing certificate and profile.
