import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

class AppLocalizationsVi extends AppLocalizations {
  AppLocalizationsVi([String locale = 'vi']) : super(locale);

  @override
  String get appTitle => 'IWEFARM';

  @override
  String get welcome => 'Chào mừng';

  @override
  String get dashboard => 'Bảng điều khiển';

  @override
  String get income => 'Thu nhập';

  @override
  String get expense => 'Chi phí';

  @override
  String get balance => 'Số dư';

  @override
  String get settings => 'Cài đặt';

  @override
  String get darkMode => 'Chế độ tối';

  @override
  String get language => 'Ngôn ngữ';

  @override
  String get vietnamese => 'Tiếng Việt';

  @override
  String get english => 'Tiếng Anh';

  @override
  String get assetPageAppBarTitle => 'Tài sản';

  @override
  String get assetPageLoadingWallet => 'Đang tải thông tin ví...';

  @override
  String get assetPageGenericError => 'Có lỗi xảy ra';

  @override
  String get assetPageRetry => 'Thử lại';

  @override
  String get assetPageHeaderTitle => 'Tài Sản';

  @override
  String get assetPageCurrentBalance => 'Số dư hiện tại';

  @override
  String get assetPagePoints => 'Điểm';

  @override
  String assetPageLastUpdated(Object date) {
    return 'Cập nhật: $date';
  }

  @override
  String get assetPageTransferPoints => 'Chuyển điểm';

  @override
  String get assetPageFeatureDisabled => 'Chức năng này đã bị vô hiệu hóa';

  @override
  String get assetPageTransactionHistory => 'Lịch sử giao dịch';

  @override
  String assetPageDateRange(Object start, Object end) {
    return 'Từ $start đến $end';
  }

  @override
  String get assetPageNoTransactions => 'Chưa có giao dịch';

  @override
  String get assetPageTransactionDetailTitle => 'Chi tiết giao dịch';

  @override
  String get assetPageDetailContent => 'Nội dung';

  @override
  String get assetPageDetailType => 'Loại giao dịch';

  @override
  String get assetPageDetailAmount => 'Số tiền';

  @override
  String get assetPageDetailBalanceAfter => 'Số dư sau giao dịch';

  @override
  String get assetPageDetailTime => 'Thời gian';

  @override
  String get assetPageDetailStatus => 'Trạng thái: ';

  @override
  String get assetPageClose => 'Đóng';

  @override
  String get assetPageFilterByDate => 'Lọc theo ngày';

  @override
  String get assetPageFromDate => 'Từ ngày';

  @override
  String get assetPageSelectStartDate => 'Chọn ngày bắt đầu';

  @override
  String get assetPageToDate => 'Đến ngày';

  @override
  String get assetPageSelectEndDate => 'Chọn ngày kết thúc';

  @override
  String get assetPageCancel => 'Hủy';

  @override
  String get assetPageApply => 'Áp dụng';

  @override
  String get notificationsPageTitle => 'Thông báo';

  @override
  String get notificationsPageEmpty => 'Không có thông báo nào';

  @override
  String get notificationsPageNoRelatedPage =>
      'Thông báo này chưa có trang liên quan';

  @override
  String get plantCellLocationPageTitle => 'Vị trí cây trồng';

  @override
  String get plantCellLocationPageErrorTitle => 'Có lỗi xảy ra';

  @override
  String get plantCellLocationPageRetryButton => 'Thử lại';

  @override
  String get plantCellLocationPageEmpty => 'Không có ô trồng nào';

  @override
  String get plantCellLocationPageTapHint =>
      'Chạm vào ô để xem chi tiết cây trồng và chủ sở hữu';

  @override
  String get plantCellLocationPageStatTotal => 'Tổng số ô';

  @override
  String get plantCellLocationPageStatUsed => 'Đã sử dụng';

  @override
  String get plantCellLocationPageStatAvailable => 'Còn trống';

  @override
  String get plantCellLocationPageLegendEmpty => 'Trống';

  @override
  String get plantCellLocationPageLegendOther => 'Cây khác';

  @override
  String get plantCellLocationPageLegendMine => 'Cây của bạn';

  @override
  String plantCellLocationPageCellNumber(Object number) {
    return 'Ô $number';
  }

  @override
  String get plantCellLocationPageCellMine => 'Cây của bạn';

  @override
  String get plantCellLocationPageCellPlanted => 'Đã trồng';

  @override
  String get plantCellLocationPageBadgeMine => 'Của bạn';

  @override
  String get plantCellLocationPageProductInfoTitle => 'Thông tin cây trồng';

  @override
  String get plantCellLocationPageProductName => 'Tên cây:';

  @override
  String get plantCellLocationPageProductCode => 'Mã cây:';

  @override
  String get plantCellLocationPageProductAge => 'Tuổi:';

  @override
  String plantCellLocationPageProductAgeValue(Object age) {
    return '$age năm';
  }

  @override
  String get plantCellLocationPageProductStatus => 'Trạng thái:';

  @override
  String get plantCellLocationPageProductBirthDate => 'Ngày sinh:';

  @override
  String get plantCellLocationPageConsignor => 'Người bán:';

  @override
  String get plantCellLocationPageCareRenewalDate =>
      'Ngày gia hạn phí CS & BV:';

  @override
  String get plantCellLocationPageImagesLabel => 'Hình ảnh:';

  @override
  String get plantCellLocationPageOwnerInfoTitle => 'Thông tin chủ sở hữu';

  @override
  String get plantCellLocationPageCloseButton => 'Đóng';

  @override
  String get sellerSellOrderDetailPageNoTradingToConfirm =>
      'Không tìm thấy giao dịch để xác nhận';

  @override
  String get sellerSellOrderDetailPageNoTradingId =>
      'Không tìm thấy ID giao dịch';

  @override
  String get sellerSellOrderDetailPageConfirmReceivedTitle =>
      'Xác nhận đã nhận tiền';

  @override
  String get sellerSellOrderDetailPageConfirmReceivedContent =>
      'Bạn có chắc chắn đã nhận được tiền từ người mua? Hành động này không thể hoàn tác.';

  @override
  String get sellerSellOrderDetailPageConfirm => 'Xác nhận';

  @override
  String get sellerSellOrderDetailPageConfirmSuccess => 'Xác nhận thành công!';

  @override
  String get sellerSellOrderDetailPageConfirmFailed =>
      'Xác nhận thất bại. Vui lòng thử lại.';

  @override
  String get sellerSellOrderDetailPageCancelOrderTitle => 'Gỡ tin bán';

  @override
  String get sellerSellOrderDetailPageCancelOrderContent =>
      'Bạn có chắc chắn muốn gỡ tin bán này? Hành động này không thể hoàn tác.';

  @override
  String get sellerSellOrderDetailPageNoSellOrderId =>
      'Không tìm thấy ID tin bán';

  @override
  String get sellerSellOrderDetailPageCancelSuccess => 'Gỡ tin bán thành công';

  @override
  String get sellerSellOrderDetailPageCancelFailed =>
      'Gỡ tin bán thất bại. Vui lòng thử lại.';

  @override
  String get sellerSellOrderDetailPageCancel => 'Hủy';

  @override
  String get sellerSellOrderDetailPageTitle => 'Chi tiết tin bán';

  @override
  String get sellerSellOrderDetailPageLoadFailed =>
      'Không tải được thông tin tin bán';

  @override
  String get sellerSellOrderDetailPageRetry => 'Thử lại';

  @override
  String get sellerSellOrderDetailPageIReceivedMoney => 'Tôi đã nhận được tiền';

  @override
  String get sellerSellOrderDetailPageCancelOrderButton => 'Gỡ tin bán';

  @override
  String get sellerSellOrderDetailPageStatusActive => 'Đang mở bán';

  @override
  String get sellerSellOrderDetailPageStatusCompleted => 'Đã hoàn thành';

  @override
  String get sellerSellOrderDetailPageStatusBankingTransfering =>
      'Đang chuyển khoản';

  @override
  String get sellerSellOrderDetailPageStatusWaitingForConfirmation =>
      'Chờ xác nhận chuyển tiền';

  @override
  String get sellerSellOrderDetailPageStatusCancelled => 'Đã hủy';

  @override
  String get sellerSellOrderDetailPagePaymentBanking =>
      'Chuyển khoản ngân hàng';

  @override
  String get sellerSellOrderDetailPagePaymentPoint => 'Thanh toán bằng điểm';

  @override
  String get sellerSellOrderDetailPagePaymentCash => 'Tiền mặt';

  @override
  String get sellerSellOrderDetailPageServiceCare => 'Chăm sóc';

  @override
  String get sellerSellOrderDetailPageServiceInsurance => 'Bảo vệ';

  @override
  String get sellerSellOrderDetailPageTradingStatusTrading => 'Đang giao dịch';

  @override
  String get sellerSellOrderDetailPageTradingStatusCompleted => 'Đã hoàn thành';

  @override
  String get sellerSellOrderDetailPageTradingStatusCancelled => 'Đã hủy';

  @override
  String sellerSellOrderDetailPageCellNumber(Object number) {
    return 'Ô $number';
  }

  @override
  String get sellerSellOrderDetailPageLocationUnknown =>
      'Vị trí không xác định';

  @override
  String get sellerSellOrderDetailPageProductSection => 'Sản phẩm';

  @override
  String get sellerSellOrderDetailPageAge => 'Tuổi';

  @override
  String sellerSellOrderDetailPageAgeValue(Object age) {
    return '$age tuổi';
  }

  @override
  String get sellerSellOrderDetailPageProductStatus => 'Trạng thái';

  @override
  String get sellerSellOrderDetailPageLocation => 'Vị trí';

  @override
  String get sellerSellOrderDetailPageOrderInfoSection => 'Thông tin tin bán';

  @override
  String get sellerSellOrderDetailPagePrice => 'Giá';

  @override
  String get sellerSellOrderDetailPageQuantity => 'Số lượng';

  @override
  String get sellerSellOrderDetailPageRemainingQuantity => 'Số lượng còn lại';

  @override
  String get sellerSellOrderDetailPageTradingTime => 'Thời gian giao dịch';

  @override
  String sellerSellOrderDetailPageTradingTimeValue(Object minutes) {
    return '$minutes phút';
  }

  @override
  String get sellerSellOrderDetailPageStatus => 'Trạng thái';

  @override
  String get sellerSellOrderDetailPageCreatedAt => 'Ngày tạo';

  @override
  String get sellerSellOrderDetailPagePaymentMethodsSection =>
      'Phương thức thanh toán';

  @override
  String get sellerSellOrderDetailPageServicesSection => 'Phí dịch vụ';

  @override
  String get sellerSellOrderDetailPageServiceCancelled => 'Đã hủy';

  @override
  String get sellerSellOrderDetailPageServiceExpired => 'Hết hạn';

  @override
  String sellerSellOrderDetailPageDaysRemainingExtended(Object days) {
    return 'còn $days ngày (Gia hạn)';
  }

  @override
  String sellerSellOrderDetailPageDaysRemaining(Object days) {
    return 'còn $days ngày';
  }

  @override
  String get sellerSellOrderDetailPageTradingsSection => 'Tin mua hiện có';

  @override
  String get sellerSellOrderDetailPageNoTradings => 'Chưa có giao dịch nào';

  @override
  String sellerSellOrderDetailPageTradingNumber(Object id) {
    return 'Giao dịch #$id';
  }

  @override
  String get sellerSellOrderDetailPageTransferDate => 'Ngày chuyển';

  @override
  String get sellerSellOrderDetailPageTransferCode => 'Mã giao dịch';

  @override
  String get sellerSellOrderDetailPageTransferImage => 'Ảnh chuyển khoản:';

  @override
  String get gardenSelectionPageTitle => 'Chọn vườn trồng';

  @override
  String get gardenSelectionPageErrorTitle => 'Có lỗi xảy ra';

  @override
  String get gardenSelectionPageRetryButton => 'Thử lại';

  @override
  String get gardenSelectionPageEmptyTitle => 'Không có vườn phù hợp';

  @override
  String gardenSelectionPageEmptyMessage(Object age) {
    return 'Hiện tại không có vườn nào có luống phù hợp với tuổi $age của sản phẩm.';
  }

  @override
  String gardenSelectionPageMatchingBeds(Object count) {
    return '$count luống phù hợp';
  }

  @override
  String get personalInfoPageChooseAvatar => 'Chọn ảnh đại diện';

  @override
  String get personalInfoPageCamera => 'Máy ảnh';

  @override
  String get personalInfoPageGallery => 'Thư viện';

  @override
  String personalInfoPageImagePickError(Object error) {
    return 'Lỗi khi chọn ảnh: $error';
  }

  @override
  String get personalInfoPageUpdateSuccess => 'Cập nhật thông tin thành công!';

  @override
  String personalInfoPageUpdateError(Object error) {
    return 'Lỗi cập nhật: $error';
  }

  @override
  String get personalInfoPageManageAddresses => 'Quản lý địa chỉ';

  @override
  String get personalInfoPageNoAddresses => 'Chưa có địa chỉ nào';

  @override
  String get personalInfoPageDefaultAddress => 'Địa chỉ mặc định';

  @override
  String get personalInfoPageSetAsDefault => 'Đặt làm mặc định';

  @override
  String get personalInfoPageEdit => 'Chỉnh sửa';

  @override
  String get personalInfoPageDelete => 'Xóa';

  @override
  String get personalInfoPageSetDefaultSuccess => 'Đã đặt làm địa chỉ mặc định';

  @override
  String get personalInfoPageSetDefaultFailed =>
      'Không thể đặt địa chỉ mặc định. Vui lòng thử lại.';

  @override
  String personalInfoPageSetDefaultError(Object error) {
    return 'Lỗi khi đặt địa chỉ mặc định: $error';
  }

  @override
  String get personalInfoPageDeleteConfirmTitle => 'Xác nhận xóa';

  @override
  String get personalInfoPageDeleteConfirmMessage =>
      'Bạn có chắc chắn muốn xóa địa chỉ này không?';

  @override
  String get personalInfoPageCancel => 'Hủy';

  @override
  String get personalInfoPageDeleteSuccess => 'Đã xóa địa chỉ thành công';

  @override
  String get personalInfoPageDeleteFailed =>
      'Không thể xóa địa chỉ. Vui lòng thử lại.';

  @override
  String personalInfoPageDeleteError(Object error) {
    return 'Lỗi khi xóa địa chỉ: $error';
  }

  @override
  String get personalInfoPageTitle => 'Thông tin cá nhân';

  @override
  String get personalInfoPageLoadError => 'Không thể tải thông tin';

  @override
  String get personalInfoPageRetry => 'Thử lại';

  @override
  String get personalInfoPageSaveChanges => 'Lưu thay đổi';

  @override
  String get personalInfoPageBirthDateRequired => 'Vui lòng nhập ngày sinh.';

  @override
  String get personalInfoPageBirthDateFormat => 'Định dạng phải là dd/mm/yyyy.';

  @override
  String get personalInfoPageBirthDateInvalid => 'Ngày sinh không hợp lệ.';

  @override
  String get personalInfoPageSelectDate => 'Chọn ngày';

  @override
  String get personalInfoPageBirthDate => 'Ngày sinh';

  @override
  String get personalInfoPageOk => 'OK';

  @override
  String get onlineUsersPageTitle => 'Người dùng đang online';

  @override
  String get onlineUsersPageLoadError =>
      'Có lỗi xảy ra khi tải danh sách người dùng online';

  @override
  String get onlineUsersPageRetryButton => 'Thử lại';

  @override
  String get onlineUsersPageEmptyTitle => 'Không có người dùng nào đang online';

  @override
  String get onlineUsersPageEmptySubtitle => 'Hãy thử lại sau';

  @override
  String get onlineUsersPageActiveStatus => 'Đang hoạt động';

  @override
  String get sellOrderDetailPageTitle => 'Chi tiết tin bán';

  @override
  String get sellOrderDetailPageCodeLabel => 'Mã cây';

  @override
  String get sellOrderDetailPageBirthDateLabel => 'Ngày sinh';

  @override
  String get sellOrderDetailPageDaysOld => 'ngày tuổi';

  @override
  String get sellOrderDetailPageSellerLabel => 'Người bán';

  @override
  String get sellOrderDetailPageServicesSection => 'Gói dịch vụ đi kèm';

  @override
  String get sellOrderDetailPageServiceExpiry => 'hạn:';

  @override
  String get sellOrderDetailPageNotFound => 'Không tìm thấy tin bán';

  @override
  String get sellOrderDetailPagePriceLabel => 'Giá';

  @override
  String get sellOrderDetailPageQuantityLabel => 'Số lượng';

  @override
  String sellOrderDetailPageQuantityValue(Object count) {
    return '$count cây';
  }

  @override
  String get sellOrderDetailPagePaymentMethods => 'Phương thức thanh toán';

  @override
  String get sellOrderDetailPageServicesTitle =>
      'Thời gian chăm sóc & bảo vệ còn lại';

  @override
  String get sellOrderDetailPageServiceCancelled => 'Đã hủy';

  @override
  String get sellOrderDetailPageServiceExtended => 'Đã gia hạn';

  @override
  String get sellOrderDetailPageServiceExpired => 'Hết hạn';

  @override
  String sellOrderDetailPageServiceItem(Object name, Object status) {
    return '$name: $status';
  }

  @override
  String get sellOrderDetailPageBuyError => 'Lỗi khi tạo tin mua';

  @override
  String get sellOrderDetailPageMissingBankingInfo =>
      'Thiếu thông tin ngân hàng';

  @override
  String get sellOrderDetailPageUnexpectedResult =>
      'Đã xảy ra kết quả không mong muốn';

  @override
  String get sellOrderDetailPageContinueBuy => 'Tiếp tục mua';

  @override
  String get blogDetailPageCategoryFallback => 'Bài viết';

  @override
  String get blogDetailPageAuthorLabel => 'Tác giả: ';

  @override
  String blogDetailPagePublishedDate(Object date) {
    return 'Ngày đăng: $date';
  }

  @override
  String get blogDetailPageImageLoadError => 'Không thể tải hình ảnh';

  @override
  String get blogGalleryTitle => 'Hình ảnh & video';

  @override
  String blogGalleryCounter(Object images, Object videos) {
    return '$images ảnh · $videos video';
  }

  @override
  String get blogGalleryVideoError =>
      'Không phát được video này. Vui lòng thử lại sau.';

  @override
  String get freeTreeCampaignPageLoadListError =>
      'Không thể tải danh sách cây sâm 1 năm';

  @override
  String get freeTreeCampaignPageOpenFlowError =>
      'Không thể mở flow nhận cây. Vui lòng thử lại.';

  @override
  String get freeTreeCampaignPageIneligibleIdentityNotVerified =>
      'Tài khoản cần được xác nhận ID trước khi nhận cây sâm 1 năm.';

  @override
  String get freeTreeCampaignPageIneligibleAlreadyUsed =>
      'Tài khoản đã sử dụng ưu đãi tặng cây sâm 1 năm.';

  @override
  String get freeTreeCampaignPageIneligibleOutsideFirst100 =>
      'Tài khoản không thuộc nhóm đủ điều kiện của chương trình.';

  @override
  String get freeTreeCampaignPageIneligibleLoginRequired =>
      'Bạn cần đăng nhập bằng tài khoản đã xác nhận ID để nhận ưu đãi.';

  @override
  String get freeTreeCampaignPageIneligibleDefault =>
      'Tài khoản hiện chưa đủ điều kiện nhận ưu đãi tặng cây.';

  @override
  String get freeTreeCampaignPageButtonEnded => 'Chương trình đã kết thúc';

  @override
  String get freeTreeCampaignPageEndedMessage =>
      'Chương trình tặng cây sâm 1 năm đã kết thúc. Cảm ơn quý khách đã quan tâm — vui lòng theo dõi các chương trình tiếp theo của iWE FARM.';

  @override
  String get freeTreeCampaignPageTitle => 'Nhận cây sâm 1 năm';

  @override
  String get freeTreeCampaignPageEmpty => 'Hiện chưa có cây đủ điều kiện';

  @override
  String get freeTreeCampaignPageHeaderTitle => 'Tặng cây sâm 1 năm';

  @override
  String get freeTreeCampaignPageHeaderDescription =>
      'Chọn một cây sâm 1 năm, chọn đủ gói chăm sóc và bảo vệ cây để nhận ưu đãi.';

  @override
  String freeTreeCampaignPageRemainingCount(Object count) {
    return 'Còn $count suất nhận cây';
  }

  @override
  String get freeTreeCampaignPageTreeLabel => 'Cây sâm 1 năm';

  @override
  String get freeTreeCampaignPageButtonOpening => 'Đang mở...';

  @override
  String get freeTreeCampaignPageButtonReceive => 'Nhận cây';

  @override
  String get freeTreeCampaignPageButtonVerify => 'Xác thực để nhận';

  @override
  String get freeTreeCampaignPageButtonIneligible => 'Chưa đủ điều kiện';

  @override
  String get freeTreeCampaignPageButtonOutOfStock => 'Hết cây';

