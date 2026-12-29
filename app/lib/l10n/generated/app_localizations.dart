import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_vi.dart';

abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('vi'),
  ];

  String get appTitle;

  String get welcome;

  String get dashboard;

  String get income;

  String get expense;

  String get balance;

  String get settings;

  String get darkMode;

  String get language;

  String get vietnamese;

  String get english;

  String get assetPageAppBarTitle;

  String get assetPageLoadingWallet;

  String get assetPageGenericError;

  String get assetPageRetry;

  String get assetPageHeaderTitle;

  String get assetPageCurrentBalance;

  String get assetPagePoints;

  String assetPageLastUpdated(Object date);

  String get assetPageTransferPoints;

  String get assetPageFeatureDisabled;

  String get assetPageTransactionHistory;

  String assetPageDateRange(Object start, Object end);

  String get assetPageNoTransactions;

  String get assetPageTransactionDetailTitle;

  String get assetPageDetailContent;

  String get assetPageDetailType;

  String get assetPageDetailAmount;

  String get assetPageDetailBalanceAfter;

  String get assetPageDetailTime;

  String get assetPageDetailStatus;

  String get assetPageClose;

  String get assetPageFilterByDate;

  String get assetPageFromDate;

  String get assetPageSelectStartDate;

  String get assetPageToDate;

  String get assetPageSelectEndDate;

  String get assetPageCancel;

  String get assetPageApply;

  String get notificationsPageTitle;

  String get notificationsPageEmpty;

  String get notificationsPageNoRelatedPage;

  String get plantCellLocationPageTitle;

  String get plantCellLocationPageErrorTitle;

  String get plantCellLocationPageRetryButton;

  String get plantCellLocationPageEmpty;

  String get plantCellLocationPageTapHint;

  String get plantCellLocationPageStatTotal;

  String get plantCellLocationPageStatUsed;

  String get plantCellLocationPageStatAvailable;

  String get plantCellLocationPageLegendEmpty;

  String get plantCellLocationPageLegendOther;

  String get plantCellLocationPageLegendMine;

  String plantCellLocationPageCellNumber(Object number);

  String get plantCellLocationPageCellMine;

  String get plantCellLocationPageCellPlanted;

  String get plantCellLocationPageBadgeMine;

  String get plantCellLocationPageProductInfoTitle;

  String get plantCellLocationPageProductName;

  String get plantCellLocationPageProductCode;

  String get plantCellLocationPageProductAge;

  String plantCellLocationPageProductAgeValue(Object age);

  String get plantCellLocationPageProductStatus;

  String get plantCellLocationPageProductBirthDate;

  String get plantCellLocationPageConsignor;

  String get plantCellLocationPageCareRenewalDate;

  String get plantCellLocationPageImagesLabel;

  String get plantCellLocationPageOwnerInfoTitle;

  String get plantCellLocationPageCloseButton;

  String get sellerSellOrderDetailPageNoTradingToConfirm;

  String get sellerSellOrderDetailPageNoTradingId;

  String get sellerSellOrderDetailPageConfirmReceivedTitle;

  String get sellerSellOrderDetailPageConfirmReceivedContent;

  String get sellerSellOrderDetailPageConfirm;

  String get sellerSellOrderDetailPageConfirmSuccess;

  String get sellerSellOrderDetailPageConfirmFailed;

  String get sellerSellOrderDetailPageCancelOrderTitle;

  String get sellerSellOrderDetailPageCancelOrderContent;

  String get sellerSellOrderDetailPageNoSellOrderId;

  String get sellerSellOrderDetailPageCancelSuccess;

  String get sellerSellOrderDetailPageCancelFailed;

  String get sellerSellOrderDetailPageCancel;

  String get sellerSellOrderDetailPageTitle;

  String get sellerSellOrderDetailPageLoadFailed;

  String get sellerSellOrderDetailPageRetry;

  String get sellerSellOrderDetailPageIReceivedMoney;

  String get sellerSellOrderDetailPageCancelOrderButton;

  String get sellerSellOrderDetailPageStatusActive;

  String get sellerSellOrderDetailPageStatusCompleted;

  String get sellerSellOrderDetailPageStatusBankingTransfering;

  String get sellerSellOrderDetailPageStatusWaitingForConfirmation;

  String get sellerSellOrderDetailPageStatusCancelled;

  String get sellerSellOrderDetailPagePaymentBanking;

  String get sellerSellOrderDetailPagePaymentPoint;

  String get sellerSellOrderDetailPagePaymentCash;

  String get sellerSellOrderDetailPageServiceCare;

  String get sellerSellOrderDetailPageServiceInsurance;

  String get sellerSellOrderDetailPageTradingStatusTrading;

  String get sellerSellOrderDetailPageTradingStatusCompleted;

  String get sellerSellOrderDetailPageTradingStatusCancelled;

  String sellerSellOrderDetailPageCellNumber(Object number);

  String get sellerSellOrderDetailPageLocationUnknown;

  String get sellerSellOrderDetailPageProductSection;

  String get sellerSellOrderDetailPageAge;

  String sellerSellOrderDetailPageAgeValue(Object age);

  String get sellerSellOrderDetailPageProductStatus;

  String get sellerSellOrderDetailPageLocation;

  String get sellerSellOrderDetailPageOrderInfoSection;

  String get sellerSellOrderDetailPagePrice;

  String get sellerSellOrderDetailPageQuantity;

  String get sellerSellOrderDetailPageRemainingQuantity;

  String get sellerSellOrderDetailPageTradingTime;

  String sellerSellOrderDetailPageTradingTimeValue(Object minutes);

  String get sellerSellOrderDetailPageStatus;

  String get sellerSellOrderDetailPageCreatedAt;

  String get sellerSellOrderDetailPagePaymentMethodsSection;

  String get sellerSellOrderDetailPageServicesSection;

  String get sellerSellOrderDetailPageServiceCancelled;

  String get sellerSellOrderDetailPageServiceExpired;

  String sellerSellOrderDetailPageDaysRemainingExtended(Object days);

  String sellerSellOrderDetailPageDaysRemaining(Object days);

  String get sellerSellOrderDetailPageTradingsSection;

  String get sellerSellOrderDetailPageNoTradings;

  String sellerSellOrderDetailPageTradingNumber(Object id);

  String get sellerSellOrderDetailPageTransferDate;

  String get sellerSellOrderDetailPageTransferCode;

  String get sellerSellOrderDetailPageTransferImage;

  String get gardenSelectionPageTitle;

  String get gardenSelectionPageErrorTitle;

  String get gardenSelectionPageRetryButton;

  String get gardenSelectionPageEmptyTitle;

  String gardenSelectionPageEmptyMessage(Object age);

  String gardenSelectionPageMatchingBeds(Object count);

  String get personalInfoPageChooseAvatar;

  String get personalInfoPageCamera;

  String get personalInfoPageGallery;

  String personalInfoPageImagePickError(Object error);

  String get personalInfoPageUpdateSuccess;

  String personalInfoPageUpdateError(Object error);

  String get personalInfoPageManageAddresses;

  String get personalInfoPageNoAddresses;

  String get personalInfoPageDefaultAddress;

  String get personalInfoPageSetAsDefault;

  String get personalInfoPageEdit;

  String get personalInfoPageDelete;

  String get personalInfoPageSetDefaultSuccess;

  String get personalInfoPageSetDefaultFailed;

  String personalInfoPageSetDefaultError(Object error);

  String get personalInfoPageDeleteConfirmTitle;

  String get personalInfoPageDeleteConfirmMessage;

  String get personalInfoPageCancel;

  String get personalInfoPageDeleteSuccess;

  String get personalInfoPageDeleteFailed;

  String personalInfoPageDeleteError(Object error);

  String get personalInfoPageTitle;

  String get personalInfoPageLoadError;

  String get personalInfoPageRetry;

  String get personalInfoPageSaveChanges;

  String get personalInfoPageBirthDateRequired;

  String get personalInfoPageBirthDateFormat;

  String get personalInfoPageBirthDateInvalid;

  String get personalInfoPageSelectDate;

  String get personalInfoPageBirthDate;

  String get personalInfoPageOk;

  String get onlineUsersPageTitle;

  String get onlineUsersPageLoadError;

  String get onlineUsersPageRetryButton;

  String get onlineUsersPageEmptyTitle;

  String get onlineUsersPageEmptySubtitle;

  String get onlineUsersPageActiveStatus;

  String get sellOrderDetailPageTitle;

  String get sellOrderDetailPageCodeLabel;

  String get sellOrderDetailPageBirthDateLabel;

  String get sellOrderDetailPageDaysOld;

  String get sellOrderDetailPageSellerLabel;

  String get sellOrderDetailPageServicesSection;

  String get sellOrderDetailPageServiceExpiry;

  String get sellOrderDetailPageNotFound;

  String get sellOrderDetailPagePriceLabel;

  String get sellOrderDetailPageQuantityLabel;

  String sellOrderDetailPageQuantityValue(Object count);

  String get sellOrderDetailPagePaymentMethods;

  String get sellOrderDetailPageServicesTitle;

  String get sellOrderDetailPageServiceCancelled;

  String get sellOrderDetailPageServiceExtended;

  String get sellOrderDetailPageServiceExpired;

  String sellOrderDetailPageServiceItem(Object name, Object status);

  String get sellOrderDetailPageBuyError;

  String get sellOrderDetailPageMissingBankingInfo;

  String get sellOrderDetailPageUnexpectedResult;

  String get sellOrderDetailPageContinueBuy;

  String get blogDetailPageCategoryFallback;

  String get blogDetailPageAuthorLabel;

  String blogDetailPagePublishedDate(Object date);

  String get blogDetailPageImageLoadError;

  String get blogGalleryTitle;

  String blogGalleryCounter(Object images, Object videos);

  String get blogGalleryVideoError;

  String get freeTreeCampaignPageLoadListError;

  String get freeTreeCampaignPageOpenFlowError;

  String get freeTreeCampaignPageIneligibleIdentityNotVerified;

  String get freeTreeCampaignPageIneligibleAlreadyUsed;

  String get freeTreeCampaignPageIneligibleOutsideFirst100;

  String get freeTreeCampaignPageIneligibleLoginRequired;

  String get freeTreeCampaignPageIneligibleDefault;

  String get freeTreeCampaignPageButtonEnded;

  String get freeTreeCampaignPageEndedMessage;

  String get freeTreeCampaignPageTitle;

  String get freeTreeCampaignPageEmpty;

  String get freeTreeCampaignPageHeaderTitle;

  String get freeTreeCampaignPageHeaderDescription;

  String freeTreeCampaignPageRemainingCount(Object count);

  String get freeTreeCampaignPageTreeLabel;

  String get freeTreeCampaignPageButtonOpening;

  String get freeTreeCampaignPageButtonReceive;

  String get freeTreeCampaignPageButtonVerify;

  String get freeTreeCampaignPageButtonIneligible;

  String get freeTreeCampaignPageButtonOutOfStock;

  String get transferSuccessScreenAppBarTitle;

  String get transferSuccessScreenHeaderTitle;

  String get transferSuccessScreenTransactionIdLabel;

  String get transferSuccessScreenTimeLabel;

  String get transferSuccessScreenBalanceAfterLabel;

  String get transferSuccessScreenRecipientInfoTitle;

  String get transferSuccessScreenMessageTitle;

  String get transferSuccessScreenCopiedSnackBar;

  String get transferSuccessScreenHomeButton;

  String addAddressPageLoadProvincesError(Object error);

  String get addAddressPageSelectLocationError;

  String get addAddressPageUpdateSuccess;

  String get addAddressPageAddSuccess;

  String addAddressPageAddErrorWithCode(Object code);

  String get addAddressPageServerFormatError;

  String addAddressPageAddError(Object error);

  String get addAddressPageEditTitle;

  String get addAddressPageAddTitle;

  String get addAddressPageNameLabel;

  String get addAddressPageNameRequired;

  String get addAddressPagePhoneLabel;

  String get addAddressPagePhoneRequired;

  String get addAddressPagePhoneInvalid;

  String get addAddressPageDetailAddressLabel;

  String get addAddressPageDetailAddressHint;

  String get addAddressPageDetailAddressRequired;

  String get addAddressPageAreaLabel;

  String get addAddressPageSelectProvinceHint;

  String get addAddressPageSelectWardHint;

  String get addAddressPageSearchHint;

  String get addAddressPageNoResults;

  String get addAddressPageSetAsDefault;

  String get addAddressPagePreviewTitle;

  String get addAddressPageReceiverNamePlaceholder;

  String get addAddressPageDefaultBadge;

  String get addAddressPageUpdateButton;

  String get addAddressPageSaveButton;

  String get dashboardPageOfferRemainingLabel;

  String get dashboardPageGiftFirstCustomers;

  String dashboardPageVerifyIdentityPrompt(Object count);

  String dashboardPageClaimTreePrompt(Object count);

  String get dashboardPageLaterButton;

  String get dashboardPageVerifyToClaimButton;

  String get dashboardPageLoadCategoriesError;

  String get dashboardPageLoadProductsError;

  String get dashboardPageBuyTreeAction;

  String get dashboardPageStoreAction;

  String get dashboardPagePromotionAction;

  String get dashboardPageInviteFriendsAction;

  String get dashboardPageInformationTitle;

  String get dashboardPageViewAll;

  String get phoneRegisterPagePleaseEnterFullName;

  String get phoneRegisterPagePleaseEnterPhone;

  String get phoneRegisterPageInvalidPhone;

  String get phoneRegisterPageVerificationFailed;

  String get phoneRegisterPageTooManyRequests;

  String get phoneRegisterPageQuotaExceeded;

  String get phoneRegisterPageNetworkError;

  String get phoneRegisterPageInternalErrorCode39;

  String phoneRegisterPageVerificationFailedWithReason(Object reason);

  String phoneRegisterPageAuthErrorWithReason(Object reason);

  String get phoneRegisterPageAppNotAuthorized;

  String get phoneRegisterPagePhoneNotConfigured;

  String get phoneRegisterPageNoticeTitle;

  String get phoneRegisterPagePhoneUpdatingContent;

  String get phoneRegisterPageClose;

  String get phoneRegisterPageRegisterWithEmail;

  String get phoneRegisterPageSendOtpError;

  String get phoneRegisterPageOtpSent;

  String get phoneRegisterPageRegisterSuccess;

  String get phoneRegisterPageRegisterFailed;

  String phoneRegisterPageSignInErrorWithReason(Object reason);

  String get phoneRegisterPageEnterOtpTitle;

  String phoneRegisterPageOtpSentToPhone(Object phone);

  String get phoneRegisterPageOtpLabel;

  String get phoneRegisterPageOtpHint;

  String get phoneRegisterPageCancel;

  String get phoneRegisterPageResend;

  String get phoneRegisterPageEnterOtp6Digits;

  String get phoneRegisterPageInvalidSession;

  String get phoneRegisterPageConfirm;

  String get phoneRegisterPageTitle;

  String get phoneRegisterPageInfoText;

  String get phoneRegisterPageFullNameLabel;

  String get phoneRegisterPagePhoneLabel;

  String get phoneRegisterPageInviteCodeLabel;

  String get phoneRegisterPageSendOtpButton;

  String get phoneRegisterPageNoteLabel;

  String get phoneRegisterPageNoteInternational;

  String get phoneRegisterPageNoteExample;

  String get tradingFloorPageEmptyTitle;

  String get tradingFloorPageEmptySubtitle;

  String get tradingFloorPageBuyButton;

  String get tradingFloorPageUnavailableButton;

  String tradingFloorPageMonthsAgo(Object count);

  String tradingFloorPageDaysAgo(Object count);

  String tradingFloorPageHoursAgo(Object count);

  String tradingFloorPageMinutesAgo(Object count);

  String get tradingFloorPageJustNow;

  String tradingFloorPageProcessingBuy(Object quantity, Object seller);

  String get chatPageErrorLoadMessages;

  String get chatPageErrorSendMessage;

  String get chatPageErrorDeleteMessage;

  String get chatPageDeleteMessageTitle;

  String get chatPageDeleteMessageContent;

  String get chatPageCancel;

  String get chatPageDelete;

  String get chatPageOnlineStatus;

  String get chatPageRetry;

  String get chatPageInputHint;

  String get documentPageTitle;

  String get documentPageLoadError;

  String get documentPageRetry;

  String get documentPageEmptyTitle;

  String get documentPageEmptySubtitle;

  String get documentPageAddButton;

  String documentPageIdNumberLabel(Object number);

  String get documentPageImagesSection;

  String get documentPageFrontSide;

  String get documentPageBackSide;

  String get documentPageReuploadButton;

  String get documentPageInfoApproved;

  String get documentPageInfoRejected;

  String get documentPageInfoPending;

  String documentPagePickImageError(Object error);

  String get documentPageOcrSuccess;

  String get documentPageOcrFailed;

  String get documentPageMissingImages;

  String get documentPageMustAcceptTerms;

  String get documentPageUploadSuccess;

  String get documentPageUploadFailed;

  String get documentPageUploadSuccessReload;

  String get documentPageSheetAddTitle;

  String get documentPageRejectedNote;

  String get documentPagePrefilledInfo;

  String get documentPageFrontImageLabel;

  String get documentPagePickFrontImage;

  String get documentPageBackImageLabel;

  String get documentPagePickBackImage;

  String get documentPagePickBothHint;

  String get documentPageOcrLoading;

  String get documentPageTypeLabel;

  String get documentPageIdNumberFieldLabel;

  String get documentPageIdNumberHint;

  String get documentPageIdNumberRequired;

  String get documentPageIdNumberTooShort;

  String get documentPageFullNameLabel;

  String get documentPageFullNameHint;

  String get documentPageDobLabel;

  String get documentPageDateHint;

  String get documentPageGenderLabel;

  String get documentPageGenderHint;

  String get documentPageAddressLabel;

  String get documentPageAddressHint;

  String get documentPageIssueDateLabel;

  String get documentPageExpiryDateLabel;

  String get documentPageIssuePlaceLabel;

  String get documentPageIssuePlaceHint;

  String get documentPageTermsDisclaimer;

  String get documentPageTermsConsent;

  String get documentPageUploadButton;

  String documentPageFieldRequired(Object label);

  String get documentPageDateFormatError;

  String get processedProductDetailPageCartFetchError;

  String processedProductDetailPageGenericError(Object error);

  String get processedProductDetailPageQuantityDialogTitle;

  String get processedProductDetailPageQuantityHint;

  String processedProductDetailPageRemainingStock(Object count);

  String get processedProductDetailPageCancel;

  String get processedProductDetailPageConfirm;

  String processedProductDetailPageInStock(Object count);

  String get processedProductDetailPageOutOfStock;

  String get processedProductDetailPageDescriptionTitle;

  String get processedProductDetailPageProductCode;

  String get processedProductDetailPageStockStatus;

  String processedProductDetailPageStockAvailable(Object count);

  String get processedProductDetailPageLoginRequiredTitle;

  String get processedProductDetailPageLoginRequiredAddToCart;

  String get processedProductDetailPageLogin;

  String processedProductDetailPageAddedToCart(Object name, Object quantity);

  String get processedProductDetailPageLoginRequiredBuy;

  String get processedProductDetailPageBuyNow;

  String get processedProductDetailPageNoDescription;

  String get processedProductDetailPageCollapse;

  String get processedProductDetailPageSeeMore;

  String get preOrderPageTitle;

  String get preOrderPageOrderSummary;

  String get preOrderPageCustomerInfo;

  String preOrderPageInsufficientPointsSwitched(Object name);

  String preOrderPageErrorLoadingPaymentMethods(Object error);

  String get preOrderPageQuantityUpdated;

  String preOrderPageUpdateError(Object error);

  String get preOrderPageEnterQuantity;

  String preOrderPageStockRemaining(Object count);

  String get preOrderPageCancel;

  String get preOrderPageConfirm;

  String get preOrderPageEnterShippingAddress;

  String get preOrderPageReadAndAgreeContract;

  String get preOrderPageSelectPaymentMethod;

  String get preOrderPageInsufficientPointsSelectOther;

  String get preOrderPageSelectShippingMethod;

  String get preOrderPageConfirmPayment;

  String get preOrderPageEnterPinForPointPayment;

  String get preOrderPageIncorrectPin;

  String preOrderPageOrderFailed(Object error);

  String preOrderPageCareFeeLine(Object years, Object price, Object quantity);

  String preOrderPageInsuranceFeeLine(
    Object years,
    Object price,
    Object quantity,
  );

  String get preOrderPageGiftOnePlantPromo;

  String preOrderPageFeePerYearLine(
    Object label,
    Object price,
    Object quantity,
  );

  String get preOrderPageSubtotalLabel;

  String get preOrderPageShippingFeeLabel;

  String preOrderPageTotalFeeLabel(Object label);

  String preOrderPageVatLabelWithPercent(Object label);

  String get preOrderPageGrandTotalLabel;

  String get orderBreakdownBought;

  String get orderBreakdownGift;

  String get orderBreakdownTotalOwned;

  String get orderBreakdownTotalPaid;

  String orderBreakdownPointsRefund(Object amount);

  String get preOrderPageFullNameLabel;

  String get preOrderPageEnterFullName;

  String get preOrderPagePhoneLabel;

  String get preOrderPageEnterPhone;

  String get preOrderPageInvalidPhone;

  String get preOrderPageInvalidEmail;

  String get preOrderPageShippingAddressLabel;

  String preOrderPageAddressDefaultSuffix(Object address);

  String get preOrderPageEnterNewAddress;

  String get preOrderPageSelectShippingAddress;

  String get preOrderPageNewAddressLabel;

  String get preOrderPageShippingMethod;

  String get preOrderPageNoShippingMethods;

  String preOrderPageShippingDuration(Object duration);

  String get preOrderPagePaymentMethod;

  String get preOrderPageNoPaymentMethods;

  String get preOrderPageInsufficientPoints;

  String get preOrderPageInsufficientPointsForOrder;

  String get preOrderPageInsufficientPointsWarning;

  String get preOrderPagePaymentSameDayReminder;

  String get preOrderPageNoteLabel;

  String get preOrderPageCheckout;

  String get createBuyRequestTabStatusActive;

  String get createBuyRequestTabStatusPartiallyMatched;

  String get createBuyRequestTabStatusMatched;

  String get createBuyRequestTabStatusCompleted;

  String get createBuyRequestTabStatusCancelled;

  String get createBuyRequestTabPaymentBanking;

  String get createBuyRequestTabPaymentPoint;

  String get createBuyRequestTabCreateSuccess;

  String get createBuyRequestTabCreateFailed;

  String get createBuyRequestTabCancelDialogTitle;

  String get createBuyRequestTabCancelDialogContent;

  String get createBuyRequestTabCancelConfirm;

  String get createBuyRequestTabCancelSuccess;

  String get createBuyRequestTabCancelFailed;

  String get createBuyRequestTabAddBankBeforeSell;

  String get createBuyRequestTabSellDialogTitle;

  String createBuyRequestTabSellDialogContent(Object name, Object price);

  String get createBuyRequestTabSellConfirm;

  String get createBuyRequestTabSellSuccess;

  String get createBuyRequestTabSellFailed;

  String get createBuyRequestTabClose;

  String get createBuyRequestTabMyRequestsHeader;

  String get createBuyRequestTabNoMyRequests;

  String get createBuyRequestTabMatchedHeader;

  String get createBuyRequestTabNoMatchedRequests;

  String get createBuyRequestTabFormTitle;

  String get createBuyRequestTabFieldAge;

  String get createBuyRequestTabHintOptional;

  String get createBuyRequestTabFieldStatus;

  String get createBuyRequestTabStatusHealthy;

  String get createBuyRequestTabStatusFlowering;

  String get createBuyRequestTabStatusAny;

  String get createBuyRequestTabValidatorAge;

  String get createBuyRequestTabFieldPrice;

  String get createBuyRequestTabHintPrice;

  String get createBuyRequestTabValidatorPrice;

  String get createBuyRequestTabFieldQuantity;

  String get createBuyRequestTabValidatorQuantity;

  String get createBuyRequestTabFieldTradingTime;

  String get createBuyRequestTabValidatorTradingTime;

  String get createBuyRequestTabFieldPayment;

  String get createBuyRequestTabFieldNote;

  String get createBuyRequestTabHintNote;

  String get createBuyRequestTabSubmitting;

  String get createBuyRequestTabSubmitButton;

  String get createBuyRequestTabCancel;

  String get createBuyRequestTabSell;

  String createBuyRequestTabMatchingCount(Object count);

  String createBuyRequestTabQuantityPayment(
    Object remaining,
    Object quantity,
    Object payment,
  );

  String createBuyRequestTabAgeYears(Object age);

  String createBuyRequestTabMinutes(Object minutes);

  String createBuyRequestTabBuyer(Object name);

  String get createBuyRequestTabPickerTitle;

  String createBuyRequestTabMatchedPrice(Object price);

  String get createBuyRequestTabReceivingAccount;

  String get createBuyRequestTabBankDefault;

  String createBuyRequestTabPlantNumber(Object id);

  String createBuyRequestTabProductAgeStatus(Object age, Object status);

  String createBuyRequestTabBasePrice(Object price);

  String get searchUserDialogEmptyEmailError;

  String get searchUserDialogTitle;

  String get searchUserDialogEmailLabel;

  String get searchUserDialogEmailHint;

  String get searchUserDialogCancelButton;

  String get searchUserDialogStartChatButton;

  String get searchUserDialogSearchButton;

  String plantDetailScreenLoadError(Object error);

  String get plantDetailScreenLoading;

  String get plantDetailScreenGenericError;

  String get plantDetailScreenRetry;

  String get plantDetailScreenNoImages;

  String get plantDetailScreenBasicInfo;

  String get plantDetailScreenPlantName;

  String get plantDetailScreenDescription;

  String get plantDetailScreenAge;

  String get plantDetailScreenCurrentValue;

  String get plantDetailScreenBasePrice;

  String get plantDetailScreenServiceFee;

  String get plantDetailScreenQuantity;

  String get plantDetailScreenStatus;

  String get plantDetailScreenStatusActive;

  String get plantDetailScreenStatusInactive;

  String get plantDetailScreenHarvestPlant;

  String get plantDetailScreenProcessing;

  String get plantDetailScreenHarvest;

  String get plantDetailScreenPlantingLocation;

  String get plantDetailScreenGarden;

  String get plantDetailScreenBed;

  String get plantDetailScreenCell;

  String get plantDetailScreenNoInfo;

  String get plantDetailScreenNoCellSelected;

  String get plantDetailScreenViewLocationOnMap;

  String get plantDetailScreenDetailInfo;

  String get plantDetailScreenPlantCode;

  String get plantDetailScreenDetailedStatus;

  String get plantDetailScreenBirthDate;

  String get plantDetailScreenCreatedAt;

  String get plantDetailScreenUpdatedAt;

  String get plantDetailScreenCareHistory;

  String plantDetailScreenNote(Object note);

  String get plantDetailScreenSurveillanceCamera;

  String get plantDetailScreenUsername;

  String get plantDetailScreenNoCamera;

  String get plantDetailScreenServicesInUse;

  String plantDetailScreenServiceFrom(Object date);

  String plantDetailScreenServiceTo(Object date);

  String get plantDetailScreenExpired;

  String plantDetailScreenRemainingTime(Object time);

  String plantDetailScreenAmount(Object amount);

  String get plantDetailScreenRenewService;

  String get plantDetailScreenNoDescription;

  String get plantDetailScreenCollapse;

  String get plantDetailScreenShowMore;

  String get plantDetailScreenNotAvailable;

  String get plantDetailScreenQrCode;

  String get plantDetailScreenScanQrHint;

  String get plantDetailScreenSaving;

  String get plantDetailScreenDownload;

  String get plantDetailScreenShare;

  String get plantDetailScreenQrNotReady;

  String get plantDetailScreenQrNotReadyHint;

  String get plantDetailScreenCannotLoadQr;

  String plantDetailScreenQrSaved(Object fileName);

  String plantDetailScreenQrSaveError(Object error);

  String get plantDetailScreenCannotShareQr;

  String plantDetailScreenShareQrText(Object name);

  String plantDetailScreenQrShareError(Object error);

  String get plantDetailScreenReceiveInfoTitle;

  String get plantDetailScreenRecipientName;

  String get plantDetailScreenRecipientNameRequired;

  String get plantDetailScreenPhoneNumber;

  String get plantDetailScreenPhoneNumberRequired;

  String get plantDetailScreenEmail;

  String get plantDetailScreenInvalidEmail;

  String get plantDetailScreenDeliveryAddress;

  String get plantDetailScreenDeliveryAddressRequired;

  String get plantDetailScreenShippingFee;

  String get plantDetailScreenInvalidShippingFee;

  String get plantDetailScreenNoteField;

  String get plantDetailScreenCancel;

  String get plantDetailScreenConfirm;

  String get plantDetailScreenHarvestRequestCreated;

  String plantDetailScreenHarvestRequestError(Object error);

  String get plantDetailScreenExtendSuccess;

  String plantDetailScreenExtendError(Object error);

  String get plantDetailScreenExtendPaymentTitle;

  String plantDetailScreenLoadDataError(Object error);

  String plantDetailScreenExtendServiceTitle(Object serviceName);

  String get plantDetailScreenSelectRenewalPackage;

  String plantDetailScreenYears(Object years);

  String get plantDetailScreenPaymentMethod;

  String get cellSelectionDirectPageSelectAtLeastOne;

  String cellSelectionDirectPageSelectExactCount(Object count);

  String cellSelectionDirectPageAssignSuccess(Object count);

  String cellSelectionDirectPagePartialResult(Object success, Object fail);

  String get cellSelectionDirectPageResultDialogTitle;

  String get cellSelectionDirectPageCloseButton;

  String cellSelectionDirectPageAssignError(Object error);

  String cellSelectionDirectPageMaxSelection(Object count);

  String get cellSelectionDirectPageTitle;

  String cellSelectionDirectPageSelectedCount(Object selected, Object total);

  String cellSelectionDirectPageAvailableCount(Object count);

  String cellSelectionDirectPageAssignButton(Object count);

  String get cellSelectionDirectPageErrorTitle;

  String get cellSelectionDirectPageRetryButton;

  String get cellSelectionDirectPageEmptyTitle;

  String get cellSelectionDirectPageEmptyDescription;

  String get cellSelectionDirectPageBedInfoTitle;

  String cellSelectionDirectPageStatTotal(Object count);

  String cellSelectionDirectPageStatUsed(Object count);

  String cellSelectionDirectPageStatAvailable(Object count);

  String cellSelectionDirectPageNeedToSelect(
    Object cells,
    Object trees,
    Object age,
  );

  String get cellSelectionDirectPageSwipeHint;

  String get cellSelectionDirectPageLegendEmpty;

  String get cellSelectionDirectPageLegendSelected;

  String get cellSelectionDirectPageLegendUsed;

  String get registerPagePasswordMismatch;

  String registerPageRegisterError(Object error);

  String get registerPageTitle;

  String get registerPageFullNameLabel;

  String get registerPageEmailLabel;

  String get registerPageEmailInvalid;

  String get registerPagePasswordLabel;

  String get registerPagePasswordTooShort;

  String get registerPageConfirmPasswordLabel;

  String get registerPageInviteCodeLabel;

  String get registerPageRegisterButton;

  String get registerPageOr;

  String get registerPagePhoneRegisterButton;

  String get registerPageAlreadyHaveAccount;

  String get registerPageLoginLink;

  String get cartPageFeeUpdateSuccess;

  String get cartPageEmptyCartMessage;

  String get cartPageSelectAtLeastOne;

  String get cartPageTitle;

  String get cartPageLoginRequiredTitle;

  String get cartPageLoginRequiredMessage;

  String get cartPageLoginNow;

  String get cartPageSelectAll;

  String cartPageItemCount(Object selected, Object total);

  String get cartPageRemoveDialogTitle;

  String cartPageRemoveDialogMessage(Object name);

  String get cartPageCancel;

  String get cartPageDelete;

  String get bankingInfoPageTitle;

  String get bankingInfoPageAccountNumberLabel;

  String get bankingInfoPageAccountNumberCopied;

  String get bankingInfoPageTransferContentLabel;

  String get bankingInfoPageTransferContentCopied;

  String bankingInfoPageTradingId(Object id);

  String get bankingInfoPageTradingInProgress;

  String bankingInfoPageTransferTime(Object time);

  String get bankingInfoPageNote;

  String get bankingInfoPageImagePickError;

  String get bankingInfoPageTradingIdUnknown;

  String get bankingInfoPageUploadFailed;

  String get bankingInfoPageUploadButton;

  String get aiChatPageTitle;

  String get aiChatPageNewChatTooltip;

  String get aiChatPageWelcomeMessage;

  String get aiChatPageTypingIndicator;

  String get aiChatPageInputHint;

  String get cellSelectionPageSelectAtLeastOne;

  String cellSelectionPageSelectExact(Object count);

  String get cellSelectionPageNoTreeProduct;

  String cellSelectionPageAssignSuccess(Object count);

  String cellSelectionPagePartialResult(Object success, Object fail);

  String get cellSelectionPageResultTitle;

  String get cellSelectionPageClose;

  String cellSelectionPageAssignError(Object error);

  String cellSelectionPageMaxSelectable(Object count);

  String get cellSelectionPageSelectedCell;

  String cellSelectionPageCellLabel(Object number);

  String cellSelectionPageTitle(Object bedName);

  String cellSelectionPageSelectedCount(Object selected, Object total);

  String cellSelectionPageAvailableCount(Object count);

  String cellSelectionPageAssignButton(Object count);

  String get cellSelectionPageErrorOccurred;

  String get cellSelectionPageRetry;

  String get cellSelectionPageNoCells;

  String get cellSelectionPageNoCellsDescription;

  String get cellSelectionPageBedInfo;

  String cellSelectionPageTotalCells(Object count);

  String cellSelectionPageUsedCells(Object count);

  String cellSelectionPageAvailableCells(Object count);

  String cellSelectionPageNeedToSelect(Object cells, Object trees);

  String cellSelectionPageBedColumns(Object count);

  String get cellSelectionPageSwipeToView;

  String get cellSelectionPageLegendEmpty;

  String get cellSelectionPageLegendSelected;

  String get cellSelectionPageLegendUsed;

  String get emptyConversationsWidgetTitle;

  String get emptyConversationsWidgetSubtitle;

  String get emptyConversationsWidgetSearchUserButton;

  String get transferPlantsDialogEmailOrPhoneRequired;

  String get transferPlantsDialogEmailOrPhoneInvalid;

  String get transferPlantsDialogPinConfirmTitle;

  String transferPlantsDialogPinConfirmMessage(Object count);

  String get transferPlantsDialogPinConfirmButton;

  String get transferPlantsDialogPinIncorrect;

  String transferPlantsDialogTitle(Object count);

  String get transferPlantsDialogRecipientLabel;

  String get transferPlantsDialogEmailOrPhoneHint;

  String get transferPlantsDialogSearchUserButton;

  String get transferPlantsDialogUnknownName;

  String get transferPlantsDialogCancelButton;

  String get transferPlantsDialogTransferButton;

  String get plantCardStatusActive;

  String get plantCardStatusPaused;

  String plantCardAge(Object age);

  String get plantCardCanHarvest;

  String plantCardCell(Object cellNumber);

  String get plantCardNoLocation;

  String get plantCardViewDetail;

  String get plantCardHarvest;

  String bedSelectionPageTitle(Object gardenName);

  String get bedSelectionPageErrorTitle;

  String get bedSelectionPageRetryButton;

  String get bedSelectionPageEmptyTitle;

  String bedSelectionPageEmptyMessage(Object age);

  String bedSelectionPageAgeLabel(Object age);

  String bedSelectionPageCellCount(Object count);

  String get blogPageTitle;

  String blogPageLoadError(Object error);

  String get cartFeeSelectionDialogNoFeeTitle;

  String get cartFeeSelectionDialogNoFeeContent;

  String get cartFeeSelectionDialogCloseButton;

  String get cartFeeSelectionDialogTitle;

  String get cartFeeSelectionDialogCareFeeLabel;

  String get cartFeeSelectionDialogInsuranceFeeLabel;

  String cartFeeSelectionDialogYears(Object count);

  String get cartFeeSelectionDialogCancelButton;

  String get cartFeeSelectionDialogUpdateButton;

  String get phoneLoginPageEnterPhoneNumber;

  String get phoneLoginPageInvalidPhoneNumber;

  String get phoneLoginPageVerificationFailed;

  String get phoneLoginPageTooManyRequests;

  String get phoneLoginPageQuotaExceeded;

  String get phoneLoginPageNetworkError;

  String phoneLoginPageVerificationFailedWithReason(Object reason);

  String get phoneLoginPageOtpSentToYourPhone;

  String phoneLoginPageAuthErrorWithReason(Object reason);

  String get phoneLoginPageAppNotAuthorized;

  String get phoneLoginPagePhoneLoginNotConfigured;

  String get phoneLoginPageNoticeTitle;

  String get phoneLoginPagePhoneLoginUpdatingNotice;

  String get phoneLoginPageClose;

  String get phoneLoginPageLoginWithEmail;

  String get phoneLoginPageSendOtpError;

  String get phoneLoginPageLoginSuccess;

  String get phoneLoginPageLoginFailed;

  String phoneLoginPageAuthenticationErrorWithReason(Object reason);

  String get phoneLoginPageEnterOtp;

  String phoneLoginPageOtpSentToPhone(Object phone);

  String get phoneLoginPageOtpLabel;

  String get phoneLoginPageOtpHint;

  String get phoneLoginPageCancel;

  String get phoneLoginPageResend;

  String get phoneLoginPageEnterSixDigitOtp;

  String get phoneLoginPageInvalidVerificationSession;

  String get phoneLoginPageConfirm;

  String get phoneLoginPageTitle;

  String get phoneLoginPageInfoText;

  String get phoneLoginPagePhoneLabel;

  String get phoneLoginPageSendOtpButton;

  String get phoneLoginPageNoteLabel;

  String get phoneLoginPageNoteInternational;

  String get phoneLoginPageNoteExample;

  String get loginPagePleaseFillAllFields;

  String get loginPageLoginSuccess;

  String get loginPageLoginFailedTryAgain;

  String get loginPageErrorOccurredTryAgain;

  String get loginPageGoogleSignInFailed;

  String get loginPageAppleSignInFailed;

  String get loginPageInvalidPhoneNumber;

  String get loginPageCannotSendOtp;

  String get loginPageTooManyRequests;

  String get loginPageOtpSentToPhone;

  String get loginPageErrorSendingOtp;

  String get loginPagePleaseSendOtpFirst;

  String get loginPagePleaseEnter6DigitOtp;

  String get loginPageLoginFailed;

  String get loginPageOtpInvalidOrExpired;

  String get loginPagePhoneTab;

  String get loginPageInvalidEmailFormat;

  String get loginPagePasswordLabel;

  String get loginPageForgotPassword;

  String get loginPageLoginButton;

  String get loginPagePasswordRequired;

  String get loginPageLoginWithPassword;

  String get loginPageLoginWithOtp;

  String get setPasswordPromptTitle;

  String get setPasswordPromptDesc;

  String get setPasswordPromptSubmit;

  String get setPasswordPromptLater;

  String get loginPagePhoneNumberLabel;

  String get loginPageOtpLabel;

  String get loginPageSendOtpButton;

  String get loginPageResendOtp;

  String get loginPageOr;

  String get loginPageContinueWithGoogle;

  String get loginPageContinueWithApple;

  String get loginPageNoAccountYet;

  String get loginPageRegister;

  String get loginPageWelcomeBack;

  String get loginPageSignInToContinue;

  String get inviteFriendsPageTitle;

  String get inviteFriendsPageNoReferralCodeToShare;

  String inviteFriendsPageShareDownloadWithCode(Object code);

  String inviteFriendsPageShareDownloadLink(Object url);

  String inviteFriendsPageShareSubject(Object appName);

  String get inviteFriendsPageLoadError;

  String get inviteFriendsPagePleaseTryAgainLater;

  String get inviteFriendsPageRetry;

  String get inviteFriendsPageShareTitleDefault;

  String get inviteFriendsPageShareDescriptionDefault;

  String get inviteFriendsPageInviteCodeLabel;

  String get inviteFriendsPageNoReferralCode;

  String get inviteFriendsPageCopiedInviteCode;

  String get inviteFriendsPageInviteLinkLabel;

  String get inviteFriendsPageCopiedInviteLink;

  String get inviteFriendsPageQrSaved;

  String get inviteFriendsPageQrSaveFailed;

  String get inviteFriendsPageSaveQr;

  String get productPageTitle;

  String get productPageLoadError;

  String productPageAgeTitle(Object age);

  String get productPagePullToLoad;

  String get productPageLoadFailedRetry;

  String get productPageReleaseToLoad;

  String get productPageNoMoreData;

  String get productPageEmpty;

  String productPageAgeYears(Object age);

  String get featuredGinsengProductsSectionLoadError;

  String get featuredGinsengProductsSectionTitle;

  String get featuredGinsengProductsSectionEmpty;

  String featuredGinsengProductsSectionSoldCount(Object count);

  String get conversationsPageTitle;

  String get conversationsPageRetry;

  String get conversationsPageQuickContacts;

  String conversationsPageLoadError(Object error);

  String get productDetailPageQrTitle;

  String get productDetailPageQrScanHint;

  String get productDetailPageSaving;

  String get productDetailPageDownload;

  String get productDetailPageShare;

  String get productDetailPageQrNotReady;

  String get productDetailPageQrGenerationFailed;

  String get productDetailPageQrLoadFailed;

  String productDetailPageQrSaved(Object fileName);

  String productDetailPageQrSaveError(Object error);

  String get productDetailPageQrShareFailed;

  String productDetailPageQrShareText(Object name);

  String productDetailPageQrShareError(Object error);

  String get productDetailPageCareHistoryTitle;

  String get productDetailPageEnterQuantityTitle;

  String get productDetailPageEnterQuantityHint;

  String productDetailPageRemainingStock(Object count);

  String get productDetailPageCancel;

  String get productDetailPageConfirm;

  String get productDetailPageDescriptionTitle;

  String get productDetailPageTreeAge;

  String productDetailPageAgeYears(Object count);

  String get productDetailPageRemainingTrees;

  String get productDetailPageGarden;

  String get productDetailPageBed;

  String get productDetailPageCell;

  String get productDetailPageStatus;

  String get productDetailPagePlantingDate;

  String get productDetailPageLoginRequiredTitle;

  String get productDetailPageLoginRequiredMessage;

  String get productDetailPageCancel2;

  String get productDetailPageLogin;

  String get productDetailPageSelectCarePackage;

  String get productDetailPageSelectInsurancePackage;

  String get productDetailPageBuyNow;

  String get productDetailPageOutOfStock;

  String get productDetailPageNoDescription;

  String get productDetailPageCollapse;

  String get productDetailPageShowMore;

  String get ordersScreenTitle;

  String ordersScreenLoadError(Object error);

  String get ordersScreenEmpty;

  String get ordersScreenTypePlant;

  String get ordersScreenTypeProcessed;

  String ordersScreenViewMoreItems(Object count);

  String ordersScreenItemCount(Object count);

  String get ordersScreenTotalLabel;

  String get ordersScreenProductFallback;

  String ordersScreenDetailLoadError(Object error);

  String get ordersScreenDetailTitle;

  String get ordersScreenGrandTotal;

  String get ordersScreenPayNowBankTransfer;

  String get ordersScreenBankTransferTitle;

  String get ordersScreenPaymentCreateFailed;

  String ordersScreenPaymentError(Object error);

  String get ordersScreenStatusPaid;

  String get ordersScreenStatusPending;

  String get ordersScreenStatusCancelled;

  String get ordersScreenStatusProcessing;

  String get ordersScreenDeliveryPreparing;

  String get ordersScreenDeliveryShipping;

  String get ordersScreenDeliveryDelivered;

  String get ordersScreenDeliveryCancelled;

  String get ordersScreenDeliveryNotUpdated;

  String get ordersScreenDeliveryLabel;

  String get orderTermsConfirmationCannotOpenContract;

  String get orderTermsConfirmationAgreement;

  String get orderTermsConfirmationTermsOfUseTitle;

  String get orderTermsConfirmationTermsOfUseBody;

  String get orderTermsConfirmationOpenTermsOfUse;

  String get orderTermsConfirmationContractTitle;

  String get orderTermsConfirmationContractBody;

  String get orderTermsConfirmationOpenContract;

  String get orderSuccessPageTitle;

  String get orderSuccessPagePinTitle;

  String orderSuccessPagePinMessage(Object count);

  String get orderSuccessPagePinConfirm;

  String get orderSuccessPagePinLockedOut;

  String orderSuccessPagePinIncorrect(Object count);

  String get orderSuccessPageThankYouCheck;

  String get orderSuccessPagePaymentSuccess;

  String get orderSuccessPagePaymentFailed;

  String orderSuccessPagePaymentFailedDetail(Object error);

  String get orderSuccessPageCancelSuccess;

  String get orderSuccessPageCancelFailed;

  String orderSuccessPageCancelFailedDetail(Object error);

  String get orderSuccessPageCancelTitle;

  String get orderSuccessPageCancelConfirm;

  String get orderSuccessPageNo;

  String get orderSuccessPageTransferRecorded;

  String get orderSuccessPageError;

  String get orderSuccessPageRetry;

  String get orderSuccessPageNotFound;

  String get orderSuccessPageOrderPlaced;

  String get orderSuccessPageOrderCancelledHeader;

  String orderSuccessPageOrderCode(Object id);

  String get orderSuccessPageOrderInfo;

  String get orderSuccessPageCustomer;

  String get orderSuccessPagePhone;

  String get orderSuccessPageEmail;

  String get orderSuccessPageShippingAddress;

  String get orderSuccessPageDeliveryStatus;

  String get orderSuccessPageShippingFee;

  String get orderSuccessPageNote;

  String get orderSuccessPageOrderDate;

  String get orderSuccessPageUnknown;

  String get orderSuccessPageProductsOrdered;

  String get orderSuccessPageSubtotal;

  String orderSuccessPageVatProduct(Object percent);

  String orderSuccessPageVatPlant(Object percent);

  String get orderSuccessPageCampaignDiscount;

  String get orderSuccessPageTotal;

  String get orderSuccessPageOrderCancelled;

  String get orderSuccessPageOrderPaid;

  String get orderSuccessPagePendingAdminConfirm;

  String get orderSuccessPagePay;

  String get orderSuccessPagePayTodayWarning;

  String get orderSuccessPageNoPermission;

  String qrPaymentDialogCopied(Object label);

  String get qrPaymentDialogRedirectNotice;

  String get qrPaymentDialogCannotOpenLink;

  String get qrPaymentDialogPayOnline;

  String get qrPaymentDialogTestPaymentSuccess;

  String get qrPaymentDialogError;

  String get qrPaymentDialogTestPayment;

  String get qrPaymentDialogBank;

  String get qrPaymentDialogAccountNumber;

  String get qrPaymentDialogAccountNumberLabel;

  String get qrPaymentDialogAccountHolder;

  String get qrPaymentDialogAmount;

  String get qrPaymentDialogAmountLabel;

  String get qrPaymentDialogContent;

  String get qrPaymentDialogTransferContentLabel;

  String get qrPaymentDialogClose;

  String get qrPaymentDialogTransferred;

  String plantTransferHistoryScreenLoadError(Object error);

  String get plantTransferHistoryScreenTitle;

  String get plantTransferHistoryScreenEmpty;

  String get plantTransferHistoryScreenPullToLoadMore;

  String get plantTransferHistoryScreenLoadFailed;

  String get plantTransferHistoryScreenReleaseToLoadMore;

  String get plantTransferHistoryScreenNoMoreData;

  String plantPreOrderPageInsufficientPointsSwitched(Object method);

  String plantPreOrderPageLoadPaymentMethodsError(Object error);

  String get plantPreOrderPageMustAgreeContract;

  String get plantPreOrderPageSelectPaymentMethod;

  String get plantPreOrderPageInsufficientPointsChooseOther;

  String get plantPreOrderPagePinDialogTitle;

  String get plantPreOrderPagePinDialogMessage;

  String get plantPreOrderPageConfirm;

  String get plantPreOrderPageIncorrectPin;

  String get plantPreOrderPagePinVerifyFailed;

  String get plantPreOrderPagePaymentFailed;

  String plantPreOrderPageOrderError(Object error);

  String get plantPreOrderPageTitleReceiveTree;

  String get plantPreOrderPageTitlePurchase;

  String get plantPreOrderPageProductInfo;

  String plantPreOrderPageQuantity(Object count);

  String get plantPreOrderPageGiftedTreePrice;

  String plantPreOrderPageVatPlant(Object percent);

  String get plantPreOrderPageGinsengDiscount;

  String get plantPreOrderPageSelectAllPackagesForOffer;

  String get plantPreOrderPageTotal;

  String get plantPreOrderPageSelectedFeePackages;

  String get plantPreOrderPageChange;

  String get plantPreOrderPageCarePackage;

  String get plantPreOrderPageProtectionPackage;

  String get plantPreOrderPageNoFeePackageSelected;

  String get plantPreOrderPagePaymentMethod;

  String get plantPreOrderPageNoPaymentMethod;

  String get plantPreOrderPageSelectPaymentMethodHint;

  String get plantPreOrderPageNotEnoughPoints;

  String get plantPreOrderPageInsufficientPointsForOrder;

  String get plantPreOrderPagePointBalanceInsufficientWarning;

  String get plantPreOrderPagePayWithinDay;

  String get plantPreOrderPageCurrentWalletBalance;

  String get plantPreOrderPageLoading;

  String get plantPreOrderPageBalanceInsufficientForOrder;

  String get plantPreOrderPageReceiveTreeButton;

  String get plantPreOrderPagePayButton;

  String get plantPreOrderPagePickupNote;

  String get plantPreOrderPageSelectFeePackageTitle;

  String get plantPreOrderPageCancel;

  String get pinPageAppBarTitle;

  String get pinPageCreateTitle;

  String pinPageEnterPinDigits(Object count);

  String get pinPageContinueButton;

  String get pinPageConfirmTitle;

  String get pinPageReenterPin;

  String get pinPageCreatePinButton;

  String get pinPageConfirmMismatch;

  String get pinPageCreateSuccess;

  String pinPageErrorPrefix(Object error);

  String get pinPageLoadError;

  String get pinPageRetryButton;

  String get pinPageChangeTitle;

  String pinPageEnterCurrentPinRemaining(Object count);

  String get pinPageTooManyAttempts;

  String pinPageCurrentPinIncorrectRemaining(Object count);

  String pinPagePinIncorrectRemaining(Object count);

  String get pinPageNewPinTitle;

  String pinPageEnterNewPinDigits(Object count);

  String get pinPageConfirmNewPinTitle;

  String get pinPageReenterNewPin;

  String get pinPageConfirmButton;

  String get pinPageNewPinMismatch;

  String get pinPageChangeSuccess;

  String get pinPageRemoveTitle;

  String get pinPageRemoveConfirmContent;

  String get pinPageCancelButton;

  String get pinPageRemoveConfirmTitle;

  String pinPageEnterCurrentPinToRemoveRemaining(Object count);

  String get pinPageRemoveSuccess;

  String get pinPageDisableTitle;

  String pinPageEnterPinToDisableRemaining(Object count);

  String get pinPageDisableSuccess;

  String get pinPageDisableFailed;

  String get pinPageEnableSuccess;

  String get pinPageEnableFailed;

  String pinPageSetupDescription(Object count);

  String get pinPageHasPinTitle;

  String get pinPageHasPinDescription;

  String get pinPageToggleLabel;

  String get pinPageStatusOn;

  String get pinPageStatusOff;

  String get pinPageChangeButton;

  String get pinPageRemoveButton;

  String get plantsScreenTitle;

  String plantsScreenTitleWithAge(Object age);

  String plantsScreenLoadError(Object error);

  String get plantsScreenSelectAtLeastOne;

  String plantsScreenTransferSuccessMessage(Object count);

  String get plantsScreenTransferSuccessTitle;

  String plantsScreenTransferSuccessDetail(Object count);

  String get plantsScreenDoneButton;

  String plantsScreenTransferError(Object error);

  String get plantsScreenTransactionHistoryTooltip;

  String get plantsScreenDeselectAll;

  String get plantsScreenSelectAll;

  String get plantsScreenEmptyState;

  String plantsScreenSelectedCount(Object count);

  String get plantsScreenTransferButton;

  String get readOnlyFieldsPersonalInfoTitle;

  String get readOnlyFieldsEmailLabel;

  String get readOnlyFieldsPhoneLabel;

  String get readOnlyFieldsGenderLabel;

  String get readOnlyFieldsDateOfBirthLabel;

  String get readOnlyFieldsBioLabel;

  String get readOnlyFieldsAddressTitle;

  String get readOnlyFieldsNoAddress;

  String get readOnlyFieldsAddAddress;

  String get readOnlyFieldsAccountInfoTitle;

  String get readOnlyFieldsReferralCodeLabel;

  String get readOnlyFieldsRoleLabel;

  String get readOnlyFieldsCreatedAtLabel;

  String get editableFieldsFullName;

  String get editableFieldsNameRequired;

  String get editableFieldsPhone;

  String get editableFieldsBio;

  String get editableFieldsGender;

  String get editableFieldsGenderMale;

  String get editableFieldsGenderFemale;

  String get editableFieldsGenderOther;

  String get editableFieldsBirthday;

  String get editableFieldsSelectBirthday;

  String get editableFieldsAddress;

  String get editableFieldsManage;

  String get editableFieldsNoAddress;

  String editableFieldsMoreAddresses(Object count);

  String get bankingPageTitle;

  String get bankingPageDeleteConfirmTitle;

  String bankingPageDeleteConfirmMessage(Object name);

  String get bankingPageCancel;

  String get bankingPageDelete;

  String get bankingPageDeleteSuccess;

  String get bankingPageDeleteFailed;

  String get bankingPageLoadError;

  String get bankingPageRetry;

  String get bankingPageEmptyTitle;

  String get bankingPageEmptySubtitle;

  String get bankingPageAddAccount;

  String get downlineUsersPageTitle;

  String get downlineUsersPageListModeTooltip;

  String get downlineUsersPageTreeModeTooltip;

  String downlineUsersPageLoadError(Object error);

  String get downlineUsersPageGenericError;

  String get downlineUsersPageRetryButton;

  String get downlineUsersPageEmptyTitle;

  String get downlineUsersPageEmptySubtitle;

  String get downlineUsersPageStatisticsTitle;

  String get downlineUsersPageStatTotal;

  String get downlineUsersPageStatLevels;

  String get downlineUsersPageLevelDistribution;

  String downlineUsersPageLevelRowLabel(Object level);

  String downlineUsersPagePeopleCount(Object count);

  String get downlineUsersPageTreeViewTitle;

  String downlineUsersPageLevelBadge(Object level);

  String downlineUsersPageLevelWithCount(Object level, Object count);

  String downlineUsersPageJoinedAt(Object date);

  String get paymentUploadSuccessPageTitle;

  String get paymentUploadSuccessPageUploadedMessage;

  String get paymentUploadSuccessPageWaitSellerMessage;

  String get paymentUploadSuccessPageBackButton;

  String get profilePageLoginToViewProfile;

  String get profilePageLoginRequiredDescription;

  String get profilePageLoginNow;

  String get profilePageSectionAssets;

  String get profilePagePointsWallet;

  String get profilePagePointsWalletSubtitle;

  String get profilePagePlants;

  String get profilePagePlantsSubtitle;

  String get profilePageSectionAccount;

  String get profilePagePersonalInfo;

  String get profilePagePersonalInfoSubtitle;

  String get profilePageChangePassword;

  String get profilePageChangePasswordSubtitle;

  String get profilePageBankAccount;

  String get profilePageBankAccountSubtitle;

  String get profilePageIdDocuments;

  String get profilePageIdDocumentsSubtitle;

  String get profilePageOrders;

  String get profilePageOrdersSubtitle;

  String get profilePageSectionCommunity;

  String get profilePageConsignment;

  String get profilePageConsignmentSubtitle;

  String get profilePageInvitedFriends;

  String get profilePageInvitedFriendsSubtitle;

  String get profilePageSectionSecurity;

  String get profilePageSetupPin;

  String get profilePageSetupPinSubtitle;

  String get profilePageSectionPolicySupport;

  String get profilePageTermsOfUse;

  String get profilePageTermsOfUseSubtitle;

  String get profilePagePrivacyPolicy;

  String get profilePagePrivacyPolicySubtitle;

  String get profilePageSectionDangerZone;

  String get profilePageDeleteAccount;

  String get profilePageDeleteAccountSubtitle;

  String get profilePageDeleteAccountConfirmInstruction;

  String get profilePageDeleteAccountConfirmHint;

  String get profilePageCancel;

  String get profilePageDelete;

  String get profilePageDeleteAccountFailed;

  String get profilePageLogout;

  String get profilePageLogoutDialogTitle;

  String get profilePageLogoutConfirm;

  String profilePageLogoutFailed(Object error);

  String get buyOrdersTabEmpty;

  String get buyOrdersTabDetailTitle;

  String get buyOrdersTabPriceLabel;

  String get buyOrdersTabQuantityLabel;

  String get buyOrdersTabStatusLabel;

  String get buyOrdersTabTransferDateLabel;

  String get buyOrdersTabTransactionCodeLabel;

  String get buyOrdersTabTransferImageLabel;

  String get buyOrdersTabUploadProofButton;

  String get buyOrdersTabComplaintButton;

  String get buyOrdersTabAlreadyComplained;

  String get buyOrdersTabNoImageSelected;

  String get buyOrdersTabUploadProofSuccess;

  String get buyOrdersTabUploadProofFailed;

  String get buyOrdersTabComplaintConfirmTitle;

  String get buyOrdersTabComplaintConfirmMessage;

  String get buyOrdersTabContinueButton;

  String get buyOrdersTabComplaintReasonTitle;

  String get buyOrdersTabComplaintReasonPrompt;

  String get buyOrdersTabComplaintReasonHint;

  String get buyOrdersTabSubmitComplaintButton;

  String get buyOrdersTabCancelButton;

  String get buyOrdersTabComplaintReasonRequired;

  String get buyOrdersTabComplaintSubmitSuccess;

  String get buyOrdersTabComplaintSubmitFailed;

  String get createSellOrderPageTitle;

  String get createSellOrderPageBirthDate;

  String get createSellOrderPageDays;

  String get createSellOrderPageCareExpiry;

  String get createSellOrderPageProtectExpiry;

  String get createSellOrderPageListedToday;

  String get createSellOrderPageResaleStandard;

  String createSellOrderPageResaleBreakdown(Object age, Object fee);

  String createSellOrderPageResaleBandHint(Object min, Object max);

  String get createSellOrderPagePctListed;

  String createSellOrderPageCellLabel(Object number);

  String get createSellOrderPageNoLocation;

  String get createSellOrderPageServiceCare;

  String get createSellOrderPageServiceInsurance;

  String createSellOrderPageServiceCancelled(Object service);

  String createSellOrderPageServiceExpired(Object service);

  String createSellOrderPageServiceDaysLeft(Object service, Object days);

  String get createSellOrderPageSelectPlantError;

  String get createSellOrderPageSelectPaymentError;

  String createSellOrderPageCreateSuccess(Object id);

  String get createSellOrderPageCreateFailed;

  String get createSellOrderPageSelectPlantHint;

  String get createSellOrderPageNoName;

  String createSellOrderPagePlantAge(Object age);

  String get createSellOrderPagePriceLabel;

  String get createSellOrderPagePriceRequired;

  String get createSellOrderPageTradingTimeLabel;

  String get createSellOrderPagePaymentMethodTitle;

  String get createSellOrderPagePointMethod;

  String get createSellOrderPageBankingMethod;

  String get createSellOrderPageNoBankWarning;

  String get createSellOrderPageSelectBankLabel;

  String get createSellOrderPageSubmitButton;

  String get processedProductPageLoadError;

  String processedProductPageGenericError(Object error);

  String get processedProductPageLoginRequiredTitle;

  String get processedProductPageLoginRequiredContent;

  String get processedProductPageCancel;

  String get processedProductPageLogin;

  String get processedProductPageCartFetchError;

  String get processedProductPageTitle;

  String get processedProductPageSearchHint;

  String get processedProductPagePullToLoad;

  String get processedProductPageLoadFailed;

  String get processedProductPageReleaseToLoad;

  String get processedProductPageNoMoreData;

  String get processedProductPageEmpty;

  String processedProductPageSoldCount(Object count);

  String get processedProductPageBuyNow;

  String get processedProductPageFeatured;

  String get navHome;

  String get navGrowGinseng;

  String get navStore;

  String get navPromotion;

  String get navAccount;

  String get selectPlantPageTitle;

  String get selectPlantPageSearchHint;

  String get selectPlantPageNoPlants;

  String get selectPlantPageNoMatch;

  String get transferScreenVerifyRecipientFirst;

  String get transferScreenInvalidAmount;

  String get transferScreenConfirmTransfer;

  String get transferScreenPinConfirmMessage;

  String get transferScreenRecipientNotIdentified;

  String transferScreenTransferError(Object error);

  String get transferScreenRecipientHint;

  String get transferScreenPointsUnit;

  String get transferScreenEnterAmount;

  String get transferScreenMessageLabel;

  String get transferScreenMessageHint;

  String addBankPageLoadBanksError(Object error);

  String get addBankPageSelectBankRequired;

  String get addBankPageAddSuccess;

  String get addBankPageAddError;

  String get addBankPageTitle;

  String get addBankPageSubtitle;

  String get addBankPageBankNameLabel;

  String get addBankPageLoadingBanks;

  String get addBankPageAccountNameLabel;

  String get addBankPageAccountNameHint;

  String get addBankPageAccountNameRequired;

  String get addBankPageAccountNumberHint;

  String get addBankPageAccountNumberRequired;

  String get addBankPageAccountNumberMinLength;

  String get addBankPageWarningText;

  String get changePasswordPageTitle;

  String get changePasswordPageSubtitle;

  String get changePasswordPageChangeSuccess;

  String get changePasswordPageChangeFailed;

  String get changePasswordPageConnectionError;

  String get changePasswordPageCurrentPasswordLabel;

  String get changePasswordPageCurrentPasswordHint;

  String get changePasswordPageCurrentPasswordRequired;

  String get changePasswordPagePasswordMinLength;

  String get changePasswordPageNewPasswordLabel;

  String get changePasswordPageNewPasswordHint;

  String get changePasswordPageNewPasswordRequired;

  String get changePasswordPageConfirmPasswordLabel;

  String get changePasswordPageConfirmPasswordHint;

  String get changePasswordPageConfirmPasswordRequired;

  String get changePasswordPagePasswordMismatch;

  String assetPageWalletLoadError(Object error);

  String assetPageTransactionHistoryLoadError(Object error);

  String get assetPageTypePurchase;

  String get assetPageTypeTopup;

  String get assetPageTypeTransferIn;

  String get assetPageTypeTransferOut;

  String get assetPageTypeCommission;

  String get assetPageTypeFee;

  String get assetPageTypeRefund;

  String get createSellOrderTabNoSellOrders;

  String createSellOrderTabServiceDaysLeft(Object service, Object days);

  String get createSellOrderTabStatusWaitingForConfirmation;

  String get orderSuccessPageStatusPendingConfirm;

  String orderSuccessPageDeliveryBadge(Object status);

  String get orderSuccessPageFeeCareLabel;

  String get orderSuccessPageFeeCareVatLabel;

  String get orderSuccessPageFeeProtectionLabel;

  String get orderSuccessPageFeeProtectionVatLabel;

  String get orderSuccessPagePickupAtFarm;

  String orderSuccessPageUnitPrice(Object price);

  String get changePwPageVerifyOtpTitle;

  String get changePwPageOtpSentDescription;

  String get changePwPageResendCode;

  String get changePwPageNewPasswordLabel;

  String get changePwPageNewPasswordHint;

  String get changePwPageEnterNewPassword;

  String get changePwPageConfirmPasswordLabel;

  String get changePwPageConfirmPasswordHint;

  String get changePwPageConfirmPasswordRequired;

  String get changePwPagePasswordsDoNotMatch;

  String get changePwPageChangePasswordButton;

  String get cartItemWidgetBadgeProduct;

  String get cartItemWidgetBadgePlant;

  String cartItemWidgetAge(Object age);

  String cartItemWidgetCareFee(Object years, Object price);

  String get cartItemWidgetCareFeeNotSelected;

  String cartItemWidgetInsuranceFee(Object years, Object price);

  String get cartItemWidgetInsuranceFeeNotSelected;

  String get cartItemWidgetEditFee;

  String get cartItemWidgetNoFees;

  String cartItemWidgetCampaignDiscount(Object amount);

  String get preOrderPageVatProductPlant;

  String get readOnlyFieldsRoleAdmin;

  String get readOnlyFieldsRoleUser;

  String get readOnlyFieldsRoleModerator;

  String get readOnlyFieldsRoleUnknown;

  String get readOnlyFieldsInvalidDate;

  String notificationsPageLoadFailed(Object error);

  String get notificationsPageDetailFrom;

  String get notificationsPageDetailTo;

  String get notificationsPageDetailProduct;

  String get notificationsPageDetailOrder;

  String get notificationsPageDetailPromotion;

  String get notificationsPageDetailTransaction;

  String get notificationsPageDetailValue;

  String get notificationsPageYesterday;

  String buyOrdersTabPriceQuantityInfo(Object price, Object quantity);

  String get plantPreOrderPageFeeCareLabel;

  String get plantPreOrderPageFeeCareVatLabel;

  String get plantPreOrderPageFeeProtectionLabel;

  String get plantPreOrderPageFeeProtectionVatLabel;

  String plantPreOrderPageFeeYearsPrice(Object years, Object price);

  String get profileHeaderNoName;

  String profileHeaderLevel(Object level);

  String profileHeaderNextRankWithLevel(Object name, Object level);

  String get profileHeaderNextRankFallback;

  String profileHeaderRankProgressTitle(Object rank);

  String get profileHeaderF1Conditions;

  String profileHeaderF1Requirement(Object count, Object level);

  String plantDetailScreenRenewalWindowNotice(Object date);

  String plantAgeListScreenLoadError(Object error);

  String get plantAgeListScreenHeader;

  String plantAgeListScreenAgeCardTitle(Object age);

  String get conversationItemAttachmentSent;

  String get conversationItemYesterday;

  String get farmIntroSectionLoadError;

  String get farmIntroSectionIntroFallback;

  String get farmIntroSectionStatYearsExperience;

  String get farmIntroSectionStatGardens;

  String get farmIntroSectionStatHappyCustomers;

  String get farmIntroSectionStatRareVarieties;

  String get forgotPwPageTitle;

  String get forgotPwPageDescription;

  String get forgotPwPageEmailHint;

  String get forgotPwPageSendButton;

  String get forgotPwPageEmailRequired;

  String forgotPwPageGenericError(Object error);

  String get pinDialogHidePin;

  String get pinDialogShowPin;

  String get tradingShellPageFloor;

  String get tradingShellPagePurchased;

  String get tradingShellPagePlaceBuyOrder;

  String get contactInfoSectionTitle;

  String get contactInfoSectionPhoneTitle;

  String contactInfoSectionCopiedSnackBar(Object copyText);

  String authPageWelcome(Object appName);

  String get authPageSubtitle;

  String get authPageContinueAsGuest;

  String get termsOfUsagePageNoContent;

  String get policyPageNoContent;

  String get profilePageTitle;

  String personalInfoPageUpdateFailedStatus(Object statusCode);

  String get plantTransferHistoryScreenGardenPlant;

  String get plantTransferHistoryScreenSuccess;

  String get qrPaymentDialogPaymentNote;

  String get feeSelectionWidgetCarePackageTitle;

  String get feeSelectionWidgetProtectionPackageTitle;

  String feeSelectionWidgetYearsCare(Object years);

  String feeSelectionWidgetYearsProtection(Object years);

  String get splashScreenTagline;

  String get downlineUsersPageLoading;

  String get otpVerifyPageTitle;

  String get otpVerifyPageSentToEmail;

  String get otpVerifyPageResendPrompt;

  String otpVerifyPageResendCooldown(int seconds);

  String get typingIndicatorTyping;

  String processedProductCartItemWidgetInStock(Object count);

  String get emptyCartWidgetTitle;

  String get emptyCartWidgetSubtitle;

  String get emptyCartWidgetContinueShopping;

  String get cartSummaryWidgetTotalLabel;

  String get cartSummaryWidgetCheckoutButton;

  String forceUpdateGateCurrentVersion(Object version, Object build);

  String get forceUpdateGateUpdateNow;

  String get forceUpdateGateOpenWebVersion;

  String customTextFieldFieldRequired(Object label);

  String get pinPageCreatePinMainButton;

  String get loginPageEmailTab;

  String get createSellOrderTabFilterAll;

  String get createSellOrderTabFilterActive;

  String get createSellOrderTabFilterCompleted;

  String get createSellOrderTabFilterBankingTransfering;

  String get createSellOrderTabFilterWaitingConfirmation;

  String get createSellOrderTabFilterCancelled;

  String get inviteFriendsPageShareGuideDefault;

  String get buyAreaTitle;

  String get buyAreaDesc;

  String get buyAreaSelectGarden;

  String get buyAreaSelectGardenHint;

  String get buyAreaScope;

  String get buyAreaWholeGarden;

  String get buyAreaBed;

  String get buyAreaPreviewFailed;

  String get buyAreaTreeCount;

  String get buyAreaSubtotal;

  String get buyAreaTotal;

  String buyAreaWillSplit(String count);

  String buyAreaTimeoutNote(String minutes);

  String get buyAreaTermsRequired;

  String get buyAreaCreateFailed;

  String buyAreaBuyButton(String total);

  String buyAreaCreated(String count, String total);

  String buyAreaPayWithin(String minutes);

  String buyAreaOrderN(String n, String total);

  String get buyAreaTrees;

  String get buyAreaPayNow;

  String get buyAreaOpenButton;

  String get buyAreaNeedLogin;

  String get buyAreaWholeGardenShort;

  String buyAreaAgeYears(String years, String year);

  String get buyAreaPerTree;

  String get buyAreaPriceNote;

  String get buyAreaCreating;

  String get buyAreaPayEachNote;

  String get buyAreaExpired;

  String get tradingGuideTitle;

  String get tradingGuideBuyTitle;

  String get tradingGuideBuyS1;

  String get tradingGuideBuyS2;

  String get tradingGuideBuyS3;

  String get tradingGuideBuyS4;

  String get tradingGuideSellTitle;

  String get tradingGuideSellS1;

  String get tradingGuideSellS2;

  String get tradingGuideSellS3;

  String get tradingGuideSellS4;

  String get tradingGuideRequestTitle;

  String get tradingGuideRequestS1;

  String get tradingGuideRequestS2;

  String get tradingGuideNotesTitle;

  String get tradingGuideNotesS1;

  String get tradingGuideNotesS2;

  String get tradingGuideNotesS3;

  String get tradingGuideNotesS4;

  String get createSellOrderPageDurationLabel;

  String createSellOrderPageDurationDays(Object days);

  String get createSellOrderPageDurationHelp;

  String get createSellOrderPageTreeCode;

  String createSellOrderPageDaysLeft(Object days);

  String get createSellOrderPageLastPaid;

  String get createBuyRequestTabFieldPlantType;

  String get createBuyRequestTabPctMarket;

  String createBuyRequestTabMarketRef(Object price);

  String get tradingFloorFilterAge;

  String get tradingFloorFilterPayment;

  String get tradingFloorFilterAll;

  String get tradingFloorYears;

  String get tradingFloorPaymentPoint;

  String get tradingFloorPaymentBanking;

  String get tradingFloorSortLabel;

  String get tradingFloorSortPriceAsc;

  String get tradingFloorSortPriceDesc;

  String get tradingFloorSortNewest;

  String get tradingFloorSortDiscount;

  String get tradingFloorGroupSamePrice;

  String get createSellOrderPageTaxTermsAccept;

  String get createSellOrderPageTaxTermsNote;

  String get createSellOrderPageTaxTermsRequired;

  String get tradeTimelineTitle;

  String get tradeTimelineSubtitle;

  String get tradeTimelineOpen;

  String get tradeTimelineSteps;

  String get tradeTimelineNotFound;

  String get tradeTimelinePrice;

  String get tradeTimelineMethod;

  String get tradeTimelineByPoint;

  String get tradeTimelineByBanking;

  String get tradeTimelineMatchType;

  String get tradeTimelineAuto;

  String get tradeTimelineManual;

  String get tradeTimelineBuyer;

  String get tradeTimelineSeller;

  String get tradeTimelineTransferContent;

  String get tradeTimelineProof;

  String get tradeTimelineReviews;

  String get tradeTimelineNoReviews;

  String get tradeTimelineBuyerRated;

  String get tradeTimelineSellerRated;

  String tradeTimelinePayWithin(int minutes);

  String get tradeTimelineOverdue;

  String get tradeStatusTrading;

  String get tradeStatusCompleted;

  String get tradeStatusCancelled;

  String get reputationNoRating;

  String reputationSuccessRate(int rate);

  String reputationCompletedTrades(int count);

  String get reviewRateSeller;

  String get reviewRateBuyer;

  String reviewsViewAll(Object count);

  String reviewsOfUser(Object name);

  String reviewsSummaryLine(Object avg, Object count, Object completed);

  String get reviewsNoneYet;

  String get reviewsAsSeller;

  String get reviewsAsBuyer;

  String get tradeResumePayment;

  String get sellerRejectProof;

  String get sellerRejectProofTitle;

  String get sellerRejectProofHint;

  String get sellerRejectProofReasonRequired;

  String get sellerCancelTrade;

  String get sellerCancelTradeTitle;

  String get sellerCancelTradeHint;

  String get reviewCriteriaPayFast;

  String get reviewCriteriaPaySlow;

  String get reviewCriteriaBrokePromise;

  String get reviewCriteriaEasyContact;

  String get reviewCriteriaHardContact;

  String get reviewCriteriaNoResponse;

  String get reviewCriteriaConfirmFast;

  String get reviewCriteriaConfirmSlow;

  String get reviewCriteriaChangedMind;

  String get reviewCriteriaNotUnderstand;

  String get reviewCriteriaGoodSupport;

  String get reviewCriteriaNoCoop;

  String get reviewSubtitle;

  String get reviewCommentHint;

  String get reviewSubmit;

  String get reviewSent;

  String get reviewAlready;

  String get reviewLevel1;

  String get reviewLevel2;

  String get reviewLevel3;

  String get reviewLevel4;

  String get reviewLevel5;

  String get complaintsMineTitle;

  String get complaintsEmptyTitle;

  String get complaintsEmptyDesc;

  String get complaintReason;

  String get complaintResult;

  String get complaintWaitingResult;

  String get complaintHistory;

  String get complaintAsBuyer;

  String get complaintAsSeller;

  String get complaintStatusPending;

  String get complaintStatusProcessing;

  String get complaintStatusResolved;

  String get complaintStatusRejected;

  String get complaintActionCreated;

  String get complaintActionStatusChanged;

  String get complaintActionNote;

  String get complaintActionResolved;

  String get complaintActionRejected;

  String get securitySettingsTitle;

  String get securityBiometricTitle;

  String get securityBiometricDesc;

  String get securityBiometricUnavailable;

  String get securityBiometricReason;

  String get securityBiometricEnabled;

  String get securityBiometricDisabled;

  String get securityBiometricFailed;

  String get securityBiometricUnlock;

  String get securityPinTitle;

  String get securityPinDesc;

  String get securityPinOn;

  String get securityPinOff;

  String get securityPinNotSet;

  String get securityPinManage;

  String get securityResetPinTitle;

  String get securityResetPinDesc;

  String get securityResetPinButton;

  String get securityResetPinBiometricReason;

  String get securityResetPinSendFailed;

  String get securityResetPinOtpLabel;

  String get securityResetPinNewLabel;

  String get securityResetPinConfirmLabel;

  String get securityResetPinNeedOtp;

  String get securityResetPinMismatch;

  String get securityResetPinSuccess;

  String get securityResetPinFailed;

  String get commonCancel;

  String createBuyRequestTabBandHint(Object min, Object max);

  String createBuyRequestTabLowestAsk(Object price);

  String createBuyRequestTabOutOfBand(Object min, Object max);

  String get createBuyRequestTabMatchModeLabel;

  String get createBuyRequestTabMatchAuto;

  String get createBuyRequestTabMatchAutoHint;

  String get createBuyRequestTabMatchManual;

  String get createBuyRequestTabMatchManualHint;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'vi'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'vi':
      return AppLocalizationsVi();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
