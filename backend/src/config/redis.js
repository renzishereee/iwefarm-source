import { createClient } from 'redis';

class RedisConfig {
  constructor() {
    this.client = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      this.client = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        password: process.env.REDIS_PASSWORD || undefined,
        database: process.env.REDIS_DB || 0,
        socket: {
          connectTimeout: 60000,
          lazyConnect: true,
          reconnectStrategy: (retries) => {
            if (retries >= 3) {
              console.error('Redis connection failed after 3 retries');
              return false;
            }
            return Math.min(retries * 50, 500);
          }
        }
      });

      this.client.on('error', (err) => {
        this.isConnected = false;
      });

      this.client.on('connect', () => {
        console.log('🔗 Redis Client Connected');
        this.isConnected = true;
      });

      this.client.on('ready', () => {
        console.log('✅ Redis Client Ready');
        this.isConnected = true;
      });

      this.client.on('end', () => {
        console.log('🔚 Redis Client Disconnected');
        this.isConnected = false;
      });

      await this.client.connect();
      
      await this.client.ping();
      console.log('✅ Redis connection successful');
      
      return true;
    } catch (error) {
      console.error('❌ Redis connection failed:', error.message);
      console.log('⚠️  Falling back to in-memory storage for OTP');
      this.isConnected = false;
      return false;
    }
  }

  async disconnect() {
    try {
      if (this.client && this.isConnected) {
        await this.client.quit();
        console.log('✅ Redis disconnected gracefully');
      }
    } catch (error) {
      console.error('Error disconnecting Redis:', error);
    }
  }

  getClient() {
    return this.client;
  }

  isRedisConnected() {
    return this.isConnected;
  }

  async setOTP(email, otpData, expireInSeconds = 300) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const key = `otp:${email}`;
      const value = JSON.stringify(otpData);
      
      await this.client.setEx(key, expireInSeconds, value);
      return true;
    } catch (error) {
      console.error('Error setting OTP in Redis:', error);
      return false;
    }
  }

  async getOTP(email) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const key = `otp:${email}`;
      const value = await this.client.get(key);
      
      if (value) {
        return JSON.parse(value);
      }
      return null;
    } catch (error) {
      console.error('Error getting OTP from Redis:', error);
      return null;
    }
  }

  async deleteOTP(email) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const key = `otp:${email}`;
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Error deleting OTP from Redis:', error);
      return false;
    }
  }

  async incrementOTPAttempts(email) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const otpData = await this.getOTP(email);
      if (otpData) {
        otpData.attempts = (otpData.attempts || 0) + 1;
        await this.setOTP(email, otpData, 300);
        return otpData.attempts;
      }
      return 0;
    } catch (error) {
      console.error('Error incrementing OTP attempts:', error);
      return 0;
    }
  }

  async setRateLimit(key, limit, windowInSeconds) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      await this.client.setEx(`rate_limit:${key}`, windowInSeconds, limit.toString());
      return true;
    } catch (error) {
      console.error('Error setting rate limit:', error);
      return false;
    }
  }

  async getRateLimit(key) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const value = await this.client.get(`rate_limit:${key}`);
      return value ? parseInt(value) : 0;
    } catch (error) {
      console.error('Error getting rate limit:', error);
      return 0;
    }
  }

  async incrementRateLimit(key, windowInSeconds = 3600) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const rateLimitKey = `rate_limit:${key}`;
      const current = await this.client.incr(rateLimitKey);
      
      if (current === 1) {
        await this.client.expire(rateLimitKey, windowInSeconds);
      }
      
      return current;
    } catch (error) {
      console.error('Error incrementing rate limit:', error);
      return 0;
    }
  }

  async setSession(sessionId, sessionData, expireInSeconds = 86400) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const key = `session:${sessionId}`;
      const value = JSON.stringify(sessionData);
      
      await this.client.setEx(key, expireInSeconds, value);
      return true;
    } catch (error) {
      console.error('Error setting session in Redis:', error);
      return false;
    }
  }

  async getSession(sessionId) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const key = `session:${sessionId}`;
      const value = await this.client.get(key);
      
      if (value) {
        return JSON.parse(value);
      }
      return null;
    } catch (error) {
      console.error('Error getting session from Redis:', error);
      return null;
    }
  }

  async deleteSession(sessionId) {
    try {
      if (!this.isConnected) {
        throw new Error('Redis not connected');
      }
      
      const key = `session:${sessionId}`;
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Error deleting session from Redis:', error);
      return false;
    }
  }
}

const redisConfig = new RedisConfig();

export default redisConfig;
