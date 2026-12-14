import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, TOKEN_KEY } from "./api";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
const EMPTY = { items: [], item_count: 0, subtotal: 0, shipping: 0, total: 0 };

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState(EMPTY);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, kind = "ok") => {
    setToast({ message, kind, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadCart = useCallback(async () => setCart(await api("/cart")), []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setCart(EMPTY);
  }, []);

  useEffect(() => {
    (async () => {
      if (localStorage.getItem(TOKEN_KEY)) {
        try {
          setUser(await api("/auth/me"));
          await loadCart();
        } catch {
          localStorage.removeItem(TOKEN_KEY);
        }
      }
      setReady(true);
    })();
    const expired = () => { logout(); notify("Your session expired. Please log in again.", "error"); };
    window.addEventListener("auth:expired", expired);
    return () => window.removeEventListener("auth:expired", expired);
  }, [loadCart, logout, notify]);

  const authenticate = async (path, body) => {
    const { access_token, user } = await api(path, { method: "POST", body });
    localStorage.setItem(TOKEN_KEY, access_token);
    setUser(user);
    await loadCart();
    return user;
  };

  const value = useMemo(
    () => ({
      user, ready, cart, toast, notify, logout, loadCart,
      login: (b) => authenticate("/auth/login", b),
      register: (b) => authenticate("/auth/register", b),
      addToCart: async (product_id, quantity = 1) => setCart(await api("/cart/items", { method: "POST", body: { product_id, quantity } })),
      setQty: async (id, quantity) => setCart(await api(`/cart/items/${id}`, { method: "PATCH", body: { quantity } })),
      removeItem: async (id) => setCart(await api(`/cart/items/${id}`, { method: "DELETE" })),
    }),
    [user, ready, cart, toast, notify, logout, loadCart]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