  @override
  String get transferSuccessScreenAppBarTitle => 'Giao dịch thành công';

  @override
  String get transferSuccessScreenHeaderTitle => 'Chuyển tiền thành công!';

  @override
  String get transferSuccessScreenTransactionIdLabel => 'Mã giao dịch';

  @override
  String get transferSuccessScreenTimeLabel => 'Thời gian';

  @override
  String get transferSuccessScreenBalanceAfterLabel => 'Số dư sau GD';

  @override
  String get transferSuccessScreenRecipientInfoTitle => 'Thông tin người nhận';

  @override
  String get transferSuccessScreenMessageTitle => 'Lời nhắn';

  @override
  String get transferSuccessScreenCopiedSnackBar => 'Đã sao chép mã giao dịch';

  @override
  String get transferSuccessScreenHomeButton => 'Về trang chủ';

  @override
  String addAddressPageLoadProvincesError(Object error) {
    return 'Lỗi khi tải dữ liệu tỉnh thành: $error';
  }

  @override
  String get addAddressPageSelectLocationError =>
      'Vui lòng chọn tỉnh/thành phố và phường/xã';

  @override
  String get addAddressPageUpdateSuccess => 'Cập nhật địa chỉ thành công!';

  @override
  String get addAddressPageAddSuccess => 'Thêm địa chỉ thành công!';

  @override
  String addAddressPageAddErrorWithCode(Object code) {
    return 'Lỗi khi thêm địa chỉ ($code)';
  }

  @override
  String get addAddressPageServerFormatError =>
      'Lỗi định dạng dữ liệu từ server. Vui lòng thử lại sau.';

  @override
  String addAddressPageAddError(Object error) {
    return 'Lỗi khi thêm địa chỉ: $error';
  }

  @override
  String get addAddressPageEditTitle => 'Chỉnh sửa địa chỉ';

  @override
  String get addAddressPageAddTitle => 'Thêm địa chỉ mới';

  @override
  String get addAddressPageNameLabel => 'Họ tên người nhận';

  @override
  String get addAddressPageNameRequired => 'Vui lòng nhập họ tên';

  @override
  String get addAddressPagePhoneLabel => 'Số điện thoại';

  @override
  String get addAddressPagePhoneRequired => 'Vui lòng nhập số điện thoại';

  @override
  String get addAddressPagePhoneInvalid => 'Số điện thoại không hợp lệ';

  @override
  String get addAddressPageDetailAddressLabel => 'Địa chỉ chi tiết';

  @override
  String get addAddressPageDetailAddressHint => 'Số nhà, tên đường...';

  @override
  String get addAddressPageDetailAddressRequired =>
      'Vui lòng nhập địa chỉ chi tiết';

  @override
  String get addAddressPageAreaLabel => 'Khu vực';

  @override
  String get addAddressPageSelectProvinceHint => 'Chọn tỉnh/thành phố';

  @override
  String get addAddressPageSelectWardHint => 'Chọn phường/xã';

  @override
  String get addAddressPageSearchHint => 'Tìm kiếm...';

  @override
  String get addAddressPageNoResults => 'Không tìm thấy kết quả';

  @override
  String get addAddressPageSetAsDefault => 'Đặt làm địa chỉ mặc định';

  @override
  String get addAddressPagePreviewTitle => 'Xem trước địa chỉ';

  @override
  String get addAddressPageReceiverNamePlaceholder => 'Tên người nhận';

  @override
  String get addAddressPageDefaultBadge => 'Địa chỉ mặc định';

  @override
  String get addAddressPageUpdateButton => 'Cập nhật địa chỉ';

  @override
  String get addAddressPageSaveButton => 'Lưu địa chỉ';

  @override
  String get dashboardPageOfferRemainingLabel => 'Ưu đãi còn suất';

  @override
  String get dashboardPageGiftFirstCustomers =>
      'Tặng ngay cây sâm 1 năm cho 1000 khách hàng đầu tiên';

  @override
  String dashboardPageVerifyIdentityPrompt(Object count) {
    return 'Bạn cần xác minh CCCD trước khi nhận cây. Bấm để hoàn tất xác minh và giữ cơ hội nhận ưu đãi. Còn $count suất.';
  }

  @override
  String dashboardPageClaimTreePrompt(Object count) {
    return 'Bấm Nhận cây để chọn cây sâm 1 năm và hoàn tất các bước nhận ưu đãi. Còn $count suất.';
  }

  @override
  String get dashboardPageLaterButton => 'Để sau';

  @override
  String get dashboardPageVerifyToClaimButton => 'Xác minh để nhận';

  @override
  String get dashboardPageLoadCategoriesError =>
      'Không thể tải danh mục. Vui lòng thử lại.';

  @override
  String get dashboardPageLoadProductsError =>
      'Không thể tải sản phẩm. Vui lòng thử lại.';

  @override
  String get dashboardPageBuyTreeAction => 'Mua cây';

  @override
  String get dashboardPageStoreAction => 'Cửa hàng';

  @override
  String get dashboardPagePromotionAction => 'Khuyến mãi';

  @override
  String get dashboardPageInviteFriendsAction => 'Mời bạn bè';

  @override
  String get dashboardPageInformationTitle => 'Thông tin';

  @override
  String get dashboardPageViewAll => 'Xem tất cả';

  @override
  String get phoneRegisterPagePleaseEnterFullName => 'Vui lòng nhập họ tên';

  @override
  String get phoneRegisterPagePleaseEnterPhone => 'Vui lòng nhập số điện thoại';

  @override
  String get phoneRegisterPageInvalidPhone => 'Số điện thoại không hợp lệ';

  @override
  String get phoneRegisterPageVerificationFailed => 'Xác thực thất bại';

  @override
  String get phoneRegisterPageTooManyRequests =>
      'Quá nhiều yêu cầu. Vui lòng thử lại sau';

  @override
  String get phoneRegisterPageQuotaExceeded =>
      'Đã vượt quá giới hạn SMS. Vui lòng thử lại sau';

  @override
  String get phoneRegisterPageNetworkError =>
      'Lỗi kết nối mạng. Vui lòng kiểm tra internet';

  @override
  String get phoneRegisterPageInternalErrorCode39 =>
      'Lỗi nội bộ xác thực (mã 39). Có thể do cấu hình Play Integrity / reCAPTCHA hoặc thiếu SHA fingerprints trong Firebase.\nVui lòng kiểm tra SHA-1/ SHA-256 trong Firebase Console, thử trên thiết bị thật (có Play Store) hoặc thêm số điện thoại thử nghiệm trong Firebase Console.';

  @override
  String phoneRegisterPageVerificationFailedWithReason(Object reason) {
    return 'Xác thực thất bại: $reason';
  }

  @override
  String phoneRegisterPageAuthErrorWithReason(Object reason) {
    return 'Lỗi xác thực: $reason';
  }

  @override
  String get phoneRegisterPageAppNotAuthorized =>
      'Ứng dụng chưa được cấu hình đúng trên Firebase Console. Vui lòng liên hệ hỗ trợ.';

  @override
  String get phoneRegisterPagePhoneNotConfigured =>
      'Chức năng đăng ký bằng số điện thoại chưa được cấu hình. Vui lòng sử dụng đăng ký bằng email.';

  @override
  String get phoneRegisterPageNoticeTitle => 'Thông báo';

  @override
  String get phoneRegisterPagePhoneUpdatingContent =>
      'Tính năng đăng ký bằng số điện thoại đang được cập nhật.\n\nVui lòng sử dụng đăng ký bằng email để tiếp tục.';

  @override
  String get phoneRegisterPageClose => 'Đóng';

  @override
  String get phoneRegisterPageRegisterWithEmail => 'Đăng ký bằng Email';

  @override
  String get phoneRegisterPageSendOtpError =>
      'Lỗi khi gửi OTP IWEFARM. Vui lòng thử lại.';

  @override
  String get phoneRegisterPageOtpSent =>
      'Mã OTP IWEFARM đã được gửi đến số điện thoại của bạn';

  @override
  String get phoneRegisterPageRegisterSuccess => 'Đăng ký thành công!';

  @override
  String get phoneRegisterPageRegisterFailed => 'Đăng ký thất bại';

  @override
  String phoneRegisterPageSignInErrorWithReason(Object reason) {
    return 'Lỗi khi xác thực: $reason';
  }

  @override
  String get phoneRegisterPageEnterOtpTitle => 'Nhập mã OTP IWEFARM';

  @override
  String phoneRegisterPageOtpSentToPhone(Object phone) {
    return 'Mã OTP IWEFARM đã được gửi đến số điện thoại $phone';
  }

  @override
  String get phoneRegisterPageOtpLabel => 'Mã OTP';

  @override
  String get phoneRegisterPageOtpHint => '6 chữ số';

  @override
  String get phoneRegisterPageCancel => 'Hủy';

  @override
  String get phoneRegisterPageResend => 'Gửi lại';

  @override
  String get phoneRegisterPageEnterOtp6Digits =>
      'Vui lòng nhập mã OTP IWEFARM 6 chữ số';

  @override
  String get phoneRegisterPageInvalidSession => 'Phiên xác thực không hợp lệ';

  @override
  String get phoneRegisterPageConfirm => 'Xác nhận';

  @override
  String get phoneRegisterPageTitle => 'Đăng ký bằng số điện thoại';

  @override
  String get phoneRegisterPageInfoText =>
      'Chúng tôi sẽ gửi mã OTP để xác thực số điện thoại của bạn';

  @override
  String get phoneRegisterPageFullNameLabel => 'Họ tên';

  @override
  String get phoneRegisterPagePhoneLabel => 'Số điện thoại';

  @override
  String get phoneRegisterPageInviteCodeLabel => 'Mã mời (nếu có)';

  @override
  String get phoneRegisterPageSendOtpButton => 'Gửi mã OTP IWEFARM';

  @override
  String get phoneRegisterPageNoteLabel => 'Lưu ý:';

  @override
  String get phoneRegisterPageNoteInternational =>
      '• Nhập số điện thoại quốc tế gồm mã quốc gia';

  @override
  String get phoneRegisterPageNoteExample =>
      '• Ví dụ: 0912345678, +84912345678, +14155552671';

  @override
  String get tradingFloorPageEmptyTitle => 'Chưa có tin bán nào';

  @override
  String get tradingFloorPageEmptySubtitle => 'Hiện tại chưa có tin bán nào';

  @override
  String get tradingFloorPageBuyButton => 'Mua';

  @override
  String get tradingFloorPageUnavailableButton => 'Không';

  @override
  String tradingFloorPageMonthsAgo(Object count) {
    return '$count tháng trước';
  }

  @override
  String tradingFloorPageDaysAgo(Object count) {
    return '$count ngày trước';
  }

  @override
  String tradingFloorPageHoursAgo(Object count) {
    return '$count giờ trước';
  }

  @override
  String tradingFloorPageMinutesAgo(Object count) {
    return '$count phút trước';
  }

  @override
  String get tradingFloorPageJustNow => 'Vừa xong';

  @override
  String tradingFloorPageProcessingBuy(Object quantity, Object seller) {
    return 'Đang xử lý mua $quantity cây từ $seller';
  }

  @override
  String get chatPageErrorLoadMessages => 'Có lỗi xảy ra khi tải tin nhắn';

  @override
  String get chatPageErrorSendMessage => 'Có lỗi xảy ra khi gửi tin nhắn';

  @override
  String get chatPageErrorDeleteMessage => 'Có lỗi xảy ra khi xóa tin nhắn';

  @override
  String get chatPageDeleteMessageTitle => 'Xóa tin nhắn';

  @override
  String get chatPageDeleteMessageContent =>
      'Bạn có chắc chắn muốn xóa tin nhắn này?';

  @override
  String get chatPageCancel => 'Hủy';

  @override
  String get chatPageDelete => 'Xóa';

  @override
  String get chatPageOnlineStatus => 'Đang hoạt động';

  @override
  String get chatPageRetry => 'Thử lại';

  @override
  String get chatPageInputHint => 'Nhập tin nhắn...';

  @override
  String get documentPageTitle => 'Giấy tờ tùy thân';

  @override
  String get documentPageLoadError => 'Không thể tải thông tin';

  @override
  String get documentPageRetry => 'Thử lại';

  @override
  String get documentPageEmptyTitle => 'Chưa có giấy tờ tùy thân';

  @override
  String get documentPageEmptySubtitle =>
      'Thêm giấy tờ tùy thân để xác minh tài khoản';

  @override
  String get documentPageAddButton => 'Thêm giấy tờ';

  @override
  String documentPageIdNumberLabel(Object number) {
    return 'Số: $number';
  }

  @override
  String get documentPageImagesSection => 'Hình ảnh giấy tờ';

  @override
  String get documentPageFrontSide => 'Mặt trước';

  @override
  String get documentPageBackSide => 'Mặt sau';

  @override
  String get documentPageReuploadButton => 'Tải lên giấy tờ mới';

  @override
  String get documentPageInfoApproved =>
      'Giấy tờ tùy thân đã được xác minh. Liên hệ hỗ trợ nếu cần thay đổi thông tin.';

  @override
  String get documentPageInfoRejected =>
      'Giấy tờ tùy thân đã bị từ chối. Vui lòng liên hệ hỗ trợ để biết thêm chi tiết hoặc tải lên lại.';

  @override
  String get documentPageInfoPending =>
      'Giấy tờ tùy thân đang chờ admin duyệt. Quá trình này có thể mất vài ngày làm việc.';

  @override
  String documentPagePickImageError(Object error) {
    return 'Lỗi khi chọn ảnh: $error';
  }

  @override
  String get documentPageOcrSuccess =>
      'Đã tự điền thông tin từ ảnh. Vui lòng kiểm tra lại.';

  @override
  String get documentPageOcrFailed => 'Không OCR được ảnh giấy tờ';

  @override
  String get documentPageMissingImages =>
      'Vui lòng chọn đầy đủ ảnh mặt trước và mặt sau';

  @override
  String get documentPageMustAcceptTerms =>
      'Vui lòng xác nhận điều khoản trách nhiệm khi tải lên giấy tờ';

  @override
  String get documentPageUploadSuccess => 'Tải lên thành công!';

  @override
  String get documentPageUploadFailed => 'Tải lên thất bại';

  @override
  String get documentPageUploadSuccessReload =>
      'Tải lên thành công. Vui lòng tải lại trang xác minh.';

  @override
  String get documentPageSheetAddTitle => 'Thêm giấy tờ tùy thân';

  @override
  String get documentPageRejectedNote =>
      'Giấy tờ trước đã bị từ chối. Vui lòng tải lên giấy tờ mới.';

  @override
  String get documentPagePrefilledInfo =>
      'Thông tin loại giấy tờ và số đã được điền sẵn. Vui lòng chọn ảnh mới để tải lên.';

  @override
  String get documentPageFrontImageLabel => 'Ảnh mặt trước';

  @override
  String get documentPagePickFrontImage => 'Chọn ảnh mặt trước';

  @override
  String get documentPageBackImageLabel => 'Ảnh mặt sau';

  @override
  String get documentPagePickBackImage => 'Chọn ảnh mặt sau';

  @override
  String get documentPagePickBothHint =>
      'Chọn đủ ảnh mặt trước và mặt sau để kiểm tra thông tin trước khi tải lên.';

  @override
  String get documentPageOcrLoading => 'Đang đọc thông tin từ ảnh giấy tờ...';

  @override
  String get documentPageTypeLabel => 'Loại giấy tờ';

  @override
  String get documentPageIdNumberFieldLabel => 'Số giấy tờ';

  @override
  String get documentPageIdNumberHint => 'Nhập số giấy tờ';

  @override
  String get documentPageIdNumberRequired => 'Quý khách cần điền Số giấy tờ';

  @override
  String get documentPageIdNumberTooShort =>
      'Số giấy tờ phải có ít nhất 8 ký tự';

  @override
  String get documentPageFullNameLabel => 'Họ và tên';

  @override
  String get documentPageFullNameHint => 'Nhập họ và tên';

  @override
  String get documentPageDobLabel => 'Ngày sinh';

  @override
  String get documentPageDateHint => 'dd/mm/yyyy';

  @override
  String get documentPageGenderLabel => 'Giới tính';

  @override
  String get documentPageGenderHint => 'Nam/Nữ';

  @override
  String get documentPageAddressLabel => 'Địa chỉ thường trú';

  @override
  String get documentPageAddressHint => 'Nhập địa chỉ thường trú';

  @override
  String get documentPageIssueDateLabel => 'Ngày cấp';

  @override
  String get documentPageExpiryDateLabel => 'Ngày hết hạn';

  @override
  String get documentPageIssuePlaceLabel => 'Nơi cấp';

  @override
  String get documentPageIssuePlaceHint => 'Nhập nơi cấp';

  @override
  String get documentPageTermsDisclaimer =>
      'Khách hàng chịu trách nhiệm về tính chính xác của thông tin và ảnh giấy tờ đã tải lên. IWEFARM không chịu trách nhiệm đối với sai sót, giả mạo hoặc thông tin không chính xác do khách hàng cung cấp.';

  @override
  String get documentPageTermsConsent =>
      'Tôi xác nhận thông tin giấy tờ là chính xác và đồng ý với điều khoản trách nhiệm, miễn trừ trách nhiệm nếu sai sót phát sinh từ phía khách hàng.';

  @override
  String get documentPageUploadButton => 'Tải lên';

  @override
  String documentPageFieldRequired(Object label) {
    return 'Quý khách cần điền $label';
  }

  @override
  String get documentPageDateFormatError => 'Định dạng phải là dd/mm/yyyy';

  @override
  String get processedProductDetailPageCartFetchError =>
      'Không thể lấy thông tin giỏ hàng';

  @override
  String processedProductDetailPageGenericError(Object error) {
    return 'Có lỗi xảy ra: $error';
  }

  @override
  String get processedProductDetailPageQuantityDialogTitle => 'Nhập số lượng';

  @override
  String get processedProductDetailPageQuantityHint => 'Nhập số lượng';

  @override
  String processedProductDetailPageRemainingStock(Object count) {
    return 'Còn $count';
  }

  @override
  String get processedProductDetailPageCancel => 'Hủy';

  @override
  String get processedProductDetailPageConfirm => 'Xác nhận';

  @override
  String processedProductDetailPageInStock(Object count) {
    return 'Còn hàng: $count sản phẩm';
  }

  @override
  String get processedProductDetailPageOutOfStock => 'Hết hàng';

  @override
  String get processedProductDetailPageDescriptionTitle => 'Mô tả sản phẩm';

  @override
  String get processedProductDetailPageProductCode => 'Mã sản phẩm';

  @override
  String get processedProductDetailPageStockStatus => 'Tình trạng kho';

  @override
  String processedProductDetailPageStockAvailable(Object count) {
    return '$count sản phẩm có sẵn';
  }

  @override
  String get processedProductDetailPageLoginRequiredTitle =>
      'Yêu cầu đăng nhập';

  @override
  String get processedProductDetailPageLoginRequiredAddToCart =>
      'Bạn cần đăng nhập để thêm sản phẩm vào giỏ hàng.';

  @override
  String get processedProductDetailPageLogin => 'Đăng nhập';

  @override
  String processedProductDetailPageAddedToCart(Object name, Object quantity) {
    return '$name (x$quantity) đã được thêm vào giỏ hàng!';
  }

  @override
  String get processedProductDetailPageLoginRequiredBuy =>
      'Bạn cần đăng nhập để mua sản phẩm.';

  @override
  String get processedProductDetailPageBuyNow => 'Mua ngay';

  @override
  String get processedProductDetailPageNoDescription => 'Không có mô tả';

  @override
  String get processedProductDetailPageCollapse => 'Thu gọn';

  @override
  String get processedProductDetailPageSeeMore => 'Xem thêm';

  @override
  String get preOrderPageTitle => 'Xác nhận đơn hàng';

  @override
  String get preOrderPageOrderSummary => 'Tóm tắt đơn hàng';

  @override
  String get preOrderPageCustomerInfo => 'Thông tin khách hàng';

  @override
  String preOrderPageInsufficientPointsSwitched(Object name) {
    return 'Số dư điểm không đủ cho đơn hàng này, đã chuyển sang $name.';
  }

  @override
  String preOrderPageErrorLoadingPaymentMethods(Object error) {
    return 'Lỗi khi tải phương thức thanh toán: $error';
  }

  @override
  String get preOrderPageQuantityUpdated => 'Đã cập nhật số lượng';

  @override
  String preOrderPageUpdateError(Object error) {
    return 'Lỗi khi cập nhật: $error';
  }

  @override
  String get preOrderPageEnterQuantity => 'Nhập số lượng';

  @override
  String preOrderPageStockRemaining(Object count) {
    return 'Còn $count';
  }

  @override
  String get preOrderPageCancel => 'Huỷ';

  @override
  String get preOrderPageConfirm => 'Xác nhận';

  @override
  String get preOrderPageEnterShippingAddress =>
      'Vui lòng nhập địa chỉ giao hàng';

  @override
  String get preOrderPageReadAndAgreeContract =>
      'Vui lòng đọc và đồng ý hợp đồng trước khi đặt hàng';

