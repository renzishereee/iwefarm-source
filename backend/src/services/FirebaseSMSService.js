import admin from 'firebase-admin';
import { initializeFirebase } from '../config/firebase.js';

class FirebaseSMSService {
  constructor() {
    this.app = null;
  }

  initialize() {
    if (!this.app) {
      this.app = initializeFirebase();
    }
    return this.app;
  }

  async verifyIdToken(idToken) {
    try {
      this.initialize();
      
      if (!this.app) {
        throw new Error('Firebase không được khởi tạo');
      }

      const decodedToken = await admin.auth().verifyIdToken(idToken);
      return {
        success: true,
        uid: decodedToken.uid,
        phone: decodedToken.phone_number,
        decodedToken
      };
    } catch (error) {
      console.error('❌ Firebase verify token error:', error);
      return {
        success: false,
        message: error.message || 'Xác thực token thất bại'
      };
    }
  }

  async getUserByPhone(phoneNumber) {
    try {
      this.initialize();
      
      if (!this.app) {
        throw new Error('Firebase không được khởi tạo');
      }

      const userRecord = await admin.auth().getUserByPhoneNumber(phoneNumber);
      return {
        success: true,
        user: userRecord
      };
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        return {
          success: false,
          message: 'Số điện thoại chưa được đăng ký',
          code: 'USER_NOT_FOUND'
        };
      }
      console.error('❌ Firebase get user by phone error:', error);
      return {
        success: false,
        message: error.message || 'Lỗi khi lấy thông tin người dùng'
      };
    }
  }

  async createUserWithPhone(phoneNumber, additionalData = {}) {
    try {
      this.initialize();
      
      if (!this.app) {
        throw new Error('Firebase không được khởi tạo');
      }

      const userRecord = await admin.auth().createUser({
        phoneNumber,
        displayName: additionalData.displayName || null,
        photoURL: additionalData.photoURL || null,
        disabled: false
      });

      return {
        success: true,
        uid: userRecord.uid,
        user: userRecord
      };
    } catch (error) {
      console.error('❌ Firebase create user error:', error);
      return {
        success: false,
        message: error.message || 'Tạo tài khoản Firebase thất bại'
      };
    }
  }

  async updateUser(uid, updateData) {
    try {
      this.initialize();
      
      if (!this.app) {
        throw new Error('Firebase không được khởi tạo');
      }

      const userRecord = await admin.auth().updateUser(uid, updateData);
      return {
        success: true,
        user: userRecord
      };
    } catch (error) {
      console.error('❌ Firebase update user error:', error);
      return {
        success: false,
        message: error.message || 'Cập nhật tài khoản Firebase thất bại'
      };
    }
  }

  async deleteUser(uid) {
    try {
      this.initialize();
      
      if (!this.app) {
        throw new Error('Firebase không được khởi tạo');
      }

      await admin.auth().deleteUser(uid);
      return {
        success: true,
        message: 'Xóa tài khoản Firebase thành công'
      };
    } catch (error) {
      console.error('❌ Firebase delete user error:', error);
      return {
        success: false,
        message: error.message || 'Xóa tài khoản Firebase thất bại'
      };
    }
  }

  async createCustomToken(uid, additionalClaims = {}) {
    try {
      this.initialize();
      
      if (!this.app) {
        throw new Error('Firebase không được khởi tạo');
      }

      const customToken = await admin.auth().createCustomToken(uid, additionalClaims);
      return {
        success: true,
        customToken
      };
    } catch (error) {
      console.error('❌ Firebase create custom token error:', error);
      return {
        success: false,
        message: error.message || 'Tạo custom token thất bại'
      };
    }
  }

  validatePhoneNumber(phoneNumber) {
    const e164Regex = /^\+[1-9]\d{1,14}$/;
    
    if (!phoneNumber) {
      return {
        valid: false,
        message: 'Số điện thoại không được để trống'
      };
    }

    if (!e164Regex.test(phoneNumber)) {
      return {
        valid: false,
        message: 'Số điện thoại không đúng định dạng. Vui lòng sử dụng định dạng quốc tế (ví dụ: +84987654321)'
      };
    }

    return {
      valid: true,
      message: 'Số điện thoại hợp lệ'
    };
  }

  formatPhoneNumberToE164(phoneNumber) {
    let cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    if (cleaned.startsWith('0')) {
      cleaned = '+84' + cleaned.substring(1);
    }
    
    if (!cleaned.startsWith('+')) {
      cleaned = '+84' + cleaned;
    }
    
    return cleaned;
  }
}

export default new FirebaseSMSService();
