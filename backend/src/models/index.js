
import { User } from './User.js'
import { Rank } from './Rank.js'
import { Product } from './Product.js'
import { Wallet } from './Wallet.js'
import { Transaction } from './Transaction.js'
import { Order } from './Order.js'
import { OrderItem } from './OrderItem.js'
import { PaymentMethod } from './PaymentMethod.js'
import { OTP } from './OTP.js'
import { CommissionRule } from './CommissionRule.js'
import { CommissionLog } from './CommissionLog.js'
import { CommissionPaymentBatch } from './CommissionPaymentBatch.js'
import { AgentQuota } from './AgentQuota.js'
import { QuotaNotificationSent } from './QuotaNotificationSent.js'
import { Message } from './Message.js'
import { Banner } from './Banner.js'
import { Category } from './Category.js'
import { Article } from './Article.js'
import { ArticleMedia } from './ArticleMedia.js'
import { Setting } from './Setting.js'
import { Seo } from './Seo.js'
import { AuditLog } from './AuditLog.js'
import { Garden } from './Garden.js'
import { Beds } from './Beds.js'
import { BedImage } from './BedImage.js'
import { Cell } from './Cell.js'
import { Cart } from './Cart.js'
import { CartItem } from './CartItem.js'
import { ProcessedGinsengProduct } from './ProcessedGinsengProduct.js'
import { ShippingFee } from './ShippingFee.js'
import { ProductTransfer } from './ProductTransfer.js';
import { Notification } from './Notification.js';
import { RankCondition } from './RankCondition.js';
import { Referral } from './Referral.js';
import { UserSales } from './UserSales.js';
import {CommissionLevel} from './CommissionLevel.js';
import { ProductFeeOptions } from './ProductFeeOptions.js'
import { ProductService } from './ProductService.js'
import { ProductServiceHistory } from './ProductServiceHistory.js'
import { PlantCareHistory } from './PlantCareHistory.js'
import { Banking } from './Banking.js'
import { SellOrder } from './SellOrder.js'
import { SellListing } from './SellListing.js'
import { TradingCartItem } from './TradingCartItem.js'
import { Favorite } from './Favorite.js'
import { TradingReview } from './TradingReview.js'
import { SellOrderPaymentMethod } from './SellOrderPaymentMethod.js'
import { BuyOrder } from './BuyOrder.js'
import { Trading } from './Trading.js'
import { Document } from './Document.js'
import { Complain } from './Complain.js'
import { ComplainHistory } from './ComplainHistory.js'
import { MasterWalletLog } from './MasterWalletLog.js'
import { Branch } from './Branch.js'
import { BranchProcessedProduct } from './BranchProcessedProduct.js'
import { BranchProcessedProductLog } from './BranchProcessedProductLog.js'
import { AIChatSession } from './AIChatSession.js'
import { AIChatMessage } from './AIChatMessage.js'
import { CampaignReward } from './CampaignReward.js'
import { BonusTreeReward } from './BonusTreeReward.js'
import { AITraining } from './AITraining.js'
import { ProductPriceSchedule } from './ProductPriceSchedule.js'
import { ProductPriceScheduleDaily } from './ProductPriceScheduleDaily.js'
import { ProductFeeSchedule } from './ProductFeeSchedule.js'
import { UnmatchedTransaction } from './UnmatchedTransaction.js'
import { BranchMember } from './BranchMember.js'
import { BookingResource } from './BookingResource.js'
import { Booking } from './Booking.js'
import { BookingChangeLog } from './BookingChangeLog.js'
import { TimeWallet } from './TimeWallet.js'
import { TimeCreditTransaction } from './TimeCreditTransaction.js'
import { ReferralReward } from './ReferralReward.js'
import { BranchRating } from './BranchRating.js'
import { PlatformFeeRule } from './PlatformFeeRule.js'
import { PlatformFeeSettlement } from './PlatformFeeSettlement.js'
import { Conversation } from './Conversation.js'
import { ConversationParticipant } from './ConversationParticipant.js'
import { BookingPriceAdjustment } from './BookingPriceAdjustment.js'
import { sequelize } from '../config/database.js';


