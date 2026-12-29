# Hướng Dẫn Sử Dụng Trading Socket Events cho ReactJS

## Tổng Quan

Backend cung cấp các real-time events thông qua Socket.IO namespace `/trading` để cập nhật thông tin giao dịch mua/bán sâm ngọc linh theo thời gian thực.

## Các Events Được Emit Từ Backend

### 1. **newSellOrder** (Broadcast - Cho người mua)
Được emit khi có lệnh bán mới được tạo.

**Payload:**
```javascript
{
  success: true,
  data: {
    id: number,
    price: number,
    quantity: number,
    remaining_quantity: number,
    trading_time: number,
    status: 'active',
    created_at: string,
    updated_at: string,
    User: {
      id: number,
      full_name: string
    },
    Product: {
      id: number,
      name: string,
      age: number,
      status: string,
      birth_date: string,
      images: string[],
      Cell: {
        id: number,
        number: string,
        Bed: {
          id: number,
          name: string,
          Garden: {
            id: number,
            name: string,
            location: string
          }
        }
      }
    },
    SellOrderPaymentMethods: [
      {
        id: number,
        payment_method: 'banking' | 'point'
      }
    ]
  },
  event: 'sell_order_created'
}
```

---

### 2. **sellOrderUpdated** (Broadcast - Cho người mua)
Được emit khi lệnh bán được cập nhật (số lượng còn lại giảm hoặc thông tin thay đổi) và vẫn còn hiệu lực.

**Điều kiện:** `status === 'active'` VÀ `remaining_quantity > 0`

**Payload:** (Giống `newSellOrder`)
```javascript
{
  success: true,
  data: {
    // Cấu trúc giống newSellOrder
  },
  event: 'sell_order_updated'
}
```

---

### 3. **sellOrderRemoved** (Broadcast - Cho người mua)
Được emit khi lệnh bán không còn hiệu lực (hết hàng, bị hủy, hoặc hoàn thành).

**Điều kiện:** `status !== 'active'` HOẶC `remaining_quantity <= 0`

**Payload:**
```javascript
{
  success: true,
  id: number,  // ID của sell order bị xóa
  event: 'sell_order_removed'
}
```

---

### 4. **tradingUpdated** (Targeted - Cho người mua cụ thể)
Được emit tới người mua khi người bán xác nhận đã nhận tiền (chỉ với thanh toán qua ngân hàng).

**Payload:**
```javascript
{
  success: true,
  data: {
    id: number,
    trading_quantity: number,
    status: 'completed',
    transfer_image: string | null,
    created_at: string,
    updated_at: string,
    SellOrder: {
      id: number,
      price: number,
      trading_time: number,
      Product: {
        id: number,
        name: string,
        age: number,
        status: string,
        birth_date: string,
        images: string[]
      }
    }
  },
  event: 'trading_updated'
}
```

---

### 5. **sellerSellOrderUpdated** (Targeted - Cho người bán cụ thể)
Được emit tới người bán khi có bất kỳ thay đổi nào liên quan đến lệnh bán của họ (tạo mới, có người mua, cập nhật trạng thái, hủy).

**Payload:**
```javascript
{
  success: true,
  data: {
    id: number,
    price: number,
    quantity: number,
    remaining_quantity: number,
    trading_time: number,
    status: 'active' | 'waiting_for_confirmation' | 'banking_transfering' | 'completed' | 'cancelled',
    created_at: string,
    updated_at: string,
    Product: {
      id: number,
      name: string,
      age: number,
      status: string,
      birth_date: string,
      images: string[],
      Cell: {
        id: number,
        number: string,
        Bed: {
          id: number,
          name: string,
          Garden: {
            id: number,
            name: string,
            location: string
          }
        }
      }
    },
    SellOrderPaymentMethods: [
      {
        id: number,
        payment_method: 'banking' | 'point'
      }
    ]
  },
  event: 'seller_sell_order_updated'
}
```

---

## Cài Đặt ReactJS

### 1. Cài đặt dependencies

```bash
npm install socket.io-client
```

### 2. Tạo Socket Service

Tạo file `src/services/tradingSocketService.js`:

```javascript
import { io } from 'socket.io-client';

class TradingSocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  connect(token) {
    if (this.socket?.connected) {
      console.log('Socket already connected');
      return this.socket;
    }

    this.socket = io(`${process.env.REACT_APP_API_URL}/trading`, {
      auth: {
        token: token
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });

    this.socket.on('connect', () => {
      console.log('Trading socket connected:', this.socket.id);
      this.isConnected = true;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Trading socket disconnected:', reason);
      this.isConnected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Trading socket connection error:', error.message);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Event listeners
  onNewSellOrder(callback) {
    this.socket?.on('newSellOrder', callback);
  }

  onSellOrderUpdated(callback) {
    this.socket?.on('sellOrderUpdated', callback);
  }

  onSellOrderRemoved(callback) {
    this.socket?.on('sellOrderRemoved', callback);
  }

  onTradingUpdated(callback) {
    this.socket?.on('tradingUpdated', callback);
  }

  onSellerSellOrderUpdated(callback) {
    this.socket?.on('sellerSellOrderUpdated', callback);
  }

  // Emit events
  emit(eventName, data) {
    this.socket?.emit(eventName, data);
  }

  // Remove listeners
  off(eventName, callback) {
    this.socket?.off(eventName, callback);
  }

  offAll() {
    if (this.socket) {
      this.socket.off('newSellOrder');
      this.socket.off('sellOrderUpdated');
      this.socket.off('sellOrderRemoved');
      this.socket.off('tradingUpdated');
      this.socket.off('sellerSellOrderUpdated');
    }
  }
}

export default new TradingSocketService();
```

---

## Sử Dụng Trong Components

### Use Case 1: Danh Sách Lệnh Bán Cho Người Mua

```javascript
import React, { useState, useEffect } from 'react';
import tradingSocketService from '../services/tradingSocketService';
import { getAuthToken } from '../utils/auth'; // Hàm lấy JWT token

const BuyerSellOrderList = () => {
  const [sellOrders, setSellOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Load dữ liệu ban đầu từ API
    const loadInitialData = async () => {
      try {
        const response = await fetch('/api/sell-orders/buyer', {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`
          }
        });
        const result = await response.json();
        if (result.success) {
          setSellOrders(result.data);
        }
      } catch (error) {
        console.error('Error loading sell orders:', error);
      } finally {
        setLoading(false);
      }
    };

    // 2. Kết nối socket
    const token = getAuthToken();
    tradingSocketService.connect(token);

    // 3. Lắng nghe sự kiện newSellOrder
    const handleNewSellOrder = (payload) => {
      console.log('New sell order received:', payload);
      if (payload.success && payload.data) {
        setSellOrders(prev => {
          // Thêm vào đầu danh sách và sắp xếp theo giá
          const updated = [payload.data, ...prev];
          return updated.sort((a, b) => {
            if (a.price === b.price) {
              return b.id - a.id; // Cùng giá thì ưu tiên ID mới hơn
            }
            return a.price - b.price; // Giá thấp hơn lên trước
          });
        });
      }
    };

    // 4. Lắng nghe sự kiện sellOrderUpdated
    const handleSellOrderUpdated = (payload) => {
      console.log('Sell order updated:', payload);
      if (payload.success && payload.data) {
        setSellOrders(prev =>
          prev.map(order =>
            order.id === payload.data.id ? payload.data : order
          )
        );
      }
    };

    // 5. Lắng nghe sự kiện sellOrderRemoved
    const handleSellOrderRemoved = (payload) => {
      console.log('Sell order removed:', payload);
      if (payload.success && payload.id) {
        setSellOrders(prev =>
          prev.filter(order => order.id !== payload.id)
        );
      }
    };

    // Đăng ký listeners
    tradingSocketService.onNewSellOrder(handleNewSellOrder);
    tradingSocketService.onSellOrderUpdated(handleSellOrderUpdated);
    tradingSocketService.onSellOrderRemoved(handleSellOrderRemoved);

    // Load dữ liệu
    loadInitialData();

    // Cleanup khi component unmount
    return () => {
      tradingSocketService.off('newSellOrder', handleNewSellOrder);
      tradingSocketService.off('sellOrderUpdated', handleSellOrderUpdated);
      tradingSocketService.off('sellOrderRemoved', handleSellOrderRemoved);
    };
  }, []);

  if (loading) {
    return <div>Đang tải...</div>;
  }

  return (
    <div className="sell-order-list">
      <h2>Danh Sách Lệnh Bán</h2>
      {sellOrders.map(order => (
        <div key={order.id} className="sell-order-card">
          <h3>{order.Product.name}</h3>
          <p>Giá: {order.price.toLocaleString()} VNĐ</p>
          <p>Còn lại: {order.remaining_quantity}/{order.quantity}</p>
          <p>Người bán: {order.User.full_name}</p>
          <p>Vườn: {order.Product.Cell?.Bed?.Garden?.name}</p>
          <button onClick={() => handleBuy(order.id)}>Mua</button>
        </div>
      ))}
    </div>
  );
};

