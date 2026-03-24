import React, { createContext, useContext, useState } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cartUpdated, setCartUpdated] = useState(0);

  const refreshCart = () => {
    setCartUpdated(prev => prev + 1);
  };

  return (
    <CartContext.Provider value={{ cartUpdated, refreshCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}