const nowInVietnam = () => {
  const addMs = 7 * 60 * 60 * 1000
  return new Date(Date.now() + addMs)
}

sequelize.addHook('beforeSave', (instance, options) => {
  if (!instance || typeof instance.get !== 'function') return

  const tsFields = ['created_at', 'updated_at', 'createdAt', 'updatedAt']

  if (instance.isNewRecord) {
    if (instance.get('created_at') !== undefined) instance.set('created_at', nowInVietnam())
    if (instance.get('createdAt') !== undefined) instance.set('createdAt', nowInVietnam())
  }

  if (tsFields.some(f => instance.get(f) !== undefined)) {
    if (instance.get('updated_at') !== undefined) instance.set('updated_at', nowInVietnam())
    if (instance.get('updatedAt') !== undefined) instance.set('updatedAt', nowInVietnam())
  }
})

sequelize.addHook('beforeBulkCreate', (instances, options) => {
  if (!Array.isArray(instances)) return
  instances.forEach(inst => {
    if (!inst) return
    if (inst.get && inst.set) {
      if (inst.get('created_at') !== undefined) inst.set('created_at', nowInVietnam())
      if (inst.get('createdAt') !== undefined) inst.set('createdAt', nowInVietnam())
      if (inst.get('updated_at') !== undefined) inst.set('updated_at', nowInVietnam())
      if (inst.get('updatedAt') !== undefined) inst.set('updatedAt', nowInVietnam())
    }
  })
})

sequelize.addHook('beforeBulkUpdate', (options) => {
  if (!options || !options.attributes) return
  if (options.attributes.updated_at !== undefined) options.attributes.updated_at = nowInVietnam()
  else options.attributes.updated_at = nowInVietnam()

  if (options.attributes.updatedAt !== undefined) options.attributes.updatedAt = nowInVietnam()
})

export {
  Rank,
  User,
  Product,
  Wallet,
  Transaction,
  Order,
  OrderItem,
  PaymentMethod,
  OTP,
  CommissionRule,
  CommissionLog,
  CommissionPaymentBatch,
  AgentQuota,
  QuotaNotificationSent,
  Message,
  Banner,
  Category,
  Article,
  ArticleMedia,
  Setting,
  Seo,
  AuditLog,
  Garden,
  Beds,
  BedImage,
  Cart,
  CartItem,
  Cell,
  ProcessedGinsengProduct,
  ShippingFee,
  ProductTransfer,
  Notification,
  RankCondition,
  Referral,
  UserSales,
  CommissionLevel,
  ProductFeeOptions,
  ProductService,
  ProductServiceHistory,
  PlantCareHistory,
  Banking,
  SellOrder,
  SellListing,
  TradingCartItem,
  Favorite,
  TradingReview,
  SellOrderPaymentMethod,
  BuyOrder,
  Trading,
  Document,
  Complain,
  ComplainHistory,
  MasterWalletLog,
  Branch,
  BranchProcessedProduct,
  BranchProcessedProductLog,
  AIChatSession,
  AIChatMessage,
  CampaignReward,
  BonusTreeReward,
  AITraining,
  ProductPriceSchedule,
  ProductPriceScheduleDaily,
  ProductFeeSchedule,
  UnmatchedTransaction,
  BranchMember,
  BookingResource,
  Booking,
  BookingChangeLog,
  TimeWallet,
  TimeCreditTransaction,
  ReferralReward,
  BranchRating,
  PlatformFeeRule,
  PlatformFeeSettlement,
  Conversation,
  ConversationParticipant,
  BookingPriceAdjustment,
}

UnmatchedTransaction.belongsTo(Order, { foreignKey: 'matched_order_id', as: 'matchedOrder' })
UnmatchedTransaction.belongsTo(User, { foreignKey: 'matched_by', as: 'matchedByUser' })