export default BuyerSellOrderList;
```

---

### Use Case 2: Danh Sách Lệnh Bán Cho Người Bán

```javascript
import React, { useState, useEffect } from 'react';
import tradingSocketService from '../services/tradingSocketService';
import { getAuthToken } from '../utils/auth';

const SellerSellOrderList = () => {
  const [sellOrders, setSellOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Load dữ liệu ban đầu từ API
    const loadInitialData = async () => {
      try {
        const response = await fetch('/api/sell-orders/seller', {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`
          }
        });
        const result = await response.json();
        if (result.success) {
          setSellOrders(result.data);
        }
      } catch (error) {
        console.error('Error loading sell orders:', error);
      } finally {
        setLoading(false);
      }
    };

    // 2. Kết nối socket
    const token = getAuthToken();
    tradingSocketService.connect(token);

    // 3. Lắng nghe sự kiện sellerSellOrderUpdated
    const handleSellerSellOrderUpdated = (payload) => {
      console.log('Seller sell order updated:', payload);
      if (payload.success && payload.data) {
        setSellOrders(prev => {
          // Kiểm tra xem sell order đã tồn tại chưa
          const existingIndex = prev.findIndex(o => o.id === payload.data.id);
          
          if (existingIndex >= 0) {
            // Cập nhật sell order hiện có
            const updated = [...prev];
            updated[existingIndex] = payload.data;
            return sortSellOrders(updated);
          } else {
            // Thêm sell order mới
            const updated = [...prev, payload.data];
            return sortSellOrders(updated);
          }
        });
      }
    };

    // Hàm sắp xếp theo độ ưu tiên: waiting_for_confirmation > banking_transfering > active > others
    const sortSellOrders = (orders) => {
      return orders.sort((a, b) => {
        const statusPriority = {
          'waiting_for_confirmation': 1,
          'banking_transfering': 2,
          'active': 3
        };
        
        const aPriority = statusPriority[a.status] || 4;
        const bPriority = statusPriority[b.status] || 4;
        
        if (aPriority !== bPriority) {
          return aPriority - bPriority;
        }
        
        // Cùng priority thì sắp xếp theo updated_at
        return new Date(b.updated_at) - new Date(a.updated_at);
      });
    };

    // Đăng ký listener
    tradingSocketService.onSellerSellOrderUpdated(handleSellerSellOrderUpdated);

    // Load dữ liệu
    loadInitialData();

    // Cleanup
    return () => {
      tradingSocketService.off('sellerSellOrderUpdated', handleSellerSellOrderUpdated);
    };
  }, []);

  const getStatusBadge = (status) => {
    const badges = {
      'active': { text: 'Đang bán', className: 'badge-success' },
      'waiting_for_confirmation': { text: 'Chờ xác nhận', className: 'badge-warning' },
      'banking_transfering': { text: 'Đang chuyển khoản', className: 'badge-info' },
      'completed': { text: 'Hoàn thành', className: 'badge-secondary' },
      'cancelled': { text: 'Đã hủy', className: 'badge-danger' }
    };
    
    const badge = badges[status] || { text: status, className: 'badge-default' };
    return <span className={`badge ${badge.className}`}>{badge.text}</span>;
  };

  if (loading) {
    return <div>Đang tải...</div>;
  }

  return (
    <div className="seller-sell-order-list">
      <h2>Lệnh Bán Của Tôi</h2>
      {sellOrders.map(order => (
        <div key={order.id} className="sell-order-card">
          <div className="order-header">
            <h3>{order.Product.name}</h3>
            {getStatusBadge(order.status)}
          </div>
          <p>Giá: {order.price.toLocaleString()} VNĐ</p>
          <p>Còn lại: {order.remaining_quantity}/{order.quantity}</p>
          <p>Thời gian giao dịch: {order.trading_time} phút</p>
          <p>Vườn: {order.Product.Cell?.Bed?.Garden?.name}</p>
          <p>Cập nhật: {new Date(order.updated_at).toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
};

export default SellerSellOrderList;
```

---

### Use Case 3: Danh Sách Giao Dịch Mua Cho Người Mua

```javascript
import React, { useState, useEffect } from 'react';
import tradingSocketService from '../services/tradingSocketService';
import { getAuthToken } from '../utils/auth';

const BuyerTradingList = () => {
  const [tradings, setTradings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Load dữ liệu ban đầu từ API
    const loadInitialData = async () => {
      try {
        const response = await fetch('/api/tradings', {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`
          }
        });
        const result = await response.json();
        if (result.success) {
          setTradings(result.tradings);
        }
      } catch (error) {
        console.error('Error loading tradings:', error);
      } finally {
        setLoading(false);
      }
    };

    // 2. Kết nối socket
    const token = getAuthToken();
    tradingSocketService.connect(token);

    // 3. Lắng nghe sự kiện tradingUpdated
    const handleTradingUpdated = (payload) => {
      console.log('Trading updated:', payload);
      if (payload.success && payload.data) {
        setTradings(prev => {
          const existingIndex = prev.findIndex(t => t.id === payload.data.id);
          
          if (existingIndex >= 0) {
            // Cập nhật trading hiện có
            const updated = [...prev];
            updated[existingIndex] = payload.data;
            return updated;
          } else {
            // Thêm trading mới vào đầu danh sách
            return [payload.data, ...prev];
          }
        });
      }
    };

    // Đăng ký listener
    tradingSocketService.onTradingUpdated(handleTradingUpdated);

    // Load dữ liệu
    loadInitialData();

    // Cleanup
    return () => {
      tradingSocketService.off('tradingUpdated', handleTradingUpdated);
    };
  }, []);

  const getStatusText = (status) => {
    const statusMap = {
      'trading': 'Đang giao dịch',
      'completed': 'Hoàn thành',
      'cancelled': 'Đã hủy'
    };
    return statusMap[status] || status;
  };

  if (loading) {
    return <div>Đang tải...</div>;
  }

  return (
    <div className="trading-list">
      <h2>Lịch Sử Giao Dịch Mua</h2>
      {tradings.map(trading => (
        <div key={trading.id} className="trading-card">
          <h3>{trading.SellOrder.Product.name}</h3>
          <p>Số lượng: {trading.trading_quantity}</p>
          <p>Giá: {trading.SellOrder.price.toLocaleString()} VNĐ</p>
          <p>Trạng thái: {getStatusText(trading.status)}</p>
          {trading.status === 'completed' && (
            <p className="success-message">✓ Người bán đã xác nhận nhận tiền</p>
          )}
          {trading.transfer_image && (
            <img 
              src={trading.transfer_image} 
              alt="Biên lai chuyển khoản" 
              style={{ maxWidth: '200px' }}
            />
          )}
        </div>
      ))}
    </div>
  );
};

