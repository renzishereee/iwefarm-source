import 'package:logger/logger.dart';
import 'package:flutter/foundation.dart';


final logger = Logger(
  level: kReleaseMode ? Level.off : Level.trace,
  printer: PrettyPrinter(
    methodCount: 2,
    errorMethodCount: 8,
    lineLength: 120,
    colors: true,
    printEmojis: true,
    
    dateTimeFormat: DateTimeFormat.onlyTimeAndSinceStart, 
  ),
);


void logApiDebug(String method, String url, Map<String, String> headers, Map<String, dynamic>? body) {
  if (body != null)
    logger.i('API Request Method: $method\nAPI Request URL: $url\nAPI Request Headers: $headers\nAPI Request Body: $body');
  else
    logger.i('API Request Method: $method\nAPI Request URL: $url\nAPI Request Headers: $headers');
 
}

void log(String message, String levelStr) {
  final level = _getLogLevel(levelStr);
  logger.log(level, message);
}

Level _getLogLevel(String levelStr) {
  switch (levelStr.toLowerCase()) {
    case 'trace':
      return Level.trace;
    case 'debug':
      return Level.debug;
    case 'info':
      return Level.info;
    case 'warning':
      return Level.warning;
    case 'error':
      return Level.error;
    case 'off':
      return Level.off;
    default:
      return Level.debug;
  }
}