  @override
  String get preOrderPageSelectPaymentMethod => 'Chọn phương thức thanh toán';

  @override
  String get preOrderPageInsufficientPointsSelectOther =>
      'Số dư điểm không đủ, vui lòng chọn phương thức thanh toán khác.';

  @override
  String get preOrderPageSelectShippingMethod => 'Chọn phương thức vận chuyển';

  @override
  String get preOrderPageConfirmPayment => 'Xác nhận thanh toán';

  @override
  String get preOrderPageEnterPinForPointPayment =>
      'Nhập mã PIN để xác nhận thanh toán bằng điểm';

  @override
  String get preOrderPageIncorrectPin =>
      'PIN không chính xác. Vui lòng thử lại.';

  @override
  String preOrderPageOrderFailed(Object error) {
    return 'Đặt hàng thất bại: $error';
  }

  @override
  String preOrderPageCareFeeLine(Object years, Object price, Object quantity) {
    return '• Chăm sóc $years năm: $price VND x$quantity';
  }

  @override
  String preOrderPageInsuranceFeeLine(
    Object years,
    Object price,
    Object quantity,
  ) {
    return '• Bảo vệ cây $years năm: $price VND x$quantity';
  }

  @override
  String get preOrderPageGiftOnePlantPromo => '• Ưu đãi tặng 1 cây';

  @override
  String preOrderPageFeePerYearLine(
    Object label,
    Object price,
    Object quantity,
  ) {
    return '• $label/năm: $price VND x$quantity';
  }

  @override
  String get preOrderPageSubtotalLabel => 'Tổng tiền hàng:';

  @override
  String get preOrderPageShippingFeeLabel => 'Phí vận chuyển:';

  @override
  String preOrderPageTotalFeeLabel(Object label) {
    return 'Tổng $label:';
  }

  @override
  String preOrderPageVatLabelWithPercent(Object label) {
    return '$label (10%):';
  }

  @override
  String get preOrderPageGrandTotalLabel => 'Tổng cộng:';

  @override
  String get orderBreakdownBought => 'Số cây mua';

  @override
  String get orderBreakdownGift => 'Số cây tặng';

  @override
  String get orderBreakdownTotalOwned => 'Tổng số cây sở hữu';

  @override
  String get orderBreakdownTotalPaid => 'Tổng tiền thanh toán (đã gồm VAT)';

  @override
  String orderBreakdownPointsRefund(Object amount) {
    return 'Phần quà chưa đủ 1 cây được hoàn $amount vào ví điểm';
  }

  @override
  String get preOrderPageFullNameLabel => 'Họ tên *';

  @override
  String get preOrderPageEnterFullName => 'Vui lòng nhập họ tên';

  @override
  String get preOrderPagePhoneLabel => 'Số điện thoại *';

  @override
  String get preOrderPageEnterPhone => 'Vui lòng nhập số điện thoại';

  @override
  String get preOrderPageInvalidPhone => 'Số điện thoại không hợp lệ';

  @override
  String get preOrderPageInvalidEmail => 'Email không hợp lệ';

  @override
  String get preOrderPageShippingAddressLabel => 'Địa chỉ giao hàng *';

  @override
  String preOrderPageAddressDefaultSuffix(Object address) {
    return '$address (Mặc định)';
  }

  @override
  String get preOrderPageEnterNewAddress => 'Nhập địa chỉ mới...';

  @override
  String get preOrderPageSelectShippingAddress =>
      'Vui lòng chọn địa chỉ giao hàng';

  @override
  String get preOrderPageNewAddressLabel => 'Nhập địa chỉ mới *';

  @override
  String get preOrderPageShippingMethod => 'Phương thức vận chuyển';

  @override
  String get preOrderPageNoShippingMethods => 'Không có phương thức vận chuyển';

  @override
  String preOrderPageShippingDuration(Object duration) {
    return 'Thời gian: $duration';
  }

  @override
  String get preOrderPagePaymentMethod => 'Phương thức thanh toán';

  @override
  String get preOrderPageNoPaymentMethods => 'Không có phương thức thanh toán';

  @override
  String get preOrderPageInsufficientPoints => 'Không đủ điểm';

  @override
  String get preOrderPageInsufficientPointsForOrder =>
      'Số dư điểm không đủ để thanh toán đơn hàng này.';

  @override
  String get preOrderPageInsufficientPointsWarning =>
      'Số dư điểm hiện tại không đủ cho đơn hàng này. Vui lòng chọn hình thức thanh toán khác.';

  @override
  String get preOrderPagePaymentSameDayReminder =>
      'Vui lòng thanh toán trong ngày. Đơn sẽ tự hủy khi qua ngày.';

  @override
  String get preOrderPageNoteLabel => 'Ghi chú';

  @override
  String get preOrderPageCheckout => 'Thanh toán';

  @override
  String get createBuyRequestTabStatusActive => 'Đang chờ khớp';

  @override
  String get createBuyRequestTabStatusPartiallyMatched => 'Khớp một phần';

  @override
  String get createBuyRequestTabStatusMatched => 'Đã khớp, chờ thanh toán';

  @override
  String get createBuyRequestTabStatusCompleted => 'Hoàn thành';

  @override
  String get createBuyRequestTabStatusCancelled => 'Đã hủy';

  @override
  String get createBuyRequestTabPaymentBanking => 'Chuyển khoản';

  @override
  String get createBuyRequestTabPaymentPoint => 'Ví điểm';

  @override
  String get createBuyRequestTabCreateSuccess => 'Tạo tin mua thành công';

  @override
  String get createBuyRequestTabCreateFailed => 'Tạo tin mua thất bại';

  @override
  String get createBuyRequestTabCancelDialogTitle => 'Hủy tin mua';

  @override
  String get createBuyRequestTabCancelDialogContent =>
      'Bạn chắc chắn muốn hủy tin mua này?';

  @override
  String get createBuyRequestTabCancelConfirm => 'Hủy';

  @override
  String get createBuyRequestTabCancelSuccess => 'Đã hủy tin mua';

  @override
  String get createBuyRequestTabCancelFailed => 'Hủy tin mua thất bại';

  @override
  String get createBuyRequestTabAddBankBeforeSell =>
      'Vui lòng thêm tài khoản ngân hàng trước khi bán';

  @override
  String get createBuyRequestTabSellDialogTitle => 'Bán vào tin mua';

  @override
  String createBuyRequestTabSellDialogContent(Object name, Object price) {
    return 'Bán cây $name với giá $price?';
  }

  @override
  String get createBuyRequestTabSellConfirm => 'Xác nhận';

  @override
  String get createBuyRequestTabSellSuccess => 'Đã bán vào tin mua';

  @override
  String get createBuyRequestTabSellFailed => 'Bán vào tin mua thất bại';

  @override
  String get createBuyRequestTabClose => 'Đóng';

  @override
  String get createBuyRequestTabMyRequestsHeader => 'Tin mua của tôi';

  @override
  String get createBuyRequestTabNoMyRequests => 'Bạn chưa tạo tin mua nào';

  @override
  String get createBuyRequestTabMatchedHeader => 'Tin mua phù hợp để bán';

  @override
  String get createBuyRequestTabNoMatchedRequests =>
      'Chưa có tin mua khớp với cây của bạn';

  @override
  String get createBuyRequestTabFormTitle => 'Tạo tin mua';

  @override
  String get createBuyRequestTabFieldAge => 'Tuổi cây';

  @override
  String get createBuyRequestTabHintOptional => 'Tùy chọn';

  @override
  String get createBuyRequestTabFieldStatus => 'Trạng thái';

  @override
  String get createBuyRequestTabStatusHealthy => 'Cây khỏe';

  @override
  String get createBuyRequestTabStatusFlowering => 'Cây đang ra hoa';

  @override
  String get createBuyRequestTabStatusAny => 'Không yêu cầu';

  @override
  String get createBuyRequestTabValidatorAge =>
      'Vui lòng chọn tuổi cây muốn mua';

  @override
  String get createBuyRequestTabFieldPrice => 'Giá mua mỗi cây';

  @override
  String get createBuyRequestTabHintPrice => 'VD: 25,000,000';

  @override
  String get createBuyRequestTabValidatorPrice => 'Vui lòng nhập giá mua';

  @override
  String get createBuyRequestTabFieldQuantity => 'Số lượng';

  @override
  String get createBuyRequestTabValidatorQuantity => 'Nhập số lượng';

  @override
  String get createBuyRequestTabFieldTradingTime =>
      'Thời gian giao dịch (phút)';

  @override
  String get createBuyRequestTabValidatorTradingTime => 'Nhập số phút';

  @override
  String get createBuyRequestTabFieldPayment => 'Thanh toán';

  @override
  String get createBuyRequestTabFieldNote => 'Ghi chú';

  @override
  String get createBuyRequestTabHintNote => 'Yêu cầu thêm nếu có';

  @override
  String get createBuyRequestTabSubmitting => 'Đang tạo...';

  @override
  String get createBuyRequestTabSubmitButton => 'Tạo tin mua';

  @override
  String get createBuyRequestTabCancel => 'Hủy';

  @override
  String get createBuyRequestTabSell => 'Bán';

  @override
  String createBuyRequestTabMatchingCount(Object count) {
    return 'Có $count cây phù hợp';
  }

  @override
  String createBuyRequestTabQuantityPayment(
    Object remaining,
    Object quantity,
    Object payment,
  ) {
    return 'SL: $remaining/$quantity • $payment';
  }

  @override
  String createBuyRequestTabAgeYears(Object age) {
    return '$age tuổi';
  }

  @override
  String createBuyRequestTabMinutes(Object minutes) {
    return '$minutes phút';
  }

  @override
  String createBuyRequestTabBuyer(Object name) {
    return 'Người mua: $name';
  }

  @override
  String get createBuyRequestTabPickerTitle => 'Chọn cây để bán';

  @override
  String createBuyRequestTabMatchedPrice(Object price) {
    return 'Giá khớp: $price';
  }

  @override
  String get createBuyRequestTabReceivingAccount => 'Tài khoản nhận tiền';

  @override
  String get createBuyRequestTabBankDefault => 'Ngân hàng';

  @override
  String createBuyRequestTabPlantNumber(Object id) {
    return 'Cây #$id';
  }

  @override
  String createBuyRequestTabProductAgeStatus(Object age, Object status) {
    return '$age tuổi • $status';
  }

  @override
  String createBuyRequestTabBasePrice(Object price) {
    return 'Giá gốc: $price';
  }

  @override
  String get searchUserDialogEmptyEmailError => 'Vui lòng nhập email';

  @override
  String get searchUserDialogTitle => 'Tìm người dùng';

  @override
  String get searchUserDialogEmailLabel => 'Email/SĐT';

  @override
  String get searchUserDialogEmailHint =>
      'Nhập email hoặc số điện thoại người dùng';

  @override
  String get searchUserDialogCancelButton => 'Hủy';

  @override
  String get searchUserDialogStartChatButton => 'Bắt đầu chat';

  @override
  String get searchUserDialogSearchButton => 'Tìm kiếm';

  @override
  String plantDetailScreenLoadError(Object error) {
    return 'Không thể tải thông tin cây trồng: $error';
  }

  @override
  String get plantDetailScreenLoading => 'Đang tải thông tin cây trồng...';

  @override
  String get plantDetailScreenGenericError => 'Có lỗi xảy ra';

  @override
  String get plantDetailScreenRetry => 'Thử lại';

  @override
  String get plantDetailScreenNoImages => 'Chưa có hình ảnh';

  @override
  String get plantDetailScreenBasicInfo => 'Thông tin cơ bản';

  @override
  String get plantDetailScreenPlantName => 'Tên cây';

  @override
  String get plantDetailScreenDescription => 'Mô tả';

  @override
  String get plantDetailScreenAge => 'Tuổi';

  @override
  String get plantDetailScreenCurrentValue => 'Giá trị hiện tại';

  @override
  String get plantDetailScreenBasePrice => 'Giá gốc';

  @override
  String get plantDetailScreenServiceFee => 'Phí dịch vụ';

  @override
  String get plantDetailScreenQuantity => 'Số lượng';

  @override
  String get plantDetailScreenStatus => 'Trạng thái';

  @override
  String get plantDetailScreenStatusActive => 'Hoạt động';

  @override
  String get plantDetailScreenStatusInactive => 'Không hoạt động';

  @override
  String get plantDetailScreenHarvestPlant => 'Thu hoạch cây';

  @override
  String get plantDetailScreenProcessing => 'Đang xử lý...';

  @override
  String get plantDetailScreenHarvest => 'Thu hoạch';

  @override
  String get plantDetailScreenPlantingLocation => 'Vị trí trồng';

  @override
  String get plantDetailScreenGarden => 'Vườn';

  @override
  String get plantDetailScreenBed => 'Luống';

  @override
  String get plantDetailScreenCell => 'Ô';

  @override
  String get plantDetailScreenNoInfo => 'Chưa có thông tin';

  @override
  String get plantDetailScreenNoCellSelected => 'Bạn chưa chọn ô trồng';

  @override
  String get plantDetailScreenViewLocationOnMap => 'Xem vị trí trên sơ đồ';

  @override
  String get plantDetailScreenDetailInfo => 'Thông tin chi tiết';

  @override
  String get plantDetailScreenPlantCode => 'Mã cây';

  @override
  String get plantDetailScreenDetailedStatus => 'Trạng thái chi tiết';

  @override
  String get plantDetailScreenBirthDate => 'Ngày sinh';

  @override
  String get plantDetailScreenCreatedAt => 'Ngày tạo';

  @override
  String get plantDetailScreenUpdatedAt => 'Cập nhật lần cuối';

  @override
  String get plantDetailScreenCareHistory => 'Lịch sử chăm sóc';

  @override
  String plantDetailScreenNote(Object note) {
    return 'Ghi chú: $note';
  }

  @override
  String get plantDetailScreenSurveillanceCamera => 'Camera giám sát';

  @override
  String get plantDetailScreenUsername => 'Username';

  @override
  String get plantDetailScreenNoCamera => 'Không có camera';

  @override
  String get plantDetailScreenServicesInUse => 'Dịch vụ đang sử dụng';

  @override
  String plantDetailScreenServiceFrom(Object date) {
    return 'Từ: $date';
  }

  @override
  String plantDetailScreenServiceTo(Object date) {
    return 'Đến: $date';
  }

  @override
  String get plantDetailScreenExpired => 'Đã hết hạn';

  @override
  String plantDetailScreenRemainingTime(Object time) {
    return 'Thời gian còn lại: $time';
  }

  @override
  String plantDetailScreenAmount(Object amount) {
    return 'Số tiền: $amount';
  }

  @override
  String get plantDetailScreenRenewService => 'Gia hạn dịch vụ';

  @override
  String get plantDetailScreenNoDescription => 'Chưa có thông tin mô tả';

  @override
  String get plantDetailScreenCollapse => 'Thu gọn';

  @override
  String get plantDetailScreenShowMore => 'Xem thêm';

  @override
  String get plantDetailScreenNotAvailable => 'Chưa có';

  @override
  String get plantDetailScreenQrCode => 'Mã QR cây trồng';

  @override
  String get plantDetailScreenScanQrHint =>
      'Quét mã để xem thông tin cây trồng';

  @override
  String get plantDetailScreenSaving => 'Đang lưu...';

  @override
  String get plantDetailScreenDownload => 'Tải về';

  @override
  String get plantDetailScreenShare => 'Chia sẻ';

  @override
  String get plantDetailScreenQrNotReady => 'Mã QR định danh chưa sẵn sàng';

  @override
  String get plantDetailScreenQrNotReadyHint =>
      'Vui lòng chọn vị trí trồng (Vườn, Luống, Ô) ở phần Vị trí trồng để kích hoạt mã QR định danh và bắt đầu theo dõi cây trồng của bạn.';

  @override
  String get plantDetailScreenCannotLoadQr => 'Không thể tải mã QR';

  @override
  String plantDetailScreenQrSaved(Object fileName) {
    return 'Đã lưu mã QR vào: $fileName';
  }

  @override
  String plantDetailScreenQrSaveError(Object error) {
    return 'Lỗi khi lưu mã QR: $error';
  }

  @override
  String get plantDetailScreenCannotShareQr => 'Không thể chia sẻ mã QR';

  @override
  String plantDetailScreenShareQrText(Object name) {
    return 'Mã QR cây trồng: $name';
  }

  @override
  String plantDetailScreenQrShareError(Object error) {
    return 'Lỗi khi chia sẻ mã QR: $error';
  }

  @override
  String get plantDetailScreenReceiveInfoTitle => 'Thông tin nhận cây';

  @override
  String get plantDetailScreenRecipientName => 'Tên người nhận';

  @override
  String get plantDetailScreenRecipientNameRequired =>
      'Vui lòng nhập tên người nhận';

  @override
  String get plantDetailScreenPhoneNumber => 'Số điện thoại';

  @override
  String get plantDetailScreenPhoneNumberRequired =>
      'Vui lòng nhập số điện thoại';

  @override
  String get plantDetailScreenEmail => 'Email';

  @override
  String get plantDetailScreenInvalidEmail => 'Email không hợp lệ';

  @override
  String get plantDetailScreenDeliveryAddress => 'Địa chỉ nhận cây';

  @override
  String get plantDetailScreenDeliveryAddressRequired =>
      'Vui lòng nhập địa chỉ nhận cây';

  @override
  String get plantDetailScreenShippingFee => 'Phí giao hàng';

  @override
  String get plantDetailScreenInvalidShippingFee =>
      'Phí giao hàng không hợp lệ';

  @override
  String get plantDetailScreenNoteField => 'Ghi chú';

  @override
  String get plantDetailScreenCancel => 'Hủy';

  @override
  String get plantDetailScreenConfirm => 'Xác nhận';

  @override
  String get plantDetailScreenHarvestRequestCreated =>
      'Đã tạo yêu cầu thu hoạch';

  @override
  String plantDetailScreenHarvestRequestError(Object error) {
    return 'Lỗi khi tạo yêu cầu thu hoạch: $error';
  }

  @override
  String get plantDetailScreenExtendSuccess => 'Gia hạn dịch vụ thành công';

  @override
  String plantDetailScreenExtendError(Object error) {
    return 'Lỗi khi gia hạn dịch vụ: $error';
  }

  @override
  String get plantDetailScreenExtendPaymentTitle =>
      'Thanh toán gia hạn dịch vụ';

  @override
  String plantDetailScreenLoadDataError(Object error) {
    return 'Không thể tải dữ liệu: $error';
  }

  @override
  String plantDetailScreenExtendServiceTitle(Object serviceName) {
    return 'Gia hạn $serviceName';
  }

  @override
  String get plantDetailScreenSelectRenewalPackage => 'Chọn gói gia hạn:';

  @override
  String plantDetailScreenYears(Object years) {
    return '$years năm';
  }

  @override
  String get plantDetailScreenPaymentMethod => 'Phương thức thanh toán:';

  @override
  String get cellSelectionDirectPageSelectAtLeastOne =>
      'Vui lòng chọn ít nhất một ô trồng';

  @override
  String cellSelectionDirectPageSelectExactCount(Object count) {
    return 'Vui lòng chọn đúng $count ô trồng cho số cây của bạn';
  }

  @override
  String cellSelectionDirectPageAssignSuccess(Object count) {
    return 'Đã gán thành công $count ô trồng cho cây của bạn';
  }

  @override
  String cellSelectionDirectPagePartialResult(Object success, Object fail) {
    return 'Gán thành công $success ô, thất bại $fail ô.';
  }

  @override
  String get cellSelectionDirectPageResultDialogTitle => 'Kết quả gán ô trồng';

  @override
  String get cellSelectionDirectPageCloseButton => 'Đóng';

  @override
  String cellSelectionDirectPageAssignError(Object error) {
    return 'Lỗi khi gán ô trồng: $error';
  }

  @override
  String cellSelectionDirectPageMaxSelection(Object count) {
    return 'Bạn chỉ có thể chọn tối đa $count ô trồng';
  }

  @override
  String get cellSelectionDirectPageTitle => 'Chọn ô trồng';

  @override
  String cellSelectionDirectPageSelectedCount(Object selected, Object total) {
    return 'Đã chọn: $selected/$total';
  }

  @override
  String cellSelectionDirectPageAvailableCount(Object count) {
    return 'Còn trống: $count ô';
  }

  @override
  String cellSelectionDirectPageAssignButton(Object count) {
    return 'Gán $count ô trồng';
  }

  @override
  String get cellSelectionDirectPageErrorTitle => 'Có lỗi xảy ra';

  @override
  String get cellSelectionDirectPageRetryButton => 'Thử lại';

  @override
  String get cellSelectionDirectPageEmptyTitle => 'Không có ô trồng';

  @override
  String get cellSelectionDirectPageEmptyDescription =>
      'Luống này hiện tại không có ô trồng nào.';

  @override
  String get cellSelectionDirectPageBedInfoTitle => 'Thông tin luống';

  @override
  String cellSelectionDirectPageStatTotal(Object count) {
    return 'Tổng: $count ô';
  }