export default BuyerTradingList;
```

---

## Context Provider Pattern (Khuyến Nghị)

Tạo file `src/contexts/TradingSocketContext.js`:

```javascript
import React, { createContext, useContext, useEffect, useState } from 'react';
import tradingSocketService from '../services/tradingSocketService';
import { getAuthToken } from '../utils/auth';

const TradingSocketContext = createContext(null);

export const useTradingSocket = () => {
  const context = useContext(TradingSocketContext);
  if (!context) {
    throw new Error('useTradingSocket must be used within TradingSocketProvider');
  }
  return context;
};

export const TradingSocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      const socket = tradingSocketService.connect(token);

      socket.on('connect', () => {
        console.log('Trading socket connected');
        setIsConnected(true);
      });

      socket.on('disconnect', () => {
        console.log('Trading socket disconnected');
        setIsConnected(false);
      });

      return () => {
        tradingSocketService.offAll();
        tradingSocketService.disconnect();
      };
    }
  }, []);

  const value = {
    isConnected,
    socket: tradingSocketService
  };

  return (
    <TradingSocketContext.Provider value={value}>
      {children}
    </TradingSocketContext.Provider>
  );
};
```

Sử dụng trong `App.js`:

```javascript
import { TradingSocketProvider } from './contexts/TradingSocketContext';

function App() {
  return (
    <TradingSocketProvider>
      <YourComponents />
    </TradingSocketProvider>
  );
}
```

Sử dụng trong components:

```javascript
import { useTradingSocket } from '../contexts/TradingSocketContext';

const MyComponent = () => {
  const { isConnected, socket } = useTradingSocket();

  useEffect(() => {
    const handleNewSellOrder = (payload) => {
      console.log('New sell order:', payload);
    };

    socket.onNewSellOrder(handleNewSellOrder);

    return () => {
      socket.off('newSellOrder', handleNewSellOrder);
    };
  }, [socket]);

  return (
    <div>
      Socket status: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
    </div>
  );
};
```

---

## Custom Hooks (Khuyến Nghị)

Tạo file `src/hooks/useSellOrders.js`:

```javascript
import { useState, useEffect } from 'react';
import { useTradingSocket } from '../contexts/TradingSocketContext';

