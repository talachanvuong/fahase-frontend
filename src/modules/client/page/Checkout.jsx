import React, { useEffect, useState, useCallback, useRef } from "react";
import {Container, Box, Typography, Paper, Grid, Divider, Stack, Button, List, ListItem, ListItemAvatar, ListItemText, Avatar, Alert, CircularProgress} from "@mui/material";
import { ArrowBack, ShoppingCart } from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useCart } from "../../../hook/useCart";
import { useAuth } from "../../../hook/useAuth";
import { useToast } from "../../../hook/useToast";
import PayPalCheckout from "../../../components/paypal/PayPalCheckout";
import api from "../../../services/api";

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const { cartItems, clearCart, addToCart, removeFromCart, loading: cartLoading } = useCart();
  const { showToast } = useToast();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isBuyNow, setIsBuyNow] = useState(false);
  const [buyNowProductId, setBuyNowProductId] = useState(null);
  const [error, setError] = useState("");
  
  // DÙNG useRef ĐỂ CHẶN HOÀN TOÀN
  const hasAddedRef = useRef(false);

  // Lấy thông tin sản phẩm "Mua ngay" từ state (nếu có)
  const buyNowProduct = location.state?.product;

  // ===== XỬ LÝ THÊM SẢN PHẨM MUA NGAY VÀO GIỎ HÀNG TẠM =====
  useEffect(() => {
    const addBuyNowProduct = async () => {
      // KIỂM TRA useRef TRƯỚC TIÊN
      if (hasAddedRef.current) {
        console.log('Already added, skipping...');
        return;
      }
      
      // ĐIỀU KIỆN CHẶT CHẼ
      if (!buyNowProduct || !user || isProcessing) {
        return;
      }
      
      // Đợi cart load xong trước
      if (cartLoading) {
        console.log('Waiting for cart to load...');
        return;
      }
      
      console.log('=== Starting Buy Now Process ===');
      console.log('Buy Now Product:', buyNowProduct);
      console.log('Current Cart Items:', cartItems);
      
      // ĐÁT CỜ NGAY LẬP TỨC
      hasAddedRef.current = true;
      setIsProcessing(true);
      setError("");
      
      try {
        // Kiểm tra xem sản phẩm đã có trong giỏ hàng chưa
        const existsInCart = cartItems.some(item => {
          const itemId = String(item._id);
          const productId = String(buyNowProduct._id);
          console.log('Comparing:', itemId, 'with', productId);
          return itemId === productId;
        });
        
        if (existsInCart) {
          console.log(' Product already in cart, skipping add');
          setIsBuyNow(false);
          setBuyNowProductId(null);
        } else {
          console.log('→ Adding buy now product to cart:', buyNowProduct._id);
          
          // Thêm vào giỏ hàng
          const result = await addToCart(buyNowProduct);
          
          console.log('Add to cart result:', result);
          
          if (result.success) {
            setIsBuyNow(true);
            setBuyNowProductId(buyNowProduct._id);
            console.log('Buy now product added successfully');
          } else {
            console.error('Failed to add:', result.message);
            setError(result.message || 'Không thể thêm sản phẩm vào giỏ hàng');
            //  KHÔNG RESET FLAG KHI LỖI - chỉ thử 1 lần
            // hasAddedRef.current = false; 
          }
        }
      } catch (err) {
        console.error('✗ Error adding buy now product:', err);
        setError('Có lỗi xảy ra khi thêm sản phẩm');
        // KHÔNG RESET FLAG KHI LỖI - chỉ thử 1 lần
        // hasAddedRef.current = false;
      } finally {
        setIsProcessing(false);
        console.log('=== Buy Now Process Complete ===');
      }
    };
    
    addBuyNowProduct();
  }, [buyNowProduct, user, isProcessing, cartItems, cartLoading]);

  // Tính tổng tiền
  const total = cartItems.reduce((sum, item) => sum + (item.price || 0), 0);

  // Redirect về login nếu chưa đăng nhập
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { 
        replace: true,
        state: { from: '/checkout' }
      });
    }
  }, [user, authLoading, navigate]);

  // Redirect về giỏ hàng nếu không có sản phẩm
  useEffect(() => {
    if (!authLoading && user && cartItems.length === 0 && !isProcessing && !cartLoading) {
      const timer = setTimeout(() => {
        navigate("/cart");
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [cartItems.length, navigate, authLoading, user, isProcessing, cartLoading]);

  const handleBackToCart = useCallback(async () => {
    // Nếu là mua ngay, xóa sản phẩm tạm khỏi giỏ hàng
    if (isBuyNow && buyNowProductId) {
      console.log('Removing buy now product from cart:', buyNowProductId);
      try {
        await removeFromCart(buyNowProductId);
      } catch (err) {
        console.error('Error removing from cart:', err);
      }
      setIsBuyNow(false);
      setBuyNowProductId(null);
    }
    // Reset flag khi quay lại
    hasAddedRef.current = false;
    navigate("/cart");
  }, [isBuyNow, buyNowProductId, removeFromCart, navigate]);

  const handlePaymentSuccess = useCallback(async () => {
    console.log('Payment successful, clearing cart');
    showToast(" Thanh toán thành công!", "success");
    // Clear toàn bộ giỏ hàng sau khi thanh toán thành công
    await clearCart();
    setIsBuyNow(false);
    setBuyNowProductId(null);
    setTimeout(() => {
      navigate("/order/success");
    }, 1000);
  }, [clearCart, navigate, showToast]);

  // ===== XỬ LÝ KHI USER RỜI TRANG KHÔNG THANH TOÁN =====
  useEffect(() => {
    return () => {
      // Cleanup: Xóa sản phẩm tạm nếu không thanh toán
      if (isBuyNow && buyNowProductId) {
        console.log('Cleanup: Removing buy now product');
        api.delete(`/cart/remove/${buyNowProductId}`)
          .catch(err => console.error('Cleanup cart error:', err));
      }
    };
  }, [isBuyNow, buyNowProductId]);

  // Hiển thị loading khi đang kiểm tra đăng nhập
  if (authLoading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
          <Typography sx={{ mt: 2 }}>Đang tải...</Typography>
        </Box>
      </Container>
    );
  }

  // Không hiển thị gì nếu chưa đăng nhập (đang redirect)
  if (!user) {
    return null;
  }

  // Hiển thị loading khi đang xử lý
  if (isProcessing) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
          <Typography sx={{ mt: 2 }}>Đang xử lý...</Typography>
        </Box>
      </Container>
    );
  }

  // Hiển thị thông báo nếu giỏ hàng trống
  if (cartItems.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Alert severity="info">
            Giỏ hàng trống. Đang chuyển về trang giỏ hàng...
          </Alert>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={handleBackToCart}
          sx={{ mb: 2 }}
        >
          Quay lại giỏ hàng
        </Button>
        <Typography variant="h4" fontWeight="bold">
          💳 Thanh toán
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Xác nhận đơn hàng và hoàn tất thanh toán
        </Typography>
      </Box>

      {/* Hiển thị lỗi nếu có */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Grid container spacing={4}>
        {/*Danh sách sản phẩm */}
        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              <ShoppingCart sx={{ mr: 1, verticalAlign: "middle" }} />
              Đơn hàng của bạn ({cartItems.length} sản phẩm)
            </Typography>

            <Divider sx={{ my: 2 }} />

            <List>
              {cartItems.map((item, index) => (
                <React.Fragment key={item._id}>
                  <ListItem alignItems="flex-start" sx={{ px: 0 }}>
                    <ListItemAvatar>
                      <Avatar
                        src={item.thumbnail}
                        alt={item.title}
                        variant="rounded"
                        sx={{ width: 80, height: 80, mr: 2 }}
                      />
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Typography variant="subtitle1" fontWeight="bold">
                          {item.title}
                          {isBuyNow && item._id === buyNowProductId && (
                            <Typography 
                              component="span" 
                              variant="caption" 
                              sx={{ ml: 1, px: 1, py: 0.5, bgcolor: 'primary.main', color: 'white', borderRadius: 1 }}
                            >
                              Mua ngay
                            </Typography>
                          )}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="h6" color="primary" sx={{ mt: 1 }}>
                          {item.price?.toLocaleString()} ₫
                        </Typography>
                      }
                    />
                  </ListItem>
                  {index < cartItems.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Tóm tắt, Thanh toán */}
        <Grid item xs={12} md={5}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 2,
              position: "sticky",
              top: 80,
            }}
          >
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Tóm tắt đơn hàng
            </Typography>

            <Divider sx={{ my: 2 }} />

            <Stack spacing={2}>
              <Box display="flex" justifyContent="space-between">
                <Typography color="text.secondary">
                  Tạm tính ({cartItems.length} sản phẩm):
                </Typography>
                <Typography fontWeight="medium">
                  {total.toLocaleString()} ₫
                </Typography>
              </Box>

              <Box display="flex" justifyContent="space-between">
                <Typography color="text.secondary">Phí vận chuyển:</Typography>
                <Typography fontWeight="medium" color="success.main">
                  Miễn phí
                </Typography>
              </Box>
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Box display="flex" justifyContent="space-between" mb={3}>
              <Typography variant="h6" fontWeight="bold">
                Tổng cộng:
              </Typography>
              <Typography variant="h5" color="error.main" fontWeight="bold">
                {total.toLocaleString()} ₫
              </Typography>
            </Box>

            {/* PayPal Checkout */}
            <PayPalCheckout onSuccess={handlePaymentSuccess} />

            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              textAlign="center"
              sx={{ mt: 2 }}
            >
              🔒 Thanh toán an toàn qua PayPal
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}