  @override
  String cellSelectionDirectPageStatUsed(Object count) {
    return 'Đã dùng: $count ô';
  }

  @override
  String cellSelectionDirectPageStatAvailable(Object count) {
    return 'Còn trống: $count ô';
  }

  @override
  String cellSelectionDirectPageNeedToSelect(
    Object cells,
    Object trees,
    Object age,
  ) {
    return 'Cần chọn $cells ô cho $trees cây của bạn (tuổi $age)';
  }

  @override
  String get cellSelectionDirectPageSwipeHint => 'Vuốt ngang để xem thêm ô';

  @override
  String get cellSelectionDirectPageLegendEmpty => 'Trống';

  @override
  String get cellSelectionDirectPageLegendSelected => 'Đã chọn';

  @override
  String get cellSelectionDirectPageLegendUsed => 'Đã dùng';

  @override
  String get registerPagePasswordMismatch => 'Mật khẩu xác nhận không khớp';

  @override
  String registerPageRegisterError(Object error) {
    return 'Lỗi khi đăng ký: $error';
  }

  @override
  String get registerPageTitle => 'Đăng ký';

  @override
  String get registerPageFullNameLabel => 'Họ tên';

  @override
  String get registerPageEmailLabel => 'Email';

  @override
  String get registerPageEmailInvalid => 'Email không đúng định dạng';

  @override
  String get registerPagePasswordLabel => 'Mật khẩu (tối thiểu 6 ký tự)';

  @override
  String get registerPagePasswordTooShort => 'Mật khẩu phải có ít nhất 6 ký tự';

  @override
  String get registerPageConfirmPasswordLabel => 'Nhập lại mật khẩu';

  @override
  String get registerPageInviteCodeLabel => 'Mã mời (nếu có)';

  @override
  String get registerPageRegisterButton => 'Đăng ký';

  @override
  String get registerPageOr => 'Hoặc';

  @override
  String get registerPagePhoneRegisterButton => 'Đăng ký bằng số điện thoại';

  @override
  String get registerPageAlreadyHaveAccount => 'Bạn đã có tài khoản? ';

  @override
  String get registerPageLoginLink => 'Đăng Nhập';

  @override
  String get cartPageFeeUpdateSuccess => 'Cập nhật gói phí thành công';

  @override
  String get cartPageEmptyCartMessage => 'Giỏ hàng trống!';

  @override
  String get cartPageSelectAtLeastOne => 'Vui lòng chọn ít nhất một sản phẩm!';

  @override
  String get cartPageTitle => 'Giỏ Hàng';

  @override
  String get cartPageLoginRequiredTitle => 'Đăng nhập để xem giỏ hàng';

  @override
  String get cartPageLoginRequiredMessage =>
      'Bạn cần đăng nhập để xem và quản lý giỏ hàng của mình';

  @override
  String get cartPageLoginNow => 'Đăng nhập ngay';

  @override
  String get cartPageSelectAll => 'Chọn tất cả';

  @override
  String cartPageItemCount(Object selected, Object total) {
    return '$selected/$total sản phẩm';
  }

  @override
  String get cartPageRemoveDialogTitle => 'Bỏ hàng khỏi giỏ';

  @override
  String cartPageRemoveDialogMessage(Object name) {
    return 'Bạn có chắc chắn muốn xóa \"$name\" khỏi giỏ hàng của bạn không?';
  }

  @override
  String get cartPageCancel => 'Hủy';

  @override
  String get cartPageDelete => 'Xóa';

  @override
  String get bankingInfoPageTitle => 'Thông tin chuyển khoản';

  @override
  String get bankingInfoPageAccountNumberLabel => 'Số tài khoản';

  @override
  String get bankingInfoPageAccountNumberCopied =>
      'Số tài khoản đã được sao chép';

  @override
  String get bankingInfoPageTransferContentLabel => 'Nội dung chuyển';

  @override
  String get bankingInfoPageTransferContentCopied =>
      'Nội dung chuyển đã được sao chép';

  @override
  String bankingInfoPageTradingId(Object id) {
    return 'Mã giao dịch: $id';
  }

  @override
  String get bankingInfoPageTradingInProgress => 'Đang giao dịch';

  @override
  String bankingInfoPageTransferTime(Object time) {
    return 'Thời gian: $time';
  }

  @override
  String get bankingInfoPageNote =>
      'Lưu ý: Vui lòng chuyển đúng số tiền và nội dung thanh toán, sau đó chụp màn hình chuyển khoản thành công và upload lên để người bán xác nhận.';

  @override
  String get bankingInfoPageImagePickError => 'Lỗi khi chọn ảnh';

  @override
  String get bankingInfoPageTradingIdUnknown =>
      'Không xác định được mã giao dịch';

  @override
  String get bankingInfoPageUploadFailed =>
      'Tải lên thất bại. Vui lòng thử lại.';

  @override
  String get bankingInfoPageUploadButton =>
      'Đã chuyển khoản, tải lên hình ảnh chuyển khoản';

  @override
  String get aiChatPageTitle => 'Trợ lý iWE FARM';

  @override
  String get aiChatPageNewChatTooltip => 'Tạo cuộc trò chuyện mới';

  @override
  String get aiChatPageWelcomeMessage =>
      'Xin chào, tôi có thể hỗ trợ thông tin sản phẩm, cây của bạn, đơn hàng và thanh toán trên iWE FARM.';

  @override
  String get aiChatPageTypingIndicator => 'Đang trả lời...';

  @override
  String get aiChatPageInputHint => 'Nhập câu hỏi...';

  @override
  String get cellSelectionPageSelectAtLeastOne =>
      'Vui lòng chọn ít nhất một ô trồng';

  @override
  String cellSelectionPageSelectExact(Object count) {
    return 'Vui lòng chọn đúng $count ô trồng cho số cây của bạn';
  }

  @override
  String get cellSelectionPageNoTreeProduct =>
      'Không tìm thấy sản phẩm cây để gán ô trồng';

  @override
  String cellSelectionPageAssignSuccess(Object count) {
    return 'Đã gán thành công $count ô trồng cho cây của bạn';
  }

  @override
  String cellSelectionPagePartialResult(Object success, Object fail) {
    return 'Gán thành công $success ô, thất bại $fail ô.';
  }

  @override
  String get cellSelectionPageResultTitle => 'Kết quả gán ô trồng';

  @override
  String get cellSelectionPageClose => 'Đóng';

  @override
  String cellSelectionPageAssignError(Object error) {
    return 'Lỗi khi gán ô trồng: $error';
  }

  @override
  String cellSelectionPageMaxSelectable(Object count) {
    return 'Bạn chỉ có thể chọn tối đa $count ô trồng';
  }

  @override
  String get cellSelectionPageSelectedCell => 'Ô đã chọn';

  @override
  String cellSelectionPageCellLabel(Object number) {
    return 'Ô $number';
  }

  @override
  String cellSelectionPageTitle(Object bedName) {
    return 'Chọn ô trồng - $bedName';
  }

  @override
  String cellSelectionPageSelectedCount(Object selected, Object total) {
    return 'Đã chọn: $selected/$total';
  }

  @override
  String cellSelectionPageAvailableCount(Object count) {
    return 'Còn trống: $count ô';
  }

  @override
  String cellSelectionPageAssignButton(Object count) {
    return 'Gán $count ô trồng';
  }

  @override
  String get cellSelectionPageErrorOccurred => 'Có lỗi xảy ra';

  @override
  String get cellSelectionPageRetry => 'Thử lại';

  @override
  String get cellSelectionPageNoCells => 'Không có ô trồng';

  @override
  String get cellSelectionPageNoCellsDescription =>
      'Luống này hiện tại không có ô trồng nào.';

  @override
  String get cellSelectionPageBedInfo => 'Thông tin luống';

  @override
  String cellSelectionPageTotalCells(Object count) {
    return 'Tổng: $count ô';
  }

  @override
  String cellSelectionPageUsedCells(Object count) {
    return 'Đã dùng: $count ô';
  }

  @override
  String cellSelectionPageAvailableCells(Object count) {
    return 'Còn trống: $count ô';
  }

  @override
  String cellSelectionPageNeedToSelect(Object cells, Object trees) {
    return 'Cần chọn $cells ô cho $trees cây của bạn';
  }

  @override
  String cellSelectionPageBedColumns(Object count) {
    return 'Luống có $count cột';
  }

  @override
  String get cellSelectionPageSwipeToView => ' Vuốt ngang để xem';

  @override
  String get cellSelectionPageLegendEmpty => 'Trống';

  @override
  String get cellSelectionPageLegendSelected => 'Đã chọn';

  @override
  String get cellSelectionPageLegendUsed => 'Đã dùng';

  @override
  String get emptyConversationsWidgetTitle => 'Chưa có cuộc trò chuyện nào';

  @override
  String get emptyConversationsWidgetSubtitle =>
      'Bắt đầu cuộc trò chuyện đầu tiên của bạn';

  @override
  String get emptyConversationsWidgetSearchUserButton => 'Tìm người dùng';

  @override
  String get transferPlantsDialogEmailOrPhoneRequired =>
      'Vui lòng nhập email hoặc số điện thoại';

  @override
  String get transferPlantsDialogEmailOrPhoneInvalid =>
      'Email hoặc số điện thoại không hợp lệ';

  @override
  String get transferPlantsDialogPinConfirmTitle => 'Xác nhận chuyển cây';

  @override
  String transferPlantsDialogPinConfirmMessage(Object count) {
    return 'Nhập mã PIN để xác nhận chuyển $count cây';
  }

  @override
  String get transferPlantsDialogPinConfirmButton => 'Xác nhận';

  @override
  String get transferPlantsDialogPinIncorrect =>
      'PIN không chính xác. Vui lòng thử lại.';

  @override
  String transferPlantsDialogTitle(Object count) {
    return 'Chuyển $count cây';
  }

  @override
  String get transferPlantsDialogRecipientLabel =>
      'Email hoặc số điện thoại người nhận';

  @override
  String get transferPlantsDialogEmailOrPhoneHint =>
      'Nhập email hoặc số điện thoại...';

  @override
  String get transferPlantsDialogSearchUserButton => 'Tìm kiếm người dùng';

  @override
  String get transferPlantsDialogUnknownName => 'Không rõ tên';

  @override
  String get transferPlantsDialogCancelButton => 'Hủy';

  @override
  String get transferPlantsDialogTransferButton => 'Chuyển';

  @override
  String get plantCardStatusActive => 'Hoạt động';

  @override
  String get plantCardStatusPaused => 'Tạm dừng';

  @override
  String plantCardAge(Object age) {
    return 'Tuổi: $age';
  }

  @override
  String get plantCardCanHarvest => 'Có thể thu hoạch';

  @override
  String plantCardCell(Object cellNumber) {
    return 'Ô $cellNumber';
  }

  @override
  String get plantCardNoLocation => 'Chưa có thông tin vị trí cây';

  @override
  String get plantCardViewDetail => 'Xem chi tiết';

  @override
  String get plantCardHarvest => 'Thu hoạch';

  @override
  String bedSelectionPageTitle(Object gardenName) {
    return 'Chọn luống - $gardenName';
  }

  @override
  String get bedSelectionPageErrorTitle => 'Có lỗi xảy ra';

  @override
  String get bedSelectionPageRetryButton => 'Thử lại';

  @override
  String get bedSelectionPageEmptyTitle => 'Không có luống phù hợp';

  @override
  String bedSelectionPageEmptyMessage(Object age) {
    return 'Hiện tại không có luống nào phù hợp với tuổi $age trong vườn này.';
  }

  @override
  String bedSelectionPageAgeLabel(Object age) {
    return 'Tuổi: $age';
  }

  @override
  String bedSelectionPageCellCount(Object count) {
    return '$count ô';
  }

  @override
  String get blogPageTitle => 'Bài viết về Sâm Ngọc Linh';

  @override
  String blogPageLoadError(Object error) {
    return 'Không thể tải bài viết: $error';
  }

  @override
  String get cartFeeSelectionDialogNoFeeTitle => 'Cập nhật phí dịch vụ';

  @override
  String get cartFeeSelectionDialogNoFeeContent =>
      'Sản phẩm này không có gói phí dịch vụ.';

  @override
  String get cartFeeSelectionDialogCloseButton => 'Đóng';

  @override
  String get cartFeeSelectionDialogTitle => 'Chỉnh sửa gói dịch vụ';

  @override
  String get cartFeeSelectionDialogCareFeeLabel => 'Gói chăm sóc:';

  @override
  String get cartFeeSelectionDialogInsuranceFeeLabel => 'Gói bảo vệ cây:';

  @override
  String cartFeeSelectionDialogYears(Object count) {
    return '$count năm';
  }

  @override
  String get cartFeeSelectionDialogCancelButton => 'Hủy';

  @override
  String get cartFeeSelectionDialogUpdateButton => 'Cập nhật';

  @override
  String get phoneLoginPageEnterPhoneNumber => 'Vui lòng nhập số điện thoại';

  @override
  String get phoneLoginPageInvalidPhoneNumber => 'Số điện thoại không hợp lệ';

  @override
  String get phoneLoginPageVerificationFailed => 'Xác thực thất bại';

  @override
  String get phoneLoginPageTooManyRequests =>
      'Quá nhiều yêu cầu. Vui lòng thử lại sau';

  @override
  String get phoneLoginPageQuotaExceeded =>
      'Đã vượt quá giới hạn SMS. Vui lòng thử lại sau';

  @override
  String get phoneLoginPageNetworkError =>
      'Lỗi kết nối mạng. Vui lòng kiểm tra internet';

  @override
  String phoneLoginPageVerificationFailedWithReason(Object reason) {
    return 'Xác thực thất bại: $reason';
  }

  @override
  String get phoneLoginPageOtpSentToYourPhone =>
      'Mã OTP IWEFARM đã được gửi đến số điện thoại của bạn';

  @override
  String phoneLoginPageAuthErrorWithReason(Object reason) {
    return 'Lỗi xác thực: $reason';
  }

  @override
  String get phoneLoginPageAppNotAuthorized =>
      'Ứng dụng chưa được cấu hình đúng trên Firebase Console. Vui lòng liên hệ hỗ trợ.';

  @override
  String get phoneLoginPagePhoneLoginNotConfigured =>
      'Chức năng đăng nhập bằng số điện thoại chưa được cấu hình. Vui lòng sử dụng đăng nhập bằng email.';

  @override
  String get phoneLoginPageNoticeTitle => 'Thông báo';

  @override
  String get phoneLoginPagePhoneLoginUpdatingNotice =>
      'Tính năng đăng nhập bằng số điện thoại đang được cập nhật.\n\nVui lòng sử dụng đăng nhập bằng email để tiếp tục.';

  @override
  String get phoneLoginPageClose => 'Đóng';

  @override
  String get phoneLoginPageLoginWithEmail => 'Đăng nhập bằng Email';

  @override
  String get phoneLoginPageSendOtpError =>
      'Lỗi khi gửi OTP IWEFARM. Vui lòng thử lại.';

  @override
  String get phoneLoginPageLoginSuccess => 'Đăng nhập thành công!';

  @override
  String get phoneLoginPageLoginFailed => 'Đăng nhập thất bại';

  @override
  String phoneLoginPageAuthenticationErrorWithReason(Object reason) {
    return 'Lỗi khi xác thực: $reason';
  }

  @override
  String get phoneLoginPageEnterOtp => 'Nhập mã OTP IWEFARM';

  @override
  String phoneLoginPageOtpSentToPhone(Object phone) {
    return 'Mã OTP IWEFARM đã được gửi đến số điện thoại $phone';
  }

  @override
  String get phoneLoginPageOtpLabel => 'Mã OTP';

  @override
  String get phoneLoginPageOtpHint => '6 chữ số';

  @override
  String get phoneLoginPageCancel => 'Hủy';

  @override
  String get phoneLoginPageResend => 'Gửi lại';

  @override
  String get phoneLoginPageEnterSixDigitOtp =>
      'Vui lòng nhập mã OTP IWEFARM 6 chữ số';

  @override
  String get phoneLoginPageInvalidVerificationSession =>
      'Phiên xác thực không hợp lệ';

  @override
  String get phoneLoginPageConfirm => 'Xác nhận';

  @override
  String get phoneLoginPageTitle => 'Đăng nhập bằng số điện thoại';

  @override
  String get phoneLoginPageInfoText =>
      'Chúng tôi sẽ gửi mã OTP để xác thực số điện thoại của bạn';

  @override
  String get phoneLoginPagePhoneLabel => 'Số điện thoại';

  @override
  String get phoneLoginPageSendOtpButton => 'Gửi mã OTP IWEFARM';

  @override
  String get phoneLoginPageNoteLabel => 'Lưu ý:';

  @override
  String get phoneLoginPageNoteInternational =>
      '• Nhập số điện thoại quốc tế gồm mã quốc gia';

  @override
  String get phoneLoginPageNoteExample =>
      '• Ví dụ: 0912345678, +84912345678, +14155552671';

  @override
  String get loginPagePleaseFillAllFields => 'Vui lòng điền đầy đủ thông tin.';

  @override
  String get loginPageLoginSuccess => 'Đăng nhập thành công!';

  @override
  String get loginPageLoginFailedTryAgain =>
      'Đăng nhập thất bại. Vui lòng thử lại.';

  @override
  String get loginPageErrorOccurredTryAgain =>
      'Đã xảy ra lỗi. Vui lòng thử lại.';

  @override
  String get loginPageGoogleSignInFailed =>
      'Không thể đăng nhập Google. Vui lòng thử lại.';

  @override
  String get loginPageAppleSignInFailed =>
      'Không thể đăng nhập Apple. Vui lòng thử lại.';

  @override
  String get loginPageInvalidPhoneNumber => 'Số điện thoại không hợp lệ';

  @override
  String get loginPageCannotSendOtp =>
      'Không thể gửi mã OTP IWEFARM. Vui lòng thử lại.';

  @override
  String get loginPageTooManyRequests =>
      'Quá nhiều yêu cầu. Vui lòng thử lại sau';

  @override
  String get loginPageOtpSentToPhone =>
      'Mã OTP IWEFARM đã được gửi đến số điện thoại của bạn';

  @override
  String get loginPageErrorSendingOtp =>
      'Lỗi khi gửi OTP IWEFARM. Vui lòng thử lại.';

  @override
  String get loginPagePleaseSendOtpFirst => 'Vui lòng gửi mã OTP trước';

  @override
  String get loginPagePleaseEnter6DigitOtp =>
      'Vui lòng nhập mã OTP IWEFARM 6 chữ số';

  @override
  String get loginPageLoginFailed => 'Đăng nhập thất bại';

  @override
  String get loginPageOtpInvalidOrExpired =>
      'Mã OTP IWEFARM không hợp lệ hoặc đã hết hạn';

  @override
  String get loginPagePhoneTab => 'Số điện thoại';

  @override
  String get loginPageInvalidEmailFormat => 'Email không đúng định dạng';

  @override
  String get loginPagePasswordLabel => 'Mật khẩu';

  @override
  String get loginPageForgotPassword => 'Quên mật khẩu?';

  @override
  String get loginPageLoginButton => 'Đăng nhập';

  @override
  String get loginPagePasswordRequired => 'Vui lòng nhập mật khẩu';

  @override
  String get loginPageLoginWithPassword => 'Mật khẩu';

  @override
  String get loginPageLoginWithOtp => 'OTP';

  @override
  String get setPasswordPromptTitle => 'Đặt mật khẩu đăng nhập';

  @override
  String get setPasswordPromptDesc =>
      'Đặt mật khẩu để lần sau đăng nhập bằng số điện thoại + mật khẩu, không cần chờ mã OTP.';

  @override
  String get setPasswordPromptSubmit => 'Đặt mật khẩu';

  @override
  String get setPasswordPromptLater => 'Để sau';

  @override
  String get loginPagePhoneNumberLabel => 'Số điện thoại';

  @override
  String get loginPageOtpLabel => 'Mã OTP';

  @override
  String get loginPageSendOtpButton => 'Gửi mã OTP IWEFARM';

  @override
  String get loginPageResendOtp => 'Gửi lại mã OTP';

  @override
  String get loginPageOr => 'Hoặc';

  @override
  String get loginPageContinueWithGoogle => 'Tiếp tục với Google';

  @override
  String get loginPageContinueWithApple => 'Tiếp tục với Apple';

  @override
  String get loginPageNoAccountYet => 'Chưa có tài khoản? ';

  @override
  String get loginPageRegister => 'Đăng ký';

  @override
  String get loginPageWelcomeBack => 'Xin chào, chào mừng bạn trở lại!';

  @override
  String get loginPageSignInToContinue => 'Đăng nhập để tiếp tục';

  @override
  String get inviteFriendsPageTitle => 'Mời bạn bè';

  @override
  String get inviteFriendsPageNoReferralCodeToShare =>
      'Không tìm thấy mã giới thiệu để chia sẻ';

  @override
  String inviteFriendsPageShareDownloadWithCode(Object code) {
    return '📱 Tải app và sử dụng mã mời: $code';
  }

