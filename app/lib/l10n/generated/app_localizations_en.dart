import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Cash Flow Management';

  @override
  String get welcome => 'Welcome';

  @override
  String get dashboard => 'Dashboard';

  @override
  String get income => 'Income';

  @override
  String get expense => 'Expense';

  @override
  String get balance => 'Balance';

  @override
  String get settings => 'Settings';

  @override
  String get darkMode => 'Dark Mode';

  @override
  String get language => 'Language';

  @override
  String get vietnamese => 'Vietnamese';

  @override
  String get english => 'English';

  @override
  String get assetPageAppBarTitle => 'Assets';

  @override
  String get assetPageLoadingWallet => 'Loading wallet information...';

  @override
  String get assetPageGenericError => 'An error occurred';

  @override
  String get assetPageRetry => 'Retry';

  @override
  String get assetPageHeaderTitle => 'Assets';

  @override
  String get assetPageCurrentBalance => 'Current balance';

  @override
  String get assetPagePoints => 'Points';

  @override
  String assetPageLastUpdated(Object date) {
    return 'Updated: $date';
  }

  @override
  String get assetPageTransferPoints => 'Transfer points';

  @override
  String get assetPageFeatureDisabled => 'This feature has been disabled';

  @override
  String get assetPageTransactionHistory => 'Transaction history';

  @override
  String assetPageDateRange(Object start, Object end) {
    return 'From $start to $end';
  }

  @override
  String get assetPageNoTransactions => 'No transactions yet';

  @override
  String get assetPageTransactionDetailTitle => 'Transaction details';

  @override
  String get assetPageDetailContent => 'Content';

  @override
  String get assetPageDetailType => 'Transaction type';

  @override
  String get assetPageDetailAmount => 'Amount';

  @override
  String get assetPageDetailBalanceAfter => 'Balance after transaction';

  @override
  String get assetPageDetailTime => 'Time';

  @override
  String get assetPageDetailStatus => 'Status: ';

  @override
  String get assetPageClose => 'Close';

  @override
  String get assetPageFilterByDate => 'Filter by date';

  @override
  String get assetPageFromDate => 'From date';

  @override
  String get assetPageSelectStartDate => 'Select start date';

  @override
  String get assetPageToDate => 'To date';

  @override
  String get assetPageSelectEndDate => 'Select end date';

  @override
  String get assetPageCancel => 'Cancel';

  @override
  String get assetPageApply => 'Apply';

  @override
  String get notificationsPageTitle => 'Notifications';

  @override
  String get notificationsPageEmpty => 'No notifications';

  @override
  String get notificationsPageNoRelatedPage =>
      'This notification has no related page';

  @override
  String get plantCellLocationPageTitle => 'Plant Location';

  @override
  String get plantCellLocationPageErrorTitle => 'An error occurred';

  @override
  String get plantCellLocationPageRetryButton => 'Try again';

  @override
  String get plantCellLocationPageEmpty => 'No planting cells';

  @override
  String get plantCellLocationPageTapHint =>
      'Tap a cell to view plant and owner details';

  @override
  String get plantCellLocationPageStatTotal => 'Total cells';

  @override
  String get plantCellLocationPageStatUsed => 'Used';

  @override
  String get plantCellLocationPageStatAvailable => 'Available';

  @override
  String get plantCellLocationPageLegendEmpty => 'Empty';

  @override
  String get plantCellLocationPageLegendOther => 'Other plants';

  @override
  String get plantCellLocationPageLegendMine => 'Your plant';

  @override
  String plantCellLocationPageCellNumber(Object number) {
    return 'Cell $number';
  }

  @override
  String get plantCellLocationPageCellMine => 'Your plant';

  @override
  String get plantCellLocationPageCellPlanted => 'Planted';

  @override
  String get plantCellLocationPageBadgeMine => 'Yours';

  @override
  String get plantCellLocationPageProductInfoTitle => 'Plant information';

  @override
  String get plantCellLocationPageProductName => 'Plant name:';

  @override
  String get plantCellLocationPageProductCode => 'Plant code:';

  @override
  String get plantCellLocationPageProductAge => 'Age:';

  @override
  String plantCellLocationPageProductAgeValue(Object age) {
    return '$age years';
  }

  @override
  String get plantCellLocationPageProductStatus => 'Status:';

  @override
  String get plantCellLocationPageProductBirthDate => 'Birth date:';

  @override
  String get plantCellLocationPageConsignor => 'Consignor:';

  @override
  String get plantCellLocationPageCareRenewalDate =>
      'Care & protection fee renewal:';

  @override
  String get plantCellLocationPageImagesLabel => 'Images:';

  @override
  String get plantCellLocationPageOwnerInfoTitle => 'Owner information';

  @override
  String get plantCellLocationPageCloseButton => 'Close';

  @override
  String get sellerSellOrderDetailPageNoTradingToConfirm =>
      'No transaction found to confirm';

  @override
  String get sellerSellOrderDetailPageNoTradingId => 'Transaction ID not found';

  @override
  String get sellerSellOrderDetailPageConfirmReceivedTitle =>
      'Confirm payment received';

  @override
  String get sellerSellOrderDetailPageConfirmReceivedContent =>
      'Are you sure you have received the payment from the buyer? This action cannot be undone.';

  @override
  String get sellerSellOrderDetailPageConfirm => 'Confirm';

  @override
  String get sellerSellOrderDetailPageConfirmSuccess =>
      'Confirmation successful!';

  @override
  String get sellerSellOrderDetailPageConfirmFailed =>
      'Confirmation failed. Please try again.';

  @override
  String get sellerSellOrderDetailPageCancelOrderTitle => 'Cancel sell order';

  @override
  String get sellerSellOrderDetailPageCancelOrderContent =>
      'Are you sure you want to cancel this sell order? This action cannot be undone.';

  @override
  String get sellerSellOrderDetailPageNoSellOrderId =>
      'Sell order ID not found';

  @override
  String get sellerSellOrderDetailPageCancelSuccess =>
      'Sell order cancelled successfully';

  @override
  String get sellerSellOrderDetailPageCancelFailed =>
      'Failed to cancel sell order. Please try again.';

  @override
  String get sellerSellOrderDetailPageCancel => 'Cancel';

  @override
  String get sellerSellOrderDetailPageTitle => 'Sell order details';

  @override
  String get sellerSellOrderDetailPageLoadFailed =>
      'Failed to load sell order information';

  @override
  String get sellerSellOrderDetailPageRetry => 'Retry';

  @override
  String get sellerSellOrderDetailPageIReceivedMoney =>
      'I have received the money';

  @override
  String get sellerSellOrderDetailPageCancelOrderButton => 'Cancel sell order';

  @override
  String get sellerSellOrderDetailPageStatusActive => 'On sale';

  @override
  String get sellerSellOrderDetailPageStatusCompleted => 'Completed';

  @override
  String get sellerSellOrderDetailPageStatusBankingTransfering =>
      'Bank transfer in progress';

  @override
  String get sellerSellOrderDetailPageStatusWaitingForConfirmation =>
      'Awaiting payment confirmation';

  @override
  String get sellerSellOrderDetailPageStatusCancelled => 'Cancelled';

  @override
  String get sellerSellOrderDetailPagePaymentBanking => 'Bank transfer';

  @override
  String get sellerSellOrderDetailPagePaymentPoint => 'Payment by points';

  @override
  String get sellerSellOrderDetailPagePaymentCash => 'Cash';

  @override
  String get sellerSellOrderDetailPageServiceCare => 'Care';

  @override
  String get sellerSellOrderDetailPageServiceInsurance => 'Protection';

  @override
  String get sellerSellOrderDetailPageTradingStatusTrading => 'In progress';

  @override
  String get sellerSellOrderDetailPageTradingStatusCompleted => 'Completed';

  @override
  String get sellerSellOrderDetailPageTradingStatusCancelled => 'Cancelled';

  @override
  String sellerSellOrderDetailPageCellNumber(Object number) {
    return 'Cell $number';
  }

  @override
  String get sellerSellOrderDetailPageLocationUnknown => 'Unknown location';

  @override
  String get sellerSellOrderDetailPageProductSection => 'Product';

  @override
  String get sellerSellOrderDetailPageAge => 'Age';

  @override
  String sellerSellOrderDetailPageAgeValue(Object age) {
    return '$age years old';
  }

  @override
  String get sellerSellOrderDetailPageProductStatus => 'Status';

  @override
  String get sellerSellOrderDetailPageLocation => 'Location';

  @override
  String get sellerSellOrderDetailPageOrderInfoSection =>
      'Sell order information';

  @override
  String get sellerSellOrderDetailPagePrice => 'Price';

  @override
  String get sellerSellOrderDetailPageQuantity => 'Quantity';

  @override
  String get sellerSellOrderDetailPageRemainingQuantity => 'Remaining quantity';

  @override
  String get sellerSellOrderDetailPageTradingTime => 'Trading time';

  @override
  String sellerSellOrderDetailPageTradingTimeValue(Object minutes) {
    return '$minutes minutes';
  }

  @override
  String get sellerSellOrderDetailPageStatus => 'Status';

  @override
  String get sellerSellOrderDetailPageCreatedAt => 'Created date';

  @override
  String get sellerSellOrderDetailPagePaymentMethodsSection =>
      'Payment methods';

  @override
  String get sellerSellOrderDetailPageServicesSection => 'Service fees';

  @override
  String get sellerSellOrderDetailPageServiceCancelled => 'Cancelled';

  @override
  String get sellerSellOrderDetailPageServiceExpired => 'Expired';

  @override
  String sellerSellOrderDetailPageDaysRemainingExtended(Object days) {
    return '$days days left (Extended)';
  }

  @override
  String sellerSellOrderDetailPageDaysRemaining(Object days) {
    return '$days days left';
  }

  @override
  String get sellerSellOrderDetailPageTradingsSection => 'Current buy orders';

  @override
  String get sellerSellOrderDetailPageNoTradings => 'No transactions yet';

  @override
  String sellerSellOrderDetailPageTradingNumber(Object id) {
    return 'Transaction #$id';
  }

  @override
  String get sellerSellOrderDetailPageTransferDate => 'Transfer date';

  @override
  String get sellerSellOrderDetailPageTransferCode => 'Transaction code';

  @override
  String get sellerSellOrderDetailPageTransferImage => 'Transfer image:';

  @override
  String get gardenSelectionPageTitle => 'Select a garden';

  @override
  String get gardenSelectionPageErrorTitle => 'An error occurred';

  @override
  String get gardenSelectionPageRetryButton => 'Retry';

  @override
  String get gardenSelectionPageEmptyTitle => 'No suitable garden';

  @override
  String gardenSelectionPageEmptyMessage(Object age) {
    return 'There are currently no gardens with beds suitable for the product\'s age of $age.';
  }

  @override
  String gardenSelectionPageMatchingBeds(Object count) {
    return '$count matching beds';
  }

  @override
  String get personalInfoPageChooseAvatar => 'Choose profile picture';

  @override
  String get personalInfoPageCamera => 'Camera';

  @override
  String get personalInfoPageGallery => 'Gallery';

  @override
  String personalInfoPageImagePickError(Object error) {
    return 'Error picking image: $error';
  }

  @override
  String get personalInfoPageUpdateSuccess =>
      'Information updated successfully!';

  @override
  String personalInfoPageUpdateError(Object error) {
    return 'Update error: $error';
  }

  @override
  String get personalInfoPageManageAddresses => 'Manage addresses';

  @override
  String get personalInfoPageNoAddresses => 'No addresses yet';

  @override
  String get personalInfoPageDefaultAddress => 'Default address';

  @override
  String get personalInfoPageSetAsDefault => 'Set as default';

  @override
  String get personalInfoPageEdit => 'Edit';

  @override
  String get personalInfoPageDelete => 'Delete';

  @override
  String get personalInfoPageSetDefaultSuccess => 'Set as default address';

  @override
  String get personalInfoPageSetDefaultFailed =>
      'Could not set the default address. Please try again.';

  @override
  String personalInfoPageSetDefaultError(Object error) {
    return 'Error setting default address: $error';
  }

  @override
  String get personalInfoPageDeleteConfirmTitle => 'Confirm deletion';

  @override
  String get personalInfoPageDeleteConfirmMessage =>
      'Are you sure you want to delete this address?';

  @override
  String get personalInfoPageCancel => 'Cancel';

  @override
  String get personalInfoPageDeleteSuccess => 'Address deleted successfully';

  @override
  String get personalInfoPageDeleteFailed =>
      'Could not delete the address. Please try again.';

  @override
  String personalInfoPageDeleteError(Object error) {
    return 'Error deleting address: $error';
  }

  @override
  String get personalInfoPageTitle => 'Personal information';

  @override
  String get personalInfoPageLoadError => 'Unable to load information';

  @override
  String get personalInfoPageRetry => 'Retry';

  @override
  String get personalInfoPageSaveChanges => 'Save changes';

  @override
  String get personalInfoPageBirthDateRequired =>
      'Please enter your date of birth.';

  @override
  String get personalInfoPageBirthDateFormat =>
      'The format must be dd/mm/yyyy.';

  @override
  String get personalInfoPageBirthDateInvalid => 'Invalid date of birth.';

  @override
  String get personalInfoPageSelectDate => 'Select date';

  @override
  String get personalInfoPageBirthDate => 'Date of birth';

  @override
  String get personalInfoPageOk => 'OK';

  @override
  String get onlineUsersPageTitle => 'Online users';

  @override
  String get onlineUsersPageLoadError =>
      'An error occurred while loading the online users list';

  @override
  String get onlineUsersPageRetryButton => 'Retry';

  @override
  String get onlineUsersPageEmptyTitle => 'No users are currently online';

  @override
  String get onlineUsersPageEmptySubtitle => 'Please try again later';

  @override
  String get onlineUsersPageActiveStatus => 'Active';

  @override
  String get sellOrderDetailPageTitle => 'Sell Order Details';

  @override
  String get sellOrderDetailPageCodeLabel => 'Plant code';

  @override
  String get sellOrderDetailPageBirthDateLabel => 'Birth date';

  @override
  String get sellOrderDetailPageDaysOld => 'days old';

  @override
  String get sellOrderDetailPageSellerLabel => 'Seller';

  @override
  String get sellOrderDetailPageServicesSection => 'Included service packages';

  @override
  String get sellOrderDetailPageServiceExpiry => 'expires:';

  @override
  String get sellOrderDetailPageNotFound => 'Sell order not found';

  @override
  String get sellOrderDetailPagePriceLabel => 'Price';

  @override
  String get sellOrderDetailPageQuantityLabel => 'Quantity';

  @override
  String sellOrderDetailPageQuantityValue(Object count) {
    return '$count trees';
  }

  @override
  String get sellOrderDetailPagePaymentMethods => 'Payment methods';

  @override
  String get sellOrderDetailPageServicesTitle =>
      'Remaining care & protection time';

  @override
  String get sellOrderDetailPageServiceCancelled => 'Cancelled';

  @override
  String get sellOrderDetailPageServiceExtended => 'Extended';

  @override
  String get sellOrderDetailPageServiceExpired => 'Expired';

  @override
  String sellOrderDetailPageServiceItem(Object name, Object status) {
    return '$name: $status';
  }

  @override
  String get sellOrderDetailPageBuyError => 'Error creating buy order';

  @override
  String get sellOrderDetailPageMissingBankingInfo =>
      'Missing banking information';

  @override
  String get sellOrderDetailPageUnexpectedResult =>
      'An unexpected result occurred';

  @override
  String get sellOrderDetailPageContinueBuy => 'Continue to buy';

  @override
  String get blogDetailPageCategoryFallback => 'Article';

  @override
  String get blogDetailPageAuthorLabel => 'Author: ';

  @override
  String blogDetailPagePublishedDate(Object date) {
    return 'Published: $date';
  }

  @override
  String get blogDetailPageImageLoadError => 'Unable to load image';

  @override
  String get blogGalleryTitle => 'Photos & videos';

  @override
  String blogGalleryCounter(Object images, Object videos) {
    return '$images photos · $videos videos';
  }

  @override
  String get blogGalleryVideoError =>
      'This video cannot be played. Please try again later.';

  @override
  String get freeTreeCampaignPageLoadListError =>
      'Unable to load the list of 1-year-old ginseng trees';

  @override
  String get freeTreeCampaignPageOpenFlowError =>
      'Unable to open the tree claim flow. Please try again.';

  @override
  String get freeTreeCampaignPageIneligibleIdentityNotVerified =>
      'Your account must be ID-verified before claiming a 1-year-old ginseng tree.';

  @override
  String get freeTreeCampaignPageIneligibleAlreadyUsed =>
      'Your account has already used the free 1-year-old ginseng tree offer.';

  @override
  String get freeTreeCampaignPageIneligibleOutsideFirst100 =>
      'Your account is not part of the eligible group for this program.';

  @override
  String get freeTreeCampaignPageIneligibleLoginRequired =>
      'You need to log in with an ID-verified account to claim this offer.';

  @override
  String get freeTreeCampaignPageIneligibleDefault =>
      'Your account is not currently eligible for the free tree offer.';

  @override
  String get freeTreeCampaignPageButtonEnded => 'Campaign has ended';

  @override
  String get freeTreeCampaignPageEndedMessage =>
      'The 1-year ginseng gift campaign has ended. Thank you for your interest — please watch for iWE FARM\'s upcoming programs.';

  @override
  String get freeTreeCampaignPageTitle => 'Claim a 1-year-old ginseng tree';

  @override
  String get freeTreeCampaignPageEmpty => 'No eligible trees available yet';

  @override
  String get freeTreeCampaignPageHeaderTitle => 'Free 1-year-old ginseng tree';

  @override
  String get freeTreeCampaignPageHeaderDescription =>
      'Choose a 1-year-old ginseng tree and select the care and protection packages to claim the offer.';

  @override
  String freeTreeCampaignPageRemainingCount(Object count) {
    return '$count tree spots remaining';
  }

  @override
  String get freeTreeCampaignPageTreeLabel => '1-year-old ginseng tree';

  @override
  String get freeTreeCampaignPageButtonOpening => 'Opening...';

  @override
  String get freeTreeCampaignPageButtonReceive => 'Claim tree';

  @override
  String get freeTreeCampaignPageButtonVerify => 'Verify to claim';

  @override
  String get freeTreeCampaignPageButtonIneligible => 'Not eligible';

  @override
  String get freeTreeCampaignPageButtonOutOfStock => 'Out of stock';

  @override
  String get transferSuccessScreenAppBarTitle => 'Transaction successful';

  @override
  String get transferSuccessScreenHeaderTitle => 'Transfer successful!';

  @override
  String get transferSuccessScreenTransactionIdLabel => 'Transaction ID';

  @override
  String get transferSuccessScreenTimeLabel => 'Time';

  @override
  String get transferSuccessScreenBalanceAfterLabel =>
      'Balance after transaction';

  @override
  String get transferSuccessScreenRecipientInfoTitle => 'Recipient information';

  @override
  String get transferSuccessScreenMessageTitle => 'Message';

  @override
  String get transferSuccessScreenCopiedSnackBar => 'Transaction ID copied';

  @override
  String get transferSuccessScreenHomeButton => 'Back to home';

  @override
  String addAddressPageLoadProvincesError(Object error) {
    return 'Error loading province data: $error';
  }

  @override
  String get addAddressPageSelectLocationError =>
      'Please select a province/city and ward';

  @override
  String get addAddressPageUpdateSuccess => 'Address updated successfully!';

  @override
  String get addAddressPageAddSuccess => 'Address added successfully!';

  @override
  String addAddressPageAddErrorWithCode(Object code) {
    return 'Error adding address ($code)';
  }

  @override
  String get addAddressPageServerFormatError =>
      'Server data format error. Please try again later.';

  @override
  String addAddressPageAddError(Object error) {
    return 'Error adding address: $error';
  }

  @override
  String get addAddressPageEditTitle => 'Edit address';

  @override
  String get addAddressPageAddTitle => 'Add new address';

  @override
  String get addAddressPageNameLabel => 'Recipient\'s full name';

  @override
  String get addAddressPageNameRequired => 'Please enter the full name';

  @override
  String get addAddressPagePhoneLabel => 'Phone number';

  @override
  String get addAddressPagePhoneRequired => 'Please enter the phone number';

  @override
  String get addAddressPagePhoneInvalid => 'Invalid phone number';

  @override
  String get addAddressPageDetailAddressLabel => 'Detailed address';

  @override
  String get addAddressPageDetailAddressHint => 'House number, street name...';

  @override
  String get addAddressPageDetailAddressRequired =>
      'Please enter the detailed address';

  @override
  String get addAddressPageAreaLabel => 'Area';

  @override
  String get addAddressPageSelectProvinceHint => 'Select province/city';

  @override
  String get addAddressPageSelectWardHint => 'Select ward';

  @override
  String get addAddressPageSearchHint => 'Search...';

  @override
  String get addAddressPageNoResults => 'No results found';

  @override
  String get addAddressPageSetAsDefault => 'Set as default address';

  @override
  String get addAddressPagePreviewTitle => 'Address preview';

  @override
  String get addAddressPageReceiverNamePlaceholder => 'Recipient name';

  @override
  String get addAddressPageDefaultBadge => 'Default address';

  @override
  String get addAddressPageUpdateButton => 'Update address';

  @override
  String get addAddressPageSaveButton => 'Save address';

  @override
  String get dashboardPageOfferRemainingLabel => 'Offer still available';

  @override
  String get dashboardPageGiftFirstCustomers =>
      'Get a free 1-year-old ginseng tree for the first 1000 customers';

  @override
  String dashboardPageVerifyIdentityPrompt(Object count) {
    return 'You need to verify your ID before receiving the tree. Tap to complete verification and keep your chance at the offer. $count spots left.';
  }

  @override
  String dashboardPageClaimTreePrompt(Object count) {
    return 'Tap Claim Tree to choose a 1-year-old ginseng tree and complete the steps to receive the offer. $count spots left.';
  }

  @override
  String get dashboardPageLaterButton => 'Later';

  @override
  String get dashboardPageVerifyToClaimButton => 'Verify to claim';

  @override
  String get dashboardPageLoadCategoriesError =>
      'Unable to load categories. Please try again.';

  @override
  String get dashboardPageLoadProductsError =>
      'Unable to load products. Please try again.';

  @override
  String get dashboardPageBuyTreeAction => 'Buy trees';

  @override
  String get dashboardPageStoreAction => 'Store';

  @override
  String get dashboardPagePromotionAction => 'Promotion';

  @override
  String get dashboardPageInviteFriendsAction => 'Invite friends';

  @override
  String get dashboardPageInformationTitle => 'Information';

  @override
  String get dashboardPageViewAll => 'View all';

  @override
  String get phoneRegisterPagePleaseEnterFullName =>
      'Please enter your full name';

  @override
  String get phoneRegisterPagePleaseEnterPhone =>
      'Please enter your phone number';

  @override
  String get phoneRegisterPageInvalidPhone => 'Invalid phone number';

  @override
  String get phoneRegisterPageVerificationFailed => 'Verification failed';

  @override
  String get phoneRegisterPageTooManyRequests =>
      'Too many requests. Please try again later';

  @override
  String get phoneRegisterPageQuotaExceeded =>
      'SMS limit exceeded. Please try again later';

  @override
  String get phoneRegisterPageNetworkError =>
      'Network connection error. Please check your internet';

  @override
  String get phoneRegisterPageInternalErrorCode39 =>
      'Internal verification error (code 39). This may be caused by Play Integrity / reCAPTCHA configuration or missing SHA fingerprints in Firebase.\nPlease check the SHA-1 / SHA-256 in the Firebase Console, try on a real device (with Play Store), or add a test phone number in the Firebase Console.';

  @override
  String phoneRegisterPageVerificationFailedWithReason(Object reason) {
    return 'Verification failed: $reason';
  }

  @override
  String phoneRegisterPageAuthErrorWithReason(Object reason) {
    return 'Authentication error: $reason';
  }

  @override
  String get phoneRegisterPageAppNotAuthorized =>
      'The app is not configured correctly on the Firebase Console. Please contact support.';

  @override
  String get phoneRegisterPagePhoneNotConfigured =>
      'Phone number registration is not configured. Please use email registration instead.';

  @override
  String get phoneRegisterPageNoticeTitle => 'Notice';

  @override
  String get phoneRegisterPagePhoneUpdatingContent =>
      'Phone number registration is currently being updated.\n\nPlease use email registration to continue.';

  @override
  String get phoneRegisterPageClose => 'Close';

  @override
  String get phoneRegisterPageRegisterWithEmail => 'Register with Email';

  @override
  String get phoneRegisterPageSendOtpError =>
      'Error sending the IWEFARM OTP. Please try again.';

  @override
  String get phoneRegisterPageOtpSent =>
      'The IWEFARM OTP code has been sent to your phone number';

  @override
  String get phoneRegisterPageRegisterSuccess => 'Registration successful!';

  @override
  String get phoneRegisterPageRegisterFailed => 'Registration failed';

  @override
  String phoneRegisterPageSignInErrorWithReason(Object reason) {
    return 'Error during authentication: $reason';
  }

  @override
  String get phoneRegisterPageEnterOtpTitle => 'Enter IWEFARM OTP code';

  @override
  String phoneRegisterPageOtpSentToPhone(Object phone) {
    return 'The IWEFARM OTP code has been sent to the phone number $phone';
  }

  @override
  String get phoneRegisterPageOtpLabel => 'OTP code';

  @override
  String get phoneRegisterPageOtpHint => '6 digits';

  @override
  String get phoneRegisterPageCancel => 'Cancel';

  @override
  String get phoneRegisterPageResend => 'Resend';

  @override
  String get phoneRegisterPageEnterOtp6Digits =>
      'Please enter the 6-digit IWEFARM OTP code';

  @override
  String get phoneRegisterPageInvalidSession => 'Invalid verification session';

  @override
  String get phoneRegisterPageConfirm => 'Confirm';

  @override
  String get phoneRegisterPageTitle => 'Register with phone number';

  @override
  String get phoneRegisterPageInfoText =>
      'We will send an OTP code to verify your phone number';

  @override
  String get phoneRegisterPageFullNameLabel => 'Full name';

  @override
  String get phoneRegisterPagePhoneLabel => 'Phone number';

  @override
  String get phoneRegisterPageInviteCodeLabel => 'Invite code (optional)';

  @override
  String get phoneRegisterPageSendOtpButton => 'Send IWEFARM OTP code';

  @override
  String get phoneRegisterPageNoteLabel => 'Note:';

  @override
  String get phoneRegisterPageNoteInternational =>
      '• Enter an international phone number including the country code';

  @override
  String get phoneRegisterPageNoteExample =>
      '• Example: 0912345678, +84912345678, +14155552671';

  @override
  String get tradingFloorPageEmptyTitle => 'No sell orders yet';

  @override
  String get tradingFloorPageEmptySubtitle =>
      'There are currently no sell orders on the floor';

  @override
  String get tradingFloorPageBuyButton => 'Buy';

  @override
  String get tradingFloorPageUnavailableButton => 'N/A';

  @override
  String tradingFloorPageMonthsAgo(Object count) {
    return '$count months ago';
  }

  @override
  String tradingFloorPageDaysAgo(Object count) {
    return '$count days ago';
  }

  @override
  String tradingFloorPageHoursAgo(Object count) {
    return '$count hours ago';
  }

  @override
  String tradingFloorPageMinutesAgo(Object count) {
    return '$count minutes ago';
  }

  @override
  String get tradingFloorPageJustNow => 'Just now';

  @override
  String tradingFloorPageProcessingBuy(Object quantity, Object seller) {
    return 'Processing purchase of $quantity trees from $seller';
  }

  @override
  String get chatPageErrorLoadMessages =>
      'An error occurred while loading messages';

  @override
  String get chatPageErrorSendMessage =>
      'An error occurred while sending the message';

  @override
  String get chatPageErrorDeleteMessage =>
      'An error occurred while deleting the message';

  @override
  String get chatPageDeleteMessageTitle => 'Delete message';

  @override
  String get chatPageDeleteMessageContent =>
      'Are you sure you want to delete this message?';

  @override
  String get chatPageCancel => 'Cancel';

  @override
  String get chatPageDelete => 'Delete';

  @override
  String get chatPageOnlineStatus => 'Active now';

  @override
  String get chatPageRetry => 'Retry';

  @override
  String get chatPageInputHint => 'Type a message...';

  @override
  String get documentPageTitle => 'Identity document';

  @override
  String get documentPageLoadError => 'Unable to load information';

  @override
  String get documentPageRetry => 'Retry';

  @override
  String get documentPageEmptyTitle => 'No identity document yet';

  @override
  String get documentPageEmptySubtitle =>
      'Add an identity document to verify your account';

  @override
  String get documentPageAddButton => 'Add document';

  @override
  String documentPageIdNumberLabel(Object number) {
    return 'No.: $number';
  }

  @override
  String get documentPageImagesSection => 'Document images';

  @override
  String get documentPageFrontSide => 'Front side';

  @override
  String get documentPageBackSide => 'Back side';

  @override
  String get documentPageReuploadButton => 'Upload new document';

  @override
  String get documentPageInfoApproved =>
      'Your identity document has been verified. Contact support if you need to change any information.';

  @override
  String get documentPageInfoRejected =>
      'Your identity document was rejected. Please contact support for details or upload it again.';

  @override
  String get documentPageInfoPending =>
      'Your identity document is awaiting admin approval. This may take a few business days.';

  @override
  String documentPagePickImageError(Object error) {
    return 'Error selecting image: $error';
  }

  @override
  String get documentPageOcrSuccess =>
      'Information was auto-filled from the image. Please double-check it.';

  @override
  String get documentPageOcrFailed => 'Could not read the document image';

  @override
  String get documentPageMissingImages =>
      'Please select both the front and back images';

  @override
  String get documentPageMustAcceptTerms =>
      'Please accept the liability terms before uploading the document';

  @override
  String get documentPageUploadSuccess => 'Uploaded successfully!';

  @override
  String get documentPageUploadFailed => 'Upload failed';

  @override
  String get documentPageUploadSuccessReload =>
      'Uploaded successfully. Please reload the verification page.';

  @override
  String get documentPageSheetAddTitle => 'Add identity document';

  @override
  String get documentPageRejectedNote =>
      'Your previous document was rejected. Please upload a new one.';

  @override
  String get documentPagePrefilledInfo =>
      'The document type and number have been pre-filled. Please select new images to upload.';

  @override
  String get documentPageFrontImageLabel => 'Front image';

  @override
  String get documentPagePickFrontImage => 'Select front image';

  @override
  String get documentPageBackImageLabel => 'Back image';

  @override
  String get documentPagePickBackImage => 'Select back image';

  @override
  String get documentPagePickBothHint =>
      'Select both the front and back images to review the information before uploading.';

  @override
  String get documentPageOcrLoading =>
      'Reading information from the document image...';

  @override
  String get documentPageTypeLabel => 'Document type';

  @override
  String get documentPageIdNumberFieldLabel => 'Document number';

  @override
  String get documentPageIdNumberHint => 'Enter document number';

  @override
  String get documentPageIdNumberRequired => 'Please enter the document number';

  @override
  String get documentPageIdNumberTooShort =>
      'The document number must be at least 8 characters';

  @override
  String get documentPageFullNameLabel => 'Full name';

  @override
  String get documentPageFullNameHint => 'Enter full name';

  @override
  String get documentPageDobLabel => 'Date of birth';

  @override
  String get documentPageDateHint => 'dd/mm/yyyy';

  @override
  String get documentPageGenderLabel => 'Gender';

  @override
  String get documentPageGenderHint => 'Male/Female';

  @override
  String get documentPageAddressLabel => 'Permanent address';

  @override
  String get documentPageAddressHint => 'Enter permanent address';

  @override
  String get documentPageIssueDateLabel => 'Issue date';

  @override
  String get documentPageExpiryDateLabel => 'Expiry date';

  @override
  String get documentPageIssuePlaceLabel => 'Place of issue';

  @override
  String get documentPageIssuePlaceHint => 'Enter place of issue';

  @override
  String get documentPageTermsDisclaimer =>
      'The customer is responsible for the accuracy of the information and document images uploaded. IWEFARM is not liable for any errors, forgery, or inaccurate information provided by the customer.';

  @override
  String get documentPageTermsConsent =>
      'I confirm that the document information is accurate and agree to the liability terms, releasing IWEFARM from liability for any errors originating from the customer.';

  @override
  String get documentPageUploadButton => 'Upload';

  @override
  String documentPageFieldRequired(Object label) {
    return 'Please enter $label';
  }

  @override
  String get documentPageDateFormatError => 'The format must be dd/mm/yyyy';

  @override
  String get processedProductDetailPageCartFetchError =>
      'Unable to retrieve cart information';

  @override
  String processedProductDetailPageGenericError(Object error) {
    return 'An error occurred: $error';
  }

  @override
  String get processedProductDetailPageQuantityDialogTitle => 'Enter quantity';

  @override
  String get processedProductDetailPageQuantityHint => 'Enter quantity';

  @override
  String processedProductDetailPageRemainingStock(Object count) {
    return '$count left';
  }

  @override
  String get processedProductDetailPageCancel => 'Cancel';

  @override
  String get processedProductDetailPageConfirm => 'Confirm';

  @override
  String processedProductDetailPageInStock(Object count) {
    return 'In stock: $count products';
  }

  @override
  String get processedProductDetailPageOutOfStock => 'Out of stock';

  @override
  String get processedProductDetailPageDescriptionTitle =>
      'Product description';

  @override
  String get processedProductDetailPageProductCode => 'Product code';

  @override
  String get processedProductDetailPageStockStatus => 'Stock status';

  @override
  String processedProductDetailPageStockAvailable(Object count) {
    return '$count products available';
  }

  @override
  String get processedProductDetailPageLoginRequiredTitle => 'Login required';

  @override
  String get processedProductDetailPageLoginRequiredAddToCart =>
      'You need to log in to add products to your cart.';

  @override
  String get processedProductDetailPageLogin => 'Log in';

  @override
  String processedProductDetailPageAddedToCart(Object name, Object quantity) {
    return '$name (x$quantity) has been added to your cart!';
  }

  @override
  String get processedProductDetailPageLoginRequiredBuy =>
      'You need to log in to purchase products.';

  @override
  String get processedProductDetailPageBuyNow => 'Buy now';

  @override
  String get processedProductDetailPageNoDescription => 'No description';

  @override
  String get processedProductDetailPageCollapse => 'Collapse';

  @override
  String get processedProductDetailPageSeeMore => 'See more';

  @override
  String get preOrderPageTitle => 'Confirm Order';

  @override
  String get preOrderPageOrderSummary => 'Order Summary';

  @override
  String get preOrderPageCustomerInfo => 'Customer Information';

  @override
  String preOrderPageInsufficientPointsSwitched(Object name) {
    return 'Insufficient point balance for this order, switched to $name.';
  }

  @override
  String preOrderPageErrorLoadingPaymentMethods(Object error) {
    return 'Error loading payment methods: $error';
  }

  @override
  String get preOrderPageQuantityUpdated => 'Quantity updated';

  @override
  String preOrderPageUpdateError(Object error) {
    return 'Update error: $error';
  }

  @override
  String get preOrderPageEnterQuantity => 'Enter quantity';

  @override
  String preOrderPageStockRemaining(Object count) {
    return '$count left';
  }

  @override
  String get preOrderPageCancel => 'Cancel';

  @override
  String get preOrderPageConfirm => 'Confirm';

  @override
  String get preOrderPageEnterShippingAddress =>
      'Please enter a shipping address';

  @override
  String get preOrderPageReadAndAgreeContract =>
      'Please read and agree to the contract before placing your order';

  @override
  String get preOrderPageSelectPaymentMethod => 'Select a payment method';

  @override
  String get preOrderPageInsufficientPointsSelectOther =>
      'Insufficient point balance, please choose another payment method.';

  @override
  String get preOrderPageSelectShippingMethod => 'Select a shipping method';

  @override
  String get preOrderPageConfirmPayment => 'Confirm Payment';

  @override
  String get preOrderPageEnterPinForPointPayment =>
      'Enter your PIN to confirm payment with points';

  @override
  String get preOrderPageIncorrectPin => 'Incorrect PIN. Please try again.';

  @override
  String preOrderPageOrderFailed(Object error) {
    return 'Order failed: $error';
  }

  @override
  String preOrderPageCareFeeLine(Object years, Object price, Object quantity) {
    return '• Care $years year(s): $price VND x$quantity';
  }

  @override
  String preOrderPageInsuranceFeeLine(
    Object years,
    Object price,
    Object quantity,
  ) {
    return '• Plant protection $years year(s): $price VND x$quantity';
  }

  @override
  String get preOrderPageGiftOnePlantPromo => '• Offer: 1 free plant';

  @override
  String preOrderPageFeePerYearLine(
    Object label,
    Object price,
    Object quantity,
  ) {
    return '• $label/year: $price VND x$quantity';
  }

  @override
  String get preOrderPageSubtotalLabel => 'Subtotal:';

  @override
  String get preOrderPageShippingFeeLabel => 'Shipping fee:';

  @override
  String preOrderPageTotalFeeLabel(Object label) {
    return 'Total $label:';
  }

  @override
  String preOrderPageVatLabelWithPercent(Object label) {
    return '$label (10%):';
  }

  @override
  String get preOrderPageGrandTotalLabel => 'Grand total:';

  @override
  String get orderBreakdownBought => 'Plants purchased';

  @override
  String get orderBreakdownGift => 'Bonus plants';

  @override
  String get orderBreakdownTotalOwned => 'Total plants owned';

  @override
  String get orderBreakdownTotalPaid => 'Total payable (VAT included)';

  @override
  String orderBreakdownPointsRefund(Object amount) {
    return 'The leftover under one plant is refunded as $amount in points';
  }

  @override
  String get preOrderPageFullNameLabel => 'Full name *';

  @override
  String get preOrderPageEnterFullName => 'Please enter your full name';

  @override
  String get preOrderPagePhoneLabel => 'Phone number *';

  @override
  String get preOrderPageEnterPhone => 'Please enter your phone number';

  @override
  String get preOrderPageInvalidPhone => 'Invalid phone number';

  @override
  String get preOrderPageInvalidEmail => 'Invalid email';

  @override
  String get preOrderPageShippingAddressLabel => 'Shipping address *';

  @override
  String preOrderPageAddressDefaultSuffix(Object address) {
    return '$address (Default)';
  }

  @override
  String get preOrderPageEnterNewAddress => 'Enter a new address...';

  @override
  String get preOrderPageSelectShippingAddress =>
      'Please select a shipping address';

  @override
  String get preOrderPageNewAddressLabel => 'Enter new address *';

  @override
  String get preOrderPageShippingMethod => 'Shipping method';

  @override
  String get preOrderPageNoShippingMethods => 'No shipping methods available';

  @override
  String preOrderPageShippingDuration(Object duration) {
    return 'Duration: $duration';
  }

  @override
  String get preOrderPagePaymentMethod => 'Payment method';

  @override
  String get preOrderPageNoPaymentMethods => 'No payment methods available';

  @override
  String get preOrderPageInsufficientPoints => 'Insufficient points';

  @override
  String get preOrderPageInsufficientPointsForOrder =>
      'Insufficient point balance to pay for this order.';

  @override
  String get preOrderPageInsufficientPointsWarning =>
      'Your current point balance is not enough for this order. Please choose another payment method.';

  @override
  String get preOrderPagePaymentSameDayReminder =>
      'Please pay within the day. The order will be automatically cancelled the next day.';

  @override
  String get preOrderPageNoteLabel => 'Note';

  @override
  String get preOrderPageCheckout => 'Checkout';

  @override
  String get createBuyRequestTabStatusActive => 'Waiting to match';

  @override
  String get createBuyRequestTabStatusPartiallyMatched => 'Partially matched';

  @override
  String get createBuyRequestTabStatusMatched => 'Matched, awaiting payment';

  @override
  String get createBuyRequestTabStatusCompleted => 'Completed';

  @override
  String get createBuyRequestTabStatusCancelled => 'Cancelled';

  @override
  String get createBuyRequestTabPaymentBanking => 'Bank transfer';

  @override
  String get createBuyRequestTabPaymentPoint => 'Point wallet';

  @override
  String get createBuyRequestTabCreateSuccess =>
      'Buy order created successfully';

  @override
  String get createBuyRequestTabCreateFailed => 'Failed to create buy order';

  @override
  String get createBuyRequestTabCancelDialogTitle => 'Cancel buy order';

  @override
  String get createBuyRequestTabCancelDialogContent =>
      'Are you sure you want to cancel this buy order?';

  @override
  String get createBuyRequestTabCancelConfirm => 'Cancel order';

  @override
  String get createBuyRequestTabCancelSuccess => 'Buy order cancelled';

  @override
  String get createBuyRequestTabCancelFailed => 'Failed to cancel buy order';

  @override
  String get createBuyRequestTabAddBankBeforeSell =>
      'Please add a bank account before selling';

  @override
  String get createBuyRequestTabSellDialogTitle => 'Sell into buy order';

  @override
  String createBuyRequestTabSellDialogContent(Object name, Object price) {
    return 'Sell plant $name at $price?';
  }

  @override
  String get createBuyRequestTabSellConfirm => 'Confirm';

  @override
  String get createBuyRequestTabSellSuccess => 'Sold into buy order';

  @override
  String get createBuyRequestTabSellFailed => 'Failed to sell into buy order';

  @override
  String get createBuyRequestTabClose => 'Close';

  @override
  String get createBuyRequestTabMyRequestsHeader => 'My buy orders';

  @override
  String get createBuyRequestTabNoMyRequests =>
      'You have not created any buy orders yet';

  @override
  String get createBuyRequestTabMatchedHeader => 'Orders suitable to sell';

  @override
  String get createBuyRequestTabNoMatchedRequests =>
      'No buy orders match your plants yet';

  @override
  String get createBuyRequestTabFormTitle => 'Create buy order';

  @override
  String get createBuyRequestTabFieldAge => 'Plant age';

  @override
  String get createBuyRequestTabHintOptional => 'Optional';

  @override
  String get createBuyRequestTabFieldStatus => 'Status';

  @override
  String get createBuyRequestTabStatusHealthy => 'Healthy plant';

  @override
  String get createBuyRequestTabStatusFlowering => 'Flowering plant';

  @override
  String get createBuyRequestTabStatusAny => 'No preference';

  @override
  String get createBuyRequestTabValidatorAge =>
      'Please select the plant age you want to buy';

  @override
  String get createBuyRequestTabFieldPrice => 'Buy price per plant';

  @override
  String get createBuyRequestTabHintPrice => 'E.g. 25,000,000';

  @override
  String get createBuyRequestTabValidatorPrice => 'Please enter a buy price';

  @override
  String get createBuyRequestTabFieldQuantity => 'Quantity';

  @override
  String get createBuyRequestTabValidatorQuantity => 'Enter quantity';

  @override
  String get createBuyRequestTabFieldTradingTime => 'Trading time (minutes)';

  @override
  String get createBuyRequestTabValidatorTradingTime => 'Enter minutes';

  @override
  String get createBuyRequestTabFieldPayment => 'Payment';

  @override
  String get createBuyRequestTabFieldNote => 'Note';

  @override
  String get createBuyRequestTabHintNote => 'Additional requirements if any';

  @override
  String get createBuyRequestTabSubmitting => 'Creating...';

  @override
  String get createBuyRequestTabSubmitButton => 'Create buy order';

  @override
  String get createBuyRequestTabCancel => 'Cancel';

  @override
  String get createBuyRequestTabSell => 'Sell';

  @override
  String createBuyRequestTabMatchingCount(Object count) {
    return '$count matching plants';
  }

  @override
  String createBuyRequestTabQuantityPayment(
    Object remaining,
    Object quantity,
    Object payment,
  ) {
    return 'Qty: $remaining/$quantity • $payment';
  }

  @override
  String createBuyRequestTabAgeYears(Object age) {
    return '$age years old';
  }

  @override
  String createBuyRequestTabMinutes(Object minutes) {
    return '$minutes minutes';
  }

  @override
  String createBuyRequestTabBuyer(Object name) {
    return 'Buyer: $name';
  }

  @override
  String get createBuyRequestTabPickerTitle => 'Select a plant to sell';

  @override
  String createBuyRequestTabMatchedPrice(Object price) {
    return 'Matched price: $price';
  }

  @override
  String get createBuyRequestTabReceivingAccount => 'Receiving account';

  @override
  String get createBuyRequestTabBankDefault => 'Bank';

  @override
  String createBuyRequestTabPlantNumber(Object id) {
    return 'Plant #$id';
  }

  @override
  String createBuyRequestTabProductAgeStatus(Object age, Object status) {
    return '$age years old • $status';
  }

  @override
  String createBuyRequestTabBasePrice(Object price) {
    return 'Base price: $price';
  }

  @override
  String get searchUserDialogEmptyEmailError => 'Please enter an email';

  @override
  String get searchUserDialogTitle => 'Find user';

  @override
  String get searchUserDialogEmailLabel => 'Email/Phone';

  @override
  String get searchUserDialogEmailHint =>
      'Enter the user\'s email or phone number';

  @override
  String get searchUserDialogCancelButton => 'Cancel';

  @override
  String get searchUserDialogStartChatButton => 'Start chat';

  @override
  String get searchUserDialogSearchButton => 'Search';

  @override
  String plantDetailScreenLoadError(Object error) {
    return 'Unable to load plant details: $error';
  }

  @override
  String get plantDetailScreenLoading => 'Loading plant details...';

  @override
  String get plantDetailScreenGenericError => 'An error occurred';

  @override
  String get plantDetailScreenRetry => 'Retry';

  @override
  String get plantDetailScreenNoImages => 'No images yet';

  @override
  String get plantDetailScreenBasicInfo => 'Basic information';

  @override
  String get plantDetailScreenPlantName => 'Plant name';

  @override
  String get plantDetailScreenDescription => 'Description';

  @override
  String get plantDetailScreenAge => 'Age';

  @override
  String get plantDetailScreenCurrentValue => 'Current value';

  @override
  String get plantDetailScreenBasePrice => 'Base price';

  @override
  String get plantDetailScreenServiceFee => 'Service fee';

  @override
  String get plantDetailScreenQuantity => 'Quantity';

  @override
  String get plantDetailScreenStatus => 'Status';

  @override
  String get plantDetailScreenStatusActive => 'Active';

  @override
  String get plantDetailScreenStatusInactive => 'Inactive';

  @override
  String get plantDetailScreenHarvestPlant => 'Harvest plant';

  @override
  String get plantDetailScreenProcessing => 'Processing...';

  @override
  String get plantDetailScreenHarvest => 'Harvest';

  @override
  String get plantDetailScreenPlantingLocation => 'Planting location';

  @override
  String get plantDetailScreenGarden => 'Garden';

  @override
  String get plantDetailScreenBed => 'Bed';

  @override
  String get plantDetailScreenCell => 'Cell';

  @override
  String get plantDetailScreenNoInfo => 'No information';

  @override
  String get plantDetailScreenNoCellSelected =>
      'You have not selected a planting cell';

  @override
  String get plantDetailScreenViewLocationOnMap => 'View location on map';

  @override
  String get plantDetailScreenDetailInfo => 'Detailed information';

  @override
  String get plantDetailScreenPlantCode => 'Plant code';

  @override
  String get plantDetailScreenDetailedStatus => 'Detailed status';

  @override
  String get plantDetailScreenBirthDate => 'Birth date';

  @override
  String get plantDetailScreenCreatedAt => 'Created date';

  @override
  String get plantDetailScreenUpdatedAt => 'Last updated';

  @override
  String get plantDetailScreenCareHistory => 'Care history';

  @override
  String plantDetailScreenNote(Object note) {
    return 'Note: $note';
  }

  @override
  String get plantDetailScreenSurveillanceCamera => 'Surveillance camera';

  @override
  String get plantDetailScreenUsername => 'Username';

  @override
  String get plantDetailScreenNoCamera => 'No camera';

  @override
  String get plantDetailScreenServicesInUse => 'Services in use';

  @override
  String plantDetailScreenServiceFrom(Object date) {
    return 'From: $date';
  }

  @override
  String plantDetailScreenServiceTo(Object date) {
    return 'To: $date';
  }

  @override
  String get plantDetailScreenExpired => 'Expired';

  @override
  String plantDetailScreenRemainingTime(Object time) {
    return 'Remaining time: $time';
  }

  @override
  String plantDetailScreenAmount(Object amount) {
    return 'Amount: $amount';
  }

  @override
  String get plantDetailScreenRenewService => 'Renew service';

  @override
  String get plantDetailScreenNoDescription => 'No description available';

  @override
  String get plantDetailScreenCollapse => 'Collapse';

  @override
  String get plantDetailScreenShowMore => 'Show more';

  @override
  String get plantDetailScreenNotAvailable => 'Not available';

  @override
  String get plantDetailScreenQrCode => 'Plant QR code';

  @override
  String get plantDetailScreenScanQrHint =>
      'Scan the code to view plant information';

  @override
  String get plantDetailScreenSaving => 'Saving...';

  @override
  String get plantDetailScreenDownload => 'Download';

  @override
  String get plantDetailScreenShare => 'Share';

  @override
  String get plantDetailScreenQrNotReady =>
      'Identification QR code is not ready';

  @override
  String get plantDetailScreenQrNotReadyHint =>
      'Please select a planting location (Garden, Bed, Cell) in the Planting location section to activate the identification QR code and start tracking your plant.';

  @override
  String get plantDetailScreenCannotLoadQr => 'Unable to load QR code';

  @override
  String plantDetailScreenQrSaved(Object fileName) {
    return 'QR code saved to: $fileName';
  }

  @override
  String plantDetailScreenQrSaveError(Object error) {
    return 'Error saving QR code: $error';
  }

  @override
  String get plantDetailScreenCannotShareQr => 'Unable to share QR code';

  @override
  String plantDetailScreenShareQrText(Object name) {
    return 'Plant QR code: $name';
  }

  @override
  String plantDetailScreenQrShareError(Object error) {
    return 'Error sharing QR code: $error';
  }

  @override
  String get plantDetailScreenReceiveInfoTitle => 'Plant delivery information';

  @override
  String get plantDetailScreenRecipientName => 'Recipient name';

  @override
  String get plantDetailScreenRecipientNameRequired =>
      'Please enter the recipient\'s name';

  @override
  String get plantDetailScreenPhoneNumber => 'Phone number';

  @override
  String get plantDetailScreenPhoneNumberRequired =>
      'Please enter a phone number';

  @override
  String get plantDetailScreenEmail => 'Email';

  @override
  String get plantDetailScreenInvalidEmail => 'Invalid email';

  @override
  String get plantDetailScreenDeliveryAddress => 'Delivery address';

  @override
  String get plantDetailScreenDeliveryAddressRequired =>
      'Please enter a delivery address';

  @override
  String get plantDetailScreenShippingFee => 'Shipping fee';

  @override
  String get plantDetailScreenInvalidShippingFee => 'Invalid shipping fee';

  @override
  String get plantDetailScreenNoteField => 'Note';

  @override
  String get plantDetailScreenCancel => 'Cancel';

  @override
  String get plantDetailScreenConfirm => 'Confirm';

  @override
  String get plantDetailScreenHarvestRequestCreated =>
      'Harvest request created';

  @override
  String plantDetailScreenHarvestRequestError(Object error) {
    return 'Error creating harvest request: $error';
  }

  @override
  String get plantDetailScreenExtendSuccess => 'Service renewed successfully';

  @override
  String plantDetailScreenExtendError(Object error) {
    return 'Error renewing service: $error';
  }

  @override
  String get plantDetailScreenExtendPaymentTitle => 'Service renewal payment';

  @override
  String plantDetailScreenLoadDataError(Object error) {
    return 'Unable to load data: $error';
  }

  @override
  String plantDetailScreenExtendServiceTitle(Object serviceName) {
    return 'Renew $serviceName';
  }

  @override
  String get plantDetailScreenSelectRenewalPackage => 'Select renewal package:';

  @override
  String plantDetailScreenYears(Object years) {
    return '$years year(s)';
  }

  @override
  String get plantDetailScreenPaymentMethod => 'Payment method:';

  @override
  String get cellSelectionDirectPageSelectAtLeastOne =>
      'Please select at least one planting cell';

  @override
  String cellSelectionDirectPageSelectExactCount(Object count) {
    return 'Please select exactly $count planting cells for your trees';
  }

  @override
  String cellSelectionDirectPageAssignSuccess(Object count) {
    return 'Successfully assigned $count planting cells to your trees';
  }

  @override
  String cellSelectionDirectPagePartialResult(Object success, Object fail) {
    return 'Successfully assigned $success cells, $fail failed.';
  }

  @override
  String get cellSelectionDirectPageResultDialogTitle =>
      'Cell assignment result';

  @override
  String get cellSelectionDirectPageCloseButton => 'Close';

  @override
  String cellSelectionDirectPageAssignError(Object error) {
    return 'Error assigning cells: $error';
  }

  @override
  String cellSelectionDirectPageMaxSelection(Object count) {
    return 'You can select at most $count planting cells';
  }

  @override
  String get cellSelectionDirectPageTitle => 'Select planting cell';

  @override
  String cellSelectionDirectPageSelectedCount(Object selected, Object total) {
    return 'Selected: $selected/$total';
  }

  @override
  String cellSelectionDirectPageAvailableCount(Object count) {
    return 'Available: $count cells';
  }

  @override
  String cellSelectionDirectPageAssignButton(Object count) {
    return 'Assign $count cells';
  }

  @override
  String get cellSelectionDirectPageErrorTitle => 'An error occurred';

  @override
  String get cellSelectionDirectPageRetryButton => 'Retry';

  @override
  String get cellSelectionDirectPageEmptyTitle => 'No planting cells';

  @override
  String get cellSelectionDirectPageEmptyDescription =>
      'This bed currently has no planting cells.';

  @override
  String get cellSelectionDirectPageBedInfoTitle => 'Bed information';

  @override
  String cellSelectionDirectPageStatTotal(Object count) {
    return 'Total: $count cells';
  }

  @override
  String cellSelectionDirectPageStatUsed(Object count) {
    return 'Used: $count cells';
  }

  @override
  String cellSelectionDirectPageStatAvailable(Object count) {
    return 'Available: $count cells';
  }

  @override
  String cellSelectionDirectPageNeedToSelect(
    Object cells,
    Object trees,
    Object age,
  ) {
    return 'Need to select $cells cells for your $trees trees (age $age)';
  }

  @override
  String get cellSelectionDirectPageSwipeHint =>
      'Swipe horizontally to see more cells';

  @override
  String get cellSelectionDirectPageLegendEmpty => 'Empty';

  @override
  String get cellSelectionDirectPageLegendSelected => 'Selected';

  @override
  String get cellSelectionDirectPageLegendUsed => 'Used';

  @override
  String get registerPagePasswordMismatch =>
      'Password confirmation does not match';

  @override
  String registerPageRegisterError(Object error) {
    return 'Registration error: $error';
  }

  @override
  String get registerPageTitle => 'Sign Up';

  @override
  String get registerPageFullNameLabel => 'Full name';

  @override
  String get registerPageEmailLabel => 'Email';

  @override
  String get registerPageEmailInvalid => 'Invalid email format';

  @override
  String get registerPagePasswordLabel => 'Password (at least 6 characters)';

  @override
  String get registerPagePasswordTooShort =>
      'Password must be at least 6 characters';

  @override
  String get registerPageConfirmPasswordLabel => 'Re-enter password';

  @override
  String get registerPageInviteCodeLabel => 'Invite code (optional)';

  @override
  String get registerPageRegisterButton => 'Sign Up';

  @override
  String get registerPageOr => 'Or';

  @override
  String get registerPagePhoneRegisterButton => 'Sign up with phone number';

  @override
  String get registerPageAlreadyHaveAccount => 'Already have an account? ';

  @override
  String get registerPageLoginLink => 'Log In';

  @override
  String get cartPageFeeUpdateSuccess => 'Fee package updated successfully';

  @override
  String get cartPageEmptyCartMessage => 'Your cart is empty!';

  @override
  String get cartPageSelectAtLeastOne => 'Please select at least one product!';

  @override
  String get cartPageTitle => 'Cart';

  @override
  String get cartPageLoginRequiredTitle => 'Log in to view your cart';

  @override
  String get cartPageLoginRequiredMessage =>
      'You need to log in to view and manage your cart';

  @override
  String get cartPageLoginNow => 'Log in now';

  @override
  String get cartPageSelectAll => 'Select all';

  @override
  String cartPageItemCount(Object selected, Object total) {
    return '$selected/$total products';
  }

  @override
  String get cartPageRemoveDialogTitle => 'Remove item from cart';

  @override
  String cartPageRemoveDialogMessage(Object name) {
    return 'Are you sure you want to remove \"$name\" from your cart?';
  }

  @override
  String get cartPageCancel => 'Cancel';

  @override
  String get cartPageDelete => 'Delete';

  @override
  String get bankingInfoPageTitle => 'Transfer information';

  @override
  String get bankingInfoPageAccountNumberLabel => 'Account number';

  @override
  String get bankingInfoPageAccountNumberCopied => 'Account number copied';

  @override
  String get bankingInfoPageTransferContentLabel => 'Transfer content';

  @override
  String get bankingInfoPageTransferContentCopied => 'Transfer content copied';

  @override
  String bankingInfoPageTradingId(Object id) {
    return 'Transaction ID: $id';
  }

  @override
  String get bankingInfoPageTradingInProgress => 'In progress';

  @override
  String bankingInfoPageTransferTime(Object time) {
    return 'Time: $time';
  }

  @override
  String get bankingInfoPageNote =>
      'Note: Please transfer the exact amount and payment content, then take a screenshot of the successful transfer and upload it for the seller to confirm.';

  @override
  String get bankingInfoPageImagePickError => 'Error selecting image';

  @override
  String get bankingInfoPageTradingIdUnknown =>
      'Unable to determine transaction ID';

  @override
  String get bankingInfoPageUploadFailed => 'Upload failed. Please try again.';

  @override
  String get bankingInfoPageUploadButton =>
      'Transferred, upload transfer image';

  @override
  String get aiChatPageTitle => 'iWE FARM Assistant';

  @override
  String get aiChatPageNewChatTooltip => 'Start a new chat';

  @override
  String get aiChatPageWelcomeMessage =>
      'Hello, I can help with information about products, your trees, orders and payments on iWE FARM.';

  @override
  String get aiChatPageTypingIndicator => 'Replying...';

  @override
  String get aiChatPageInputHint => 'Type your question...';

  @override
  String get cellSelectionPageSelectAtLeastOne =>
      'Please select at least one cell';

  @override
  String cellSelectionPageSelectExact(Object count) {
    return 'Please select exactly $count cells for your trees';
  }

  @override
  String get cellSelectionPageNoTreeProduct =>
      'No tree product found to assign cells';

  @override
  String cellSelectionPageAssignSuccess(Object count) {
    return 'Successfully assigned $count cells to your trees';
  }

  @override
  String cellSelectionPagePartialResult(Object success, Object fail) {
    return 'Successfully assigned $success cells, $fail failed.';
  }

  @override
  String get cellSelectionPageResultTitle => 'Cell assignment result';

  @override
  String get cellSelectionPageClose => 'Close';

  @override
  String cellSelectionPageAssignError(Object error) {
    return 'Error assigning cells: $error';
  }

  @override
  String cellSelectionPageMaxSelectable(Object count) {
    return 'You can only select up to $count cells';
  }

  @override
  String get cellSelectionPageSelectedCell => 'Selected cell';

  @override
  String cellSelectionPageCellLabel(Object number) {
    return 'Cell $number';
  }

  @override
  String cellSelectionPageTitle(Object bedName) {
    return 'Select cells - $bedName';
  }

  @override
  String cellSelectionPageSelectedCount(Object selected, Object total) {
    return 'Selected: $selected/$total';
  }

  @override
  String cellSelectionPageAvailableCount(Object count) {
    return 'Available: $count cells';
  }

  @override
  String cellSelectionPageAssignButton(Object count) {
    return 'Assign $count cells';
  }

  @override
  String get cellSelectionPageErrorOccurred => 'An error occurred';

  @override
  String get cellSelectionPageRetry => 'Retry';

  @override
  String get cellSelectionPageNoCells => 'No cells';

  @override
  String get cellSelectionPageNoCellsDescription =>
      'This bed currently has no cells.';

  @override
  String get cellSelectionPageBedInfo => 'Bed information';

  @override
  String cellSelectionPageTotalCells(Object count) {
    return 'Total: $count cells';
  }

  @override
  String cellSelectionPageUsedCells(Object count) {
    return 'Used: $count cells';
  }

  @override
  String cellSelectionPageAvailableCells(Object count) {
    return 'Available: $count cells';
  }

  @override
  String cellSelectionPageNeedToSelect(Object cells, Object trees) {
    return 'Need to select $cells cells for your $trees trees';
  }

  @override
  String cellSelectionPageBedColumns(Object count) {
    return 'Bed has $count columns';
  }

  @override
  String get cellSelectionPageSwipeToView => ' Swipe to view';

  @override
  String get cellSelectionPageLegendEmpty => 'Empty';

  @override
  String get cellSelectionPageLegendSelected => 'Selected';

  @override
  String get cellSelectionPageLegendUsed => 'Used';

  @override
  String get emptyConversationsWidgetTitle => 'No conversations yet';

  @override
  String get emptyConversationsWidgetSubtitle =>
      'Start your first conversation';

  @override
  String get emptyConversationsWidgetSearchUserButton => 'Find users';

  @override
  String get transferPlantsDialogEmailOrPhoneRequired =>
      'Please enter an email or phone number';

  @override
  String get transferPlantsDialogEmailOrPhoneInvalid =>
      'Invalid email or phone number';

  @override
  String get transferPlantsDialogPinConfirmTitle => 'Confirm plant transfer';

  @override
  String transferPlantsDialogPinConfirmMessage(Object count) {
    return 'Enter your PIN to confirm transferring $count plants';
  }

  @override
  String get transferPlantsDialogPinConfirmButton => 'Confirm';

  @override
  String get transferPlantsDialogPinIncorrect =>
      'Incorrect PIN. Please try again.';

  @override
  String transferPlantsDialogTitle(Object count) {
    return 'Transfer $count plants';
  }

  @override
  String get transferPlantsDialogRecipientLabel =>
      'Recipient\'s email or phone number';

  @override
  String get transferPlantsDialogEmailOrPhoneHint =>
      'Enter email or phone number...';

  @override
  String get transferPlantsDialogSearchUserButton => 'Search user';

  @override
  String get transferPlantsDialogUnknownName => 'Unknown name';

  @override
  String get transferPlantsDialogCancelButton => 'Cancel';

  @override
  String get transferPlantsDialogTransferButton => 'Transfer';

  @override
  String get plantCardStatusActive => 'Active';

  @override
  String get plantCardStatusPaused => 'Paused';

  @override
  String plantCardAge(Object age) {
    return 'Age: $age';
  }

  @override
  String get plantCardCanHarvest => 'Ready to harvest';

  @override
  String plantCardCell(Object cellNumber) {
    return 'Cell $cellNumber';
  }

  @override
  String get plantCardNoLocation => 'No plant location information yet';

  @override
  String get plantCardViewDetail => 'View details';

  @override
  String get plantCardHarvest => 'Harvest';

  @override
  String bedSelectionPageTitle(Object gardenName) {
    return 'Select bed - $gardenName';
  }

  @override
  String get bedSelectionPageErrorTitle => 'An error occurred';

  @override
  String get bedSelectionPageRetryButton => 'Retry';

  @override
  String get bedSelectionPageEmptyTitle => 'No suitable beds';

  @override
  String bedSelectionPageEmptyMessage(Object age) {
    return 'There are currently no beds suitable for age $age in this garden.';
  }

  @override
  String bedSelectionPageAgeLabel(Object age) {
    return 'Age: $age';
  }

  @override
  String bedSelectionPageCellCount(Object count) {
    return '$count cells';
  }

  @override
  String get blogPageTitle => 'Articles about Ngoc Linh Ginseng';

  @override
  String blogPageLoadError(Object error) {
    return 'Unable to load articles: $error';
  }

  @override
  String get cartFeeSelectionDialogNoFeeTitle => 'Update service fee';

  @override
  String get cartFeeSelectionDialogNoFeeContent =>
      'This product has no service fee package.';

  @override
  String get cartFeeSelectionDialogCloseButton => 'Close';

  @override
  String get cartFeeSelectionDialogTitle => 'Edit service package';

  @override
  String get cartFeeSelectionDialogCareFeeLabel => 'Care package:';

  @override
  String get cartFeeSelectionDialogInsuranceFeeLabel =>
      'Tree protection package:';

  @override
  String cartFeeSelectionDialogYears(Object count) {
    return '$count years';
  }

  @override
  String get cartFeeSelectionDialogCancelButton => 'Cancel';

  @override
  String get cartFeeSelectionDialogUpdateButton => 'Update';

  @override
  String get phoneLoginPageEnterPhoneNumber => 'Please enter your phone number';

  @override
  String get phoneLoginPageInvalidPhoneNumber => 'Invalid phone number';

  @override
  String get phoneLoginPageVerificationFailed => 'Verification failed';

  @override
  String get phoneLoginPageTooManyRequests =>
      'Too many requests. Please try again later';

  @override
  String get phoneLoginPageQuotaExceeded =>
      'SMS limit exceeded. Please try again later';

  @override
  String get phoneLoginPageNetworkError =>
      'Network connection error. Please check your internet';

  @override
  String phoneLoginPageVerificationFailedWithReason(Object reason) {
    return 'Verification failed: $reason';
  }

  @override
  String get phoneLoginPageOtpSentToYourPhone =>
      'The IWEFARM OTP code has been sent to your phone number';

  @override
  String phoneLoginPageAuthErrorWithReason(Object reason) {
    return 'Authentication error: $reason';
  }

  @override
  String get phoneLoginPageAppNotAuthorized =>
      'The app is not properly configured in the Firebase Console. Please contact support.';

  @override
  String get phoneLoginPagePhoneLoginNotConfigured =>
      'Phone number login is not configured. Please use email login instead.';

  @override
  String get phoneLoginPageNoticeTitle => 'Notice';

  @override
  String get phoneLoginPagePhoneLoginUpdatingNotice =>
      'The phone number login feature is being updated.\n\nPlease use email login to continue.';

  @override
  String get phoneLoginPageClose => 'Close';

  @override
  String get phoneLoginPageLoginWithEmail => 'Log in with Email';

  @override
  String get phoneLoginPageSendOtpError =>
      'Error sending IWEFARM OTP. Please try again.';

  @override
  String get phoneLoginPageLoginSuccess => 'Login successful!';

  @override
  String get phoneLoginPageLoginFailed => 'Login failed';

  @override
  String phoneLoginPageAuthenticationErrorWithReason(Object reason) {
    return 'Error during authentication: $reason';
  }

  @override
  String get phoneLoginPageEnterOtp => 'Enter IWEFARM OTP code';

  @override
  String phoneLoginPageOtpSentToPhone(Object phone) {
    return 'The IWEFARM OTP code has been sent to phone number $phone';
  }

  @override
  String get phoneLoginPageOtpLabel => 'OTP code';

  @override
  String get phoneLoginPageOtpHint => '6 digits';

  @override
  String get phoneLoginPageCancel => 'Cancel';

  @override
  String get phoneLoginPageResend => 'Resend';

  @override
  String get phoneLoginPageEnterSixDigitOtp =>
      'Please enter the 6-digit IWEFARM OTP code';

  @override
  String get phoneLoginPageInvalidVerificationSession =>
      'Invalid verification session';

  @override
  String get phoneLoginPageConfirm => 'Confirm';

  @override
  String get phoneLoginPageTitle => 'Log in with phone number';

  @override
  String get phoneLoginPageInfoText =>
      'We will send an OTP code to verify your phone number';

  @override
  String get phoneLoginPagePhoneLabel => 'Phone number';

  @override
  String get phoneLoginPageSendOtpButton => 'Send IWEFARM OTP code';

  @override
  String get phoneLoginPageNoteLabel => 'Note:';

  @override
  String get phoneLoginPageNoteInternational =>
      '• Enter the international phone number including the country code';

  @override
  String get phoneLoginPageNoteExample =>
      '• Example: 0912345678, +84912345678, +14155552671';

  @override
  String get loginPagePleaseFillAllFields => 'Please fill in all fields.';

  @override
  String get loginPageLoginSuccess => 'Login successful!';

  @override
  String get loginPageLoginFailedTryAgain => 'Login failed. Please try again.';

  @override
  String get loginPageErrorOccurredTryAgain =>
      'An error occurred. Please try again.';

  @override
  String get loginPageGoogleSignInFailed =>
      'Unable to sign in with Google. Please try again.';

  @override
  String get loginPageAppleSignInFailed =>
      'Unable to sign in with Apple. Please try again.';

  @override
  String get loginPageInvalidPhoneNumber => 'Invalid phone number';

  @override
  String get loginPageCannotSendOtp =>
      'Unable to send the IWEFARM OTP code. Please try again.';

  @override
  String get loginPageTooManyRequests =>
      'Too many requests. Please try again later';

  @override
  String get loginPageOtpSentToPhone =>
      'The IWEFARM OTP code has been sent to your phone number';

  @override
  String get loginPageErrorSendingOtp =>
      'Error sending the IWEFARM OTP. Please try again.';

  @override
  String get loginPagePleaseSendOtpFirst => 'Please send the OTP code first';

  @override
  String get loginPagePleaseEnter6DigitOtp =>
      'Please enter the 6-digit IWEFARM OTP code';

  @override
  String get loginPageLoginFailed => 'Login failed';

  @override
  String get loginPageOtpInvalidOrExpired =>
      'The IWEFARM OTP code is invalid or has expired';

  @override
  String get loginPagePhoneTab => 'Phone number';

  @override
  String get loginPageInvalidEmailFormat => 'Email format is invalid';

  @override
  String get loginPagePasswordLabel => 'Password';

  @override
  String get loginPageForgotPassword => 'Forgot password?';

  @override
  String get loginPageLoginButton => 'Log in';

  @override
  String get loginPagePasswordRequired => 'Please enter your password';

  @override
  String get loginPageLoginWithPassword => 'Password';

  @override
  String get loginPageLoginWithOtp => 'OTP';

  @override
  String get setPasswordPromptTitle => 'Set a login password';

  @override
  String get setPasswordPromptDesc =>
      'Set a password so next time you can log in with your phone number and password, no OTP needed.';

  @override
  String get setPasswordPromptSubmit => 'Set password';

  @override
  String get setPasswordPromptLater => 'Later';

  @override
  String get loginPagePhoneNumberLabel => 'Phone number';

  @override
  String get loginPageOtpLabel => 'OTP code';

  @override
  String get loginPageSendOtpButton => 'Send IWEFARM OTP code';

  @override
  String get loginPageResendOtp => 'Resend OTP code';

  @override
  String get loginPageOr => 'Or';

  @override
  String get loginPageContinueWithGoogle => 'Continue with Google';

  @override
  String get loginPageContinueWithApple => 'Continue with Apple';

  @override
  String get loginPageNoAccountYet => 'Don\'t have an account? ';

  @override
  String get loginPageRegister => 'Sign up';

  @override
  String get loginPageWelcomeBack => 'Hello, welcome back!';

  @override
  String get loginPageSignInToContinue => 'Sign in to continue';

  @override
  String get inviteFriendsPageTitle => 'Invite Friends';

  @override
  String get inviteFriendsPageNoReferralCodeToShare =>
      'No referral code found to share';

  @override
  String inviteFriendsPageShareDownloadWithCode(Object code) {
    return '📱 Download the app and use invite code: $code';
  }

  @override
  String inviteFriendsPageShareDownloadLink(Object url) {
    return '🔗 Download link: $url';
  }

  @override
  String inviteFriendsPageShareSubject(Object appName) {
    return 'Invitation to join $appName';
  }

  @override
  String get inviteFriendsPageLoadError => 'Unable to load referral code';

  @override
  String get inviteFriendsPagePleaseTryAgainLater => 'Please try again later.';

  @override
  String get inviteFriendsPageRetry => 'Retry';

  @override
  String get inviteFriendsPageShareTitleDefault =>
      'Invite friends and experience together';

  @override
  String get inviteFriendsPageShareDescriptionDefault =>
      'Referral reward details: the invited person receives a purchase discount.';

  @override
  String get inviteFriendsPageInviteCodeLabel => 'Invite Code';

  @override
  String get inviteFriendsPageNoReferralCode => 'No referral code yet';

  @override
  String get inviteFriendsPageCopiedInviteCode => 'Invite code copied';

  @override
  String get inviteFriendsPageInviteLinkLabel => 'Invite Link';

  @override
  String get inviteFriendsPageCopiedInviteLink => 'Invite link copied';

  @override
  String get inviteFriendsPageQrSaved => 'QR code saved';

  @override
  String get inviteFriendsPageQrSaveFailed =>
      'Could not save the QR code. Please try again.';

  @override
  String get inviteFriendsPageSaveQr => 'Save QR Code';

  @override
  String get productPageTitle => 'All Plants';

  @override
  String get productPageLoadError =>
      'Unable to load products. Please try again.';

  @override
  String productPageAgeTitle(Object age) {
    return '$age-year-old plants';
  }

  @override
  String get productPagePullToLoad => 'Pull up to load more';

  @override
  String get productPageLoadFailedRetry => 'Load failed! Tap to retry';

  @override
  String get productPageReleaseToLoad => 'Release to load more';

  @override
  String get productPageNoMoreData => 'No more data';

  @override
  String get productPageEmpty => 'No products available';

  @override
  String productPageAgeYears(Object age) {
    return '$age years old';
  }

  @override
  String get featuredGinsengProductsSectionLoadError =>
      'Unable to load featured products. Please try again.';

  @override
  String get featuredGinsengProductsSectionTitle => 'Featured products';

  @override
  String get featuredGinsengProductsSectionEmpty => 'No products available';

  @override
  String featuredGinsengProductsSectionSoldCount(Object count) {
    return 'Sold: $count';
  }

  @override
  String get conversationsPageTitle => 'Messages';

  @override
  String get conversationsPageRetry => 'Retry';

  @override
  String get conversationsPageQuickContacts => 'Quick contacts';

  @override
  String conversationsPageLoadError(Object error) {
    return 'An error occurred while loading the conversation list: $error';
  }

  @override
  String get productDetailPageQrTitle => 'Product QR code';

  @override
  String get productDetailPageQrScanHint =>
      'Scan the code to view product details on the web';

  @override
  String get productDetailPageSaving => 'Saving...';

  @override
  String get productDetailPageDownload => 'Download';

  @override
  String get productDetailPageShare => 'Share';

  @override
  String get productDetailPageQrNotReady => 'QR code not ready';

  @override
  String get productDetailPageQrGenerationFailed =>
      'Unable to generate an identifying QR code for this product. Pull down to try reloading.';

  @override
  String get productDetailPageQrLoadFailed => 'Unable to load QR code';

  @override
  String productDetailPageQrSaved(Object fileName) {
    return 'QR code saved to: $fileName';
  }

  @override
  String productDetailPageQrSaveError(Object error) {
    return 'Error saving QR code: $error';
  }

  @override
  String get productDetailPageQrShareFailed => 'Unable to share QR code';

  @override
  String productDetailPageQrShareText(Object name) {
    return 'Product QR code: $name';
  }

  @override
  String productDetailPageQrShareError(Object error) {
    return 'Error sharing QR code: $error';
  }

  @override
  String get productDetailPageCareHistoryTitle => 'Care history';

  @override
  String get productDetailPageEnterQuantityTitle => 'Enter quantity';

  @override
  String get productDetailPageEnterQuantityHint => 'Enter quantity';

  @override
  String productDetailPageRemainingStock(Object count) {
    return '$count left';
  }

  @override
  String get productDetailPageCancel => 'Cancel';

  @override
  String get productDetailPageConfirm => 'Confirm';

  @override
  String get productDetailPageDescriptionTitle => 'Product description';

  @override
  String get productDetailPageTreeAge => 'Tree age';

  @override
  String productDetailPageAgeYears(Object count) {
    return '$count years';
  }

  @override
  String get productDetailPageRemainingTrees => 'Trees remaining';

  @override
  String get productDetailPageGarden => 'Garden';

  @override
  String get productDetailPageBed => 'Bed';

  @override
  String get productDetailPageCell => 'Cell';

  @override
  String get productDetailPageStatus => 'Status';

  @override
  String get productDetailPagePlantingDate => 'Planting date';

  @override
  String get productDetailPageLoginRequiredTitle => 'Login required';

  @override
  String get productDetailPageLoginRequiredMessage =>
      'You need to log in to purchase products.';

  @override
  String get productDetailPageCancel2 => 'Cancel';

  @override
  String get productDetailPageLogin => 'Log in';

  @override
  String get productDetailPageSelectCarePackage =>
      'Please select a care package before continuing';

  @override
  String get productDetailPageSelectInsurancePackage =>
      'Please select a tree protection package before continuing';

  @override
  String get productDetailPageBuyNow => 'Buy now';

  @override
  String get productDetailPageOutOfStock => 'Out of stock';

  @override
  String get productDetailPageNoDescription => 'No description';

  @override
  String get productDetailPageCollapse => 'Collapse';

  @override
  String get productDetailPageShowMore => 'Show more';

  @override
  String get ordersScreenTitle => 'My Orders';

  @override
  String ordersScreenLoadError(Object error) {
    return 'Error loading orders: $error';
  }

  @override
  String get ordersScreenEmpty => 'No orders yet';

  @override
  String get ordersScreenTypePlant => 'Plants';

  @override
  String get ordersScreenTypeProcessed => 'Processed products';

  @override
  String ordersScreenViewMoreItems(Object count) {
    return 'View $count more products';
  }

  @override
  String ordersScreenItemCount(Object count) {
    return '$count products';
  }

  @override
  String get ordersScreenTotalLabel => 'Total: ';

  @override
  String get ordersScreenProductFallback => 'Product';

  @override
  String ordersScreenDetailLoadError(Object error) {
    return 'Could not load the latest details: $error';
  }

  @override
  String get ordersScreenDetailTitle => 'Order details';

  @override
  String get ordersScreenGrandTotal => 'Grand total:';

  @override
  String get ordersScreenPayNowBankTransfer => 'Pay now (bank transfer)';

  @override
  String get ordersScreenBankTransferTitle => 'Bank transfer payment';

  @override
  String get ordersScreenPaymentCreateFailed => 'Could not create the payment.';

  @override
  String ordersScreenPaymentError(Object error) {
    return 'Payment error: $error';
  }

  @override
  String get ordersScreenStatusPaid => 'Paid';

  @override
  String get ordersScreenStatusPending => 'Awaiting payment';

  @override
  String get ordersScreenStatusCancelled => 'Cancelled';

  @override
  String get ordersScreenStatusProcessing => 'Processing';

  @override
  String get ordersScreenDeliveryPreparing => 'Preparing';

  @override
  String get ordersScreenDeliveryShipping => 'Shipping';

  @override
  String get ordersScreenDeliveryDelivered => 'Delivered';

  @override
  String get ordersScreenDeliveryCancelled => 'Delivery cancelled';

  @override
  String get ordersScreenDeliveryNotUpdated => 'Not updated';

  @override
  String get ordersScreenDeliveryLabel => 'Delivery';

  @override
  String get orderTermsConfirmationCannotOpenContract =>
      'Unable to open the contract content';

  @override
  String get orderTermsConfirmationAgreement =>
      'I have read and agree to the terms of use and the contract for purchasing, consigning, and caring for Ngoc Linh Ginseng plants.';

  @override
  String get orderTermsConfirmationTermsOfUseTitle => 'Terms of use';

  @override
  String get orderTermsConfirmationTermsOfUseBody =>
      'Customers should check their order information, delivery address, and service fees, and are responsible for the information provided when placing an order.';

  @override
  String get orderTermsConfirmationOpenTermsOfUse => 'Open terms of use';

  @override
  String get orderTermsConfirmationContractTitle => 'Plant purchase contract';

  @override
  String get orderTermsConfirmationContractBody =>
      'The contract for purchasing, consigning, and caring for Ngoc Linh Ginseng plants applies to plant orders and accompanying services.';

  @override
  String get orderTermsConfirmationOpenContract =>
      'Open plant purchase contract';

  @override
  String get orderSuccessPageTitle => 'Order details';

  @override
  String get orderSuccessPagePinTitle => 'Confirm payment';

  @override
  String orderSuccessPagePinMessage(Object count) {
    return 'Enter your PIN to confirm payment with points ($count attempts left)';
  }

  @override
  String get orderSuccessPagePinConfirm => 'Confirm';

  @override
  String get orderSuccessPagePinLockedOut =>
      'You have entered the wrong PIN 5 times. Please try again in 30 minutes.';

  @override
  String orderSuccessPagePinIncorrect(Object count) {
    return 'Incorrect PIN. $count attempts left.';
  }

  @override
  String get orderSuccessPageThankYouCheck =>
      'Thank you — we will verify the transaction and update the status.';

  @override
  String get orderSuccessPagePaymentSuccess => 'Payment successful';

  @override
  String get orderSuccessPagePaymentFailed => 'Payment failed';

  @override
  String orderSuccessPagePaymentFailedDetail(Object error) {
    return 'Payment failed: $error';
  }

  @override
  String get orderSuccessPageCancelSuccess => 'Order cancelled successfully';

  @override
  String get orderSuccessPageCancelFailed => 'Failed to cancel order';

  @override
  String orderSuccessPageCancelFailedDetail(Object error) {
    return 'Failed to cancel order: $error';
  }

  @override
  String get orderSuccessPageCancelTitle => 'Cancel order';

  @override
  String get orderSuccessPageCancelConfirm =>
      'Are you sure you want to cancel this order?';

  @override
  String get orderSuccessPageNo => 'No';

  @override
  String get orderSuccessPageTransferRecorded =>
      'Transfer recorded. The order will be updated after admin confirmation.';

  @override
  String get orderSuccessPageError => 'An error occurred';

  @override
  String get orderSuccessPageRetry => 'Retry';

  @override
  String get orderSuccessPageNotFound => 'Order not found';

  @override
  String get orderSuccessPageOrderPlaced => 'Order placed successfully!';

  @override
  String get orderSuccessPageOrderCancelledHeader => 'Order cancelled';

  @override
  String orderSuccessPageOrderCode(Object id) {
    return 'Order code: #$id';
  }

  @override
  String get orderSuccessPageOrderInfo => 'Order information';

  @override
  String get orderSuccessPageCustomer => 'Customer:';

  @override
  String get orderSuccessPagePhone => 'Phone number:';

  @override
  String get orderSuccessPageEmail => 'Email:';

  @override
  String get orderSuccessPageShippingAddress => 'Shipping address:';

  @override
  String get orderSuccessPageDeliveryStatus => 'Delivery status:';

  @override
  String get orderSuccessPageShippingFee => 'Shipping fee:';

  @override
  String get orderSuccessPageNote => 'Note:';

  @override
  String get orderSuccessPageOrderDate => 'Order date:';

  @override
  String get orderSuccessPageUnknown => 'Unknown';

  @override
  String get orderSuccessPageProductsOrdered => 'Products ordered';

  @override
  String get orderSuccessPageSubtotal => 'Subtotal:';

  @override
  String orderSuccessPageVatProduct(Object percent) {
    return 'Product VAT ($percent%):';
  }

  @override
  String orderSuccessPageVatPlant(Object percent) {
    return 'Plant VAT ($percent%):';
  }

  @override
  String get orderSuccessPageCampaignDiscount => 'Free plant discount:';

  @override
  String get orderSuccessPageTotal => 'Total:';

  @override
  String get orderSuccessPageOrderCancelled => 'This order has been cancelled';

  @override
  String get orderSuccessPageOrderPaid =>
      '✅ This order has been paid successfully';

  @override
  String get orderSuccessPagePendingAdminConfirm =>
      '⏳ Waiting for payment confirmation from admin';

  @override
  String get orderSuccessPagePay => 'Pay';

  @override
  String get orderSuccessPagePayTodayWarning =>
      'Please pay within the day. The order will be auto-cancelled after the day ends.';

  @override
  String get orderSuccessPageNoPermission =>
      'You do not have permission to view this order.';

  @override
  String qrPaymentDialogCopied(Object label) {
    return 'Copied $label';
  }

  @override
  String get qrPaymentDialogRedirectNotice =>
      'You will be redirected to a secure payment gateway to complete the transaction.';

  @override
  String get qrPaymentDialogCannotOpenLink =>
      'Unable to open the payment link.';

  @override
  String get qrPaymentDialogPayOnline => 'Pay online';

  @override
  String get qrPaymentDialogTestPaymentSuccess => '✅ Test payment successful!';

  @override
  String get qrPaymentDialogError => 'Error';

  @override
  String get qrPaymentDialogTestPayment => 'Test payment';

  @override
  String get qrPaymentDialogBank => 'Bank';

  @override
  String get qrPaymentDialogAccountNumber => 'Account number';

  @override
  String get qrPaymentDialogAccountNumberLabel => 'account number';

  @override
  String get qrPaymentDialogAccountHolder => 'Account holder';

  @override
  String get qrPaymentDialogAmount => 'Amount';

  @override
  String get qrPaymentDialogAmountLabel => 'amount';

  @override
  String get qrPaymentDialogContent => 'Content';

  @override
  String get qrPaymentDialogTransferContentLabel => 'transfer content';

  @override
  String get qrPaymentDialogClose => 'Close';

  @override
  String get qrPaymentDialogTransferred => 'I have transferred';

  @override
  String plantTransferHistoryScreenLoadError(Object error) {
    return 'Failed to load history: $error';
  }

  @override
  String get plantTransferHistoryScreenTitle => 'Plant Transfer History';

  @override
  String get plantTransferHistoryScreenEmpty => 'No transfer history yet';

  @override
  String get plantTransferHistoryScreenPullToLoadMore => 'Pull up to load more';

  @override
  String get plantTransferHistoryScreenLoadFailed =>
      'Load failed! Tap to retry';

  @override
  String get plantTransferHistoryScreenReleaseToLoadMore =>
      'Release to load more';

  @override
  String get plantTransferHistoryScreenNoMoreData => 'No more data';

  @override
  String plantPreOrderPageInsufficientPointsSwitched(Object method) {
    return 'Your point balance is insufficient for this order, switched to $method.';
  }

  @override
  String plantPreOrderPageLoadPaymentMethodsError(Object error) {
    return 'Error loading payment methods: $error';
  }

  @override
  String get plantPreOrderPageMustAgreeContract =>
      'Please read and agree to the contract before placing your order';

  @override
  String get plantPreOrderPageSelectPaymentMethod =>
      'Please select a payment method';

  @override
  String get plantPreOrderPageInsufficientPointsChooseOther =>
      'Insufficient point balance, please choose another payment method.';

  @override
  String get plantPreOrderPagePinDialogTitle => 'Confirm payment';

  @override
  String get plantPreOrderPagePinDialogMessage =>
      'Enter your PIN to confirm payment with points';

  @override
  String get plantPreOrderPageConfirm => 'Confirm';

  @override
  String get plantPreOrderPageIncorrectPin =>
      'Incorrect PIN. Please try again.';

  @override
  String get plantPreOrderPagePinVerifyFailed =>
      'Unable to verify PIN. Please try again.';

  @override
  String get plantPreOrderPagePaymentFailed => 'Payment failed';

  @override
  String plantPreOrderPageOrderError(Object error) {
    return 'Error placing order: $error';
  }

  @override
  String get plantPreOrderPageTitleReceiveTree => 'Confirm tree pickup';

  @override
  String get plantPreOrderPageTitlePurchase => 'Confirm purchase';

  @override
  String get plantPreOrderPageProductInfo => 'Product information';

  @override
  String plantPreOrderPageQuantity(Object count) {
    return 'Quantity: $count';
  }

  @override
  String get plantPreOrderPageGiftedTreePrice => 'Gifted tree price';

  @override
  String plantPreOrderPageVatPlant(Object percent) {
    return 'Tree VAT ($percent%):';
  }

  @override
  String get plantPreOrderPageGinsengDiscount =>
      '1-year ginseng tree discount:';

  @override
  String get plantPreOrderPageSelectAllPackagesForOffer =>
      'Please select both the care and tree protection packages to apply the offer.';

  @override
  String get plantPreOrderPageTotal => 'Total:';

  @override
  String get plantPreOrderPageSelectedFeePackages => 'Selected fee packages';

  @override
  String get plantPreOrderPageChange => 'Change';

  @override
  String get plantPreOrderPageCarePackage => 'Care package';

  @override
  String get plantPreOrderPageProtectionPackage => 'Tree protection package';

  @override
  String get plantPreOrderPageNoFeePackageSelected => 'No fee package selected';

  @override
  String get plantPreOrderPagePaymentMethod => 'Payment method';

  @override
  String get plantPreOrderPageNoPaymentMethod => 'No payment method available';

  @override
  String get plantPreOrderPageSelectPaymentMethodHint =>
      'Select a payment method';

  @override
  String get plantPreOrderPageNotEnoughPoints => 'Not enough points';

  @override
  String get plantPreOrderPageInsufficientPointsForOrder =>
      'Insufficient point balance to pay for this order.';

  @override
  String get plantPreOrderPagePointBalanceInsufficientWarning =>
      'Your current point balance is insufficient for this order. Please choose another payment method.';

  @override
  String get plantPreOrderPagePayWithinDay =>
      'Please pay within the day. The order will be automatically cancelled after the day ends.';

  @override
  String get plantPreOrderPageCurrentWalletBalance => 'Current wallet balance';

  @override
  String get plantPreOrderPageLoading => 'Loading...';

  @override
  String get plantPreOrderPageBalanceInsufficientForOrder =>
      'Insufficient balance to pay for this order.';

  @override
  String get plantPreOrderPageReceiveTreeButton => 'Receive tree';

  @override
  String get plantPreOrderPagePayButton => 'Pay';

  @override
  String get plantPreOrderPagePickupNote =>
      'This is an order to buy trees planted at the garden. You will receive the trees directly at the garden after successful payment.';

  @override
  String get plantPreOrderPageSelectFeePackageTitle => 'Select fee package';

  @override
  String get plantPreOrderPageCancel => 'Cancel';

  @override
  String get pinPageAppBarTitle => 'PIN setup';

  @override
  String get pinPageCreateTitle => 'Create new PIN';

  @override
  String pinPageEnterPinDigits(Object count) {
    return 'Enter PIN ($count digits)';
  }

  @override
  String get pinPageContinueButton => 'Continue';

  @override
  String get pinPageConfirmTitle => 'Confirm PIN';

  @override
  String get pinPageReenterPin => 'Re-enter PIN';

  @override
  String get pinPageCreatePinButton => 'Create PIN';

  @override
  String get pinPageConfirmMismatch => 'Confirmation PIN does not match';

  @override
  String get pinPageCreateSuccess => 'PIN created successfully!';

  @override
  String pinPageErrorPrefix(Object error) {
    return 'Error: $error';
  }

  @override
  String get pinPageLoadError => 'Unable to load PIN information';

  @override
  String get pinPageRetryButton => 'Retry';

  @override
  String get pinPageChangeTitle => 'Change PIN';

  @override
  String pinPageEnterCurrentPinRemaining(Object count) {
    return 'Enter current PIN ($count attempts left)';
  }

  @override
  String get pinPageTooManyAttempts =>
      'You have entered the wrong PIN 5 times. Please try again later.';

  @override
  String pinPageCurrentPinIncorrectRemaining(Object count) {
    return 'Current PIN is incorrect. $count attempts left.';
  }

  @override
  String pinPagePinIncorrectRemaining(Object count) {
    return 'Incorrect PIN. $count attempts left.';
  }

  @override
  String get pinPageNewPinTitle => 'New PIN';

  @override
  String pinPageEnterNewPinDigits(Object count) {
    return 'Enter new PIN ($count digits)';
  }

  @override
  String get pinPageConfirmNewPinTitle => 'Confirm new PIN';

  @override
  String get pinPageReenterNewPin => 'Re-enter new PIN';

  @override
  String get pinPageConfirmButton => 'Confirm';

  @override
  String get pinPageNewPinMismatch => 'New PIN and confirmation do not match';

  @override
  String get pinPageChangeSuccess => 'PIN changed successfully!';

  @override
  String get pinPageRemoveTitle => 'Remove PIN';

  @override
  String get pinPageRemoveConfirmContent =>
      'Are you sure you want to remove your PIN? This will lower your account security.';

  @override
  String get pinPageCancelButton => 'Cancel';

  @override
  String get pinPageRemoveConfirmTitle => 'Confirm PIN removal';

  @override
  String pinPageEnterCurrentPinToRemoveRemaining(Object count) {
    return 'Enter current PIN to confirm ($count attempts left)';
  }

  @override
  String get pinPageRemoveSuccess => 'PIN removed successfully!';

  @override
  String get pinPageDisableTitle => 'Disable PIN';

  @override
  String pinPageEnterPinToDisableRemaining(Object count) {
    return 'Enter PIN to confirm disabling security ($count attempts left)';
  }

  @override
  String get pinPageDisableSuccess => 'PIN disabled!';

  @override
  String get pinPageDisableFailed => 'Unable to disable PIN. Please try again.';

  @override
  String get pinPageEnableSuccess => 'PIN enabled!';

  @override
  String get pinPageEnableFailed => 'Unable to enable PIN. Please try again.';

  @override
  String pinPageSetupDescription(Object count) {
    return 'A $count-digit PIN to protect your account';
  }

  @override
  String get pinPageHasPinTitle => 'You already have a PIN';

  @override
  String get pinPageHasPinDescription =>
      'Your PIN has been set up and is ready to use.';

  @override
  String get pinPageToggleLabel => 'Enable PIN';

  @override
  String get pinPageStatusOn => 'PIN is on';

  @override
  String get pinPageStatusOff => 'PIN is off';

  @override
  String get pinPageChangeButton => 'Change PIN';

  @override
  String get pinPageRemoveButton => 'Remove PIN';

  @override
  String get plantsScreenTitle => 'My Plants';

  @override
  String plantsScreenTitleWithAge(Object age) {
    return '$age-year-old plants';
  }

  @override
  String plantsScreenLoadError(Object error) {
    return 'Failed to load plant list: $error';
  }

  @override
  String get plantsScreenSelectAtLeastOne =>
      'Please select at least one plant to transfer';

  @override
  String plantsScreenTransferSuccessMessage(Object count) {
    return 'Successfully transferred $count plants!';
  }

  @override
  String get plantsScreenTransferSuccessTitle => 'Transfer successful';

  @override
  String plantsScreenTransferSuccessDetail(Object count) {
    return 'Transferred $count plants to the recipient.';
  }

  @override
  String get plantsScreenDoneButton => 'Done';

  @override
  String plantsScreenTransferError(Object error) {
    return 'Failed to transfer plants: $error';
  }

  @override
  String get plantsScreenTransactionHistoryTooltip => 'Transaction history';

  @override
  String get plantsScreenDeselectAll => 'Deselect';

  @override
  String get plantsScreenSelectAll => 'Select all';

  @override
  String get plantsScreenEmptyState => 'No plants yet';

  @override
  String plantsScreenSelectedCount(Object count) {
    return '$count plants selected';
  }

  @override
  String get plantsScreenTransferButton => 'Transfer plants';

  @override
  String get readOnlyFieldsPersonalInfoTitle => 'Personal Information';

  @override
  String get readOnlyFieldsEmailLabel => 'Email';

  @override
  String get readOnlyFieldsPhoneLabel => 'Phone Number';

  @override
  String get readOnlyFieldsGenderLabel => 'Gender';

  @override
  String get readOnlyFieldsDateOfBirthLabel => 'Date of Birth';

  @override
  String get readOnlyFieldsBioLabel => 'Bio';

  @override
  String get readOnlyFieldsAddressTitle => 'Address';

  @override
  String get readOnlyFieldsNoAddress => 'No addresses yet';

  @override
  String get readOnlyFieldsAddAddress => 'Add Address';

  @override
  String get readOnlyFieldsAccountInfoTitle => 'Account Information';

  @override
  String get readOnlyFieldsReferralCodeLabel => 'Referral Code';

  @override
  String get readOnlyFieldsRoleLabel => 'Role';

  @override
  String get readOnlyFieldsCreatedAtLabel => 'Created Date';

  @override
  String get editableFieldsFullName => 'Full name';

  @override
  String get editableFieldsNameRequired => 'Please enter your full name';

  @override
  String get editableFieldsPhone => 'Phone number';

  @override
  String get editableFieldsBio => 'Bio';

  @override
  String get editableFieldsGender => 'Gender';

  @override
  String get editableFieldsGenderMale => 'Male';

  @override
  String get editableFieldsGenderFemale => 'Female';

  @override
  String get editableFieldsGenderOther => 'Other';

  @override
  String get editableFieldsBirthday => 'Date of birth';

  @override
  String get editableFieldsSelectBirthday => 'Select date of birth';

  @override
  String get editableFieldsAddress => 'Address';

  @override
  String get editableFieldsManage => 'Manage';

  @override
  String get editableFieldsNoAddress => 'No address yet';

  @override
  String editableFieldsMoreAddresses(Object count) {
    return '(+$count other addresses)';
  }

  @override
  String get bankingPageTitle => 'Bank Management';

  @override
  String get bankingPageDeleteConfirmTitle => 'Confirm deletion';

  @override
  String bankingPageDeleteConfirmMessage(Object name) {
    return 'Are you sure you want to delete the account $name?';
  }

  @override
  String get bankingPageCancel => 'Cancel';

  @override
  String get bankingPageDelete => 'Delete';

  @override
  String get bankingPageDeleteSuccess => 'Bank account deleted successfully';

  @override
  String get bankingPageDeleteFailed =>
      'Could not delete the bank account. Please try again.';

  @override
  String get bankingPageLoadError => 'Could not load the bank list';

  @override
  String get bankingPageRetry => 'Retry';

  @override
  String get bankingPageEmptyTitle => 'No bank accounts yet';

  @override
  String get bankingPageEmptySubtitle => 'Add a bank account for easy payments';

  @override
  String get bankingPageAddAccount => 'Add account';

  @override
  String get downlineUsersPageTitle => 'Invited Users';

  @override
  String get downlineUsersPageListModeTooltip => 'List view';

  @override
  String get downlineUsersPageTreeModeTooltip => 'Tree view';

  @override
  String downlineUsersPageLoadError(Object error) {
    return 'Unable to load data: $error';
  }

  @override
  String get downlineUsersPageGenericError => 'An error occurred';

  @override
  String get downlineUsersPageRetryButton => 'Retry';

  @override
  String get downlineUsersPageEmptyTitle => 'No users yet';

  @override
  String get downlineUsersPageEmptySubtitle =>
      'You haven\'t invited anyone to join yet';

  @override
  String get downlineUsersPageStatisticsTitle => 'Statistics';

  @override
  String get downlineUsersPageStatTotal => 'Total';

  @override
  String get downlineUsersPageStatLevels => 'Levels';

  @override
  String get downlineUsersPageLevelDistribution => 'Distribution by level:';

  @override
  String downlineUsersPageLevelRowLabel(Object level) {
    return 'Level $level:';
  }

  @override
  String downlineUsersPagePeopleCount(Object count) {
    return '$count people';
  }

  @override
  String get downlineUsersPageTreeViewTitle => 'Tree view';

  @override
  String downlineUsersPageLevelBadge(Object level) {
    return 'Level $level';
  }

  @override
  String downlineUsersPageLevelWithCount(Object level, Object count) {
    return 'Level $level ($count)';
  }

  @override
  String downlineUsersPageJoinedAt(Object date) {
    return 'Joined: $date';
  }

  @override
  String get paymentUploadSuccessPageTitle => 'Complete';

  @override
  String get paymentUploadSuccessPageUploadedMessage =>
      'Transfer image uploaded';

  @override
  String get paymentUploadSuccessPageWaitSellerMessage =>
      'Wait for the seller to confirm the transaction.';

  @override
  String get paymentUploadSuccessPageBackButton => 'Go back';

  @override
  String get profilePageLoginToViewProfile => 'Log in to view your profile';

  @override
  String get profilePageLoginRequiredDescription =>
      'You need to log in to access your personal information and other features';

  @override
  String get profilePageLoginNow => 'Log in now';

  @override
  String get profilePageSectionAssets => 'Assets';

  @override
  String get profilePagePointsWallet => 'Points Wallet';

  @override
  String get profilePagePointsWalletSubtitle =>
      'Your wallet balance and transactions';

  @override
  String get profilePagePlants => 'Plants';

  @override
  String get profilePagePlantsSubtitle => 'List of your plants';

  @override
  String get profilePageSectionAccount => 'Account';

  @override
  String get profilePagePersonalInfo => 'Personal Information';

  @override
  String get profilePagePersonalInfoSubtitle =>
      'View and update your personal information';

  @override
  String get profilePageChangePassword => 'Change Password';

  @override
  String get profilePageChangePasswordSubtitle =>
      'Change your account password';

  @override
  String get profilePageBankAccount => 'Bank Account';

  @override
  String get profilePageBankAccountSubtitle => 'Manage your bank accounts';

  @override
  String get profilePageIdDocuments => 'ID Documents';

  @override
  String get profilePageIdDocumentsSubtitle => 'Manage your ID documents';

  @override
  String get profilePageOrders => 'Orders';

  @override
  String get profilePageOrdersSubtitle => 'Manage your orders';

  @override
  String get profilePageSectionCommunity => 'Community';

  @override
  String get profilePageConsignment => 'Plant Trading';

  @override
  String get profilePageConsignmentSubtitle =>
      'Buy and sell ginseng plants directly';

  @override
  String get profilePageInvitedFriends => 'Invited Friends';

  @override
  String get profilePageInvitedFriendsSubtitle =>
      'View the users you invited and the users they invited';

  @override
  String get profilePageSectionSecurity => 'Security';

  @override
  String get profilePageSetupPin => 'Set up PIN';

  @override
  String get profilePageSetupPinSubtitle => 'Set up a PIN for your account';

  @override
  String get profilePageSectionPolicySupport => 'Policies and Support';

  @override
  String get profilePageTermsOfUse => 'Terms of Use';

  @override
  String get profilePageTermsOfUseSubtitle => 'Terms of service usage';

  @override
  String get profilePagePrivacyPolicy => 'Privacy Policy';

  @override
  String get profilePagePrivacyPolicySubtitle => 'Information privacy policy';

  @override
  String get profilePageSectionDangerZone => 'Danger Zone';

  @override
  String get profilePageDeleteAccount => 'Delete Account';

  @override
  String get profilePageDeleteAccountSubtitle =>
      'Permanently delete your account';

  @override
  String get profilePageDeleteAccountConfirmInstruction =>
      'To confirm, type \"đồng ý\" in the box below and tap Delete.';

  @override
  String get profilePageDeleteAccountConfirmHint => 'Type đồng ý to confirm';

  @override
  String get profilePageCancel => 'Cancel';

  @override
  String get profilePageDelete => 'Delete';

  @override
  String get profilePageDeleteAccountFailed =>
      'Failed to delete account. Please try again later.';

  @override
  String get profilePageLogout => 'Log Out';

  @override
  String get profilePageLogoutDialogTitle => 'Log out';

  @override
  String get profilePageLogoutConfirm => 'Are you sure you want to log out?';

  @override
  String profilePageLogoutFailed(Object error) {
    return 'Logout failed: $error';
  }

  @override
  String get buyOrdersTabEmpty => 'You don\'t have any buy orders yet';

  @override
  String get buyOrdersTabDetailTitle => 'Buy Order Details';

  @override
  String get buyOrdersTabPriceLabel => 'Price';

  @override
  String get buyOrdersTabQuantityLabel => 'Quantity';

  @override
  String get buyOrdersTabStatusLabel => 'Status';

  @override
  String get buyOrdersTabTransferDateLabel => 'Transfer Date';

  @override
  String get buyOrdersTabTransactionCodeLabel => 'Transaction Code';

  @override
  String get buyOrdersTabTransferImageLabel => 'Transfer Image:';

  @override
  String get buyOrdersTabUploadProofButton => 'Upload Transfer Image';

  @override
  String get buyOrdersTabComplaintButton => 'File a Complaint';

  @override
  String get buyOrdersTabAlreadyComplained =>
      'You have already filed a complaint';

  @override
  String get buyOrdersTabNoImageSelected => 'No image selected';

  @override
  String get buyOrdersTabUploadProofSuccess =>
      'Transfer image uploaded successfully!';

  @override
  String get buyOrdersTabUploadProofFailed =>
      'Upload failed. Please try again.';

  @override
  String get buyOrdersTabComplaintConfirmTitle => 'Confirm Complaint';

  @override
  String get buyOrdersTabComplaintConfirmMessage =>
      'The seller needs time to confirm the transaction. If a long time has passed and they still haven\'t confirmed the transfer, please tap Continue.';

  @override
  String get buyOrdersTabContinueButton => 'Continue';

  @override
  String get buyOrdersTabComplaintReasonTitle => 'Complaint about Transaction';

  @override
  String get buyOrdersTabComplaintReasonPrompt =>
      'Please enter the reason for your complaint:';

  @override
  String get buyOrdersTabComplaintReasonHint =>
      'Enter the reason for your complaint...';

  @override
  String get buyOrdersTabSubmitComplaintButton => 'Submit Complaint';

  @override
  String get buyOrdersTabCancelButton => 'Cancel';

  @override
  String get buyOrdersTabComplaintReasonRequired =>
      'Please enter the reason for your complaint';

  @override
  String get buyOrdersTabComplaintSubmitSuccess =>
      'Complaint submitted successfully!';

  @override
  String get buyOrdersTabComplaintSubmitFailed =>
      'Failed to submit complaint. Please try again.';

  @override
  String get createSellOrderPageTitle => 'Create sell order';

  @override
  String get createSellOrderPageBirthDate => 'Birth date';

  @override
  String get createSellOrderPageDays => 'days old';

  @override
  String get createSellOrderPageCareExpiry => 'Care package expiry';

  @override
  String get createSellOrderPageProtectExpiry => 'Protection package expiry';

  @override
  String get createSellOrderPageListedToday =>
      'Today\'s listed price (plant + care fees)';

  @override
  String get createSellOrderPageResaleStandard => 'Standard resale price';

  @override
  String createSellOrderPageResaleBreakdown(Object age, Object fee) {
    return '= tree price by age $age đ + remaining care & protection fee $fee đ';
  }

  @override
  String createSellOrderPageResaleBandHint(Object min, Object max) {
    return 'Allowed price: $min – $max đ (±10% around standard)';
  }

  @override
  String get createSellOrderPagePctListed => 'Listed price';

  @override
  String createSellOrderPageCellLabel(Object number) {
    return 'Cell $number';
  }

  @override
  String get createSellOrderPageNoLocation => 'No location assigned';

  @override
  String get createSellOrderPageServiceCare => 'Care';

  @override
  String get createSellOrderPageServiceInsurance => 'Protection';

  @override
  String createSellOrderPageServiceCancelled(Object service) {
    return '$service: Cancelled';
  }

  @override
  String createSellOrderPageServiceExpired(Object service) {
    return '$service: Expired';
  }

  @override
  String createSellOrderPageServiceDaysLeft(Object service, Object days) {
    return '$service: $days days left';
  }

  @override
  String get createSellOrderPageSelectPlantError => 'Please select a plant';

  @override
  String get createSellOrderPageSelectPaymentError =>
      'Please select at least 1 payment method';

  @override
  String createSellOrderPageCreateSuccess(Object id) {
    return 'Sell order created successfully (id: $id)';
  }

  @override
  String get createSellOrderPageCreateFailed => 'Failed to create sell order';

  @override
  String get createSellOrderPageSelectPlantHint => 'Select your plant';

  @override
  String get createSellOrderPageNoName => 'No name';

  @override
  String createSellOrderPagePlantAge(Object age) {
    return '$age years old';
  }

  @override
  String get createSellOrderPagePriceLabel => 'Selling price';

  @override
  String get createSellOrderPagePriceRequired => 'Enter price';

  @override
  String get createSellOrderPageTradingTimeLabel => 'Trading time (minutes)';

  @override
  String get createSellOrderPagePaymentMethodTitle =>
      'Choose the payment method you want to trade with';

  @override
  String get createSellOrderPagePointMethod => 'Points';

  @override
  String get createSellOrderPageBankingMethod => 'Bank transfer';

  @override
  String get createSellOrderPageNoBankWarning =>
      'You have not added your bank account information yet.';

  @override
  String get createSellOrderPageSelectBankLabel => 'Select bank';

  @override
  String get createSellOrderPageSubmitButton => 'Create sell order';

  @override
  String get processedProductPageLoadError =>
      'Unable to load products. Please try again.';

  @override
  String processedProductPageGenericError(Object error) {
    return 'An error occurred: $error';
  }

  @override
  String get processedProductPageLoginRequiredTitle => 'Login required';

  @override
  String get processedProductPageLoginRequiredContent =>
      'You need to log in to purchase products.';

  @override
  String get processedProductPageCancel => 'Cancel';

  @override
  String get processedProductPageLogin => 'Log in';

  @override
  String get processedProductPageCartFetchError =>
      'Unable to fetch cart information';

  @override
  String get processedProductPageTitle => 'All products';

  @override
  String get processedProductPageSearchHint => 'Search products...';

  @override
  String get processedProductPagePullToLoad => 'Pull up to load more';

  @override
  String get processedProductPageLoadFailed => 'Load failed! Tap to retry';

  @override
  String get processedProductPageReleaseToLoad => 'Release to load more';

  @override
  String get processedProductPageNoMoreData => 'No more data';

  @override
  String get processedProductPageEmpty => 'No products';

  @override
  String processedProductPageSoldCount(Object count) {
    return 'Sold $count';
  }

  @override
  String get processedProductPageBuyNow => 'Buy now';

  @override
  String get processedProductPageFeatured => 'Featured';

  @override
  String get navHome => 'Home';

  @override
  String get navGrowGinseng => 'Grow Ginseng';

  @override
  String get navStore => 'Store';

  @override
  String get navPromotion => 'Promotions';

  @override
  String get navAccount => 'Account';

  @override
  String get selectPlantPageTitle => 'Select my plant';

  @override
  String get selectPlantPageSearchHint => 'Search plants...';

  @override
  String get selectPlantPageNoPlants => 'You don\'t have any plants yet';

  @override
  String get selectPlantPageNoMatch => 'No matching plants found';

  @override
  String get transferScreenVerifyRecipientFirst =>
      'Please search and verify the recipient first';

  @override
  String get transferScreenInvalidAmount => 'Invalid amount';

  @override
  String get transferScreenConfirmTransfer => 'Confirm points transfer';

  @override
  String get transferScreenPinConfirmMessage =>
      'Enter your PIN to confirm the points transfer';

  @override
  String get transferScreenRecipientNotIdentified =>
      'Could not identify the recipient';

  @override
  String transferScreenTransferError(Object error) {
    return 'Transfer error: $error';
  }

  @override
  String get transferScreenRecipientHint =>
      'Enter recipient\'s email or phone number';

  @override
  String get transferScreenPointsUnit => 'points';

  @override
  String get transferScreenEnterAmount => 'Please enter an amount';

  @override
  String get transferScreenMessageLabel => 'Message (optional)';

  @override
  String get transferScreenMessageHint => 'Enter a message for the recipient';

  @override
  String addBankPageLoadBanksError(Object error) {
    return 'Failed to load bank list: $error';
  }

  @override
  String get addBankPageSelectBankRequired => 'Please select a bank';

  @override
  String get addBankPageAddSuccess => 'Bank account added successfully!';

  @override
  String get addBankPageAddError =>
      'Unable to add bank account. Please try again.';

  @override
  String get addBankPageTitle => 'Add bank account';

  @override
  String get addBankPageSubtitle =>
      'Please enter your bank account information accurately';

  @override
  String get addBankPageBankNameLabel => 'Bank name';

  @override
  String get addBankPageLoadingBanks => 'Loading bank list...';

  @override
  String get addBankPageAccountNameLabel => 'Account holder name';

  @override
  String get addBankPageAccountNameHint => 'Enter account holder name';

  @override
  String get addBankPageAccountNameRequired =>
      'Please enter the account holder name';

  @override
  String get addBankPageAccountNumberHint => 'Enter account number';

  @override
  String get addBankPageAccountNumberRequired =>
      'Please enter the account number';

  @override
  String get addBankPageAccountNumberMinLength =>
      'Account number must be at least 6 characters';

  @override
  String get addBankPageWarningText =>
      'Please double-check the information before adding. Incorrect information may cause payment difficulties.';

  @override
  String get changePasswordPageTitle => 'Change Password';

  @override
  String get changePasswordPageSubtitle =>
      'Enter your current password and a new password to change it.';

  @override
  String get changePasswordPageChangeSuccess =>
      'Password changed successfully!';

  @override
  String get changePasswordPageChangeFailed => 'Failed to change password.';

  @override
  String get changePasswordPageConnectionError =>
      'Connection error. Please try again.';

  @override
  String get changePasswordPageCurrentPasswordLabel => 'Current password';

  @override
  String get changePasswordPageCurrentPasswordHint => 'Enter current password';

  @override
  String get changePasswordPageCurrentPasswordRequired =>
      'Please enter your current password';

  @override
  String get changePasswordPagePasswordMinLength =>
      'Password must be at least 6 characters';

  @override
  String get changePasswordPageNewPasswordLabel => 'New password';

  @override
  String get changePasswordPageNewPasswordHint => 'Enter new password';

  @override
  String get changePasswordPageNewPasswordRequired =>
      'Please enter a new password';

  @override
  String get changePasswordPageConfirmPasswordLabel => 'Confirm new password';

  @override
  String get changePasswordPageConfirmPasswordHint => 'Re-enter new password';

  @override
  String get changePasswordPageConfirmPasswordRequired =>
      'Please confirm your new password';

  @override
  String get changePasswordPagePasswordMismatch => 'Passwords do not match';

  @override
  String assetPageWalletLoadError(Object error) {
    return 'Unable to load wallet information: $error';
  }

  @override
  String assetPageTransactionHistoryLoadError(Object error) {
    return 'Unable to load transaction history: $error';
  }

  @override
  String get assetPageTypePurchase => 'Purchase';

  @override
  String get assetPageTypeTopup => 'Top-up';

  @override
  String get assetPageTypeTransferIn => 'Transfer in';

  @override
  String get assetPageTypeTransferOut => 'Transfer out';

  @override
  String get assetPageTypeCommission => 'Commission';

  @override
  String get assetPageTypeFee => 'Fee';

  @override
  String get assetPageTypeRefund => 'Refund';

  @override
  String get createSellOrderTabNoSellOrders =>
      'You don\'t have any sell orders yet';

  @override
  String createSellOrderTabServiceDaysLeft(Object service, Object days) {
    return '$service: $days days';
  }

  @override
  String get createSellOrderTabStatusWaitingForConfirmation =>
      'Waiting for you to confirm the payment';

  @override
  String get orderSuccessPageStatusPendingConfirm =>
      'Awaiting payment confirmation';

  @override
  String orderSuccessPageDeliveryBadge(Object status) {
    return 'Delivery: $status';
  }

  @override
  String get orderSuccessPageFeeCareLabel => 'Care fee';

  @override
  String get orderSuccessPageFeeCareVatLabel => 'Care VAT';

  @override
  String get orderSuccessPageFeeProtectionLabel => 'Plant protection fee';

  @override
  String get orderSuccessPageFeeProtectionVatLabel => 'Protection VAT';

  @override
  String get orderSuccessPagePickupAtFarm => 'Pick up directly at the farm';

  @override
  String orderSuccessPageUnitPrice(Object price) {
    return 'Unit price: $price VND';
  }

  @override
  String get changePwPageVerifyOtpTitle => 'OTP Verification';

  @override
  String get changePwPageOtpSentDescription =>
      'An OTP code has been sent to your email. Please enter the code to continue.';

  @override
  String get changePwPageResendCode => 'Didn\'t receive the code? Resend code';

  @override
  String get changePwPageNewPasswordLabel => 'New password *';

  @override
  String get changePwPageNewPasswordHint => 'New password';

  @override
  String get changePwPageEnterNewPassword => 'Please enter a new password';

  @override
  String get changePwPageConfirmPasswordLabel => 'Confirm password *';

  @override
  String get changePwPageConfirmPasswordHint => 'Confirm password';

  @override
  String get changePwPageConfirmPasswordRequired =>
      'Please confirm your password';

  @override
  String get changePwPagePasswordsDoNotMatch => 'Passwords do not match';

  @override
  String get changePwPageChangePasswordButton => 'Change Password';

  @override
  String get cartItemWidgetBadgeProduct => 'Product';

  @override
  String get cartItemWidgetBadgePlant => 'Plant';

  @override
  String cartItemWidgetAge(Object age) {
    return 'Age: $age years';
  }

  @override
  String cartItemWidgetCareFee(Object years, Object price) {
    return 'Care $years years: $priceđ';
  }

  @override
  String get cartItemWidgetCareFeeNotSelected => 'Care: Not selected';

  @override
  String cartItemWidgetInsuranceFee(Object years, Object price) {
    return 'Plant protection $years years: $priceđ';
  }

  @override
  String get cartItemWidgetInsuranceFeeNotSelected =>
      'Plant protection: Not selected';

  @override
  String get cartItemWidgetEditFee => 'Edit fees';

  @override
  String get cartItemWidgetNoFees => 'No care or plant protection fees';

  @override
  String cartItemWidgetCampaignDiscount(Object amount) {
    return 'Free plant promotion: -$amountđ';
  }

  @override
  String get preOrderPageVatProductPlant => 'Product/plant VAT:';

  @override
  String get readOnlyFieldsRoleAdmin => 'Administrator';

  @override
  String get readOnlyFieldsRoleUser => 'User';

  @override
  String get readOnlyFieldsRoleModerator => 'Moderator';

  @override
  String get readOnlyFieldsRoleUnknown => 'Not specified';

  @override
  String get readOnlyFieldsInvalidDate => 'Invalid';

  @override
  String notificationsPageLoadFailed(Object error) {
    return 'Failed to load notifications: $error';
  }

  @override
  String get notificationsPageDetailFrom => 'From';

  @override
  String get notificationsPageDetailTo => 'To';

  @override
  String get notificationsPageDetailProduct => 'Product/Tree';

  @override
  String get notificationsPageDetailOrder => 'Order';

  @override
  String get notificationsPageDetailPromotion => 'Promotion';

  @override
  String get notificationsPageDetailTransaction => 'Transaction';

  @override
  String get notificationsPageDetailValue => 'Value';

  @override
  String get notificationsPageYesterday => 'Yesterday';

  @override
  String buyOrdersTabPriceQuantityInfo(Object price, Object quantity) {
    return 'Price: $price • Qty: $quantity';
  }

  @override
  String get plantPreOrderPageFeeCareLabel => 'Care fee';

  @override
  String get plantPreOrderPageFeeCareVatLabel => 'Care VAT';

  @override
  String get plantPreOrderPageFeeProtectionLabel => 'Tree protection fee';

  @override
  String get plantPreOrderPageFeeProtectionVatLabel => 'Protection VAT';

  @override
  String plantPreOrderPageFeeYearsPrice(Object years, Object price) {
    return '$years years - $price VND';
  }

  @override
  String get profileHeaderNoName => 'No name yet';

  @override
  String profileHeaderLevel(Object level) {
    return 'Level $level';
  }

  @override
  String profileHeaderNextRankWithLevel(Object name, Object level) {
    return '$name (Level $level)';
  }

  @override
  String get profileHeaderNextRankFallback => 'next';

  @override
  String profileHeaderRankProgressTitle(Object rank) {
    return 'Progress to rank $rank';
  }

  @override
  String get profileHeaderF1Conditions => 'F1 requirements';

  @override
  String profileHeaderF1Requirement(Object count, Object level) {
    return '$count F1 at level $level';
  }

  @override
  String plantDetailScreenRenewalWindowNotice(Object date) {
    return 'Renewal is only allowed within 2 months before expiration. You can renew from $date.';
  }

  @override
  String plantAgeListScreenLoadError(Object error) {
    return 'Failed to load age list: $error';
  }

  @override
  String get plantAgeListScreenHeader => 'Plants by age';

  @override
  String plantAgeListScreenAgeCardTitle(Object age) {
    return '$age-year-old plants';
  }

  @override
  String get conversationItemAttachmentSent => 'Sent an attachment';

  @override
  String get conversationItemYesterday => 'Yesterday';

  @override
  String get farmIntroSectionLoadError =>
      'Unable to load information. Please try again later.';

  @override
  String get farmIntroSectionIntroFallback =>
      'With over 15 years of experience in cultivating and preserving rare plant varieties, IweFarm proudly provides high-quality fruit trees from the Sam Ngoc Linh mountain region.';

  @override
  String get farmIntroSectionStatYearsExperience => 'Years of experience';

  @override
  String get farmIntroSectionStatGardens => 'Gardens';

  @override
  String get farmIntroSectionStatHappyCustomers => 'Happy customers';

  @override
  String get farmIntroSectionStatRareVarieties => 'Rare plant varieties';

  @override
  String get forgotPwPageTitle => 'Forgot Password';

  @override
  String get forgotPwPageDescription =>
      'Please enter your registered email address so we can send you password recovery instructions.';

  @override
  String get forgotPwPageEmailHint => 'Enter your email';

  @override
  String get forgotPwPageSendButton => 'Send Request';

  @override
  String get forgotPwPageEmailRequired => 'Please enter your email!';

  @override
  String forgotPwPageGenericError(Object error) {
    return 'An error occurred: $error';
  }

  @override
  String get pinDialogHidePin => 'Hide PIN';

  @override
  String get pinDialogShowPin => 'Show PIN';

  @override
  String get tradingShellPageFloor => 'Floor';

  @override
  String get tradingShellPagePurchased => 'Purchased';

  @override
  String get tradingShellPagePlaceBuyOrder => 'Buy request';

  @override
  String get contactInfoSectionTitle => 'Contact Information';

  @override
  String get contactInfoSectionPhoneTitle => 'Phone';

  @override
  String contactInfoSectionCopiedSnackBar(Object copyText) {
    return 'Copied: $copyText';
  }

  @override
  String authPageWelcome(Object appName) {
    return 'Welcome to $appName!';
  }

  @override
  String get authPageSubtitle =>
      'Experience modern agriculture\nat your fingertips.';

  @override
  String get authPageContinueAsGuest => 'Continue without signing in';

  @override
  String get termsOfUsagePageNoContent => 'No content available';

  @override
  String get policyPageNoContent => 'No content';

  @override
  String get profilePageTitle => 'Profile';

  @override
  String personalInfoPageUpdateFailedStatus(Object statusCode) {
    return 'Update failed: $statusCode';
  }

  @override
  String get plantTransferHistoryScreenGardenPlant => 'Garden plant';

  @override
  String get plantTransferHistoryScreenSuccess => 'Success';

  @override
  String get qrPaymentDialogPaymentNote =>
      'Please transfer the exact amount and content within the day. The order will be confirmed automatically by the system or await admin confirmation after the transfer.';

  @override
  String get feeSelectionWidgetCarePackageTitle => 'Choose a care package';

  @override
  String get feeSelectionWidgetProtectionPackageTitle =>
      'Choose a tree protection package';

  @override
  String feeSelectionWidgetYearsCare(Object years) {
    return '$years years of care';
  }

  @override
  String feeSelectionWidgetYearsProtection(Object years) {
    return '$years years of tree protection';
  }

  @override
  String get splashScreenTagline => 'Real Trees - Real Value';

  @override
  String get downlineUsersPageLoading => 'Loading data...';

  @override
  String get otpVerifyPageTitle => 'OTP Verification';

  @override
  String get otpVerifyPageSentToEmail =>
      'An OTP code has been sent to your email. Please enter the code to continue.';

  @override
  String get otpVerifyPageResendPrompt =>
      'Didn\'t receive the code? Resend code';

  @override
  String otpVerifyPageResendCooldown(int seconds) {
    return 'Resend code in ${seconds}s';
  }

  @override
  String get typingIndicatorTyping => 'typing...';

  @override
  String processedProductCartItemWidgetInStock(Object count) {
    return 'In stock: $count';
  }

  @override
  String get emptyCartWidgetTitle => 'Your cart is empty';

  @override
  String get emptyCartWidgetSubtitle => 'Add products to start shopping';

  @override
  String get emptyCartWidgetContinueShopping => 'Continue shopping';

  @override
  String get cartSummaryWidgetTotalLabel => 'Total product price';

  @override
  String get cartSummaryWidgetCheckoutButton => 'Place order';

  @override
  String forceUpdateGateCurrentVersion(Object version, Object build) {
    return 'Current version: $version ($build)';
  }

  @override
  String get forceUpdateGateUpdateNow => 'Update now';

  @override
  String get forceUpdateGateOpenWebVersion => 'Open Web version';

  @override
  String customTextFieldFieldRequired(Object label) {
    return '$label must not be empty';
  }

  @override
  String get pinPageCreatePinMainButton => 'Create PIN';

  @override
  String get loginPageEmailTab => 'Email';

  @override
  String get createSellOrderTabFilterAll => 'All';

  @override
  String get createSellOrderTabFilterActive => 'On sale';

  @override
  String get createSellOrderTabFilterCompleted => 'Completed';

  @override
  String get createSellOrderTabFilterBankingTransfering => 'Bank transferring';

  @override
  String get createSellOrderTabFilterWaitingConfirmation =>
      'Waiting for confirmation';

  @override
  String get createSellOrderTabFilterCancelled => 'Cancelled';

  @override
  String get inviteFriendsPageShareGuideDefault =>
      'Scan the QR code below to connect with friends';

  @override
  String get buyAreaTitle => 'Buy by bed / garden';

  @override
  String get buyAreaDesc =>
      'Buy every available tree in a bed or a whole garden. Price equals the sum of each tree\'s retail price (by day age + care & protection fees).';

  @override
  String get buyAreaSelectGarden => 'Select garden';

  @override
  String get buyAreaSelectGardenHint => '— Select a garden —';

  @override
  String get buyAreaScope => 'Purchase scope';

  @override
  String get buyAreaWholeGarden => 'Whole garden';

  @override
  String get buyAreaBed => 'Bed';

  @override
  String get buyAreaPreviewFailed => 'Could not price this area';

  @override
  String get buyAreaTreeCount => 'Trees';

  @override
  String get buyAreaSubtotal => 'Subtotal';

  @override
  String get buyAreaTotal => 'Total';

  @override
  String buyAreaWillSplit(String count) {
    return 'Total exceeds 500M — it will be split into $count payment orders, each with its own QR.';
  }

  @override
  String buyAreaTimeoutNote(String minutes) {
    return 'Unpaid orders auto-cancel after $minutes minutes to release the trees.';
  }

  @override
  String get buyAreaTermsRequired =>
      'Please accept the contract terms before ordering';

  @override
  String get buyAreaCreateFailed => 'Failed to create order. Please try again.';

  @override
  String buyAreaBuyButton(String total) {
    return 'Buy now — $total đ';
  }

  @override
  String buyAreaCreated(String count, String total) {
    return 'Created $count orders, total $total đ';
  }

  @override
  String buyAreaPayWithin(String minutes) {
    return 'Please pay within $minutes minutes — unpaid orders auto-cancel to release the trees.';
  }

  @override
  String buyAreaOrderN(String n, String total) {
    return 'Order $n/$total';
  }

  @override
  String get buyAreaTrees => 'trees';

  @override
  String get buyAreaPayNow => 'Pay now';

  @override
  String get buyAreaOpenButton => 'Buy by bed / garden';

  @override
  String get buyAreaNeedLogin =>
      'Please sign in to view pricing and place an order.';

  @override
  String get buyAreaWholeGardenShort => 'Whole garden';

  @override
  String buyAreaAgeYears(String years, String year) {
    return '$years yr old ($year)';
  }

  @override
  String get buyAreaPerTree => 'đ/tree';

  @override
  String get buyAreaPriceNote =>
      'Prices are locked at order time — if some trees were just bought by others, the actual count and total may change slightly.';

  @override
  String get buyAreaCreating => 'Creating orders...';

  @override
  String get buyAreaPayEachNote =>
      'Pay each order in turn — each has its own QR code. Paid orders keep their trees even if the remaining ones expire.';

  @override
  String get buyAreaExpired =>
      'Payment window expired — unpaid orders were cancelled to release the trees. You can order again.';

  @override
  String get tradingGuideTitle => 'User guide';

  @override
  String get tradingGuideBuyTitle => 'Buy a tree from a listing';

  @override
  String get tradingGuideBuyS1 =>
      'Browse listings in the first tab — each shows the tree\'s age, price and payment options.';

  @override
  String get tradingGuideBuyS2 =>
      'Tap a listing, then pay with iWE FARM Points or bank transfer.';

  @override
  String get tradingGuideBuyS3 =>
      'Point payment: points are deducted and the tree is transferred to you immediately.';

  @override
  String get tradingGuideBuyS4 =>
      'Bank transfer: transfer the exact amount and upload the receipt; once the seller confirms receipt, ownership is transferred to you.';

  @override
  String get tradingGuideSellTitle => 'List your tree for sale';

  @override
  String get tradingGuideSellS1 => 'Open the Sell tab and pick a tree you own.';

  @override
  String get tradingGuideSellS2 =>
      'The system suggests a Standard resale price = tree price by current age + remaining care & protection fee; adjust it with the % buttons.';

  @override
  String get tradingGuideSellS3 =>
      'Choose how to receive payment: iWE FARM Points and/or bank transfer (add a bank account first).';

  @override
  String get tradingGuideSellS4 =>
      'While listed, the tree is locked to prevent double trading; expired listings are removed automatically and the tree is unlocked.';

  @override
  String get tradingGuideRequestTitle => 'Post a buy request';

  @override
  String get tradingGuideRequestS1 =>
      'Open the Buy request tab, enter the desired age, quantity, price per tree and payment method, then post.';

  @override
  String get tradingGuideRequestS2 =>
      'When a seller accepts your request, the trade follows the same buying flow above.';

  @override
  String get tradingGuideNotesTitle => 'Important notes';

  @override
  String get tradingGuideNotesS1 =>
      'Check the tree\'s details (age, garden, care & protection expiry) carefully before buying.';

  @override
  String get tradingGuideNotesS2 =>
      'Sellers should only confirm \"payment received\" after the money actually arrives.';

  @override
  String get tradingGuideNotesS3 =>
      'Every trade is recorded: time, price, buyer and seller — transparent and auditable.';

  @override
  String get tradingGuideNotesS4 =>
      'Need help? Contact iWE FARM support via the Contact page or hotline.';

  @override
  String get createSellOrderPageDurationLabel => 'Listing duration';

  @override
  String createSellOrderPageDurationDays(Object days) {
    return '$days days';
  }

  @override
  String get createSellOrderPageDurationHelp =>
      'When it expires, the listing is removed automatically and your tree is unlocked.';

  @override
  String get createSellOrderPageTreeCode => 'Tree code';

  @override
  String createSellOrderPageDaysLeft(Object days) {
    return '($days days left)';
  }

  @override
  String get createSellOrderPageLastPaid => 'Last fee payment';

  @override
  String get createBuyRequestTabFieldPlantType => 'Tree type';

  @override
  String get createBuyRequestTabPctMarket => 'Market price';

  @override
  String createBuyRequestTabMarketRef(Object price) {
    return 'Today\'s listed price (age price + 1-year care & protection fee): $price đ';
  }

  @override
  String get tradingFloorFilterAge => 'Tree age';

  @override
  String get tradingFloorFilterPayment => 'Payment';

  @override
  String get tradingFloorFilterAll => 'All';

  @override
  String get tradingFloorYears => 'years';

  @override
  String get tradingFloorPaymentPoint => 'Points';

  @override
  String get tradingFloorPaymentBanking => 'Bank transfer';

  @override
  String get tradingFloorSortLabel => 'Sort';

  @override
  String get tradingFloorSortPriceAsc => 'Price low → high';

  @override
  String get tradingFloorSortPriceDesc => 'Price high → low';

  @override
  String get tradingFloorSortNewest => 'Newest';

  @override
  String get tradingFloorSortDiscount => 'Discounted';

  @override
  String get tradingFloorGroupSamePrice => 'Group same price';

  @override
  String get createSellOrderPageTaxTermsAccept =>
      'I confirm that I am responsible for declaring and paying personal income tax (PIT) on the proceeds from selling this tree, as required by law.';

  @override
  String get createSellOrderPageTaxTermsNote =>
      'iWE FARM is only a platform connecting buyers and sellers; it does not declare or pay taxes on the seller\'s behalf.';

  @override
  String get createSellOrderPageTaxTermsRequired =>
      'Please accept the PIT terms before listing';

  @override
  String get tradeTimelineTitle => 'Trade timeline';

  @override
  String get tradeTimelineSubtitle =>
      'Every timestamp is stored permanently so both sides can verify.';

  @override
  String get tradeTimelineOpen => 'Timeline';

  @override
  String get tradeTimelineSteps => 'Trade steps';

  @override
  String get tradeTimelineNotFound => 'Could not load the trade timeline';

  @override
  String get tradeTimelinePrice => 'Matched price';

  @override
  String get tradeTimelineMethod => 'Payment';

  @override
  String get tradeTimelineByPoint => 'iWE FARM points';

  @override
  String get tradeTimelineByBanking => 'Bank transfer';

  @override
  String get tradeTimelineMatchType => 'Match type';

  @override
  String get tradeTimelineAuto => 'Automatic';

  @override
  String get tradeTimelineManual => 'Direct pick';

  @override
  String get tradeTimelineBuyer => 'Buyer';

  @override
  String get tradeTimelineSeller => 'Seller';

  @override
  String get tradeTimelineTransferContent => 'Transfer reference';

  @override
  String get tradeTimelineProof => 'Transfer receipt';

  @override
  String get tradeTimelineReviews => 'Ratings';

  @override
  String get tradeTimelineNoReviews => 'No ratings for this trade yet';

  @override
  String get tradeTimelineBuyerRated => 'Buyer rated';

  @override
  String get tradeTimelineSellerRated => 'Seller rated';

  @override
  String tradeTimelinePayWithin(int minutes) {
    return '$minutes minutes left to transfer';
  }

  @override
  String get tradeTimelineOverdue => 'Payment deadline passed';

  @override
  String get tradeStatusTrading => 'In progress';

  @override
  String get tradeStatusCompleted => 'Completed';

  @override
  String get tradeStatusCancelled => 'Cancelled';

  @override
  String get reputationNoRating => 'No ratings yet';

  @override
  String reputationSuccessRate(int rate) {
    return 'Success rate $rate%';
  }

  @override
  String reputationCompletedTrades(int count) {
    return '$count completed trades';
  }

  @override
  String get reviewRateSeller => 'Rate the seller';

  @override
  String get reviewRateBuyer => 'Rate the buyer';

  @override
  String reviewsViewAll(Object count) {
    return 'View $count reviews';
  }

  @override
  String reviewsOfUser(Object name) {
    return 'Reviews of $name';
  }

  @override
  String reviewsSummaryLine(Object avg, Object count, Object completed) {
    return 'Average $avg/5 · $count reviews · $completed completed trades';
  }

  @override
  String get reviewsNoneYet => 'This user has no reviews yet';

  @override
  String get reviewsAsSeller => 'As a seller';

  @override
  String get reviewsAsBuyer => 'As a buyer';

  @override
  String get tradeResumePayment => 'Continue payment';

  @override
  String get sellerRejectProof => 'Payment not received';

  @override
  String get sellerRejectProofTitle => 'Ask the buyer to resend the receipt';

  @override
  String get sellerRejectProofHint =>
      'E.g. no funds received, transfer note doesn\'t match…';

  @override
  String get sellerRejectProofReasonRequired => 'Please enter a reason';

  @override
  String get sellerCancelTrade => 'Cancel trade';

  @override
  String get sellerCancelTradeTitle => 'Cancel the trade and relist the plant';

  @override
  String get sellerCancelTradeHint =>
      'Use when the buyer never paid. If they did pay, file a complaint instead.';

  @override
  String get reviewCriteriaPayFast => 'Paid quickly';

  @override
  String get reviewCriteriaPaySlow => 'Paid slowly';

  @override
  String get reviewCriteriaBrokePromise => 'Broke commitments';

  @override
  String get reviewCriteriaEasyContact => 'Easy to reach';

  @override
  String get reviewCriteriaHardContact => 'Hard to reach';

  @override
  String get reviewCriteriaNoResponse => 'No response';

  @override
  String get reviewCriteriaConfirmFast => 'Confirmed quickly';

  @override
  String get reviewCriteriaConfirmSlow => 'Confirmed slowly';

  @override
  String get reviewCriteriaChangedMind => 'Changed mind, refused to sell';

  @override
  String get reviewCriteriaNotUnderstand => 'Unfamiliar with the flow';

  @override
  String get reviewCriteriaGoodSupport => 'Helpful';

  @override
  String get reviewCriteriaNoCoop => 'Uncooperative';

  @override
  String get reviewSubtitle =>
      'Your rating helps others choose a trustworthy partner.';

  @override
  String get reviewCommentHint =>
      'Comment (optional): attitude, confirmation speed, tree details…';

  @override
  String get reviewSubmit => 'Submit rating';

  @override
  String get reviewSent => 'Rating submitted';

  @override
  String get reviewAlready => 'You already rated this trade';

  @override
  String get reviewLevel1 => 'Very unsatisfied';

  @override
  String get reviewLevel2 => 'Unsatisfied';

  @override
  String get reviewLevel3 => 'Neutral';

  @override
  String get reviewLevel4 => 'Satisfied';

  @override
  String get reviewLevel5 => 'Very satisfied';

  @override
  String get complaintsMineTitle => 'My complaints';

  @override
  String get complaintsEmptyTitle => 'You have no complaints';

  @override
  String get complaintsEmptyDesc =>
      'If a trade goes wrong you can file a complaint and track the outcome here.';

  @override
  String get complaintReason => 'Reason';

  @override
  String get complaintResult => 'Outcome';

  @override
  String get complaintWaitingResult =>
      'Waiting for the support team\'s response';

  @override
  String get complaintHistory => 'Processing history';

  @override
  String get complaintAsBuyer => 'You are the buyer';

  @override
  String get complaintAsSeller => 'You are the seller';

  @override
  String get complaintStatusPending => 'Pending';

  @override
  String get complaintStatusProcessing => 'In progress';

  @override
  String get complaintStatusResolved => 'Resolved';

  @override
  String get complaintStatusRejected => 'Rejected';

  @override
  String get complaintActionCreated => 'Complaint received';

  @override
  String get complaintActionStatusChanged => 'Status updated';

  @override
  String get complaintActionNote => 'Processing note';

  @override
  String get complaintActionResolved => 'Outcome: resolved';

  @override
  String get complaintActionRejected => 'Outcome: rejected';

  @override
  String get securitySettingsTitle => 'Security settings';

  @override
  String get securityBiometricTitle => 'Biometric login';

  @override
  String get securityBiometricDesc =>
      'When on, opening the app requires Face ID / fingerprint (or your device passcode) to resume your session.';

  @override
  String get securityBiometricUnavailable =>
      'This device has no Face ID / fingerprint set up, or does not support it.';

  @override
  String get securityBiometricReason =>
      'Authenticate to turn on biometric login';

  @override
  String get securityBiometricEnabled => 'Biometric login turned on';

  @override
  String get securityBiometricDisabled => 'Biometric login turned off';

  @override
  String get securityBiometricFailed =>
      'Authentication failed, could not turn it on';

  @override
  String get securityBiometricUnlock =>
      'Authenticate to continue using iWE FARM';

  @override
  String get securityPinTitle => '4-digit PIN';

  @override
  String get securityPinDesc =>
      'Used for important transactions: buying/selling trees, transferring points or trees.';

  @override
  String get securityPinOn => 'On';

  @override
  String get securityPinOff => 'Off';

  @override
  String get securityPinNotSet => 'Not set';

  @override
  String get securityPinManage => 'Manage PIN';

  @override
  String get securityResetPinTitle => 'Reset PIN with OTP';

  @override
  String get securityResetPinDesc =>
      'Receive an OTP on your account phone number to reset your PIN if you forget it.';

  @override
  String get securityResetPinButton => 'Reset PIN';

  @override
  String get securityResetPinBiometricReason =>
      'Authenticate to reset your PIN';

  @override
  String get securityResetPinSendFailed => 'Could not send the OTP';

  @override
  String get securityResetPinOtpLabel => 'OTP code';

  @override
  String get securityResetPinNewLabel => 'New PIN (4 digits)';

  @override
  String get securityResetPinConfirmLabel => 'Re-enter new PIN';

  @override
  String get securityResetPinNeedOtp => 'Please enter the OTP';

  @override
  String get securityResetPinMismatch =>
      'PIN must be 4 digits and both entries must match';

  @override
  String get securityResetPinSuccess => 'PIN has been reset';

  @override
  String get securityResetPinFailed => 'Could not reset the PIN';

  @override
  String get commonCancel => 'Cancel';

  @override
  String createBuyRequestTabBandHint(Object min, Object max) {
    return 'Allowed price range: $min – $max đ';
  }

  @override
  String createBuyRequestTabLowestAsk(Object price) {
    return 'Lowest asking price for the same age: $price đ';
  }

  @override
  String createBuyRequestTabOutOfBand(Object min, Object max) {
    return 'Price is outside $min – $max đ, so this buy request will be rejected.';
  }

  @override
  String get createBuyRequestTabMatchModeLabel => 'Matching mode';

  @override
  String get createBuyRequestTabMatchAuto => 'Automatic matching';

  @override
  String get createBuyRequestTabMatchAutoHint =>
      'When a matching plant is available we buy it for you right away.';

  @override
  String get createBuyRequestTabMatchManual => 'I will review myself';

  @override
  String get createBuyRequestTabMatchManualHint =>
      'We only notify you when a matching plant appears; you decide.';
}
