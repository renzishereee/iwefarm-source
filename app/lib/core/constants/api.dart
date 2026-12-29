import 'package:iwefarm/core/core.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ApiEndpoints {
  static const String baseUrl = AppConfig.apiBaseUrl;
  static const String mediaBaseUrl = AppConfig.mediaBaseUrl;
  static const String socketUrl = AppConfig.socketUrl;
  static const String treeContractUrl =
      'https://iwefarm.com.vn/contracts/hop-dong-mua-ban-ky-gui-cham-soc-sam-ngoc-linh.html';

  static Future<Map<String, String>> authHeaders() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('access_token') ?? '';

    final headers = <String, String>{'Content-Type': 'application/json'};

    if (token.isNotEmpty) {
      headers['Authorization'] = 'Bearer $token';
    }

    return headers;
  }

  static Map<String, String> get noAuthHeader => {
    'Content-Type': 'application/json',
  };

  static const String login = '$baseUrl/user/login';
  static const String register = '$baseUrl/user/register';
  static const String verifyEmail = '$baseUrl/user/verify-email-otp';
  static const String sendPasswordResetOtp =
      '$baseUrl/user/send-password-reset-otp';
  static const String resetPasswordVerifyOtp =
      '$baseUrl/user/verify-password-reset-otp';
  static const String fcm = '$baseUrl/notifications/fcm-token';

  static const String registerWithPhone = '$baseUrl/user/register-phone';
  static const String loginWithPhone = '$baseUrl/user/login-phone';
  static const String loginWithPhonePassword =
      '$baseUrl/user/login-phone-password';
  static const String loginSocial = '$baseUrl/user/login-social';

  static const String logout = '$baseUrl/user/logout';
  static const String deleteAccount = '$baseUrl/user/profile';

  static const String categories = '$baseUrl/categories?limit=10&';
  static const String products = '$baseUrl/products?limit=10&';
  static String productDetails(String slug) => '$baseUrl/products/$slug';
  static const String productCountByAge = '$baseUrl/products/count/by-age?age=';
  static const String processedProducts =
      '$baseUrl/processed-ginseng-products?';
  static const String featuredProduct =
      '$baseUrl/processed-ginseng-products/featured?';
  static const String profile = '$baseUrl/user/profile';
  static const String referralQr = '$baseUrl/user/profile/referral-qr';
  static const String downlineUsers = '$baseUrl/user/profile/downline-users';
  static const String invitedFriends = '$baseUrl/user/profile/invited-friends';
  static const String changePassword = '$baseUrl/user/profile/change-password';
  static const String setReferralCode = '$baseUrl/user/profile/referral-code';

  static const String cart =
      '$baseUrl/cart';
  static const String addToCart = '$baseUrl/cart/add';
  static const String updateCartItem =
      '$baseUrl/cart/item';

  static const String myOrders = '$baseUrl/orders?limit=15&';
  static const String createOrder = '$baseUrl/orders/from-cart-items';
  static const String createProductOrder = '$baseUrl/orders/from-product';
  static const String createProcessedProductOrder =
      '$baseUrl/orders/from-processed-ginseng';
  static const String shippingFees = '$baseUrl/shipping-fees';
  static const String paymentMethods = '$baseUrl/payment-methods';
  static const String firstVerifiedFreeTreeCampaign =
      '$baseUrl/campaigns/first-verified-free-tree';
  static const String orderDetails = '$baseUrl/orders/';
  static String cancelOrder(String orderId) =>
      '$baseUrl/orders/$orderId/cancel';
  static String payOrder(String orderId) => '$baseUrl/orders/$orderId/pay';

  static String searchGardens({int? age, String? status, String? birthDate}) {
    String url = '$baseUrl/products/search/gardens?';
    List<String> params = [];
    if (age != null) params.add('age=$age');
    if (status != null) params.add('status=$status');
    if (birthDate != null) params.add('birth_date=$birthDate');
    log(
      '==============================: Searching Gardens with params: ${url + params.join('&')}',
      'debug',
    );
    return url + params.join('&');
  }

  static String searchBeds({
    int? gardenId,
    int? age,
    String? status,
    String? birthDate,
  }) {
    String url = '$baseUrl/products/search/beds?';
    List<String> params = [];
    if (gardenId != null) params.add('garden_id=$gardenId');
    if (age != null) params.add('age=$age');
    if (status != null) params.add('status=$status');
    if (birthDate != null) params.add('birth_date=$birthDate');
    return url + params.join('&');
  }

  static String availableCells({int? gardenId, int? bedId}) {
    String url = '$baseUrl/products/available-cells/all?';
    List<String> params = [];
    if (gardenId != null) params.add('garden_id=$gardenId');
    if (bedId != null) params.add('bed_id=$bedId');
    return url + params.join('&');
  }

  static const String assignCell =
      '$baseUrl/products/assign-cells';

  static const String banners = '$baseUrl/banners';
  static const String blogs = '$baseUrl/articles?limit=10&';

  static const String myWallet = '$baseUrl/wallets/user';
  static const String depositWallet = '$baseUrl/wallets/topup';
  static const String findTransferedUser = '$baseUrl/user/search?keyword=';
  static const String transferWallet = '$baseUrl/wallets/transfer';
  static const String transactionHistory =
      '$baseUrl/transactions/user?limit=15&';

  static const String plants = '$baseUrl/products/my-plants/list?limit=15&';
  static const String plantHarvest = '$baseUrl/products/my-plants/';
  static const String productService = '$baseUrl/product-services/product/';
  static const String productServiceExtend = '$baseUrl/product-services/';
  static const String cellsWithProducts = '$baseUrl/cells/with-products';
  static const String feeOptions = '$baseUrl/fee-options?fee_type=';
  static const String transferPlant =
      '$baseUrl/products/my-plants/transfer-multi';
  static const String transferPlantHistory =
      '$baseUrl/products/my-plants/transfer-history?direction=all&limit=15&';
  static String myPlantDetails(String slug) =>
      '$baseUrl/products/my-plants/$slug/details';
  static const String myAgeList = '$baseUrl/products/my-plants/ages';

  static const String notifications = '$baseUrl/notifications?limit=15&';
  static const String unreadNotificationsCount =
      '$baseUrl/notifications/unread-count';
  static const String markNotificationAsRead =
      '$baseUrl/notifications/read-all';

  static const String onlineUsers = '$baseUrl/messages/online-users';
  static const String supportContacts = '$baseUrl/messages/support-contacts';

  static const String createPin = '$baseUrl/pin/setup';
  static const String pinStatus = '$baseUrl/pin/status';
  static const String changePin = '$baseUrl/pin/change';
  static const String togglePin = '$baseUrl/pin/toggle';
  static const String verifyPin = '$baseUrl/pin/verify';
  static const String removePin = '$baseUrl/pin/remove';
  static const String forgotPin = '$baseUrl/pin/forgot';
  static const String resetPin = '$baseUrl/pin/reset';

  static const String appSettings = '$baseUrl/settings/public';

  static const String bookingResources = '$baseUrl/bookings/resources';
  static const String bookings = '$baseUrl/bookings';
  static const String bookingTimeWallet = '$baseUrl/bookings/time-wallet';

  static const String addBank = '$baseUrl/bankings';
  static const String myBanks = '$baseUrl/bankings';

  static const String uploadDocument = '$baseUrl/documents';
  static const String ocrDocument = '$baseUrl/documents/ocr';
  static const String myDocuments = '$baseUrl/documents/my-document';

  static const String getSellOrdersForBuyer =
      '$baseUrl/sell-orders/for-buyer';
  static const String sellOrderDetailsForBuyer =
      '$baseUrl/sell-orders/for-buyer/';
  static const String buyOrder = '$baseUrl/tradings';
  static const String marketBuy = '$baseUrl/tradings/market-buy';
  static const String marketSell = '$baseUrl/buy-orders/market-sell';
  static const String buyRequests = '$baseUrl/buy-orders';
  static const String myBuyRequests = '$baseUrl/buy-orders/my?';
  static const String sellerMatchedBuyRequests =
      '$baseUrl/buy-orders/seller-matches?';
  static const String uploadPaymentProof =
      '$baseUrl/tradings/upload-payment-proof';
  static const String mySellOrders = '$baseUrl/sell-orders/for-seller/';
  static const String myBuyOrders = '$baseUrl/tradings/user-tradings?';

  static const String createSellOrder = '$baseUrl/sell-orders';
  static const String createBulkListing = '$baseUrl/sell-orders/listings';
  static const String cancelSellOrder =
      '$baseUrl/sell-orders/cancel/';
  static const String sellOrderDetailsForSeller =
      '$baseUrl/sell-orders/for-seller/';
  static const String sellerConfirmPayment =
      '$baseUrl/tradings/confirm-received-money';
  static const String createComplaint = '$baseUrl/complains';

  static const String orderbook = '$baseUrl/tradings/orderbook';
  static const String tradingHistory = '$baseUrl/tradings/history';
  static const String priceChart = '$baseUrl/tradings/price-chart';
  static const String ginsengIndex = '$baseUrl/tradings/index';

  static const String tradingCart = '$baseUrl/tradings/cart';
  static const String tradingCartGet = '$baseUrl/tradings/cart';
  static const String tradingCartCount = '$baseUrl/tradings/cart/count';
  static const String tradingCartCheckout = '$baseUrl/tradings/cart/checkout';
  static const String tradingCartRemove = '$baseUrl/tradings/cart/';

  static const String tradingFavorites = '$baseUrl/tradings/favorites';
  static const String tradingFavoriteIds = '$baseUrl/tradings/favorites/ids';
  static const String tradingReviews = '$baseUrl/tradings/reviews';

  static const String tradingReputation = '$baseUrl/tradings/reputation';
  static const String tradingPendingReviews = '$baseUrl/tradings/reviews/pending';
  static const String tradingMyHistory = '$baseUrl/tradings/my-history';
  static String tradingTimeline(int tradingId) => '$baseUrl/tradings/$tradingId/timeline';
  static const String myComplaints = '$baseUrl/complains/mine';
  static String complaintDetail(int id) => '$baseUrl/complains/$id';
}
