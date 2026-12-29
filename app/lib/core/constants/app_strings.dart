class AppStrings {
  AppStrings._();

  static const String appName = 'iWE FARM';
  static const String appVersion = '1.0.0';

  static const String keyThemeMode = 'theme_mode';
  static const String keyLanguage = 'language';
  static const String keyIsFirstTime = 'is_first_time';
  static const String keyUserToken = 'user_token';

  static const String loginEndpoint = 'auth/login';
  static const String registerEndpoint = 'auth/register';
  static const String transactionsEndpoint = 'transactions';
  static const String categoriesEndpoint = 'categories';

  static const String errorGeneral = 'Something went wrong. Please try again.';
  static const String errorNetwork = 'Network error. Please check your connection.';
  static const String errorTimeout = 'Request timeout. Please try again.';
  static const String errorUnauthorized = 'Unauthorized. Please login again.';
  static const String errorValidation = 'Please check your input and try again.';

  static const String successSaved = 'Data saved successfully.';
  static const String successDeleted = 'Data deleted successfully.';
  static const String successUpdated = 'Data updated successfully.';

  static const String validationRequired = 'This field is required.';
  static const String validationEmail = 'Please enter a valid email.';
  static const String validationPassword = 'Password must be at least 6 characters.';
  static const String validationAmount = 'Please enter a valid amount.';

  static const String dateFormatDisplay = 'dd/MM/yyyy';
  static const String dateTimeFormatDisplay = 'dd/MM/yyyy HH:mm';
  static const String dateFormatApi = 'yyyy-MM-dd';
  static const String dateTimeFormatApi = 'yyyy-MM-dd HH:mm:ss';

  static const String avatarDefaultUrl = 'https://res.cloudinary.com/diocoiigi/image/upload/v1749611990/default_avatar_dwepv9.avif';

  static const int pinLength = 4;
}