export const useSellOrdersForBuyer = () => {
  const [sellOrders, setSellOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { socket } = useTradingSocket();

  useEffect(() => {
    // Load initial data
    const loadData = async () => {
      try {
        const response = await fetch('/api/sell-orders/buyer');
        const result = await response.json();
        if (result.success) {
          setSellOrders(result.data);
        }
      } catch (error) {
        console.error('Error loading sell orders:', error);
      } finally {
        setLoading(false);
      }
    };

    // Socket handlers
    const handleNewSellOrder = (payload) => {
      if (payload.success && payload.data) {
        setSellOrders(prev => {
          const updated = [payload.data, ...prev];
          return updated.sort((a, b) => {
            if (a.price === b.price) return b.id - a.id;
            return a.price - b.price;
          });
        });
      }
    };

    const handleSellOrderUpdated = (payload) => {
      if (payload.success && payload.data) {
        setSellOrders(prev =>
          prev.map(order => order.id === payload.data.id ? payload.data : order)
        );
      }
    };

    const handleSellOrderRemoved = (payload) => {
      if (payload.success && payload.id) {
        setSellOrders(prev => prev.filter(order => order.id !== payload.id));
      }
    };

    // Register listeners
    socket.onNewSellOrder(handleNewSellOrder);
    socket.onSellOrderUpdated(handleSellOrderUpdated);
    socket.onSellOrderRemoved(handleSellOrderRemoved);

    loadData();

    return () => {
      socket.off('newSellOrder', handleNewSellOrder);
      socket.off('sellOrderUpdated', handleSellOrderUpdated);
      socket.off('sellOrderRemoved', handleSellOrderRemoved);
    };
  }, [socket]);

  return { sellOrders, loading };
};
```

Sử dụng:

```javascript
import { useSellOrdersForBuyer } from '../hooks/useSellOrders';

const BuyerPage = () => {
  const { sellOrders, loading } = useSellOrdersForBuyer();

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {sellOrders.map(order => (
        <div key={order.id}>{order.Product.name}</div>
      ))}
    </div>
  );
};
```

---

## Lưu Ý Quan Trọng

### 1. Authentication
- Socket yêu cầu JWT token qua `auth.token`
- Token phải còn hiệu lực, nếu hết hạn cần refresh và reconnect

### 2. Event Scope
- **Broadcast events** (`newSellOrder`, `sellOrderUpdated`, `sellOrderRemoved`): Tất cả người mua đều nhận được
- **Targeted events** (`tradingUpdated`, `sellerSellOrderUpdated`): Chỉ user cụ thể trong room `user_${userId}` nhận được

### 3. Reconnection
- Socket.IO tự động reconnect khi mất kết nối
- Sau khi reconnect, cần reload lại dữ liệu từ API để đồng bộ

### 4. Memory Leaks
- **LUÔN cleanup** event listeners trong `useEffect` cleanup function
- Sử dụng `socket.off()` khi component unmount

### 5. Error Handling
```javascript
socket.on('connect_error', (error) => {
  if (error.message === 'Authentication error: Invalid token') {
    // Redirect to login or refresh token
  }
});
```

### 6. Performance
- Debounce UI updates nếu nhận quá nhiều events cùng lúc
- Sử dụng `React.memo` cho các components con

---

## Testing

Để test socket events, có thể sử dụng browser console:

```javascript
// Trong browser console
window.testSocket = io('http://localhost:5000/trading', {
  auth: { token: 'YOUR_JWT_TOKEN' }
});

window.testSocket.on('newSellOrder', console.log);
window.testSocket.on('sellOrderUpdated', console.log);
window.testSocket.on('sellOrderRemoved', console.log);
window.testSocket.on('tradingUpdated', console.log);
window.testSocket.on('sellerSellOrderUpdated', console.log);
```

---

## Troubleshooting

### Socket không kết nối được
1. Kiểm tra `REACT_APP_API_URL` trong `.env`
2. Kiểm tra CORS settings ở backend
3. Kiểm tra JWT token có hợp lệ không

### Không nhận được events
1. Kiểm tra socket đã connected chưa (`socket.connected`)
2. Kiểm tra event listeners đã được đăng ký đúng chưa
3. Check backend logs xem có emit không

### Duplicate events
1. Đảm bảo đã cleanup listeners trong useEffect
2. Tránh tạo multiple socket connections cho cùng 1 namespace

---

## Tài Liệu Tham Khảo
- [Socket.IO Client Documentation](https://socket.io/docs/v4/client-api/)
- [React Hooks Best Practices](https://react.dev/reference/react)