ProductService.belongsTo(Product, { foreignKey: 'product_id' });
Product.hasMany(ProductService, { foreignKey: 'product_id' });
ProductService.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(ProductService, { foreignKey: 'user_id' });

PlantCareHistory.belongsTo(Product, { foreignKey: 'product_id' });
Product.hasMany(PlantCareHistory, { foreignKey: 'product_id' });
PlantCareHistory.belongsTo(Beds, { foreignKey: 'bed_id' });
Beds.hasMany(PlantCareHistory, { foreignKey: 'bed_id' });
PlantCareHistory.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
User.hasMany(PlantCareHistory, { foreignKey: 'created_by', as: 'createdCareHistories' });
ProductTransfer.belongsTo(Product, { foreignKey: 'product_id' });
ProductTransfer.belongsTo(User, { as: 'fromUser', foreignKey: 'from_user_id' });
ProductTransfer.belongsTo(User, { as: 'toUser', foreignKey: 'to_user_id' });

ProductService.belongsTo(Product, { foreignKey: 'product_id' });
Product.hasMany(ProductService, { foreignKey: 'product_id' });

Product.belongsTo(Cell, { foreignKey: 'cell_id' });
Cell.hasMany(Product, { foreignKey: 'cell_id' });
Beds.hasMany(Cell, { foreignKey: 'bed_id' });
Cell.belongsTo(Beds, { foreignKey: 'bed_id' });
User.belongsTo(User, { foreignKey: 'referred_by' })
User.hasMany(User, { foreignKey: 'referred_by' })
User.belongsTo(Wallet, { foreignKey: 'wallet_id' })
User.hasMany(Order, { foreignKey: 'user_id' })
User.hasMany(Transaction, { foreignKey: 'user_id' })
User.hasMany(Message, { foreignKey: 'from_user_id', as: 'sentMessages' })
User.hasMany(Message, { foreignKey: 'to_user_id', as: 'receivedMessages' })
User.belongsTo(Rank, { foreignKey: 'rank_id', as: 'rank' })

Message.belongsTo(User, { foreignKey: 'from_user_id', as: 'fromUser' })
Message.belongsTo(User, { foreignKey: 'to_user_id', as: 'toUser' })
User.hasMany(Garden, { foreignKey: 'user_id' })
User.hasMany(Beds, { foreignKey: 'user_id' })

Product.belongsTo(Category, { foreignKey: 'category_id' });
Category.hasMany(Product, { foreignKey: 'category_id' });

Product.belongsTo(Garden, { foreignKey: 'garden_id' });
Garden.hasMany(Product, { foreignKey: 'garden_id' });

Product.belongsTo(Beds, { foreignKey: 'bed_id' });
Beds.hasMany(Product, { foreignKey: 'bed_id' });

User.hasOne(Wallet, { as: 'wallet', foreignKey: 'user_id' });
Rank.hasMany(User, { foreignKey: 'rank_id' })

Product.hasMany(OrderItem, { foreignKey: 'product_id' })


Wallet.belongsTo(User, { foreignKey: 'user_id' })
Wallet.hasMany(Transaction, { foreignKey: 'wallet_id' })

Transaction.belongsTo(Wallet, { foreignKey: 'wallet_id' })
Transaction.belongsTo(User, { foreignKey: 'user_id' })

Order.belongsTo(User, { foreignKey: 'user_id' })
Order.belongsTo(PaymentMethod, { foreignKey: 'payment_method_id' })
Order.hasMany(OrderItem, { foreignKey: 'order_id' })

OrderItem.belongsTo(Order, { foreignKey: 'order_id' });
OrderItem.belongsTo(Product, { foreignKey: 'product_id' });
OrderItem.belongsTo(ProcessedGinsengProduct, { foreignKey: 'processed_ginseng_product_id' });

