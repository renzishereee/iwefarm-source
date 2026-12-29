# Redis Setup Guide for Sam Ngoc Linh Farm Backend

## Tại sao cần Redis?

Redis được sử dụng để:
- **Lưu trữ OTP**: Thay thế Map in-memory với persistence và auto-expiry
- **Rate Limiting**: Giới hạn số lần gửi OTP per user
- **Session Storage**: Lưu trữ session data (nếu cần)
- **Caching**: Cache dữ liệu để tăng performance

## Cài đặt Redis

### 1. macOS (sử dụng Homebrew)

```bash
# Cài đặt Redis
brew install redis

# Khởi động Redis service
brew services start redis

# Kiểm tra Redis đang chạy
redis-cli ping
# Kết quả: PONG
```

### 2. Ubuntu/Debian

```bash
# Cập nhật package list
sudo apt update

# Cài đặt Redis
sudo apt install redis-server

# Khởi động Redis
sudo systemctl start redis-server

# Enable auto-start
sudo systemctl enable redis-server

# Kiểm tra status
sudo systemctl status redis-server
```

### 3. Windows (sử dụng WSL hoặc Docker)

#### Option A: WSL2
```bash
# Trong WSL2 Ubuntu
sudo apt update
sudo apt install redis-server
redis-server
```

#### Option B: Docker
```bash
# Chạy Redis trong Docker
docker run -d -p 6379:6379 --name redis redis:alpine

# Kiểm tra
docker exec -it redis redis-cli ping
```

## Cấu hình

### Environment Variables (.env)
```env
# Redis Configuration
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=         # Để trống nếu không có password
REDIS_DB=0             # Database number (0-15)
```

### Redis Configuration (tuỳ chọn)

Tạo file `/opt/homebrew/etc/redis.conf` (macOS) hoặc `/etc/redis/redis.conf` (Linux):

```conf
# Bind to localhost only (bảo mật)
bind 127.0.0.1

# Port
port 6379

# Memory management
maxmemory 256mb
maxmemory-policy allkeys-lru

# Persistence (tuỳ chọn)
save 900 1
save 300 10
save 60 10000

# Logging
loglevel notice
logfile /var/log/redis/redis-server.log
```

## Kiểm tra hoạt động

### 1. Test Redis connection
```bash
# Kết nối Redis CLI
redis-cli

# Test commands
127.0.0.1:6379> ping
PONG

127.0.0.1:6379> set test "Hello Redis"
OK

127.0.0.1:6379> get test
"Hello Redis"

127.0.0.1:6379> del test
(integer) 1

127.0.0.1:6379> exit
```

### 2. Test với Backend API

Khởi động server:
```bash
npm run dev
```

Logs sẽ hiển thị:
```
✅ Database connection established successfully.
🔗 Redis Client Connected
✅ Redis Client Ready
✅ Redis connection successful
✅ Models loaded successfully.
🚀 Server is running on port 8082
```

### 3. Test OTP functionality

```bash
# Gửi OTP đăng ký
curl -X POST http://localhost:8082/api/user/send-registration-otp \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "full_name": "Test User"}'

# Check Redis data
redis-cli
127.0.0.1:6379> keys otp:*
1) "otp:test@example.com"

127.0.0.1:6379> get "otp:test@example.com"
"{"otp":"123456","expiryTime":1693886400000,"attempts":0}"

127.0.0.1:6379> ttl "otp:test@example.com"
(integer) 298  # Seconds remaining
```

## Monitoring Redis

### 1. Redis CLI Monitor
```bash
# Xem real-time commands
redis-cli monitor
```

### 2. Memory usage
```bash
redis-cli info memory
```

### 3. Key statistics
```bash
redis-cli info keyspace
```

## Fallback Mechanism

Nếu Redis không khả dụng:
- Backend sẽ tự động fallback sang in-memory Map storage
- OTP vẫn hoạt động bình thường
- Rate limiting sẽ bị disable
- Log sẽ hiển thị: "⚠️ Redis connection failed, using in-memory storage for OTP"

## Production Considerations

### 1. Redis Security
```conf
# Set password
requirepass your_strong_password_here

# Disable dangerous commands
rename-command FLUSHDB ""
rename-command FLUSHALL ""
rename-command DEBUG ""
```

### 2. Persistence
```conf
# RDB snapshots
save 900 1
save 300 10
save 60 10000

# AOF (Append Only File)
appendonly yes
appendfsync everysec
```

### 3. Memory Management
```conf
# Set memory limit
maxmemory 1gb
maxmemory-policy allkeys-lru
```

### 4. Clustering (High Availability)
```bash
# Multiple Redis instances
redis-server --port 7000 --cluster-enabled yes
redis-server --port 7001 --cluster-enabled yes
redis-server --port 7002 --cluster-enabled yes
```

## Troubleshooting

### 1. Redis không start
```bash
# Check port usage
lsof -i :6379

# Check Redis logs
tail -f /var/log/redis/redis-server.log

# Restart Redis
brew services restart redis  # macOS
sudo systemctl restart redis-server  # Linux
```

### 2. Connection refused
```bash
# Check Redis status
brew services list | grep redis  # macOS
sudo systemctl status redis-server  # Linux

# Test connection
redis-cli ping
```

### 3. Memory issues
```bash
# Check memory usage
redis-cli info memory

# Clear all data (caution!)
redis-cli flushall
```

## Commands Summary

```bash
# Start Redis
brew services start redis          # macOS
sudo systemctl start redis-server  # Linux

# Stop Redis
brew services stop redis           # macOS
sudo systemctl stop redis-server   # Linux

# Restart Redis
brew services restart redis        # macOS
sudo systemctl restart redis-server # Linux

# Connect to Redis
redis-cli

# Monitor Redis
redis-cli monitor

# Check Redis info
redis-cli info

# Test backend
npm run dev
```

## Integration với EmailService

Redis integration đã được implement trong:
- `/src/config/redis.js` - Redis configuration và methods
- `/src/services/EmailService.js` - OTP storage với Redis fallback
- `/server.js` - Redis connection initialization

Tính năng:
✅ Automatic fallback to in-memory storage
✅ Rate limiting cho OTP requests  
✅ Auto-expiry cho OTP (5 minutes)
✅ Graceful shutdown
✅ Error handling và reconnection
