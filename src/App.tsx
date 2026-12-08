import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import BeeKeeping from "./pages/BeeKeeping";
import BeeKeeping2 from "./pages/BeeKeeping2";
import Register from "./pages/Register";
import Intro from "./pages/intro";
import Checkout from "./pages/Checkout";
import Login from "./pages/Login";
import Admin from "./pages/Admin";
import AdminOrders from "./pages/AdminOrders";
import Contact from "./pages/Contact";
import ChangePassword from "./pages/ChangePassword";
import RequireAuth from "./auth/RequireAuth";
import AboutUs from "./pages/AboutUs";
import MyOrders from "./pages/MyOrders";

// Access rules:
//   public      : /, /intro, /register, /login, /contact
//   any user    : /beekeeping, /beekeeping2, /checkout, /change-password, /my-orders
//   admin only  : /admin, /admin/orders
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/intro" element={<Intro />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/about-us" element={<AboutUs />} />

      <Route
        path="/beekeeping"
        element={
          <RequireAuth>
            <BeeKeeping />
          </RequireAuth>
        }
      />
      <Route
        path="/beekeeping2"
        element={
          <RequireAuth>
            <BeeKeeping2 />
          </RequireAuth>
        }
      />
      <Route
        path="/checkout"
        element={
          // <RequireAuth>
          <Checkout />
          // </RequireAuth>
        }
      />

      <Route
        path="/my-orders"
        element={
          <RequireAuth>
            <MyOrders />
          </RequireAuth>
        }
      />

      <Route
        path="/change-password"
        element={
          <RequireAuth>
            <ChangePassword />
          </RequireAuth>
        }
      />

      <Route
        path="/admin"
        element={
          <RequireAuth role="admin">
            <Admin />
          </RequireAuth>
        }
      />
      <Route
        path="/admin/orders"
        element={
          <RequireAuth role="admin">
            <AdminOrders />
          </RequireAuth>
        }
      />
    </Routes>
  );
}