AIChatSession.belongsTo(User, { foreignKey: 'user_id' })
User.hasMany(AIChatSession, { foreignKey: 'user_id' })
AIChatSession.hasMany(AIChatMessage, { foreignKey: 'session_id' })
AIChatMessage.belongsTo(AIChatSession, { foreignKey: 'session_id' })
AIChatMessage.belongsTo(User, { foreignKey: 'user_id' })

CampaignReward.belongsTo(User, { foreignKey: 'user_id' })
User.hasMany(CampaignReward, { foreignKey: 'user_id' })
CampaignReward.belongsTo(Order, { foreignKey: 'order_id' })
Order.hasMany(CampaignReward, { foreignKey: 'order_id' })
CampaignReward.belongsTo(Product, { foreignKey: 'product_id' })
BonusTreeReward.belongsTo(Order, { foreignKey: 'order_id' })
BonusTreeReward.belongsTo(User, { foreignKey: 'user_id' })



OTP.belongsTo(User, { foreignKey: 'user_id' })

CommissionLog.belongsTo(User, { foreignKey: 'from_user_id', as: 'fromUser' })
CommissionLog.belongsTo(User, { foreignKey: 'to_user_id', as: 'toUser' })
CommissionLog.belongsTo(Order, { foreignKey: 'order_id' })


Category.hasMany(Category, { foreignKey: 'parent_id' })

Article.hasMany(ArticleMedia, { foreignKey: 'article_id' })
ArticleMedia.belongsTo(Article, { foreignKey: 'article_id' })
Article.belongsTo(Category, { foreignKey: 'category_id' })
Article.belongsTo(User, { foreignKey: 'author_id' })

AuditLog.belongsTo(User, { foreignKey: 'actor_id' })

Garden.belongsTo(User, { foreignKey: 'user_id' })

Garden.hasMany(Beds, { foreignKey: 'garden_id' })
Beds.belongsTo(Garden, { foreignKey: 'garden_id' })

Beds.belongsTo(User, { foreignKey: 'user_id' })

Notification.belongsTo(User, { foreignKey: 'user_id' })
User.hasMany(Notification, { foreignKey: 'user_id' })

UserSales.belongsTo(User, { foreignKey: 'user_id'});
User.hasMany(UserSales, { foreignKey: 'user_id'})


SellOrder.hasMany(Trading, { foreignKey: 'sell_order_id' });
Trading.belongsTo(SellOrder, { foreignKey: 'sell_order_id' });

User.hasMany(SellOrder);
SellOrder.belongsTo(User);

User.hasMany(SellListing, { foreignKey: 'user_id' });
SellListing.belongsTo(User, { foreignKey: 'user_id' });
SellListing.hasMany(SellOrder, { foreignKey: 'listing_id' });
SellOrder.belongsTo(SellListing, { foreignKey: 'listing_id' });

User.hasMany(TradingCartItem, { foreignKey: 'user_id' });
TradingCartItem.belongsTo(User, { foreignKey: 'user_id' });
TradingCartItem.belongsTo(SellOrder, { foreignKey: 'sell_order_id' });

User.hasMany(Favorite, { foreignKey: 'user_id' });
Favorite.belongsTo(User, { foreignKey: 'user_id' });
TradingReview.belongsTo(User, { foreignKey: 'reviewer_id', as: 'reviewer' });
TradingReview.belongsTo(User, { foreignKey: 'seller_id', as: 'seller' });
Trading.hasMany(TradingReview, { foreignKey: 'trading_id' });
TradingReview.belongsTo(Trading, { foreignKey: 'trading_id' });
TradingReview.belongsTo(User, { foreignKey: 'reviewee_id', as: 'reviewee' });

User.hasMany(BuyOrder, { foreignKey: 'user_id' });
BuyOrder.belongsTo(User, { foreignKey: 'user_id' });

BuyOrder.hasMany(Trading, { foreignKey: 'buy_order_id' });
Trading.belongsTo(BuyOrder, { foreignKey: 'buy_order_id' });

