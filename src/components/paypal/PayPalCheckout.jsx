import React, { useState } from "react";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { Alert, CircularProgress, Box, Snackbar } from "@mui/material";
import api from "../../services/api";

export default function PayPalCheckout({ onSuccess }) {
  const [message, setMessage] = useState("");
  const [messageSeverity, setMessageSeverity] = useState("info");
  const [loading, setLoading] = useState(false);
  
  // State cho Snackbar (popup notification)
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "info" 
  });

  const clientId = import.meta.env.VITE_PAYPAL_CLIENT_ID;

  // Hàm hiển thị popup thông báo
  const showPopup = (message, severity = "info") => {
    setSnackbar({ open: true, message, severity });
  };

  // Hàm đóng popup
  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const initialOptions = {
    clientId: clientId,
    currency: "USD",
    intent: "capture",
  };

  return (
    <PayPalScriptProvider options={initialOptions}>
      <Box sx={{ mt: 2 }}>
        {loading && (
          <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
            <CircularProgress size={24} />
          </Box>
        )}

        <PayPalButtons
          style={{ layout: "vertical", color: "gold" }}
          disabled={loading}
          
          //  Tạo đơn hàng
          createOrder={async () => {
            try {
              setLoading(true);
              setMessage("");
              
              const res = await api.post("/order/create");
              
              // Kiểm tra response data tồn tại
              if (!res || !res.data) {
                throw new Error("Không nhận được phản hồi từ server");
              }
              
              if (res.data.status === 200 && res.data.result) {
                showPopup("Đang chuyển đến PayPal...", "info");
                return res.data.result;
              }
              
              throw new Error(res.data.result || "Không tạo được order");
            } catch (err) {
              console.error("CreateOrder Error:", err);
              const errorMsg = err.response?.data?.result || err.message || "Không thể tạo đơn hàng PayPal";
              setMessage(errorMsg);
              setMessageSeverity("error");
              showPopup(errorMsg, "error");
              throw err;
            } finally {
              setLoading(false);
            }
          }}
          
          //  Thanh toán thành công → Gọi API capture
          onApprove={async (data) => {
            try {
              setLoading(true);
              showPopup("Đang xác nhận thanh toán...", "info");
              
              const res = await api.post(`/order/capture/${data.orderID}`);
              
              // Kiểm tra response data tồn tại
              if (!res || !res.data) {
                throw new Error("Không nhận được phản hồi từ server");
              }
              
              if (res.data.status === 200) {
                const successMsg = "Thanh toán thành công!";
                setMessage(successMsg);
                setMessageSeverity("success");
                showPopup(successMsg, "success");
                
                // Chờ 1.5 giây rồi gọi callback onSuccess
                setTimeout(() => onSuccess?.(), 1500);
              } else {
                const errorMsg = " " + (res.data.result || "Thanh toán thất bại");
                setMessage(errorMsg);
                setMessageSeverity("error");
                showPopup(errorMsg, "error");
              }
            } catch (err) {
              console.error("OnApprove Error:", err);
              const errorMsg = err.response?.data?.result || err.message || "Lỗi khi xác nhận thanh toán";
              setMessage(errorMsg);
              setMessageSeverity("error");
              showPopup(errorMsg, "error");
            } finally {
              setLoading(false);
            }
          }}
          
          // Người dùng hủy thanh toán → Gọi API cancel
          onCancel={async (data) => {
            try {
              setLoading(true);
              console.log("Payment cancelled:", data);
              
              // Gọi API cancel nếu có orderID
              if (data?.orderID) {
                await api.post(`/order/cancel/${data.orderID}`).catch(err => {
                  console.error("Cancel API error:", err);
                });
              }
              
              const cancelMsg = " Bạn đã hủy thanh toán";
              setMessage(cancelMsg);
              setMessageSeverity("warning");
              showPopup(cancelMsg, "warning");
            } catch (err) {
              console.error("OnCancel Error:", err);
              const warnMsg = " Đã hủy thanh toán";
              setMessage(warnMsg);
              setMessageSeverity("warning");
              showPopup(warnMsg, "warning");
            } finally {
              setLoading(false);
            }
          }}
          
          // Lỗi PayPal → Gọi API cancel
          onError={async (err) => {
            try {
              setLoading(true);
              console.error("PayPal Error:", err);
              
              // Nếu có orderID trong error data, gọi API cancel
              if (err?.orderID) {
                await api.post(`/order/cancel/${err.orderID}`).catch(cancelErr => {
                  console.error("Cancel API error:", cancelErr);
                });
              }
              
              const errorMsg = "Có lỗi xảy ra với PayPal";
              setMessage(errorMsg);
              setMessageSeverity("error");
              showPopup(errorMsg, "error");
            } catch (cancelErr) {
              console.error("Error in onError handler:", cancelErr);
              const errMsg = "Lỗi PayPal";
              setMessage(errMsg);
              setMessageSeverity("error");
              showPopup(errMsg, "error");
            } finally {
              setLoading(false);
            }
          }}
        />

        {/* Alert hiển thị bên dưới nút PayPal */}
        {message && (
          <Alert 
            severity={messageSeverity}
            sx={{ mt: 2 }}
            onClose={() => setMessage("")}
          >
            {message}
          </Alert>
        )}

        {/* Snackbar (Popup Notification) */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
          sx={{ 
            top: '80px !important',
            zIndex: 9999
          }}
        >
          <Alert 
            onClose={handleCloseSnackbar} 
            severity={snackbar.severity}
            sx={{ width: "100%" }}
            elevation={6}
            variant="filled"
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </PayPalScriptProvider>
  );
}