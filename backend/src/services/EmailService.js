import nodemailer from 'nodemailer';

import redisConfig from '../config/redis.js';
import { Setting } from '../models/Setting.js';
import { Op, or } from 'sequelize';
import Common from '../helpers/Common.js';
import { createCustomerInvoicePdf } from './OrderDocumentService.js';

class EmailService {
  async sendResetPinEmail(email, token, fullName) {
    try {
      const settingList = await Setting.findAll({
        where: { key: { [Op.or]: ['contact_phone', 'contact_email', 'slogan'] } }
      });
      
      const setting = {};
      settingList.forEach(s => {
        setting[s.key] = s.value;
      });

      const resetUrl = new URL('/reset-pin', Common.getFrontendBaseUrl());
      resetUrl.searchParams.set('token', token);
      const resetLink = resetUrl.toString();
      const mailOptions = {
        from: this.getSender(),
        to: email,
        subject: '🔒 Đặt lại mã PIN - iWE FARM',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
              .header { background: linear-gradient(135deg, #4CAF50, #8BC34A); color: white; padding: 20px; text-align: center; }
              .content { padding: 30px; background: #f9f9f9; }
              .reset-box { background: white; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; border: 2px solid #4CAF50; }
              .reset-link { font-size: 18px; font-weight: bold; color: #4CAF50; word-break: break-all; }
              .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
              .warning { background: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #ffc107; margin: 15px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🔒 Đặt lại mã PIN</h1>
                <p>iWE FARM</p>
              </div>
              <div class="content">
                <h2>Xin chào ${fullName || ''}!</h2>
                <p>Bạn vừa yêu cầu đặt lại mã PIN cho tài khoản tại <strong>iWE FARM</strong>.</p>
                <div class="reset-box">
                  <p>Nhấn vào link bên dưới để đặt lại mã PIN:</p>
                  <a class="reset-link" href="${resetLink}">${resetLink}</a>
                  <p><small>Link có hiệu lực trong 15 phút</small></p>
                </div>
                <div class="warning">
                  <strong>⚠️ Lưu ý bảo mật:</strong>
                  <ul>
                    <li>Không chia sẻ link này với bất kỳ ai</li>
                    <li>Nếu bạn không yêu cầu đặt lại mã PIN, vui lòng bỏ qua email này</li>
                  </ul>
                </div>
              </div>
              <div class="footer">
                <p>© 2025 iWE FARM - ${setting.slogan || ''}</p>
                <p>Email: ${setting.contact_email || ''} | Hotline: ${setting.contact_phone || ''}</p>
              </div>
            </div>
          </body>
          </html>
        `
      };
      await this.transporter.sendMail(mailOptions);
      return { success: true, message: 'Đã gửi email đặt lại mã PIN' };
    } catch (error) {
      console.error('Error sending reset PIN email:', error);
      return { success: false, message: 'Lỗi gửi email đặt lại mã PIN' };
    }
  }
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    this.otpStorage = new Map();
    
    this.OTP_EXPIRY = 5 * 60 * 1000;
    this.OTP_EXPIRY_SECONDS = 300;
    this.OTP_LENGTH = 6;
    
    this.MAX_OTP_PER_HOUR = 5;
    this.RATE_LIMIT_WINDOW = 3600;
    
    this.redis = redisConfig;
  }

  getSender() {
    return {
      name: process.env.EMAIL_FROM_NAME || 'iWE FARM',
      address: process.env.EMAIL_FROM_ADDRESS || process.env.EMAIL_USER
    };
  }

  generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async checkRateLimit(email) {
    try {
      return { success: true };
    } catch (error) {
      console.error('Error checking rate limit:', error);
      return { success: true };
    }
  }

  async storeOTP(email, otp, type = 'email_verification') {
    try {
      const otpData = {
        otp: otp,
        type: type,
        attempts: 0,
        createdAt: Date.now(),
        expiryTime: Date.now() + this.OTP_EXPIRY
      };

      if (this.redis?.isRedisConnected()) {
        const success = await this.redis.setOTP(email, otpData, this.OTP_EXPIRY_SECONDS);
        if (success) {
          await this.redis.incrementRateLimit(`otp:${email}`, this.RATE_LIMIT_WINDOW);
          return true;
        }
      }

      console.log('⚠️  Using fallback Map storage for OTP');
      this.otpStorage.set(email, otpData);
      return true;
    } catch (error) {
      console.error('Error storing OTP:', error);
      const otpData = {
        otp: otp,
        type: type,
        attempts: 0,
        createdAt: Date.now(),
        expiryTime: Date.now() + this.OTP_EXPIRY
      };
      this.otpStorage.set(email, otpData);
      return true;
    }
  }

  async getOTP(email) {
    try {
      if (this.redis?.isRedisConnected()) {
        const otpData = await this.redis.getOTP(email);
        if (otpData) {
          return otpData;
        }
      }

      return this.otpStorage.get(email) || null;
    } catch (error) {
      console.error('Error getting OTP:', error);
      return this.otpStorage.get(email) || null;
    }
  }

  async updateOTP(email, otpData) {
    try {
      if (this.redis?.isRedisConnected()) {
        const success = await this.redis.setOTP(email, otpData, this.OTP_EXPIRY_SECONDS);
        if (success) return;
      }
      
      this.otpStorage.set(email, otpData);
    } catch (error) {
      console.error('Error updating OTP:', error);
      this.otpStorage.set(email, otpData);
    }
  }

  async deleteOTP(email) {
    try {
      if (this.redis?.isRedisConnected()) {
        await this.redis.deleteOTP(email);
      }

      this.otpStorage.delete(email);
      return true;
    } catch (error) {
      console.error('Error deleting OTP:', error);
      this.otpStorage.delete(email);
      return true;
    }
  }

  async verifyOTP(email, inputOTP) {
    try {
      const otpData = await this.getOTP(email);
      console.log('OTP Data Retrievedsssssssssssssssssssssssssssssssss:', otpData);
      
      if (!otpData) {
        return {
          success: false,
          message: 'OTP không tồn tại hoặc đã hết hạn'
        };
      }

      if (Date.now() > otpData.expiryTime) {
        await this.deleteOTP(email);
        return {
          success: false,
          message: 'OTP đã hết hạn'
        };
      }

      if (otpData.attempts >= 3) {
        await this.deleteOTP(email);
        return {
          success: false,
          message: 'Đã vượt quá số lần thử. Vui lòng yêu cầu OTP mới'
        };
      }

      if (otpData.otp !== inputOTP) {
        otpData.attempts++;
        await this.updateOTP(email, otpData);
        return {
          success: false,
          message: `OTP không đúng. Còn ${3 - otpData.attempts} lần thử`
        };
      }

      await this.deleteOTP(email);
      return {
        success: true,
        message: 'Xác thực OTP thành công'
      };
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return {
        success: false,
        message: 'Lỗi xác thực OTP'
      };
    }
  }

  async sendRegistrationOTP(email, fullName) {
    try {
      const settingList = await Setting.findAll({
        where: { key: { [Op.or]: ['contact_phone', 'contact_email', 'slogan'] } }
      });
      
      const setting = {};
      settingList.forEach(s => {
        setting[s.key] = s.value;
      });

      const rateLimitCheck = await this.checkRateLimit(email);
      if (!rateLimitCheck.success) {
        return rateLimitCheck;
      }

      const otp = this.generateOTP();
      await this.storeOTP(email, otp);

      const mailOptions = {
        from: this.getSender(),
        to: email,
        subject: '🌱 Mã OTP đăng ký tài khoản - iWE FARM',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
              .header { background: linear-gradient(135deg, #4CAF50, #8BC34A); color: white; padding: 20px; text-align: center; }
              .content { padding: 30px; background: #f9f9f9; }
              .otp-box { background: white; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; border: 2px solid #4CAF50; }
              .otp-code { font-size: 32px; font-weight: bold; color: #4CAF50; letter-spacing: 5px; }
              .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
              .warning { background: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #ffc107; margin: 15px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🌱 iWE FARM</h1>
                <p>Chào mừng bạn đến với trang trại organic</p>
              </div>
              
              <div class="content">
                <h2>Xin chào ${fullName}!</h2>
                <p>Cảm ơn bạn đã đăng ký tài khoản tại <strong>iWE FARM</strong>.</p>
                <p>Để hoàn tất quá trình đăng ký, vui lòng sử dụng mã OTP bên dưới:</p>
                
                <div class="otp-box">
                  <p>Mã OTP của bạn:</p>
                  <div class="otp-code">${otp}</div>
                  <p><small>Mã có hiệu lực trong 5 phút</small></p>
                </div>
                
                <div class="warning">
                  <strong>⚠️ Lưu ý bảo mật:</strong>
                  <ul>
                    <li>Không chia sẻ mã OTP với bất kỳ ai</li>
                    <li>Mã OTP chỉ có hiệu lực trong 5 phút</li>
                    <li>Bạn có tối đa 3 lần nhập sai</li>
                  </ul>
                </div>
                
                <p>Nếu bạn không yêu cầu đăng ký tài khoản, vui lòng bỏ qua email này.</p>
              </div>
              
              <div class="footer">
                <p>© 2024 iWE FARM - ${setting.slogan || ''}</p>
                <p>Email: ${setting.contact_email || ''} | Hotline: ${setting.contact_phone || ''}</p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      await this.transporter.sendMail(mailOptions);
      
      return {
        success: true,
        message: 'Gửi OTP thành công',
        data: {
          email: email,
          expiryTime: Date.now() + this.OTP_EXPIRY
        }
      };
    } catch (error) {
      console.error('Error sending registration OTP:', error);
      return {
        success: false,
        message: 'Lỗi gửi email. Vui lòng thử lại'
      };
    }
  }

  async sendPasswordResetOTP(email, fullName) {
    try {
      const settingList = await Setting.findAll({
        where: { key: { [Op.or]: ['contact_phone', 'contact_email', 'slogan'] } }
      });
      
      const setting = {};
      settingList.forEach(s => {
        setting[s.key] = s.value;
      });

      const rateLimitCheck = await this.checkRateLimit(email);
      if (!rateLimitCheck.success) {
        return rateLimitCheck;
      }

      const otp = this.generateOTP();
      await this.storeOTP(email, otp);

      const mailOptions = {
        from: this.getSender(),
        to: email,
        subject: '🔐 Mã OTP đặt lại mật khẩu - iWE FARM',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
              .header { background: linear-gradient(135deg, #f44336, #FF5722); color: white; padding: 20px; text-align: center; }
              .content { padding: 30px; background: #f9f9f9; }
              .otp-box { background: white; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; border: 2px solid #f44336; }
              .otp-code { font-size: 32px; font-weight: bold; color: #f44336; letter-spacing: 5px; }
              .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
              .warning { background: #ffebee; padding: 15px; border-radius: 5px; border-left: 4px solid #f44336; margin: 15px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🔐 Đặt lại mật khẩu</h1>
                <p>iWE FARM</p>
              </div>
              
              <div class="content">
                <h2>Xin chào ${fullName}!</h2>
                <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
                <p>Để tiếp tục, vui lòng sử dụng mã OTP bên dưới:</p>
                
                <div class="otp-box">
                  <p>Mã OTP đặt lại mật khẩu:</p>
                  <div class="otp-code">${otp}</div>
                  <p><small>Mã có hiệu lực trong 5 phút</small></p>
                </div>
                
                <div class="warning">
                  <strong>🚨 Cảnh báo bảo mật:</strong>
                  <ul>
                    <li>Không chia sẻ mã OTP với bất kỳ ai</li>
                    <li>Nếu bạn không yêu cầu đặt lại mật khẩu, hãy liên hệ ngay với chúng tôi</li>
                    <li>Mã OTP chỉ có hiệu lực trong 5 phút</li>
                    <li>Bạn có tối đa 3 lần nhập sai</li>
                  </ul>
                </div>
                
                <p>Sau khi xác thực OTP, bạn sẽ có thể tạo mật khẩu mới.</p>
              </div>
              
              <div class="footer">
                <p>© 2024 iWE FARM - ${setting.slogan || ''}</p>
                <p>Email: ${setting.contact_email || ''} | Hotline: ${setting.contact_phone || ''}</p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      await this.transporter.sendMail(mailOptions);
      
      return {
        success: true,
        message: 'Gửi OTP thành công',
        data: {
          email: email,
          expiryTime: Date.now() + this.OTP_EXPIRY
        }
      };
    } catch (error) {
      console.error('Error sending password reset OTP:', error);
      return {
        success: false,
        message: 'Lỗi gửi email. Vui lòng thử lại'
      };
    }
  }

  async sendWelcomeEmail(email, fullName, referralCode) {
    try {
      const settingList = await Setting.findAll({
        where: { key: { [Op.or]: ['contact_phone', 'contact_email', 'slogan'] } }
      });
      
      const setting = {};
      settingList.forEach(s => {
        setting[s.key] = s.value;
      });

      const mailOptions = {
        from: this.getSender(),
        to: email,
        subject: '🎉 Chào mừng bạn đến với iWE FARM!',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
              .header { background: linear-gradient(135deg, #4CAF50, #8BC34A); color: white; padding: 30px; text-align: center; }
              .content { padding: 30px; background: #f9f9f9; }
              .welcome-box { background: white; padding: 25px; border-radius: 8px; margin: 20px 0; border: 2px solid #4CAF50; }
              .referral-box { background: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; }
              .referral-code { font-size: 24px; font-weight: bold; color: #4CAF50; letter-spacing: 3px; }
              .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
              .feature-list { background: white; padding: 20px; border-radius: 8px; margin: 15px 0; }
              .feature-item { margin: 10px 0; padding: 10px; border-left: 3px solid #4CAF50; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎉 Chào mừng đến với iWE FARM!</h1>
                <p>Trang trại cây trái organic hàng đầu Việt Nam</p>
              </div>
              
              <div class="content">
                <div class="welcome-box">
                  <h2>Xin chào ${fullName}!</h2>
                  <p>🎊 Chúc mừng bạn đã trở thành thành viên của <strong>iWE FARM</strong>!</p>
                  <p>Chúng tôi rất vui mừng được chào đón bạn vào cộng đồng những người yêu thích cây trái organic và nông nghiệp bền vững.</p>
                </div>

                <div class="referral-box">
                  <h3>🎁 Mã giới thiệu của bạn</h3>
                  <div class="referral-code">${referralCode}</div>
                  <p><small>Chia sẻ mã này với bạn bè để nhận hoa hồng!</small></p>
                </div>

                <div class="feature-list">
                  <h3>🌟 Những gì bạn có thể làm:</h3>
                  <div class="feature-item">
                    <strong>🛒 Mua cây trái organic:</strong> Chọn từ hàng trăm giống cây chất lượng cao
                  </div>
                  <div class="feature-item">
                    <strong>💰 Kiếm hoa hồng:</strong> Giới thiệu bạn bè và nhận commission hấp dẫn
                  </div>
                  <div class="feature-item">
                    <strong>📈 Nâng cấp hạng:</strong> Tích lũy để được hưởng nhiều ưu đãi hơn
                  </div>
                  <div class="feature-item">
                    <strong>🏡 Quản lý vườn:</strong> Theo dõi cây trồng và chăm sóc từ xa
                  </div>
                  <div class="feature-item">
                    <strong>📚 Học hỏi:</strong> Đọc bài viết hướng dẫn kỹ thuật trồng trọt
                  </div>
                </div>

                <div class="welcome-box">
                  <h3>🚀 Bước tiếp theo:</h3>
                  <ol>
                    <li>Đăng nhập vào tài khoản của bạn</li>
                    <li>Hoàn thiện thông tin cá nhân</li>
                    <li>Khám phá các sản phẩm cây trái</li>
                    <li>Chia sẻ mã giới thiệu với bạn bè</li>
                  </ol>
                </div>

                <p style="text-align: center; margin-top: 30px;">
                  <strong>Cảm ơn bạn đã tin tưởng iWE FARM!</strong><br>
                  Chúng tôi cam kết mang đến những sản phẩm cây trái organic tốt nhất.
                </p>
              </div>
              
              <div class="footer">
                <p>© 2024 iWE FARM - ${setting.slogan || ''}</p>
                <p>Email: ${setting.contact_email || ''} | Hotline: ${setting.contact_phone || ''}</p>
                <p>Website: https://contact@iwefarm.vn</p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      await this.transporter.sendMail(mailOptions);
      
      return {
        success: true,
        message: 'Gửi email chào mừng thành công'
      };
    } catch (error) {
      console.error('Error sending welcome email:', error);
      return {
        success: false,
        message: 'Lỗi gửi email chào mừng'
      };
    }
  }

  async sendOrderNotification(email, fullName, orderData) {
    try {
      const { orderNo, totalAmount, items, status } = orderData;
      const settingList = await Setting.findAll({
        where: { key: { [Op.or]: ['contact_phone', 'contact_email', 'slogan'] } }
      });
      
      const setting = {};
      settingList.forEach(s => {
        setting[s.key] = s.value;
      });

      const mailOptions = {
        from: this.getSender(),
        to: email,
        subject: `📦 Thông báo đơn hàng ${orderNo} - iWE FARM`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
              .header { background: linear-gradient(135deg, #2196F3, #03A9F4); color: white; padding: 20px; text-align: center; }
              .content { padding: 30px; background: #f9f9f9; }
              .order-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #2196F3; }
              .order-item { border-bottom: 1px solid #eee; padding: 10px 0; }
              .total-box { background: #e3f2fd; padding: 15px; border-radius: 5px; text-align: center; }
              .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>📦 Thông báo đơn hàng</h1>
                <p>iWE FARM</p>
              </div>
              
              <div class="content">
                <h2>Xin chào ${fullName}!</h2>
                <p>Cảm ơn bạn đã đặt hàng tại iWE FARM.</p>
                
                <div class="order-box">
                  <h3>Thông tin đơn hàng:</h3>
                  <p><strong>Mã đơn hàng:</strong> ${orderNo}</p>
                  <p><strong>Trạng thái:</strong> ${status}</p>
                  
                  <h4>Chi tiết sản phẩm:</h4>
                  ${items.map(item => `
                    <div class="order-item">
                      <strong>${item.name}</strong><br>
                      Số lượng: ${item.quantity} | Đơn giá: ${item.price?.toLocaleString('vi-VN')} VND
                    </div>
                  `).join('')}
                  
                  <div class="total-box">
                    <strong>Tổng tiền: ${totalAmount?.toLocaleString('vi-VN')} VND</strong>
                  </div>
                </div>
                
                <p>Chúng tôi sẽ liên hệ với bạn sớm nhất để xác nhận và giao hàng.</p>
              </div>
              
              <div class="footer">
                <p>© 2024 iWE FARM - ${setting.slogan || ''}</p>
                <p>Email: ${setting.contact_email || 'contact@iwefarm.vn'} | Hotline: ${setting.contact_phone || ''}</p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      await this.transporter.sendMail(mailOptions);
      
      return {
        success: true,
        message: 'Gửi email thông báo đơn hàng thành công'
      };
    } catch (error) {
      console.error('Error sending order notification:', error);
      return {
        success: false,
        message: 'Lỗi gửi email thông báo đơn hàng'
      };
    }
  }

  async sendPaymentSuccessEmail(email, fullName, orderData) {
    try {
      if (!email) {
        return { success: false, message: 'Thiếu email khách hàng' };
      }

      const settingList = await Setting.findAll({
        where: {
          key: {
            [Op.or]: [
              'contact_phone',
              'contact_email',
              'footer_contact_phone',
              'company_director_name',
              'company_address',
              'website',
            ],
          },
        },
      });

      const setting = {};
      settingList.forEach(s => {
        setting[s.key] = s.value;
      });

      const {
        orderNo,
        totalAmount,
        orderItems = [],
        customerPhone,
        shippingAddress,
        contractUrl,
        contractVersion,
      } = orderData;

      const orderUrl = new URL(`/orders/${orderData.orderId}`, Common.getFrontendBaseUrl()).toString();
      const contactPhone = setting.contact_phone || setting.footer_contact_phone || '0847 234 234';
      const contactEmail = setting.contact_email || 'admin@iwefarm.com.vn';
      const companyDirector = setting.company_director_name || process.env.COMPANY_DIRECTOR_NAME || 'Trương Nguyên Tiến Trà';
      const companyAddress =
        setting.company_address ||
        process.env.COMPANY_ADDRESS ||
        'Thôn 2, xã Trà Linh, thành phố Đà Nẵng';
      const website = setting.website || Common.getFrontendBaseUrl();
      const totalTreeQuantity = orderItems
        .filter((item) => item.productType === 'product')
        .reduce((sum, item) => sum + Math.max(1, Number(item.quantity) || 1), 0);
      const cameraInfo = orderItems.find(
        (item) => item.cameraUrl || item.cameraUsername || item.cameraPassword
      );
      const usesCameraMonitoring = totalTreeQuantity > 100;
      const monitoringHtml = usesCameraMonitoring
        ? cameraInfo
          ? `
            <p><strong>Đơn hàng trên 100 cây - Thông tin Camera giám sát:</strong></p>
            <ul>
              ${cameraInfo.cameraUrl ? `<li>Đường dẫn: <a href="${cameraInfo.cameraUrl}">${cameraInfo.cameraUrl}</a></li>` : ''}
              ${cameraInfo.cameraUsername ? `<li>Tên đăng nhập: <strong>${cameraInfo.cameraUsername}</strong></li>` : ''}
              ${cameraInfo.cameraPassword ? `<li>Mật khẩu: <strong>${cameraInfo.cameraPassword}</strong></li>` : ''}
            </ul>
          `
          : `<p><strong>Đơn hàng trên 100 cây:</strong> Thông tin truy cập Camera giám sát sẽ được bộ phận phụ trách gửi riêng đến Quý khách.</p>`
        : `<p><strong>Đơn hàng từ 100 cây trở xuống:</strong> Quý khách vui lòng liên hệ hotline chuyên trách <a href="tel:${contactPhone.replace(/\s+/g, '')}">${contactPhone}</a> để được hỗ trợ trực tiếp.</p>`;
      const invoicePdf = await createCustomerInvoicePdf({
        ...orderData,
        customerEmail: email,
        customerName: fullName || orderData.customerName,
      });

      let contractAttachments = [];
      let contractLine = '<li><strong>Hợp đồng dịch vụ:</strong> Sẽ được gửi bổ sung sau khi hồ sơ hợp đồng chính thức được hoàn thiện.</li>';
      if (totalTreeQuantity > 0 && orderData.orderId) {
        try {
          const { generateContractPdf } = await import('./ContractService.js');
          const c = await generateContractPdf(orderData.orderId);
          contractAttachments = [{ filename: c.filename, content: c.buffer, contentType: 'application/pdf' }];
          contractLine = '<li><strong>Hợp đồng dịch vụ:</strong> Tệp PDF được đính kèm email này.</li>';
        } catch (contractErr) {
          console.error('Gen contract PDF for order email failed:', contractErr.message);
        }
      }

      const mailOptions = {
        from: this.getSender(),
        to: email,
        subject: '[Công ty Cổ phần Dược liệu Trà Linh] - Gửi hồ sơ Hợp đồng và Hóa đơn điện tử dịch vụ chăm sóc cây',
        attachments: [
          {
            filename: `hoa-don-dich-vu-${orderNo || orderData.orderId}.pdf`,
            content: invoicePdf,
            contentType: 'application/pdf',
          },
          ...contractAttachments,
        ],
        html: `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Hồ sơ Hợp đồng và Hóa đơn điện tử</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #f1f5f2; font-family: Arial, Helvetica, sans-serif; color: #1f2937; line-height: 1.7; padding: 24px 12px; }
  .wrapper { max-width: 680px; margin: 0 auto; background: #ffffff; border: 1px solid #dce7df; }
  .header { background: #0d5c2e; color: #ffffff; padding: 24px 30px; }
  .header h1 { font-size: 20px; margin-bottom: 4px; }
  .header p { color: #d1f0dc; font-size: 13px; }
  .body { padding: 30px; font-size: 14px; }
  .body p { margin-bottom: 14px; }
  .documents { margin: 8px 0 18px 22px; }
  .documents li { margin-bottom: 8px; }
  .monitoring { background: #f3f8f5; border-left: 4px solid #1a8c4a; padding: 16px 18px; margin: 18px 0; }
  .monitoring ul { margin: 8px 0 0 20px; }
  .order-link { display: inline-block; background: #1a8c4a; color: #ffffff !important; text-decoration: none; padding: 10px 18px; margin: 4px 0 18px; }
  .signature { margin-top: 24px; }
  .footer { padding: 18px 30px; background: #eef4f0; color: #52645a; font-size: 12px; }
  a { color: #0d6b36; }
</style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>CÔNG TY CỔ PHẦN DƯỢC LIỆU TRÀ LINH</h1>
      <p>Hồ sơ dịch vụ chăm sóc cây - Đơn hàng ${orderNo || '-'}</p>
    </div>
    <div class="body">
      <p>Kính gửi <strong>${fullName || 'Quý khách hàng'}</strong>,</p>
      <p>Lời đầu tiên, Công ty Cổ phần Dược liệu Trà Linh xin gửi lời cảm ơn chân thành đến Quý khách đã tin tưởng và sử dụng dịch vụ của chúng tôi.</p>
      <p>Để hoàn thiện các thủ tục cho dịch vụ chăm sóc cây, chúng tôi xin gửi đến Quý khách bộ hồ sơ bao gồm các tài liệu sau:</p>
      <ol class="documents">
        <li><strong>Hóa đơn điện tử:</strong> Tệp PDF được đính kèm email này. Tệp XML sẽ được gửi bổ sung khi chứng từ thuế điện tử được phát hành.</li>
        ${contractLine}
        <li><strong>Thông tin giám sát dịch vụ:</strong> Chi tiết được cung cấp bên dưới.</li>
      </ol>
      <div class="monitoring">${monitoringHtml}</div>
      <p>Quý khách vui lòng kiểm tra các tệp đính kèm và thông tin nêu trên. Nếu có bất kỳ thắc mắc hoặc cần hỗ trợ thêm, Quý khách vui lòng phản hồi email này hoặc liên hệ trực tiếp với chúng tôi qua số điện thoại <strong>${contactPhone}</strong>.</p>
      <p>Công ty Cổ phần Dược liệu Trà Linh luôn cam kết mang đến dịch vụ tận tâm và chuyên nghiệp nhất. Rất mong được tiếp tục đồng hành cùng Quý khách trong thời gian tới.</p>
      <a class="order-link" href="${orderUrl}">Xem chi tiết đơn hàng</a>
      <div class="signature">
        <p>Trân trọng,</p>
        <p><strong>${companyDirector}</strong><br>Director<br>Công ty Cổ phần Dược liệu Trà Linh<br>${companyAddress}<br>${contactPhone}<br><a href="${website}">${website}</a></p>
      </div>
    </div>
    <div class="footer">
      Email: <a href="mailto:${contactEmail}">${contactEmail}</a> | Hotline: ${contactPhone}
    </div>
  </div>
</body>
</html>`
      };

      await this.transporter.sendMail(mailOptions);

      return {
        success: true,
        message: 'Gửi email thanh toán thành công'
      };
    } catch (error) {
      console.error('Error sending payment success email:', error);
      return {
        success: false,
        message: 'Lỗi gửi email thanh toán thành công'
      };
    }
  }

  async testConnection() {
    try {
      await this.transporter.verify();
      return {
        success: true,
        message: 'Kết nối email thành công'
      };
    } catch (error) {
      console.error('Email connection test failed:', error);
      return {
        success: false,
        message: 'Lỗi kết nối email service'
      };
    }
  }

  async cleanupExpiredOTPs() {
    try {
      if (this.redisClient?.isConnected) {
        console.log('🧹 Redis auto cleanup OTPs with TTL');
        return;
      }
      
      const now = Date.now();
      for (const [email, otpData] of this.otpStorage.entries()) {
        if (now > otpData.expiryTime) {
          this.otpStorage.delete(email);
        }
      }
      console.log('🧹 Cleaned up expired OTPs from memory storage');
    } catch (error) {
      console.error('Error cleaning up OTPs:', error);
    }
  }

  async getOTPStats() {
    try {
      if (this.redis?.isRedisConnected()) {
        const client = this.redis.getClient();
        const keys = await client.keys('otp:*');
        const rateLimitKeys = await client.keys('rate_limit:otp:*');
        
        return {
          activeOTPs: keys.length,
          rateLimitedUsers: rateLimitKeys.length,
          storage: 'Redis'
        };
      } else {
        return {
          activeOTPs: this.otpStorage.size,
          rateLimitedUsers: 0,
          storage: 'Memory'
        };
      }
    } catch (error) {
      console.error('Error getting OTP stats:', error);
      return {
        activeOTPs: this.otpStorage.size,
        rateLimitedUsers: 0,
        storage: 'Memory (fallback)'
      };
    }
  }
}

const emailServiceInstance = new EmailService();

setInterval(async () => {
  await emailServiceInstance.cleanupExpiredOTPs();
}, 5 * 60 * 1000);

export default emailServiceInstance;