  @override
  String inviteFriendsPageShareDownloadLink(Object url) {
    return '🔗 Link tải: $url';
  }

  @override
  String inviteFriendsPageShareSubject(Object appName) {
    return 'Mời bạn tham gia $appName';
  }

  @override
  String get inviteFriendsPageLoadError => 'Không thể tải mã giới thiệu';

  @override
  String get inviteFriendsPagePleaseTryAgainLater => 'Vui lòng thử lại sau.';

  @override
  String get inviteFriendsPageRetry => 'Thử lại';

  @override
  String get inviteFriendsPageShareTitleDefault =>
      'Mời bạn bè, cùng trải nghiệm';

  @override
  String get inviteFriendsPageShareDescriptionDefault =>
      'Thông tin chi tiết về hoạt động thưởng mời: người được mời trực tiếp được thưởng chiết khấu giảm giá khi mua hàng.';

  @override
  String get inviteFriendsPageInviteCodeLabel => 'Mã mời';

  @override
  String get inviteFriendsPageNoReferralCode => 'Chưa có mã giới thiệu';

  @override
  String get inviteFriendsPageCopiedInviteCode => 'Đã sao chép mã mời';

  @override
  String get inviteFriendsPageInviteLinkLabel => 'Liên kết mời';

  @override
  String get inviteFriendsPageCopiedInviteLink => 'Đã sao chép liên kết mời';

  @override
  String get inviteFriendsPageQrSaved => 'Đã lưu mã QR';

  @override
  String get inviteFriendsPageQrSaveFailed =>
      'Không lưu được mã QR. Vui lòng thử lại.';

  @override
  String get inviteFriendsPageSaveQr => 'Lưu mã QR';

  @override
  String get productPageTitle => 'Tất cả cây trồng';

  @override
  String get productPageLoadError =>
      'Không thể tải sản phẩm. Vui lòng thử lại.';

  @override
  String productPageAgeTitle(Object age) {
    return 'Cây trồng $age tuổi';
  }

  @override
  String get productPagePullToLoad => 'Kéo lên để tải thêm';

  @override
  String get productPageLoadFailedRetry => 'Tải thất bại! Nhấn để thử lại';

  @override
  String get productPageReleaseToLoad => 'Thả để tải thêm';

  @override
  String get productPageNoMoreData => 'Không còn dữ liệu';

  @override
  String get productPageEmpty => 'Không có sản phẩm nào';

  @override
  String productPageAgeYears(Object age) {
    return '$age tuổi';
  }

  @override
  String get featuredGinsengProductsSectionLoadError =>
      'Không thể tải sản phẩm nổi bật. Vui lòng thử lại.';

  @override
  String get featuredGinsengProductsSectionTitle => 'Sản phẩm nổi bật';

  @override
  String get featuredGinsengProductsSectionEmpty => 'Không có sản phẩm nào';

  @override
  String featuredGinsengProductsSectionSoldCount(Object count) {
    return 'Đã bán: $count';
  }

  @override
  String get conversationsPageTitle => 'Tin nhắn';

  @override
  String get conversationsPageRetry => 'Thử lại';

  @override
  String get conversationsPageQuickContacts => 'Liên hệ nhanh';

  @override
  String conversationsPageLoadError(Object error) {
    return 'Có lỗi xảy ra khi tải danh sách cuộc trò chuyện: $error';
  }

  @override
  String get productDetailPageQrTitle => 'Mã QR sản phẩm';

  @override
  String get productDetailPageQrScanHint =>
      'Quét mã để xem chi tiết sản phẩm trên Web';

  @override
  String get productDetailPageSaving => 'Đang lưu...';

  @override
  String get productDetailPageDownload => 'Tải về';

  @override
  String get productDetailPageShare => 'Chia sẻ';

  @override
  String get productDetailPageQrNotReady => 'Mã QR chưa sẵn sàng';

  @override
  String get productDetailPageQrGenerationFailed =>
      'Không thể tạo mã QR định danh cho sản phẩm này. Vuốt xuống để thử tải lại.';

  @override
  String get productDetailPageQrLoadFailed => 'Không thể tải mã QR';

  @override
  String productDetailPageQrSaved(Object fileName) {
    return 'Đã lưu mã QR vào: $fileName';
  }

  @override
  String productDetailPageQrSaveError(Object error) {
    return 'Lỗi khi lưu mã QR: $error';
  }

  @override
  String get productDetailPageQrShareFailed => 'Không thể chia sẻ mã QR';

  @override
  String productDetailPageQrShareText(Object name) {
    return 'Mã QR sản phẩm: $name';
  }

  @override
  String productDetailPageQrShareError(Object error) {
    return 'Lỗi khi chia sẻ mã QR: $error';
  }

  @override
  String get productDetailPageCareHistoryTitle => 'Lịch sử chăm sóc';

  @override
  String get productDetailPageEnterQuantityTitle => 'Nhập số lượng';

  @override
  String get productDetailPageEnterQuantityHint => 'Nhập số lượng';

  @override
  String productDetailPageRemainingStock(Object count) {
    return 'Còn $count';
  }

  @override
  String get productDetailPageCancel => 'Huỷ';

  @override
  String get productDetailPageConfirm => 'Xác nhận';

  @override
  String get productDetailPageDescriptionTitle => 'Mô tả sản phẩm';

  @override
  String get productDetailPageTreeAge => 'Tuổi cây';

  @override
  String productDetailPageAgeYears(Object count) {
    return '$count năm';
  }

  @override
  String get productDetailPageRemainingTrees => 'Số cây còn lại';

  @override
  String get productDetailPageGarden => 'Vườn';

  @override
  String get productDetailPageBed => 'Luống';

  @override
  String get productDetailPageCell => 'Ô';

  @override
  String get productDetailPageStatus => 'Trạng thái';

  @override
  String get productDetailPagePlantingDate => 'Ngày trồng';

  @override
  String get productDetailPageLoginRequiredTitle => 'Yêu cầu đăng nhập';

  @override
  String get productDetailPageLoginRequiredMessage =>
      'Bạn cần đăng nhập để mua sản phẩm.';

  @override
  String get productDetailPageCancel2 => 'Hủy';

  @override
  String get productDetailPageLogin => 'Đăng nhập';

  @override
  String get productDetailPageSelectCarePackage =>
      'Vui lòng chọn gói chăm sóc trước khi tiếp tục';

  @override
  String get productDetailPageSelectInsurancePackage =>
      'Vui lòng chọn gói bảo vệ cây trước khi tiếp tục';

  @override
  String get productDetailPageBuyNow => 'Mua ngay';

  @override
  String get productDetailPageOutOfStock => 'Hết hàng';

  @override
  String get productDetailPageNoDescription => 'Không có mô tả';

  @override
  String get productDetailPageCollapse => 'Thu gọn';

  @override
  String get productDetailPageShowMore => 'Xem thêm';

  @override
  String get ordersScreenTitle => 'Đơn hàng của tôi';

  @override
  String ordersScreenLoadError(Object error) {
    return 'Lỗi khi tải đơn hàng: $error';
  }

  @override
  String get ordersScreenEmpty => 'Không có đơn hàng nào';

  @override
  String get ordersScreenTypePlant => 'Cây trồng';

  @override
  String get ordersScreenTypeProcessed => 'Sản phẩm chế biến';

  @override
  String ordersScreenViewMoreItems(Object count) {
    return 'Xem thêm $count sản phẩm';
  }

  @override
  String ordersScreenItemCount(Object count) {
    return '$count sản phẩm';
  }

  @override
  String get ordersScreenTotalLabel => 'Tổng tiền: ';

  @override
  String get ordersScreenProductFallback => 'Sản phẩm';

  @override
  String ordersScreenDetailLoadError(Object error) {
    return 'Không thể tải chi tiết mới nhất: $error';
  }

  @override
  String get ordersScreenDetailTitle => 'Chi tiết đơn hàng';

  @override
  String get ordersScreenGrandTotal => 'Tổng cộng:';

  @override
  String get ordersScreenPayNowBankTransfer => 'Thanh toán ngay (chuyển khoản)';

  @override
  String get ordersScreenBankTransferTitle => 'Thanh toán chuyển khoản';

  @override
  String get ordersScreenPaymentCreateFailed => 'Không tạo được thanh toán.';

  @override
  String ordersScreenPaymentError(Object error) {
    return 'Lỗi thanh toán: $error';
  }

  @override
  String get ordersScreenStatusPaid => 'Đã thanh toán';

  @override
  String get ordersScreenStatusPending => 'Chờ thanh toán';

  @override
  String get ordersScreenStatusCancelled => 'Đã hủy';

  @override
  String get ordersScreenStatusProcessing => 'Chờ xử lý';

  @override
  String get ordersScreenDeliveryPreparing => 'Đang chuẩn bị';

  @override
  String get ordersScreenDeliveryShipping => 'Đang giao hàng';

  @override
  String get ordersScreenDeliveryDelivered => 'Đã giao hàng';

  @override
  String get ordersScreenDeliveryCancelled => 'Đã hủy giao hàng';

  @override
  String get ordersScreenDeliveryNotUpdated => 'Chưa cập nhật';

  @override
  String get ordersScreenDeliveryLabel => 'Giao hàng';

  @override
  String get orderTermsConfirmationCannotOpenContract =>
      'Không thể mở nội dung hợp đồng';

  @override
  String get orderTermsConfirmationAgreement =>
      'Tôi đã đọc và đồng ý với điều khoản sử dụng và hợp đồng mua bán, ký gửi, chăm sóc cây Sâm Ngọc Linh.';

  @override
  String get orderTermsConfirmationTermsOfUseTitle => 'Điều khoản sử dụng';

  @override
  String get orderTermsConfirmationTermsOfUseBody =>
      'Khách hàng cần kiểm tra thông tin đơn hàng, địa chỉ nhận hàng, phí dịch vụ và chịu trách nhiệm với thông tin đã cung cấp khi đặt hàng.';

  @override
  String get orderTermsConfirmationOpenTermsOfUse => 'Mở điều khoản sử dụng';

  @override
  String get orderTermsConfirmationContractTitle => 'Hợp đồng mua bán cây';

  @override
  String get orderTermsConfirmationContractBody =>
      'Hợp đồng mua bán, ký gửi và chăm sóc cây Sâm Ngọc Linh áp dụng cho đơn hàng cây trồng và các dịch vụ đi kèm.';

  @override
  String get orderTermsConfirmationOpenContract => 'Mở hợp đồng mua bán cây';

  @override
  String get orderSuccessPageTitle => 'Chi tiết đơn hàng';

  @override
  String get orderSuccessPagePinTitle => 'Xác nhận thanh toán';

  @override
  String orderSuccessPagePinMessage(Object count) {
    return 'Nhập mã PIN để xác nhận thanh toán bằng điểm (còn $count lần)';
  }

  @override
  String get orderSuccessPagePinConfirm => 'Xác nhận';

  @override
  String get orderSuccessPagePinLockedOut =>
      'Bạn đã nhập sai PIN 5 lần. Vui lòng thử lại sau 30 phút.';

  @override
  String orderSuccessPagePinIncorrect(Object count) {
    return 'PIN không chính xác. Còn $count lần thử.';
  }

  @override
  String get orderSuccessPageThankYouCheck =>
      'Cảm ơn — chúng tôi sẽ kiểm tra giao dịch và cập nhật trạng thái.';

  @override
  String get orderSuccessPagePaymentSuccess => 'Thanh toán thành công';

  @override
  String get orderSuccessPagePaymentFailed => 'Thanh toán thất bại';

  @override
  String orderSuccessPagePaymentFailedDetail(Object error) {
    return 'Thanh toán thất bại: $error';
  }

  @override
  String get orderSuccessPageCancelSuccess => 'Hủy đơn hàng thành công';

  @override
  String get orderSuccessPageCancelFailed => 'Hủy đơn hàng thất bại';

  @override
  String orderSuccessPageCancelFailedDetail(Object error) {
    return 'Hủy đơn hàng thất bại: $error';
  }

  @override
  String get orderSuccessPageCancelTitle => 'Hủy đơn hàng';

  @override
  String get orderSuccessPageCancelConfirm =>
      'Bạn có chắc chắn muốn hủy đơn hàng này không?';

  @override
  String get orderSuccessPageNo => 'Không';

  @override
  String get orderSuccessPageTransferRecorded =>
      'Đã ghi nhận chuyển khoản. Đơn sẽ được cập nhật sau khi admin xác nhận.';

  @override
  String get orderSuccessPageError => 'Có lỗi xảy ra';

  @override
  String get orderSuccessPageRetry => 'Thử lại';

  @override
  String get orderSuccessPageNotFound => 'Không tìm thấy đơn hàng';

  @override
  String get orderSuccessPageOrderPlaced => 'Đặt hàng thành công!';

  @override
  String get orderSuccessPageOrderCancelledHeader => 'Đơn hàng đã hủy';

  @override
  String orderSuccessPageOrderCode(Object id) {
    return 'Mã đơn hàng: #$id';
  }

  @override
  String get orderSuccessPageOrderInfo => 'Thông tin đơn hàng';

  @override
  String get orderSuccessPageCustomer => 'Khách hàng:';

  @override
  String get orderSuccessPagePhone => 'Số điện thoại:';

  @override
  String get orderSuccessPageEmail => 'Email:';

  @override
  String get orderSuccessPageShippingAddress => 'Địa chỉ giao hàng:';

  @override
  String get orderSuccessPageDeliveryStatus => 'Trạng thái giao hàng:';

  @override
  String get orderSuccessPageShippingFee => 'Phí vận chuyển:';

  @override
  String get orderSuccessPageNote => 'Ghi chú:';

  @override
  String get orderSuccessPageOrderDate => 'Ngày đặt:';

  @override
  String get orderSuccessPageUnknown => 'Không xác định';

  @override
  String get orderSuccessPageProductsOrdered => 'Sản phẩm đặt mua';

  @override
  String get orderSuccessPageSubtotal => 'Tạm tính:';

  @override
  String orderSuccessPageVatProduct(Object percent) {
    return 'VAT sản phẩm ($percent%):';
  }

  @override
  String orderSuccessPageVatPlant(Object percent) {
    return 'VAT cây ($percent%):';
  }

  @override
  String get orderSuccessPageCampaignDiscount => 'Ưu đãi tặng cây:';

  @override
  String get orderSuccessPageTotal => 'Tổng cộng:';

  @override
  String get orderSuccessPageOrderCancelled => 'Đơn hàng đã bị hủy';

  @override
  String get orderSuccessPageOrderPaid =>
      '✅ Đơn hàng đã được thanh toán thành công';

  @override
  String get orderSuccessPagePendingAdminConfirm =>
      '⏳ Đang chờ xác nhận thanh toán từ admin';

  @override
  String get orderSuccessPagePay => 'Thanh toán';

  @override
  String get orderSuccessPagePayTodayWarning =>
      'Vui lòng thanh toán trong ngày. Đơn sẽ tự hủy khi qua ngày.';

  @override
  String get orderSuccessPageNoPermission =>
      'Bạn không có quyền xem đơn hàng này.';

  @override
  String qrPaymentDialogCopied(Object label) {
    return 'Đã sao chép $label';
  }

  @override
  String get qrPaymentDialogRedirectNotice =>
      'Bạn sẽ được chuyển đến cổng thanh toán an toàn để hoàn tất giao dịch.';

  @override
  String get qrPaymentDialogCannotOpenLink =>
      'Không thể mở liên kết thanh toán.';

  @override
  String get qrPaymentDialogPayOnline => 'Thanh toán trực tuyến';

  @override
  String get qrPaymentDialogTestPaymentSuccess =>
      '✅ Thanh toán test thành công!';

  @override
  String get qrPaymentDialogError => 'Lỗi';

  @override
  String get qrPaymentDialogTestPayment => 'Test thanh toán';

  @override
  String get qrPaymentDialogBank => 'Ngân hàng';

  @override
  String get qrPaymentDialogAccountNumber => 'Số tài khoản';

  @override
  String get qrPaymentDialogAccountNumberLabel => 'số tài khoản';

  @override
  String get qrPaymentDialogAccountHolder => 'Chủ tài khoản';

  @override
  String get qrPaymentDialogAmount => 'Số tiền';

  @override
  String get qrPaymentDialogAmountLabel => 'số tiền';

  @override
  String get qrPaymentDialogContent => 'Nội dung';

  @override
  String get qrPaymentDialogTransferContentLabel => 'nội dung chuyển khoản';

  @override
  String get qrPaymentDialogClose => 'Đóng';

  @override
  String get qrPaymentDialogTransferred => 'Đã chuyển khoản';

  @override
  String plantTransferHistoryScreenLoadError(Object error) {
    return 'Lỗi tải lịch sử: $error';
  }

  @override
  String get plantTransferHistoryScreenTitle => 'Lịch Sử Giao Dịch Cây';

  @override
  String get plantTransferHistoryScreenEmpty => 'Chưa có lịch sử giao dịch nào';

  @override
  String get plantTransferHistoryScreenPullToLoadMore => 'Kéo lên để tải thêm';

  @override
  String get plantTransferHistoryScreenLoadFailed =>
      'Tải thất bại! Nhấn để thử lại';

  @override
  String get plantTransferHistoryScreenReleaseToLoadMore => 'Thả để tải thêm';

  @override
  String get plantTransferHistoryScreenNoMoreData => 'Không còn dữ liệu';

  @override
  String plantPreOrderPageInsufficientPointsSwitched(Object method) {
    return 'Số dư điểm không đủ cho đơn hàng này, đã chuyển sang $method.';
  }

  @override
  String plantPreOrderPageLoadPaymentMethodsError(Object error) {
    return 'Lỗi khi tải phương thức thanh toán: $error';
  }

  @override
  String get plantPreOrderPageMustAgreeContract =>
      'Vui lòng đọc và đồng ý hợp đồng trước khi đặt hàng';

  @override
  String get plantPreOrderPageSelectPaymentMethod =>
      'Vui lòng chọn phương thức thanh toán';

  @override
  String get plantPreOrderPageInsufficientPointsChooseOther =>
      'Số dư điểm không đủ, vui lòng chọn phương thức thanh toán khác.';

  @override
  String get plantPreOrderPagePinDialogTitle => 'Xác nhận thanh toán';

  @override
  String get plantPreOrderPagePinDialogMessage =>
      'Nhập mã PIN để xác nhận thanh toán bằng điểm';

  @override
  String get plantPreOrderPageConfirm => 'Xác nhận';

  @override
  String get plantPreOrderPageIncorrectPin =>
      'PIN không chính xác. Vui lòng thử lại.';

  @override
  String get plantPreOrderPagePinVerifyFailed =>
      'Không thể xác thực PIN. Vui lòng thử lại.';

  @override
  String get plantPreOrderPagePaymentFailed => 'Thanh toán thất bại';

  @override
  String plantPreOrderPageOrderError(Object error) {
    return 'Lỗi khi đặt hàng: $error';
  }

  @override
  String get plantPreOrderPageTitleReceiveTree => 'Xác nhận nhận cây';

  @override
  String get plantPreOrderPageTitlePurchase => 'Xác nhận mua hàng';

  @override
  String get plantPreOrderPageProductInfo => 'Thông tin sản phẩm';

  @override
  String plantPreOrderPageQuantity(Object count) {
    return 'Số lượng: $count';
  }

  @override
  String get plantPreOrderPageGiftedTreePrice => 'Giá cây được tặng';

  @override
  String plantPreOrderPageVatPlant(Object percent) {
    return 'VAT cây ($percent%):';
  }

  @override
  String get plantPreOrderPageGinsengDiscount => 'Giảm giá cây sâm 1 năm:';

  @override
  String get plantPreOrderPageSelectAllPackagesForOffer =>
      'Vui lòng chọn đủ gói chăm sóc và bảo vệ cây để áp dụng ưu đãi.';

  @override
  String get plantPreOrderPageTotal => 'Tổng cộng:';

  @override
  String get plantPreOrderPageSelectedFeePackages => 'Các gói phí đã chọn';

  @override
  String get plantPreOrderPageChange => 'Thay đổi';

  @override
  String get plantPreOrderPageCarePackage => 'Gói chăm sóc';

  @override
  String get plantPreOrderPageProtectionPackage => 'Gói bảo vệ cây';

  @override
  String get plantPreOrderPageNoFeePackageSelected => 'Chưa chọn gói phí nào';

  @override
  String get plantPreOrderPagePaymentMethod => 'Phương thức thanh toán';

  @override
  String get plantPreOrderPageNoPaymentMethod =>
      'Không có phương thức thanh toán';

  @override
  String get plantPreOrderPageSelectPaymentMethodHint =>
      'Chọn phương thức thanh toán';

  @override
  String get plantPreOrderPageNotEnoughPoints => 'Không đủ điểm';

  @override
  String get plantPreOrderPageInsufficientPointsForOrder =>
      'Số dư điểm không đủ để thanh toán đơn hàng này.';