User.hasMany(Trading, { foreignKey: 'user_id' });
Trading.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Banking);
Banking.belongsTo(User);

User.hasMany(Document);
Document.belongsTo(User);

SellOrder.hasMany(SellOrderPaymentMethod, { foreignKey: 'sell_order_id' });
SellOrderPaymentMethod.belongsTo(SellOrder, { foreignKey: 'sell_order_id' });

SellOrderPaymentMethod.belongsTo(Banking, { foreignKey: 'banking_id' });
Banking.hasMany(SellOrderPaymentMethod, { foreignKey: 'banking_id' });

Product.hasOne(SellOrder, { foreignKey: 'product_id' });
SellOrder.belongsTo(Product, { foreignKey: 'product_id' });


Beds.hasMany(BedImage, { foreignKey: 'bed_id' });
BedImage.belongsTo(Beds, { foreignKey: 'bed_id' });

SellOrder.hasMany(Complain, { foreignKey: 'sell_order_id' });
Complain.belongsTo(SellOrder, { foreignKey: 'sell_order_id' });
Trading.hasOne(Complain, { foreignKey: 'trading_id' });
Complain.belongsTo(Trading, { foreignKey: 'trading_id' });
Complain.hasMany(ComplainHistory, { foreignKey: 'complain_id' });
ComplainHistory.belongsTo(Complain, { foreignKey: 'complain_id' });
ComplainHistory.belongsTo(User, { foreignKey: 'actor_id', as: 'actor' });

MasterWalletLog.belongsTo(Wallet, { foreignKey: 'wallet_id' });
Wallet.hasMany(MasterWalletLog, { foreignKey: 'wallet_id' });
MasterWalletLog.belongsTo(User, { foreignKey: 'related_user_id', as: 'relatedUser' });
MasterWalletLog.belongsTo(User, { foreignKey: 'created_by', as: 'createdByUser' });
MasterWalletLog.belongsTo(Order, { foreignKey: 'related_order_id' });

Branch.belongsTo(User, { foreignKey: 'manager_id', as: 'manager' });
User.hasMany(Branch, { foreignKey: 'manager_id', as: 'managedBranches' });

BranchProcessedProduct.belongsTo(Branch, { foreignKey: 'branch_id' });
Branch.hasMany(BranchProcessedProduct, { foreignKey: 'branch_id' });
BranchProcessedProduct.belongsTo(ProcessedGinsengProduct, {
  foreignKey: 'processed_ginseng_product_id',
  as: 'product',
});
ProcessedGinsengProduct.hasMany(BranchProcessedProduct, {
  foreignKey: 'processed_ginseng_product_id',
});

OrderItem.belongsTo(BranchProcessedProduct, {
  foreignKey: 'branch_processed_product_id',
});
BranchProcessedProduct.hasMany(OrderItem, {
  foreignKey: 'branch_processed_product_id',
});

BranchProcessedProductLog.belongsTo(User, {
  foreignKey: 'actor_id',
  as: 'actor',
});
User.hasMany(BranchProcessedProductLog, { foreignKey: 'actor_id' });
BranchProcessedProductLog.belongsTo(Branch, { foreignKey: 'branch_id' });
Branch.hasMany(BranchProcessedProductLog, { foreignKey: 'branch_id' });
BranchProcessedProductLog.belongsTo(BranchProcessedProduct, {
  foreignKey: 'branch_processed_product_id',
  as: 'branchProduct',
});
BranchProcessedProduct.hasMany(BranchProcessedProductLog, {
  foreignKey: 'branch_processed_product_id',
});

Branch.hasMany(BranchMember, { foreignKey: 'branch_id', as: 'members' });
BranchMember.belongsTo(Branch, { foreignKey: 'branch_id' });
User.hasMany(BranchMember, { foreignKey: 'user_id', as: 'branchMemberships' });
BranchMember.belongsTo(User, { foreignKey: 'user_id' });

