// src/context/CartContext.jsx
import React, { createContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../hook/useAuth';

export const CartContext = createContext(null);

// ✅ Hàm xác thực MongoDB ObjectId
const isValidObjectId = (id) => {
  if (!id) {
    console.warn('ObjectId is null/undefined');
    return false;
  }
  
  if (typeof id !== 'string') {
    console.warn(' ObjectId is not a string, it is:', typeof id, 'Value:', id);
    return false;
  }
  
  const isValid = /^[0-9a-f]{24}$/.test(id);
  if (!isValid) {
    console.warn('ObjectId does not match pattern:', id);
  }
  return isValid;
};

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load giỏ hàng khi user đăng nhập
  useEffect(() => {
    if (user) {
      loadCart();
    } else {
      setCartItems([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadCart = async () => {
    if (!user) {
      setCartItems([]);
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/cart/get');
      const responseStatus = res?.data?.status;
      
      if (typeof responseStatus === 'undefined') {
        console.warn('Response không chứa status field:', res?.data);
        setCartItems([]);
        return;
      }
      
      if (res.data?.result?.products) {
        setCartItems(res.data.result.products);
      } else if (responseStatus === 200) {
        setCartItems([]);
      }
    } catch (err) {
      if (err.response?.status !== 401) {
        setError(err.message || "Lỗi tải giỏ hàng");
      }
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (product) => {
    if (!user) {
      return { success: false, message: 'Vui lòng đăng nhập' };
    }

    try {
      let productId = (product._id || product.id || "").trim();
      
      console.log('🛒 Thêm vào giỏ hàng:');
      console.log('  Product object:', JSON.stringify(product, null, 2));
      console.log('  Extracted productId:', productId);
      console.log('  Sau trim:', `"${productId}"`, 'Length:', productId.length);
      console.log('  Type của productId:', typeof productId);
      console.log('  Kiểm tra ObjectId hợp lệ:', isValidObjectId(productId));
      
      //  Xác thực ObjectId
      if (!isValidObjectId(productId)) {
        console.error(' ID sản phẩm không hợp lệ');
        return { 
          success: false, 
          message: 'ID sản phẩm không hợp lệ (định dạng sai)' 
        };
      }
      
      // Kiểm tra xem sản phẩm đã có trong giỏ chưa
      const isAlreadyInCart = cartItems.some(item => 
        (item._id === productId || item.product?._id === productId)
      );
      
      if (isAlreadyInCart) {
        console.log('Sản phẩm đã có trong giỏ');
        return { 
          success: true, 
          alreadyInCart: true,
          message: 'Sản phẩm đã có trong giỏ hàng' 
        };
      }
      
      // Gửi product ID (backend chỉ chấp nhận product field)
      let payload = { product: productId };
      console.log('Gửi payload:', JSON.stringify(payload));
      
      let res;
      try {
        res = await api.post('/cart/add', payload);
        console.log('API response:', res.status, res.data);
      } catch (firstError) {
        // Nếu lỗi 400, log chi tiết lỗi validation
        if (firstError.response?.status === 400) {
          console.error(' Lỗi validation (400):', firstError.response.data);
          throw firstError;
        } else {
          throw firstError;
        }
      }
      
      // Kiểm tra response status có an toàn
      const responseStatus = res?.data?.status;
      if (typeof responseStatus === 'undefined') {
        console.error(' Response không chứa status field:', res?.data);
        return { 
          success: false, 
          message: 'Lỗi: Server response không hợp lệ' 
        };
      }
      
      if (responseStatus === 201 || responseStatus === 200) {
        // DELAY loadCart để UI component kịp hiển thị notification
        setTimeout(() => {
          loadCart();
        }, 300);
        
        return { 
          success: true, 
          alreadyInCart: false,
          message: 'Đã thêm vào giỏ hàng' 
        };
      }
      
      console.warn('Response status không mong đợi:', responseStatus);
      return { 
        success: false, 
        message: res?.data?.result || 'Không thể thêm vào giỏ hàng' 
      };
    } catch (err) {
      console.error('Lỗi thêm vào giỏ hàng:');
      console.error('  Chi tiết lỗi:', err);
      console.error('  Response data:', err.response?.data);
      console.error('  Pesan lỗi:', err.response?.data?.result || err.message);
      console.error('  HTTP status:', err.response?.status);
      
      // Xử lý lỗi duplicate key (E11000)
      const errorResult = err.response?.data?.result;
      if (typeof errorResult === 'string' && (errorResult.includes('E11000') || errorResult.includes('duplicate'))) {
        console.log('Phát hiện duplicate, reload giỏ hàng');
        setTimeout(() => {
          loadCart();
        }, 300);
        return { 
          success: true, 
          alreadyInCart: true,
          message: 'Sản phẩm đã có trong giỏ hàng' 
        };
      }
      
      const errorMsg = err.response?.data?.result || err.message || "Lỗi thêm vào giỏ";
      setError(errorMsg);
      return { success: false, message: errorMsg };
    }
  };

  const removeFromCart = async (productId) => {
    if (!user) {
      return { success: false };
    }

    try {
      const res = await api.delete(`/cart/remove/${productId}`);
      
      const responseStatus = res?.data?.status;
      if (typeof responseStatus === 'undefined') {
        console.error('Response không chứa status field:', res?.data);
        return { success: false };
      }
      
      if (responseStatus === 200) {
        await loadCart();
        return { success: true };
      }
      
      return { success: false };
    } catch (err) {
      const errorMsg = err.response?.data?.result || err.message || "Lỗi xóa khỏi giỏ";
      setError(errorMsg);
      return { success: false, message: errorMsg };
    }
  };

  const clearCart = async () => {
    if (!user) {
      setCartItems([]);
      return { success: true };
    }

    // If there are items, remove them one by one on backend
    try {
      const ids = cartItems.map((it) => it._id).filter(Boolean);
      if (ids.length === 0) {
        setCartItems([]);
        return { success: true };
      }

      // Remove all items in parallel
      await Promise.all(ids.map((id) => api.delete(`/cart/remove/${id}`)));

      // Refresh cart from backend
      await loadCart();

      return { success: true };
    } catch (err) {
      console.error('Error clearing cart:', err);
      // Fallback: clear local state anyway
      setCartItems([]);
      const errorMsg = err.response?.data?.result || err.message || 'Lỗi xóa giỏ hàng';
      setError(errorMsg);
      return { success: false, message: errorMsg };
    }
  };

  const quantity = cartItems.length;
  const price = cartItems.reduce((acc, item) => acc + (item.price || 0), 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        quantity,
        price,
        loading,
        error,
        addToCart,
        removeFromCart,
        clearCart,
        loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};