  @override
  String get plantPreOrderPagePointBalanceInsufficientWarning =>
      'Số dư điểm hiện tại không đủ cho đơn hàng này. Vui lòng chọn hình thức thanh toán khác.';

  @override
  String get plantPreOrderPagePayWithinDay =>
      'Vui lòng thanh toán trong ngày. Đơn sẽ tự hủy khi qua ngày.';

  @override
  String get plantPreOrderPageCurrentWalletBalance => 'Số dư ví hiện tại';

  @override
  String get plantPreOrderPageLoading => 'Đang tải...';

  @override
  String get plantPreOrderPageBalanceInsufficientForOrder =>
      'Số dư không đủ để thanh toán đơn hàng này.';

  @override
  String get plantPreOrderPageReceiveTreeButton => 'Nhận cây';

  @override
  String get plantPreOrderPagePayButton => 'Thanh toán';

  @override
  String get plantPreOrderPagePickupNote =>
      'Đây là đơn hàng mua cây trồng tại vườn. Bạn sẽ nhận cây trực tiếp tại vườn sau khi thanh toán thành công.';

  @override
  String get plantPreOrderPageSelectFeePackageTitle => 'Chọn gói phí';

  @override
  String get plantPreOrderPageCancel => 'Hủy';

  @override
  String get pinPageAppBarTitle => 'Thiết lập mã PIN';

  @override
  String get pinPageCreateTitle => 'Tạo mã PIN mới';

  @override
  String pinPageEnterPinDigits(Object count) {
    return 'Nhập mã PIN ($count chữ số)';
  }

  @override
  String get pinPageContinueButton => 'Tiếp tục';

  @override
  String get pinPageConfirmTitle => 'Xác nhận mã PIN';

  @override
  String get pinPageReenterPin => 'Nhập lại mã PIN';

  @override
  String get pinPageCreatePinButton => 'Tạo PIN';

  @override
  String get pinPageConfirmMismatch => 'Mã PIN xác nhận không khớp';

  @override
  String get pinPageCreateSuccess => 'Tạo mã PIN thành công!';

  @override
  String pinPageErrorPrefix(Object error) {
    return 'Lỗi: $error';
  }

  @override
  String get pinPageLoadError => 'Không thể tải thông tin PIN';

  @override
  String get pinPageRetryButton => 'Thử lại';

  @override
  String get pinPageChangeTitle => 'Đổi mã PIN';

  @override
  String pinPageEnterCurrentPinRemaining(Object count) {
    return 'Nhập PIN hiện tại (còn $count lần)';
  }

  @override
  String get pinPageTooManyAttempts =>
      'Bạn đã nhập sai PIN 5 lần. Vui lòng thử lại sau.';

  @override
  String pinPageCurrentPinIncorrectRemaining(Object count) {
    return 'PIN hiện tại không chính xác. Còn $count lần thử.';
  }

  @override
  String pinPagePinIncorrectRemaining(Object count) {
    return 'PIN không chính xác. Còn $count lần thử.';
  }

  @override
  String get pinPageNewPinTitle => 'PIN mới';

  @override
  String pinPageEnterNewPinDigits(Object count) {
    return 'Nhập PIN mới ($count chữ số)';
  }

  @override
  String get pinPageConfirmNewPinTitle => 'Xác nhận PIN mới';

  @override
  String get pinPageReenterNewPin => 'Nhập lại PIN mới';

  @override
  String get pinPageConfirmButton => 'Xác nhận';

  @override
  String get pinPageNewPinMismatch => 'PIN mới và xác nhận không khớp';

  @override
  String get pinPageChangeSuccess => 'Đổi mã PIN thành công!';

  @override
  String get pinPageRemoveTitle => 'Xóa mã PIN';

  @override
  String get pinPageRemoveConfirmContent =>
      'Bạn có chắc chắn muốn xóa mã PIN? Điều này sẽ giảm mức độ bảo mật tài khoản.';

  @override
  String get pinPageCancelButton => 'Hủy';

  @override
  String get pinPageRemoveConfirmTitle => 'Xác nhận xóa PIN';

  @override
  String pinPageEnterCurrentPinToRemoveRemaining(Object count) {
    return 'Nhập PIN hiện tại để xác nhận (còn $count lần)';
  }

  @override
  String get pinPageRemoveSuccess => 'Đã xóa mã PIN thành công!';

  @override
  String get pinPageDisableTitle => 'Tắt chức năng PIN';

  @override
  String pinPageEnterPinToDisableRemaining(Object count) {
    return 'Nhập PIN để xác nhận tắt bảo mật (còn $count lần)';
  }

  @override
  String get pinPageDisableSuccess => 'Đã tắt chức năng PIN!';

  @override
  String get pinPageDisableFailed => 'Không thể tắt PIN. Vui lòng thử lại.';

  @override
  String get pinPageEnableSuccess => 'Đã bật chức năng PIN!';

  @override
  String get pinPageEnableFailed => 'Không thể bật PIN. Vui lòng thử lại.';

  @override
  String pinPageSetupDescription(Object count) {
    return 'Mã PIN gồm $count chữ số để bảo vệ tài khoản của bạn';
  }

  @override
  String get pinPageHasPinTitle => 'Bạn đã có mã PIN';

  @override
  String get pinPageHasPinDescription =>
      'Mã PIN của bạn đã được thiết lập và sẵn sàng sử dụng.';

  @override
  String get pinPageToggleLabel => 'Kích hoạt PIN';

  @override
  String get pinPageStatusOn => 'PIN đang bật';

  @override
  String get pinPageStatusOff => 'PIN đang tắt';

  @override
  String get pinPageChangeButton => 'Đổi PIN';

  @override
  String get pinPageRemoveButton => 'Xóa PIN';

  @override
  String get plantsScreenTitle => 'Cây Trồng Của Tôi';

  @override
  String plantsScreenTitleWithAge(Object age) {
    return 'Cây $age tuổi';
  }

  @override
  String plantsScreenLoadError(Object error) {
    return 'Lỗi tải danh sách cây: $error';
  }

  @override
  String get plantsScreenSelectAtLeastOne =>
      'Vui lòng chọn ít nhất một cây để chuyển';

  @override
  String plantsScreenTransferSuccessMessage(Object count) {
    return 'Chuyển $count cây thành công!';
  }

  @override
  String get plantsScreenTransferSuccessTitle => 'Chuyển thành công';

  @override
  String plantsScreenTransferSuccessDetail(Object count) {
    return 'Đã chuyển $count cây đến người nhận.';
  }

  @override
  String get plantsScreenDoneButton => 'Xong';

  @override
  String plantsScreenTransferError(Object error) {
    return 'Lỗi chuyển cây: $error';
  }

  @override
  String get plantsScreenTransactionHistoryTooltip => 'Lịch sử giao dịch';

  @override
  String get plantsScreenDeselectAll => 'Bỏ chọn';

  @override
  String get plantsScreenSelectAll => 'Chọn tất cả';

  @override
  String get plantsScreenEmptyState => 'Chưa có cây trồng nào';

  @override
  String plantsScreenSelectedCount(Object count) {
    return 'Đã chọn $count cây';
  }

  @override
  String get plantsScreenTransferButton => 'Chuyển cây';

  @override
  String get readOnlyFieldsPersonalInfoTitle => 'Thông tin cá nhân';

  @override
  String get readOnlyFieldsEmailLabel => 'Email';

  @override
  String get readOnlyFieldsPhoneLabel => 'Số điện thoại';

  @override
  String get readOnlyFieldsGenderLabel => 'Giới tính';

  @override
  String get readOnlyFieldsDateOfBirthLabel => 'Ngày sinh';

  @override
  String get readOnlyFieldsBioLabel => 'Tiểu sử';

  @override
  String get readOnlyFieldsAddressTitle => 'Địa chỉ';

  @override
  String get readOnlyFieldsNoAddress => 'Chưa có địa chỉ nào';

  @override
  String get readOnlyFieldsAddAddress => 'Thêm địa chỉ';

  @override
  String get readOnlyFieldsAccountInfoTitle => 'Thông tin tài khoản';

  @override
  String get readOnlyFieldsReferralCodeLabel => 'Mã giới thiệu';

  @override
  String get readOnlyFieldsRoleLabel => 'Vai trò';

  @override
  String get readOnlyFieldsCreatedAtLabel => 'Ngày tạo';

  @override
  String get editableFieldsFullName => 'Họ và tên';

  @override
  String get editableFieldsNameRequired => 'Vui lòng nhập họ tên';

  @override
  String get editableFieldsPhone => 'Số điện thoại';

  @override
  String get editableFieldsBio => 'Tiểu sử';

  @override
  String get editableFieldsGender => 'Giới tính';

  @override
  String get editableFieldsGenderMale => 'Nam';

  @override
  String get editableFieldsGenderFemale => 'Nữ';

  @override
  String get editableFieldsGenderOther => 'Khác';

  @override
  String get editableFieldsBirthday => 'Ngày sinh';

  @override
  String get editableFieldsSelectBirthday => 'Chọn ngày sinh';

  @override
  String get editableFieldsAddress => 'Địa chỉ';

  @override
  String get editableFieldsManage => 'Quản lý';

  @override
  String get editableFieldsNoAddress => 'Chưa có địa chỉ';

  @override
  String editableFieldsMoreAddresses(Object count) {
    return '(+$count địa chỉ khác)';
  }

  @override
  String get bankingPageTitle => 'Quản lý ngân hàng';

  @override
  String get bankingPageDeleteConfirmTitle => 'Xác nhận xóa';

  @override
  String bankingPageDeleteConfirmMessage(Object name) {
    return 'Bạn có chắc chắn muốn xóa tài khoản $name?';
  }

  @override
  String get bankingPageCancel => 'Hủy';

  @override
  String get bankingPageDelete => 'Xóa';

  @override
  String get bankingPageDeleteSuccess =>
      'Đã xóa tài khoản ngân hàng thành công';

  @override
  String get bankingPageDeleteFailed =>
      'Không thể xóa tài khoản ngân hàng. Vui lòng thử lại.';

  @override
  String get bankingPageLoadError => 'Không thể tải danh sách ngân hàng';

  @override
  String get bankingPageRetry => 'Thử lại';

  @override
  String get bankingPageEmptyTitle => 'Chưa có tài khoản ngân hàng';

  @override
  String get bankingPageEmptySubtitle =>
      'Thêm tài khoản ngân hàng để dễ dàng thanh toán';

  @override
  String get bankingPageAddAccount => 'Thêm tài khoản';

  @override
  String get downlineUsersPageTitle => 'Người dùng đã mời';

  @override
  String get downlineUsersPageListModeTooltip => 'Chế độ danh sách';

  @override
  String get downlineUsersPageTreeModeTooltip => 'Chế độ sơ đồ cây';

  @override
  String downlineUsersPageLoadError(Object error) {
    return 'Không thể tải dữ liệu: $error';
  }

  @override
  String get downlineUsersPageGenericError => 'Đã có lỗi xảy ra';

  @override
  String get downlineUsersPageRetryButton => 'Thử lại';

  @override
  String get downlineUsersPageEmptyTitle => 'Chưa có người dùng nào';

  @override
  String get downlineUsersPageEmptySubtitle =>
      'Bạn chưa mời người dùng nào tham gia';

  @override
  String get downlineUsersPageStatisticsTitle => 'Thống kê';

  @override
  String get downlineUsersPageStatTotal => 'Tổng số';

  @override
  String get downlineUsersPageStatLevels => 'Cấp độ';

  @override
  String get downlineUsersPageLevelDistribution => 'Phân bổ theo cấp:';

  @override
  String downlineUsersPageLevelRowLabel(Object level) {
    return 'Cấp $level:';
  }

  @override
  String downlineUsersPagePeopleCount(Object count) {
    return '$count người';
  }

  @override
  String get downlineUsersPageTreeViewTitle => 'Sơ đồ cây';

  @override
  String downlineUsersPageLevelBadge(Object level) {
    return 'Cấp $level';
  }

  @override
  String downlineUsersPageLevelWithCount(Object level, Object count) {
    return 'Cấp $level ($count)';
  }

  @override
  String downlineUsersPageJoinedAt(Object date) {
    return 'Tham gia: $date';
  }

  @override
  String get paymentUploadSuccessPageTitle => 'Hoàn tất';

  @override
  String get paymentUploadSuccessPageUploadedMessage =>
      'Đã tải lên hình ảnh chuyển khoản';

  @override
  String get paymentUploadSuccessPageWaitSellerMessage =>
      'Đợi người bán xác nhận giao dịch.';

  @override
  String get paymentUploadSuccessPageBackButton => 'Quay về';

  @override
  String get profilePageLoginToViewProfile => 'Đăng nhập để xem hồ sơ';

  @override
  String get profilePageLoginRequiredDescription =>
      'Bạn cần đăng nhập để truy cập thông tin cá nhân và các tính năng khác';

  @override
  String get profilePageLoginNow => 'Đăng nhập ngay';

  @override
  String get profilePageSectionAssets => 'Tài sản';

  @override
  String get profilePagePointsWallet => 'Ví Điểm';

  @override
  String get profilePagePointsWalletSubtitle =>
      'Số dư ví và các giao dịch của bạn';

  @override
  String get profilePagePlants => 'Cây Trồng';

  @override
  String get profilePagePlantsSubtitle => 'Danh sách các cây trồng của bạn';

  @override
  String get profilePageSectionAccount => 'Tài khoản';

  @override
  String get profilePagePersonalInfo => 'Thông tin cá nhân';

  @override
  String get profilePagePersonalInfoSubtitle =>
      'Xem và cập nhật thông tin cá nhân';

  @override
  String get profilePageChangePassword => 'Đổi mật khẩu';

  @override
  String get profilePageChangePasswordSubtitle => 'Thay đổi mật khẩu tài khoản';

  @override
  String get profilePageBankAccount => 'Tài khoản ngân hàng';

  @override
  String get profilePageBankAccountSubtitle =>
      'Quản lý tài khoản ngân hàng của bạn';

  @override
  String get profilePageIdDocuments => 'Giấy tờ tùy thân';

  @override
  String get profilePageIdDocumentsSubtitle =>
      'Quản lý giấy tờ tùy thân của bạn';

  @override
  String get profilePageOrders => 'Đơn Hàng';

  @override
  String get profilePageOrdersSubtitle => 'Quản lý đơn hàng của bạn';

  @override
  String get profilePageSectionCommunity => 'Cộng đồng';

  @override
  String get profilePageConsignment => 'Mua bán cây';

  @override
  String get profilePageConsignmentSubtitle => 'Mua bán cây sâm trực tiếp';

  @override
  String get profilePageInvitedFriends => 'Bạn bè đã mời';

  @override
  String get profilePageInvitedFriendsSubtitle =>
      'Xem các người dùng bạn đã mời và người dùng đã mời của họ';

  @override
  String get profilePageSectionSecurity => 'Bảo mật';

  @override
  String get profilePageSetupPin => 'Thiết lập mã PIN';

  @override
  String get profilePageSetupPinSubtitle => 'Thiết lập mã PIN cho tài khoản';

  @override
  String get profilePageSectionPolicySupport => 'Chính sách và hỗ trợ';

  @override
  String get profilePageTermsOfUse => 'Điều khoản sử dụng';

  @override
  String get profilePageTermsOfUseSubtitle => 'Điều khoản sử dụng dịch vụ';

  @override
  String get profilePagePrivacyPolicy => 'Chính sách bảo mật';

  @override
  String get profilePagePrivacyPolicySubtitle => 'Chính sách bảo mật thông tin';

  @override
  String get profilePageSectionDangerZone => 'Vùng nguy hiểm';

  @override
  String get profilePageDeleteAccount => 'Xóa tài khoản';

  @override
  String get profilePageDeleteAccountSubtitle =>
      'Xóa vĩnh viễn tài khoản của bạn';

  @override
  String get profilePageDeleteAccountConfirmInstruction =>
      'Để xác nhận, hãy gõ \"đồng ý\" vào ô dưới đây và nhấn Xóa.';

  @override
  String get profilePageDeleteAccountConfirmHint => 'Gõ đồng ý để xác nhận';

  @override
  String get profilePageCancel => 'Hủy';

  @override
  String get profilePageDelete => 'Xóa';

  @override
  String get profilePageDeleteAccountFailed =>
      'Xóa tài khoản thất bại. Vui lòng thử lại sau.';

  @override
  String get profilePageLogout => 'Đăng Xuất';

  @override
  String get profilePageLogoutDialogTitle => 'Đăng xuất';

  @override
  String get profilePageLogoutConfirm => 'Bạn có chắc muốn đăng xuất không?';

  @override
  String profilePageLogoutFailed(Object error) {
    return 'Đăng xuất thất bại: $error';
  }

  @override
  String get buyOrdersTabEmpty => 'Bạn chưa có tin mua nào';

  @override
  String get buyOrdersTabDetailTitle => 'Chi tiết tin mua';

  @override
  String get buyOrdersTabPriceLabel => 'Giá';

  @override
  String get buyOrdersTabQuantityLabel => 'Số lượng';

  @override
  String get buyOrdersTabStatusLabel => 'Trạng thái';

  @override
  String get buyOrdersTabTransferDateLabel => 'Ngày chuyển';

  @override
  String get buyOrdersTabTransactionCodeLabel => 'Mã giao dịch';

  @override
  String get buyOrdersTabTransferImageLabel => 'Ảnh chuyển khoản:';

  @override
  String get buyOrdersTabUploadProofButton => 'Tải lên ảnh chuyển khoản';

  @override
  String get buyOrdersTabComplaintButton => 'Khiếu nại';

  @override
  String get buyOrdersTabAlreadyComplained => 'Bạn đã khiếu nại rồi';

  @override
  String get buyOrdersTabNoImageSelected => 'Chưa chọn ảnh';

  @override
  String get buyOrdersTabUploadProofSuccess =>
      'Tải lên ảnh chuyển khoản thành công!';

  @override
  String get buyOrdersTabUploadProofFailed =>
      'Tải lên thất bại. Vui lòng thử lại.';

  @override
  String get buyOrdersTabComplaintConfirmTitle => 'Xác nhận khiếu nại';

  @override
  String get buyOrdersTabComplaintConfirmMessage =>
      'Người bán cần thời gian để xác nhận giao dịch. Nếu đã qua thời gian rất lâu mà họ vẫn chưa xác nhận chuyển khoản, bạn hãy bấm Tiếp tục.';

  @override
  String get buyOrdersTabContinueButton => 'Tiếp tục';

  @override
  String get buyOrdersTabComplaintReasonTitle => 'Khiếu nại giao dịch';

  @override
  String get buyOrdersTabComplaintReasonPrompt =>
      'Vui lòng nhập lý do khiếu nại:';

  @override
  String get buyOrdersTabComplaintReasonHint => 'Nhập lý do khiếu nại...';

  @override
  String get buyOrdersTabSubmitComplaintButton => 'Gửi khiếu nại';

  @override
  String get buyOrdersTabCancelButton => 'Hủy';

  @override
  String get buyOrdersTabComplaintReasonRequired =>
      'Vui lòng nhập lý do khiếu nại';

  @override
  String get buyOrdersTabComplaintSubmitSuccess =>
      'Khiếu nại đã được gửi thành công!';

  @override
  String get buyOrdersTabComplaintSubmitFailed =>
      'Gửi khiếu nại thất bại. Vui lòng thử lại.';

  @override
  String get createSellOrderPageTitle => 'Đăng bán';

  @override
  String get createSellOrderPageBirthDate => 'Ngày sinh';

  @override
  String get createSellOrderPageDays => 'ngày tuổi';

  @override
  String get createSellOrderPageCareExpiry => 'Hạn gói chăm sóc';

  @override
  String get createSellOrderPageProtectExpiry => 'Hạn gói bảo vệ';

  @override
  String get createSellOrderPageListedToday =>
      'Giá niêm yết hôm nay (cây + phí CS&BV)';

  @override
  String get createSellOrderPageResaleStandard => 'Giá bán lại chuẩn';

  @override
  String createSellOrderPageResaleBreakdown(Object age, Object fee) {
    return '= giá cây theo tuổi $age đ + phí CS&BV còn lại $fee đ';
  }

  @override
  String createSellOrderPageResaleBandHint(Object min, Object max) {
    return 'Giá cho phép: $min – $max đ (±10% quanh giá chuẩn)';
  }

  @override
  String get createSellOrderPagePctListed => 'Giá niêm yết';

  @override
  String createSellOrderPageCellLabel(Object number) {
    return 'Ô $number';
  }

  @override
  String get createSellOrderPageNoLocation => 'Chưa gán vị trí';

  @override
  String get createSellOrderPageServiceCare => 'Chăm sóc';

  @override
  String get createSellOrderPageServiceInsurance => 'Bảo vệ';

  @override
  String createSellOrderPageServiceCancelled(Object service) {
    return '$service: Đã hủy';
  }

  @override
  String createSellOrderPageServiceExpired(Object service) {
    return '$service: Hết hạn';
  }

  @override
  String createSellOrderPageServiceDaysLeft(Object service, Object days) {
    return '$service: còn $days ngày';
  }

