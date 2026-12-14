import { Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import { RequireAdmin, RequireAuth } from "./components/Guards";
import { useApp } from "./context";
import Shop from "./pages/Shop";
import ProductDetail from "./pages/ProductDetail";
import CartPage from "./pages/CartPage";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import { Login, Register } from "./pages/AuthPages";
import Admin from "./pages/Admin";

export default function App() {
  const { toast } = useApp();
  return (
    <>
      <Navbar />
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/cart" element={<RequireAuth><CartPage /></RequireAuth>} />
          <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
          <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
          <Route path="/admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
          <Route path="*" element={<p className="empty">That page doesn’t exist. <a href="/">Back to the shop</a></p>} />
        </Routes>
      </main>
      {toast && <div key={toast.id} className={`toast ${toast.kind}`} role="status">{toast.message}</div>}
    </>
  );
}
