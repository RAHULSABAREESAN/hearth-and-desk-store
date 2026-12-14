import { Link, NavLink, useNavigate } from "react-router-dom";
import { useApp } from "../context";

export default function Navbar() {
  const { user, cart, logout } = useApp();
  const nav = useNavigate();
  return (
    <header className="bar">
      <div className="wrap bar-in">
        <Link to="/" className="brand">Hearth &amp; Desk</Link>
        <nav className="links" aria-label="Main">
          <NavLink to="/">Shop</NavLink>
          {user && <NavLink to="/orders">My orders</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
          <NavLink to="/cart">Cart{cart.item_count > 0 && <span className="count">{cart.item_count}</span>}</NavLink>
          {user ? (
            <button className="link" onClick={() => { logout(); nav("/"); }}>Log out ({user.name.split(" ")[0]})</button>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register" className="pill">Sign up</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