  @override
  String get createSellOrderPageSelectPlantError => 'Vui lòng chọn cây';

  @override
  String get createSellOrderPageSelectPaymentError =>
      'Vui lòng chọn ít nhất 1 phương thức thanh toán';

  @override
  String createSellOrderPageCreateSuccess(Object id) {
    return 'Đăng bán thành công (id: $id)';
  }

  @override
  String get createSellOrderPageCreateFailed => 'Đăng bán thất bại';

  @override
  String get createSellOrderPageSelectPlantHint => 'Chọn cây của bạn';

  @override
  String get createSellOrderPageNoName => 'Không có tên';

  @override
  String createSellOrderPagePlantAge(Object age) {
    return '$age tuổi';
  }

  @override
  String get createSellOrderPagePriceLabel => 'Giá bán';

  @override
  String get createSellOrderPagePriceRequired => 'Nhập giá';

  @override
  String get createSellOrderPageTradingTimeLabel =>
      'Thời gian giao dịch (phút)';

  @override
  String get createSellOrderPagePaymentMethodTitle =>
      'Chọn phương thức thanh toán mà bạn muốn giao dịch';

  @override
  String get createSellOrderPagePointMethod => 'Điểm';

  @override
  String get createSellOrderPageBankingMethod => 'Chuyển khoản ngân hàng';

  @override
  String get createSellOrderPageNoBankWarning =>
      'Bạn chưa thêm thông tin tài khoản ngân hàng của bạn.';

  @override
  String get createSellOrderPageSelectBankLabel => 'Chọn ngân hàng';

  @override
  String get createSellOrderPageSubmitButton => 'Đăng bán';

  @override
  String get processedProductPageLoadError =>
      'Không thể tải sản phẩm. Vui lòng thử lại.';

  @override
  String processedProductPageGenericError(Object error) {
    return 'Có lỗi xảy ra: $error';
  }

  @override
  String get processedProductPageLoginRequiredTitle => 'Yêu cầu đăng nhập';

  @override
  String get processedProductPageLoginRequiredContent =>
      'Bạn cần đăng nhập để mua sản phẩm.';

  @override
  String get processedProductPageCancel => 'Hủy';

  @override
  String get processedProductPageLogin => 'Đăng nhập';

  @override
  String get processedProductPageCartFetchError =>
      'Không thể lấy thông tin giỏ hàng';

  @override
  String get processedProductPageTitle => 'Tất cả sản phẩm';

  @override
  String get processedProductPageSearchHint => 'Tìm kiếm sản phẩm...';

  @override
  String get processedProductPagePullToLoad => 'Kéo lên để tải thêm';

  @override
  String get processedProductPageLoadFailed => 'Tải thất bại! Nhấn để thử lại';

  @override
  String get processedProductPageReleaseToLoad => 'Thả để tải thêm';

  @override
  String get processedProductPageNoMoreData => 'Không còn dữ liệu';

  @override
  String get processedProductPageEmpty => 'Không có sản phẩm nào';

  @override
  String processedProductPageSoldCount(Object count) {
    return 'Đã bán $count';
  }

  @override
  String get processedProductPageBuyNow => 'Mua ngay';

  @override
  String get processedProductPageFeatured => 'Nổi bật';

  @override
  String get navHome => 'Trang chủ';

  @override
  String get navGrowGinseng => 'Trồng sâm';

  @override
  String get navStore => 'Cửa hàng';

  @override
  String get navPromotion => 'Khuyến mãi';

  @override
  String get navAccount => 'Tài khoản';

  @override
  String get selectPlantPageTitle => 'Chọn cây của tôi';

  @override
  String get selectPlantPageSearchHint => 'Tìm kiếm cây...';

  @override
  String get selectPlantPageNoPlants => 'Bạn chưa có cây nào';

  @override
  String get selectPlantPageNoMatch => 'Không tìm thấy cây phù hợp';

  @override
  String get transferScreenVerifyRecipientFirst =>
      'Vui lòng tìm kiếm và xác minh người nhận trước';

  @override
  String get transferScreenInvalidAmount => 'Số tiền không hợp lệ';

  @override
  String get transferScreenConfirmTransfer => 'Xác nhận chuyển điểm';

  @override
  String get transferScreenPinConfirmMessage =>
      'Nhập mã PIN để xác nhận chuyển điểm';

  @override
  String get transferScreenRecipientNotIdentified =>
      'Không xác định được người nhận';

  @override
  String transferScreenTransferError(Object error) {
    return 'Lỗi chuyển tiền: $error';
  }

  @override
  String get transferScreenRecipientHint => 'Nhập Email hoặc SDT người nhận';

  @override
  String get transferScreenPointsUnit => 'điểm';

  @override
  String get transferScreenEnterAmount => 'Vui lòng nhập số tiền';

  @override
  String get transferScreenMessageLabel => 'Lời nhắn (tùy chọn)';

  @override
  String get transferScreenMessageHint => 'Nhập lời nhắn cho người nhận';

  @override
  String addBankPageLoadBanksError(Object error) {
    return 'Không thể tải danh sách ngân hàng: $error';
  }

  @override
  String get addBankPageSelectBankRequired => 'Vui lòng chọn ngân hàng';

  @override
  String get addBankPageAddSuccess => 'Thêm tài khoản ngân hàng thành công!';

  @override
  String get addBankPageAddError =>
      'Không thể thêm tài khoản ngân hàng. Vui lòng thử lại.';

  @override
  String get addBankPageTitle => 'Thêm tài khoản ngân hàng';

  @override
  String get addBankPageSubtitle =>
      'Vui lòng nhập chính xác thông tin tài khoản ngân hàng của bạn';

  @override
  String get addBankPageBankNameLabel => 'Tên ngân hàng';

  @override
  String get addBankPageLoadingBanks => 'Đang tải danh sách ngân hàng...';

  @override
  String get addBankPageAccountNameLabel => 'Tên chủ tài khoản';

  @override
  String get addBankPageAccountNameHint => 'Nhập tên chủ tài khoản';

  @override
  String get addBankPageAccountNameRequired =>
      'Vui lòng nhập tên chủ tài khoản';

  @override
  String get addBankPageAccountNumberHint => 'Nhập số tài khoản';

  @override
  String get addBankPageAccountNumberRequired => 'Vui lòng nhập số tài khoản';

  @override
  String get addBankPageAccountNumberMinLength =>
      'Số tài khoản phải có ít nhất 6 ký tự';

  @override
  String get addBankPageWarningText =>
      'Vui lòng kiểm tra kỹ thông tin trước khi thêm. Thông tin sai lệch có thể gây khó khăn trong việc thanh toán.';

  @override
  String get changePasswordPageTitle => 'Thay đổi mật khẩu';

  @override
  String get changePasswordPageSubtitle =>
      'Nhập mật khẩu hiện tại và mật khẩu mới để thay đổi.';

  @override
  String get changePasswordPageChangeSuccess => 'Thay đổi mật khẩu thành công!';

  @override
  String get changePasswordPageChangeFailed => 'Thay đổi mật khẩu thất bại.';

  @override
  String get changePasswordPageConnectionError =>
      'Lỗi kết nối. Vui lòng thử lại.';

  @override
  String get changePasswordPageCurrentPasswordLabel => 'Mật khẩu hiện tại';

  @override
  String get changePasswordPageCurrentPasswordHint => 'Nhập mật khẩu hiện tại';

  @override
  String get changePasswordPageCurrentPasswordRequired =>
      'Vui lòng nhập mật khẩu hiện tại';

  @override
  String get changePasswordPagePasswordMinLength =>
      'Mật khẩu phải có ít nhất 6 ký tự';

  @override
  String get changePasswordPageNewPasswordLabel => 'Mật khẩu mới';

  @override
  String get changePasswordPageNewPasswordHint => 'Nhập mật khẩu mới';

  @override
  String get changePasswordPageNewPasswordRequired =>
      'Vui lòng nhập mật khẩu mới';

  @override
  String get changePasswordPageConfirmPasswordLabel => 'Xác nhận mật khẩu mới';

  @override
  String get changePasswordPageConfirmPasswordHint => 'Nhập lại mật khẩu mới';

  @override
  String get changePasswordPageConfirmPasswordRequired =>
      'Vui lòng xác nhận mật khẩu mới';

  @override
  String get changePasswordPagePasswordMismatch =>
      'Mật khẩu xác nhận không khớp';

  @override
  String assetPageWalletLoadError(Object error) {
    return 'Không thể tải thông tin ví: $error';
  }

  @override
  String assetPageTransactionHistoryLoadError(Object error) {
    return 'Không thể tải lịch sử giao dịch: $error';
  }

  @override
  String get assetPageTypePurchase => 'Mua hàng';

  @override
  String get assetPageTypeTopup => 'Nạp tiền';

  @override
  String get assetPageTypeTransferIn => 'Chuyển vào';

  @override
  String get assetPageTypeTransferOut => 'Chuyển ra';

  @override
  String get assetPageTypeCommission => 'Hoa hồng';

  @override
  String get assetPageTypeFee => 'Phí';

  @override
  String get assetPageTypeRefund => 'Hoàn tiền';

  @override
  String get createSellOrderTabNoSellOrders => 'Bạn chưa có tin bán nào';

  @override
  String createSellOrderTabServiceDaysLeft(Object service, Object days) {
    return '$service: $days ngày';
  }

  @override
  String get createSellOrderTabStatusWaitingForConfirmation =>
      'Chờ bạn xác nhận chuyển tiền';

  @override
  String get orderSuccessPageStatusPendingConfirm => 'Chờ xác nhận thanh toán';

  @override
  String orderSuccessPageDeliveryBadge(Object status) {
    return 'Giao hàng: $status';
  }

  @override
  String get orderSuccessPageFeeCareLabel => 'Phí chăm sóc';

  @override
  String get orderSuccessPageFeeCareVatLabel => 'VAT chăm sóc';

  @override
  String get orderSuccessPageFeeProtectionLabel => 'Phí bảo vệ cây';

  @override
  String get orderSuccessPageFeeProtectionVatLabel => 'VAT bảo vệ';

  @override
  String get orderSuccessPagePickupAtFarm => 'Nhận trực tiếp tại vườn';

  @override
  String orderSuccessPageUnitPrice(Object price) {
    return 'Đơn giá: $price VND';
  }

  @override
  String get changePwPageVerifyOtpTitle => 'Xác thực mã OTP';

  @override
  String get changePwPageOtpSentDescription =>
      'Một mã OTP đã được gửi đến email của bạn. Vui lòng nhập mã để tiếp tục.';

  @override
  String get changePwPageResendCode => 'Bạn chưa nhận được mã? Gửi lại mã';

  @override
  String get changePwPageNewPasswordLabel => 'Mật khẩu mới *';

  @override
  String get changePwPageNewPasswordHint => 'Mật khẩu mới';

  @override
  String get changePwPageEnterNewPassword => 'Vui lòng nhập mật khẩu mới';

  @override
  String get changePwPageConfirmPasswordLabel => 'Xác nhận mật khẩu *';

  @override
  String get changePwPageConfirmPasswordHint => 'Xác nhận mật khẩu';

  @override
  String get changePwPageConfirmPasswordRequired =>
      'Vui lòng xác nhận mật khẩu';

  @override
  String get changePwPagePasswordsDoNotMatch => 'Mật khẩu không khớp';

  @override
  String get changePwPageChangePasswordButton => 'Đổi Mật Khẩu';

  @override
  String get cartItemWidgetBadgeProduct => 'Sản phẩm';

  @override
  String get cartItemWidgetBadgePlant => 'Cây trồng';

  @override
  String cartItemWidgetAge(Object age) {
    return 'Tuổi: $age năm';
  }

  @override
  String cartItemWidgetCareFee(Object years, Object price) {
    return 'Chăm sóc $years năm: $priceđ';
  }

  @override
  String get cartItemWidgetCareFeeNotSelected => 'Chăm sóc: Chưa chọn';

  @override
  String cartItemWidgetInsuranceFee(Object years, Object price) {
    return 'Bảo vệ cây $years năm: $priceđ';
  }

  @override
  String get cartItemWidgetInsuranceFeeNotSelected => 'Bảo vệ cây: Chưa chọn';

  @override
  String get cartItemWidgetEditFee => 'Chỉnh sửa phí';

  @override
  String get cartItemWidgetNoFees => 'Không có phí chăm sóc và bảo vệ cây';

  @override
  String cartItemWidgetCampaignDiscount(Object amount) {
    return 'Ưu đãi tặng 1 cây: -$amountđ';
  }

  @override
  String get preOrderPageVatProductPlant => 'VAT sản phẩm/cây:';

  @override
  String get readOnlyFieldsRoleAdmin => 'Quản trị viên';

  @override
  String get readOnlyFieldsRoleUser => 'Người dùng';

  @override
  String get readOnlyFieldsRoleModerator => 'Điều hành viên';

  @override
  String get readOnlyFieldsRoleUnknown => 'Chưa xác định';

  @override
  String get readOnlyFieldsInvalidDate => 'Không hợp lệ';

  @override
  String notificationsPageLoadFailed(Object error) {
    return 'Không thể tải thông báo: $error';
  }

  @override
  String get notificationsPageDetailFrom => 'Từ';

  @override
  String get notificationsPageDetailTo => 'Tới';

  @override
  String get notificationsPageDetailProduct => 'Sản phẩm/Cây';

  @override
  String get notificationsPageDetailOrder => 'Đơn hàng';

  @override
  String get notificationsPageDetailPromotion => 'Khuyến mại';

  @override
  String get notificationsPageDetailTransaction => 'Giao dịch';

  @override
  String get notificationsPageDetailValue => 'Giá trị';

  @override
  String get notificationsPageYesterday => 'Hôm qua';

  @override
  String buyOrdersTabPriceQuantityInfo(Object price, Object quantity) {
    return 'Giá: $price • SL: $quantity';
  }

  @override
  String get plantPreOrderPageFeeCareLabel => 'Phí chăm sóc';

  @override
  String get plantPreOrderPageFeeCareVatLabel => 'VAT chăm sóc';

  @override
  String get plantPreOrderPageFeeProtectionLabel => 'Phí bảo vệ cây';

  @override
  String get plantPreOrderPageFeeProtectionVatLabel => 'VAT bảo vệ';

  @override
  String plantPreOrderPageFeeYearsPrice(Object years, Object price) {
    return '$years năm - $price VND';
  }

  @override
  String get profileHeaderNoName => 'Chưa có tên';

  @override
  String profileHeaderLevel(Object level) {
    return 'Cấp $level';
  }

  @override
  String profileHeaderNextRankWithLevel(Object name, Object level) {
    return '$name (Cấp $level)';
  }

  @override
  String get profileHeaderNextRankFallback => 'tiếp theo';

  @override
  String profileHeaderRankProgressTitle(Object rank) {
    return 'Tiến độ lên hạng $rank';
  }

  @override
  String get profileHeaderF1Conditions => 'Điều kiện F1';

  @override
  String profileHeaderF1Requirement(Object count, Object level) {
    return '$count F1 cấp $level';
  }

  @override
  String plantDetailScreenRenewalWindowNotice(Object date) {
    return 'Chỉ được gia hạn trong vòng 2 tháng trước khi hết hạn. Có thể gia hạn từ $date.';
  }

  @override
  String plantAgeListScreenLoadError(Object error) {
    return 'Lỗi tải danh sách tuổi: $error';
  }

  @override
  String get plantAgeListScreenHeader => 'Danh sách cây trồng theo tuổi';

  @override
  String plantAgeListScreenAgeCardTitle(Object age) {
    return 'Cây trồng $age tuổi';
  }

  @override
  String get conversationItemAttachmentSent => 'Đã gửi tệp đính kèm';

  @override
  String get conversationItemYesterday => 'Hôm qua';

  @override
  String get farmIntroSectionLoadError =>
      'Không thể tải thông tin. Vui lòng thử lại sau.';

  @override
  String get farmIntroSectionIntroFallback =>
      'Với hơn 15 năm kinh nghiệm trong lĩnh vực trồng trọt và bảo tồn các giống cây quý hiếm, IweFarm tự hào cung cấp cây trái chất lượng cao từ vùng núi Sâm Ngọc Linh.';

  @override
  String get farmIntroSectionStatYearsExperience => 'Năm kinh nghiệm';

  @override
  String get farmIntroSectionStatGardens => 'Vườn cây';

  @override
  String get farmIntroSectionStatHappyCustomers => 'Khách hàng hài lòng';

  @override
  String get farmIntroSectionStatRareVarieties => 'Giống cây quý hiếm';

  @override
  String get forgotPwPageTitle => 'Quên Mật Khẩu';

  @override
  String get forgotPwPageDescription =>
      'Vui lòng nhập địa chỉ email đã đăng ký để chúng tôi có thể gửi cho bạn hướng dẫn khôi phục mật khẩu.';

  @override
  String get forgotPwPageEmailHint => 'Nhập email của bạn';

  @override
  String get forgotPwPageSendButton => 'Gửi Yêu Cầu';

  @override
  String get forgotPwPageEmailRequired => 'Vui lòng nhập email!';

  @override
  String forgotPwPageGenericError(Object error) {
    return 'Đã có lỗi xảy ra: $error';
  }

  @override
  String get pinDialogHidePin => 'Ẩn mã PIN';

  @override
  String get pinDialogShowPin => 'Hiện mã PIN';

  @override
  String get tradingShellPageFloor => 'Mua bán';

  @override
  String get tradingShellPagePurchased => 'Đã mua';

  @override
  String get tradingShellPagePlaceBuyOrder => 'Đặt mua';

  @override
  String get contactInfoSectionTitle => 'Thông tin liên hệ';

  @override
  String get contactInfoSectionPhoneTitle => 'Điện thoại';

  @override
  String contactInfoSectionCopiedSnackBar(Object copyText) {
    return 'Đã sao chép: $copyText';
  }

  @override
  String authPageWelcome(Object appName) {
    return 'Chào mừng đến với $appName!';
  }

  @override
  String get authPageSubtitle =>
      'Trải nghiệm nông nghiệp hiện đại\ntrong tầm tay.';

  @override
  String get authPageContinueAsGuest => 'Tiếp tục không đăng nhập';

  @override
  String get termsOfUsagePageNoContent => 'Không có nội dung';

  @override
  String get policyPageNoContent => 'Không có nội dung';

  @override
  String get profilePageTitle => 'Hồ sơ';

  @override
  String personalInfoPageUpdateFailedStatus(Object statusCode) {
    return 'Cập nhật thất bại: $statusCode';
  }

  @override
  String get plantTransferHistoryScreenGardenPlant => 'Cây vườn';

  @override
  String get plantTransferHistoryScreenSuccess => 'Thành công';

  @override
  String get qrPaymentDialogPaymentNote =>
      'Vui lòng chuyển đúng số tiền và nội dung trong ngày. Đơn hàng sẽ được hệ thống xác nhận tự động hoặc chờ admin xác nhận sau khi chuyển khoản.';

  @override
  String get feeSelectionWidgetCarePackageTitle => 'Chọn gói chăm sóc';

  @override
  String get feeSelectionWidgetProtectionPackageTitle => 'Chọn gói bảo vệ cây';

  @override
  String feeSelectionWidgetYearsCare(Object years) {
    return '$years năm chăm sóc';
  }

  @override
  String feeSelectionWidgetYearsProtection(Object years) {
    return '$years năm bảo vệ cây';
  }

  @override
  String get splashScreenTagline => 'Cây Thật - Giá Trị Thật';

  @override
  String get downlineUsersPageLoading => 'Đang tải dữ liệu...';

  @override
  String get otpVerifyPageTitle => 'Xác thực mã OTP';

  @override
  String get otpVerifyPageSentToEmail =>
      'Một mã OTP đã được gửi đến email của bạn. Vui lòng nhập mã để tiếp tục.';

  @override
  String get otpVerifyPageResendPrompt => 'Bạn chưa nhận được mã? Gửi lại mã';

  @override
  String otpVerifyPageResendCooldown(int seconds) {
    return 'Gửi lại mã sau ${seconds}s';
  }

  @override
  String get typingIndicatorTyping => 'đang nhập...';

  @override
  String processedProductCartItemWidgetInStock(Object count) {
    return 'Còn $count sản phẩm';
  }

  @override
  String get emptyCartWidgetTitle => 'Giỏ hàng của bạn đang trống';

  @override
  String get emptyCartWidgetSubtitle => 'Thêm sản phẩm để bắt đầu mua sắm';

  @override
  String get emptyCartWidgetContinueShopping => 'Tiếp tục mua sắm';

  @override
  String get cartSummaryWidgetTotalLabel => 'Tổng tiền sản phẩm';

  @override
  String get cartSummaryWidgetCheckoutButton => 'Đặt hàng';

  @override
  String forceUpdateGateCurrentVersion(Object version, Object build) {
    return 'Phiên bản hiện tại: $version ($build)';
  }

  @override
  String get forceUpdateGateUpdateNow => 'Cập nhật ngay';

  @override
  String get forceUpdateGateOpenWebVersion => 'Mở phiên bản Web';

