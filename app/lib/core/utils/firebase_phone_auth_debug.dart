import 'dart:io' show Platform;

import 'package:firebase_auth/firebase_auth.dart';
import 'package:iwefarm/core/config/app_config.dart';
import 'package:iwefarm/core/utils/logger.dart';

void logPhoneAuthAttempt({required String source, required String phone}) {
  log(
    [
      'PhoneAuth attempt [$source]',
      'phone=$phone',
      'platform=${Platform.operatingSystem}',
      'appEnv=${AppConfig.environment}',
      'apiBaseUrl=${AppConfig.apiBaseUrl}',
    ].join('\n'),
    'debug',
  );
}

void logPhoneAuthFailure({
  required String source,
  required String phone,
  required FirebaseAuthException exception,
}) {
  log(
    [
      'PhoneAuth FirebaseAuthException [$source]',
      'phone=$phone',
      'code=${exception.code}',
      'message=${exception.message ?? ''}',
      'plugin=${exception.plugin}',
      'platform=${Platform.operatingSystem}',
      'appEnv=${AppConfig.environment}',
      'apiBaseUrl=${AppConfig.apiBaseUrl}',
    ].join('\n'),
    'error',
  );
}

void logPhoneAuthUnexpectedError({
  required String source,
  required String phone,
  required Object error,
  StackTrace? stackTrace,
}) {
  log(
    [
      'PhoneAuth unexpected error [$source]',
      'phone=$phone',
      'error=$error',
      'platform=${Platform.operatingSystem}',
      'appEnv=${AppConfig.environment}',
      'apiBaseUrl=${AppConfig.apiBaseUrl}',
      if (stackTrace != null) 'stackTrace=$stackTrace',
    ].join('\n'),
    'error',
  );
}