Branch.hasMany(BookingResource, { foreignKey: 'branch_id', as: 'bookingResources' });
BookingResource.belongsTo(Branch, { foreignKey: 'branch_id' });
BookingResource.hasMany(Booking, { foreignKey: 'resource_id' });
Booking.belongsTo(BookingResource, { foreignKey: 'resource_id', as: 'resource' });
Branch.hasMany(Booking, { foreignKey: 'branch_id' });
Booking.belongsTo(Branch, { foreignKey: 'branch_id' });
User.hasMany(Booking, { foreignKey: 'user_id', as: 'bookings' });
Booking.belongsTo(User, { foreignKey: 'user_id', as: 'customer' });
Booking.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
Booking.hasMany(BookingChangeLog, { foreignKey: 'booking_id', as: 'changeLogs' });
BookingChangeLog.belongsTo(Booking, { foreignKey: 'booking_id' });
BookingChangeLog.belongsTo(User, { foreignKey: 'actor_id', as: 'actor' });

User.hasOne(TimeWallet, { foreignKey: 'user_id', as: 'timeWallet' });
TimeWallet.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(TimeCreditTransaction, { foreignKey: 'user_id', as: 'timeCreditTransactions' });
TimeCreditTransaction.belongsTo(User, { foreignKey: 'user_id' });
ReferralReward.belongsTo(User, { foreignKey: 'referrer_id', as: 'referrer' });
ReferralReward.belongsTo(User, { foreignKey: 'referred_id', as: 'referred' });
BranchRating.belongsTo(Branch, { foreignKey: 'branch_id' });
Branch.hasMany(BranchRating, { foreignKey: 'branch_id', as: 'ratings' });
BranchRating.belongsTo(Booking, { foreignKey: 'booking_id' });
Booking.hasOne(BranchRating, { foreignKey: 'booking_id' });
BranchRating.belongsTo(User, { foreignKey: 'reviewer_id', as: 'reviewer' });
BranchRating.belongsTo(User, { foreignKey: 'moderated_by', as: 'moderator' });
PlatformFeeRule.belongsTo(Branch, { foreignKey: 'branch_id' });
Branch.hasMany(PlatformFeeRule, { foreignKey: 'branch_id', as: 'platformFeeRules' });
PlatformFeeRule.belongsTo(User, { foreignKey: 'changed_by', as: 'changedBy' });
PlatformFeeSettlement.belongsTo(Branch, { foreignKey: 'branch_id' });
Branch.hasMany(PlatformFeeSettlement, { foreignKey: 'branch_id', as: 'platformFeeSettlements' });
PlatformFeeSettlement.belongsTo(User, { foreignKey: 'created_by', as: 'createdBy' });
Conversation.belongsTo(Branch, { foreignKey: 'branch_id' });
Branch.hasMany(Conversation, { foreignKey: 'branch_id', as: 'conversations' });
Conversation.belongsTo(Booking, { foreignKey: 'booking_id' });
Booking.hasMany(Conversation, { foreignKey: 'booking_id', as: 'conversations' });
Conversation.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
Conversation.hasMany(ConversationParticipant, { foreignKey: 'conversation_id', as: 'participants' });
ConversationParticipant.belongsTo(Conversation, { foreignKey: 'conversation_id' });
ConversationParticipant.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(ConversationParticipant, { foreignKey: 'user_id', as: 'conversationMemberships' });
Message.belongsTo(Conversation, { foreignKey: 'conversation_id', as: 'conversation' });
Conversation.hasMany(Message, { foreignKey: 'conversation_id', as: 'messages' });
Booking.hasMany(BookingPriceAdjustment, { foreignKey: 'booking_id', as: 'priceAdjustments' });
BookingPriceAdjustment.belongsTo(Booking, { foreignKey: 'booking_id' });
BookingPriceAdjustment.belongsTo(BookingChangeLog, { foreignKey: 'change_log_id' });
BookingPriceAdjustment.belongsTo(User, { foreignKey: 'settled_by', as: 'settledBy' });