  @override
  String customTextFieldFieldRequired(Object label) {
    return '$label không được để trống';
  }

  @override
  String get pinPageCreatePinMainButton => 'Tạo mã PIN';

  @override
  String get loginPageEmailTab => 'Email';

  @override
  String get createSellOrderTabFilterAll => 'Tất cả';

  @override
  String get createSellOrderTabFilterActive => 'Đang mở bán';

  @override
  String get createSellOrderTabFilterCompleted => 'Đã hoàn thành';

  @override
  String get createSellOrderTabFilterBankingTransfering => 'Đang chuyển khoản';

  @override
  String get createSellOrderTabFilterWaitingConfirmation => 'Chờ xác nhận';

  @override
  String get createSellOrderTabFilterCancelled => 'Đã hủy';

  @override
  String get inviteFriendsPageShareGuideDefault =>
      'Quét mã QR dưới đây để liên kết với bạn bè';

  @override
  String get buyAreaTitle => 'Mua theo luống / vườn';

  @override
  String get buyAreaDesc =>
      'Mua toàn bộ cây còn bán được trong một luống hoặc cả vườn. Giá bằng tổng giá lẻ từng cây (theo ngày tuổi + phí chăm sóc & bảo vệ).';

  @override
  String get buyAreaSelectGarden => 'Chọn vườn';

  @override
  String get buyAreaSelectGardenHint => '— Chọn vườn —';

  @override
  String get buyAreaScope => 'Phạm vi mua';

  @override
  String get buyAreaWholeGarden => 'Mua cả vườn';

  @override
  String get buyAreaBed => 'Luống';

  @override
  String get buyAreaPreviewFailed => 'Không tính được giá khu vực này';

  @override
  String get buyAreaTreeCount => 'Số cây';

  @override
  String get buyAreaSubtotal => 'Tạm tính';

  @override
  String get buyAreaTotal => 'Tổng thanh toán';

  @override
  String buyAreaWillSplit(String count) {
    return 'Tổng vượt 500 triệu — sẽ chia thành $count đơn thanh toán, mỗi đơn 1 mã QR.';
  }

  @override
  String buyAreaTimeoutNote(String minutes) {
    return 'Đơn chưa thanh toán tự hủy sau $minutes phút để nhả cây.';
  }

  @override
  String get buyAreaTermsRequired =>
      'Vui lòng đồng ý điều khoản hợp đồng trước khi đặt mua';

  @override
  String get buyAreaCreateFailed => 'Tạo đơn thất bại. Vui lòng thử lại.';

  @override
  String buyAreaBuyButton(String total) {
    return 'Đặt mua — $total đ';
  }

  @override
  String buyAreaCreated(String count, String total) {
    return 'Đã tạo $count đơn hàng, tổng $total đ';
  }

  @override
  String buyAreaPayWithin(String minutes) {
    return 'Vui lòng thanh toán trong $minutes phút — quá hạn đơn tự hủy để nhả cây.';
  }

  @override
  String buyAreaOrderN(String n, String total) {
    return 'Đơn $n/$total';
  }

  @override
  String get buyAreaTrees => 'cây';

  @override
  String get buyAreaPayNow => 'Thanh toán';

  @override
  String get buyAreaOpenButton => 'Mua theo luống / vườn';

  @override
  String get buyAreaNeedLogin => 'Vui lòng đăng nhập để xem giá và đặt mua.';

  @override
  String get buyAreaWholeGardenShort => 'Cả vườn';

  @override
  String buyAreaAgeYears(String years, String year) {
    return '$years tuổi (năm $year)';
  }

  @override
  String get buyAreaPerTree => 'đ/cây';

  @override
  String get buyAreaPriceNote =>
      'Giá chốt theo thời điểm đặt mua — nếu có cây vừa được người khác mua, số cây và tổng tiền thực tế có thể thay đổi nhẹ.';

  @override
  String get buyAreaCreating => 'Đang tạo đơn...';

  @override
  String get buyAreaPayEachNote =>
      'Thanh toán lần lượt từng đơn — mỗi đơn có mã QR riêng. Đơn đã thanh toán sẽ giữ cây kể cả khi các đơn còn lại quá hạn.';

  @override
  String get buyAreaExpired =>
      'Đã quá hạn thanh toán — các đơn chưa thanh toán đã tự hủy để nhả cây. Anh/chị có thể đặt mua lại.';

  @override
  String get tradingGuideTitle => 'Hướng dẫn sử dụng';

  @override
  String get tradingGuideBuyTitle => 'Mua cây từ tin bán';

  @override
  String get tradingGuideBuyS1 =>
      'Xem danh sách tin bán ở thẻ đầu tiên — mỗi tin ghi rõ tuổi cây, giá và cách thanh toán.';

  @override
  String get tradingGuideBuyS2 =>
      'Bấm vào tin phù hợp rồi chọn thanh toán bằng Điểm iWE FARM hoặc Chuyển khoản ngân hàng.';

  @override
  String get tradingGuideBuyS3 =>
      'Thanh toán bằng điểm: điểm được trừ và cây về tài khoản của bạn ngay khi hoàn tất.';

  @override
  String get tradingGuideBuyS4 =>
      'Chuyển khoản: chuyển đúng số tiền theo hướng dẫn rồi tải ảnh chứng từ lên; khi người bán xác nhận đã nhận tiền, cây được chuyển quyền sở hữu cho bạn.';

  @override
  String get tradingGuideSellTitle => 'Đăng bán cây của bạn';

  @override
  String get tradingGuideSellS1 =>
      'Vào thẻ Đăng bán, chọn cây muốn bán từ danh sách cây bạn sở hữu.';

  @override
  String get tradingGuideSellS2 =>
      'Hệ thống gợi ý Giá bán lại chuẩn = giá cây theo tuổi hiện tại + phí chăm sóc & bảo vệ còn lại; bạn có thể điều chỉnh tăng/giảm quanh mức này bằng các nút %.';

  @override
  String get tradingGuideSellS3 =>
      'Chọn cách nhận tiền: Điểm iWE FARM và/hoặc Chuyển khoản (cần thêm tài khoản ngân hàng trước).';

  @override
  String get tradingGuideSellS4 =>
      'Trong thời gian đăng bán, cây được khóa để tránh trùng giao dịch; tin hết hạn sẽ tự gỡ và cây được mở khóa.';

  @override
  String get tradingGuideRequestTitle => 'Đăng tin cần mua';

  @override
  String get tradingGuideRequestS1 =>
      'Vào thẻ Tin mua, nhập tuổi cây mong muốn, số lượng, giá mỗi cây và cách thanh toán rồi đăng tin.';

  @override
  String get tradingGuideRequestS2 =>
      'Khi có người bán chấp nhận tin của bạn, giao dịch diễn ra theo đúng quy trình mua ở trên.';

  @override
  String get tradingGuideNotesTitle => 'Lưu ý quan trọng';

  @override
  String get tradingGuideNotesS1 =>
      'Kiểm tra kỹ thông tin cây (tuổi, vườn, hạn phí chăm sóc & bảo vệ) trước khi quyết định mua.';

  @override
  String get tradingGuideNotesS2 =>
      'Người bán chỉ xác nhận \"đã nhận tiền\" khi tiền thực sự về tài khoản của mình.';

  @override
  String get tradingGuideNotesS3 =>
      'Mọi giao dịch đều được lưu vết: thời gian, giá, người mua, người bán — minh bạch và có thể tra cứu.';

  @override
  String get tradingGuideNotesS4 =>
      'Cần hỗ trợ, liên hệ CSKH iWE FARM qua mục Liên hệ hoặc hotline.';

  @override
  String get createSellOrderPageDurationLabel => 'Thời hạn duy trì tin';

  @override
  String createSellOrderPageDurationDays(Object days) {
    return '$days ngày';
  }

  @override
  String get createSellOrderPageDurationHelp =>
      'Hết thời hạn, tin tự gỡ và cây được mở khoá để bạn dùng lại.';

  @override
  String get createSellOrderPageTreeCode => 'Mã cây';

  @override
  String createSellOrderPageDaysLeft(Object days) {
    return '(còn $days ngày)';
  }

  @override
  String get createSellOrderPageLastPaid => 'Đóng phí gần nhất';

  @override
  String get createBuyRequestTabFieldPlantType => 'Loại cây muốn mua';

  @override
  String get createBuyRequestTabPctMarket => 'Giá thị trường';

  @override
  String createBuyRequestTabMarketRef(Object price) {
    return 'Giá niêm yết hôm nay (giá cây theo tuổi + phí CS&BV 1 năm): $price đ';
  }

  @override
  String get tradingFloorFilterAge => 'Tuổi cây';

  @override
  String get tradingFloorFilterPayment => 'Thanh toán';

  @override
  String get tradingFloorFilterAll => 'Tất cả';

  @override
  String get tradingFloorYears => 'tuổi';

  @override
  String get tradingFloorPaymentPoint => 'Điểm';

  @override
  String get tradingFloorPaymentBanking => 'Chuyển khoản';

  @override
  String get tradingFloorSortLabel => 'Sắp xếp';

  @override
  String get tradingFloorSortPriceAsc => 'Giá thấp → cao';

  @override
  String get tradingFloorSortPriceDesc => 'Giá cao → thấp';

  @override
  String get tradingFloorSortNewest => 'Mới nhất';

  @override
  String get tradingFloorSortDiscount => 'Đang giảm giá';

  @override
  String get tradingFloorGroupSamePrice => 'Gom cùng giá';

  @override
  String get createSellOrderPageTaxTermsAccept =>
      'Tôi xác nhận tự chịu trách nhiệm kê khai và nộp thuế thu nhập cá nhân (TNCN) đối với khoản thu từ việc bán cây này theo quy định pháp luật.';

  @override
  String get createSellOrderPageTaxTermsNote =>
      'iWE FARM chỉ là nền tảng kết nối người mua – người bán, không kê khai hay nộp thuế thay người bán.';

  @override
  String get createSellOrderPageTaxTermsRequired =>
      'Vui lòng xác nhận điều khoản thuế TNCN trước khi đăng bán';

  @override
  String get tradeTimelineTitle => 'Diễn biến giao dịch';

  @override
  String get tradeTimelineSubtitle =>
      'Mọi mốc thời gian được lưu vĩnh viễn để hai bên cùng đối chiếu.';

  @override
  String get tradeTimelineOpen => 'Diễn biến';

  @override
  String get tradeTimelineSteps => 'Các bước giao dịch';

  @override
  String get tradeTimelineNotFound => 'Không tải được diễn biến giao dịch';

  @override
  String get tradeTimelinePrice => 'Giá khớp';

  @override
  String get tradeTimelineMethod => 'Thanh toán';

  @override
  String get tradeTimelineByPoint => 'Điểm iWE FARM';

  @override
  String get tradeTimelineByBanking => 'Chuyển khoản';

  @override
  String get tradeTimelineMatchType => 'Cách khớp';

  @override
  String get tradeTimelineAuto => 'Tự động';

  @override
  String get tradeTimelineManual => 'Chọn trực tiếp';

  @override
  String get tradeTimelineBuyer => 'Người mua';

  @override
  String get tradeTimelineSeller => 'Người bán';

  @override
  String get tradeTimelineTransferContent => 'Nội dung chuyển khoản';

  @override
  String get tradeTimelineProof => 'Biên lai chuyển khoản';

  @override
  String get tradeTimelineReviews => 'Đánh giá';

  @override
  String get tradeTimelineNoReviews => 'Chưa có đánh giá cho giao dịch này';

  @override
  String get tradeTimelineBuyerRated => 'Người mua đánh giá';

  @override
  String get tradeTimelineSellerRated => 'Người bán đánh giá';

  @override
  String tradeTimelinePayWithin(int minutes) {
    return 'Còn $minutes phút để chuyển khoản';
  }

  @override
  String get tradeTimelineOverdue => 'Đã quá hạn chuyển khoản';

  @override
  String get tradeStatusTrading => 'Đang giao dịch';

  @override
  String get tradeStatusCompleted => 'Hoàn tất';

  @override
  String get tradeStatusCancelled => 'Đã hủy';

  @override
  String get reputationNoRating => 'Chưa có đánh giá';

  @override
  String reputationSuccessRate(int rate) {
    return 'Tỷ lệ thành công $rate%';
  }

  @override
  String reputationCompletedTrades(int count) {
    return '$count giao dịch hoàn tất';
  }

  @override
  String get reviewRateSeller => 'Đánh giá người bán';

  @override
  String get reviewRateBuyer => 'Đánh giá người mua';

  @override
  String reviewsViewAll(Object count) {
    return 'Xem $count đánh giá';
  }

  @override
  String reviewsOfUser(Object name) {
    return 'Đánh giá về $name';
  }

  @override
  String reviewsSummaryLine(Object avg, Object count, Object completed) {
    return 'Trung bình $avg/5 · $count đánh giá · $completed giao dịch hoàn tất';
  }

  @override
  String get reviewsNoneYet => 'Người này chưa có đánh giá nào';

  @override
  String get reviewsAsSeller => 'Đánh giá khi là người bán';

  @override
  String get reviewsAsBuyer => 'Đánh giá khi là người mua';

  @override
  String get tradeResumePayment => 'Tiếp tục thanh toán';

  @override
  String get sellerRejectProof => 'Chưa nhận được tiền';

  @override
  String get sellerRejectProofTitle => 'Yêu cầu người mua gửi lại biên lai';

  @override
  String get sellerRejectProofHint =>
      'Ví dụ: chưa thấy tiền vào tài khoản, nội dung chuyển khoản không khớp…';

  @override
  String get sellerRejectProofReasonRequired => 'Vui lòng nhập lý do';

  @override
  String get sellerCancelTrade => 'Hủy giao dịch';

  @override
  String get sellerCancelTradeTitle => 'Hủy giao dịch và đưa tin trở lại sàn';

  @override
  String get sellerCancelTradeHint =>
      'Dùng khi người mua không chuyển tiền. Nếu người mua đã chuyển tiền, hãy gửi khiếu nại thay vì hủy.';

  @override
  String get reviewCriteriaPayFast => 'Chuyển tiền nhanh';

  @override
  String get reviewCriteriaPaySlow => 'Chuyển tiền chậm';

  @override
  String get reviewCriteriaBrokePromise => 'Không đúng cam kết';

  @override
  String get reviewCriteriaEasyContact => 'Liên hệ dễ dàng';

  @override
  String get reviewCriteriaHardContact => 'Khó liên lạc';

  @override
  String get reviewCriteriaNoResponse => 'Không phản hồi';

  @override
  String get reviewCriteriaConfirmFast => 'Xác nhận giao dịch nhanh';

  @override
  String get reviewCriteriaConfirmSlow => 'Xác nhận giao dịch chậm';

  @override
  String get reviewCriteriaChangedMind => 'Đổi ý không bán';

  @override
  String get reviewCriteriaNotUnderstand => 'Không hiểu thao tác';

  @override
  String get reviewCriteriaGoodSupport => 'Hỗ trợ tốt';

  @override
  String get reviewCriteriaNoCoop => 'Không hợp tác';

  @override
  String get reviewSubtitle =>
      'Đánh giá của bạn giúp người sau chọn đúng người giao dịch.';

  @override
  String get reviewCommentHint =>
      'Nhận xét (không bắt buộc): thái độ, tốc độ xác nhận, thông tin cây…';

  @override
  String get reviewSubmit => 'Gửi đánh giá';

  @override
  String get reviewSent => 'Đã gửi đánh giá';

  @override
  String get reviewAlready => 'Bạn đã đánh giá giao dịch này';

  @override
  String get reviewLevel1 => 'Rất không hài lòng';

  @override
  String get reviewLevel2 => 'Không hài lòng';

  @override
  String get reviewLevel3 => 'Bình thường';

  @override
  String get reviewLevel4 => 'Hài lòng';

  @override
  String get reviewLevel5 => 'Rất hài lòng';

  @override
  String get complaintsMineTitle => 'Khiếu nại của tôi';

  @override
  String get complaintsEmptyTitle => 'Bạn chưa có khiếu nại nào';

  @override
  String get complaintsEmptyDesc =>
      'Khi giao dịch có vướng mắc, bạn có thể gửi khiếu nại và theo dõi kết quả tại đây.';

  @override
  String get complaintReason => 'Lý do';

  @override
  String get complaintResult => 'Kết quả xử lý';

  @override
  String get complaintWaitingResult => 'Đang chờ bộ phận xử lý phản hồi';

  @override
  String get complaintHistory => 'Diễn biến xử lý';

  @override
  String get complaintAsBuyer => 'Bạn là người mua';

  @override
  String get complaintAsSeller => 'Bạn là người bán';

  @override
  String get complaintStatusPending => 'Chờ xử lý';

  @override
  String get complaintStatusProcessing => 'Đang xử lý';

  @override
  String get complaintStatusResolved => 'Đã giải quyết';

  @override
  String get complaintStatusRejected => 'Không chấp nhận';

  @override
  String get complaintActionCreated => 'Tiếp nhận khiếu nại';

  @override
  String get complaintActionStatusChanged => 'Cập nhật trạng thái';

  @override
  String get complaintActionNote => 'Ghi chú xử lý';

  @override
  String get complaintActionResolved => 'Kết luận: đã giải quyết';

  @override
  String get complaintActionRejected => 'Kết luận: không chấp nhận';

  @override
  String get securitySettingsTitle => 'Cài đặt bảo mật';

  @override
  String get securityBiometricTitle => 'Đăng nhập bằng sinh trắc học';

  @override
  String get securityBiometricDesc =>
      'Khi bật, mở app sẽ cần Face ID / vân tay (hoặc mã khoá thiết bị) để vào lại phiên đã đăng nhập.';

  @override
  String get securityBiometricUnavailable =>
      'Thiết bị chưa cài Face ID / vân tay hoặc không hỗ trợ.';

  @override
  String get securityBiometricReason =>
      'Xác thực để bật đăng nhập bằng sinh trắc học';

  @override
  String get securityBiometricEnabled => 'Đã bật đăng nhập bằng sinh trắc học';

  @override
  String get securityBiometricDisabled => 'Đã tắt đăng nhập bằng sinh trắc học';

  @override
  String get securityBiometricFailed =>
      'Xác thực không thành công, chưa bật được';

  @override
  String get securityBiometricUnlock => 'Xác thực để tiếp tục dùng iWE FARM';

  @override
  String get securityPinTitle => 'Mã PIN 4 số';

  @override
  String get securityPinDesc =>
      'Dùng cho các giao dịch quan trọng: mua bán cây, chuyển điểm, chuyển cây.';

  @override
  String get securityPinOn => 'Đang bật';

  @override
  String get securityPinOff => 'Đang tắt';

  @override
  String get securityPinNotSet => 'Chưa đặt';

  @override
  String get securityPinManage => 'Quản lý mã PIN';

  @override
  String get securityResetPinTitle => 'Đặt lại mã PIN qua OTP';

  @override
  String get securityResetPinDesc =>
      'Nhận mã OTP về số điện thoại của tài khoản để đặt lại mã PIN khi bạn quên.';

  @override
  String get securityResetPinButton => 'Đặt lại mã PIN';

  @override
  String get securityResetPinBiometricReason => 'Xác thực để đặt lại mã PIN';

  @override
  String get securityResetPinSendFailed => 'Không gửi được mã OTP';

  @override
  String get securityResetPinOtpLabel => 'Mã OTP';

  @override
  String get securityResetPinNewLabel => 'Mã PIN mới (4 số)';

  @override
  String get securityResetPinConfirmLabel => 'Nhập lại mã PIN mới';

  @override
  String get securityResetPinNeedOtp => 'Vui lòng nhập mã OTP';

  @override
  String get securityResetPinMismatch =>
      'Mã PIN phải 4 số và hai lần nhập phải giống nhau';

  @override
  String get securityResetPinSuccess => 'Đã đặt lại mã PIN';

  @override
  String get securityResetPinFailed => 'Không đặt lại được mã PIN';

  @override
  String get commonCancel => 'Hủy';

  @override
  String createBuyRequestTabBandHint(Object min, Object max) {
    return 'Khoảng giá cho phép: $min – $max đ';
  }

  @override
  String createBuyRequestTabLowestAsk(Object price) {
    return 'Giá thấp nhất đang rao bán cùng tuổi: $price đ';
  }

  @override
  String createBuyRequestTabOutOfBand(Object min, Object max) {
    return 'Giá ngoài khoảng $min – $max đ nên hệ thống sẽ không nhận tin mua này.';
  }

  @override
  String get createBuyRequestTabMatchModeLabel => 'Cách khớp lệnh';

  @override
  String get createBuyRequestTabMatchAuto => 'Khớp tự động';

  @override
  String get createBuyRequestTabMatchAutoHint =>
      'Có cây phù hợp giá là hệ thống mua ngay cho bạn.';

  @override
  String get createBuyRequestTabMatchManual => 'Tôi tự duyệt';

  @override
  String get createBuyRequestTabMatchManualHint =>
      'Hệ thống chỉ thông báo khi có cây phù hợp, bạn tự vào quyết định mua.';
}
