import { useContext } from "react";
import { CartContext } from "../context/CartContext";

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    // Defensive fallback: warn and return a safe default to avoid crashing
    // This prevents the app from throwing at runtime while we investigate
    // provider/React duplication issues. Do not rely on this as a permanent fix.
    // Log a clear warning so root cause can be diagnosed.
    // eslint-disable-next-line no-console
    console.warn('useCart must be used inside <CartProvider>. Returning fallback.');
    return {
      cartItems: [],
      quantity: 0,
      price: 0,
      loading: false,
      error: null,
      addToCart: async () => ({ success: false, message: 'Cart provider unavailable' }),
      removeFromCart: async () => ({ success: false }),
      clearCart: async () => ({ success: true }),
      loadCart: async () => {},
    };
  }
  return context;
};
