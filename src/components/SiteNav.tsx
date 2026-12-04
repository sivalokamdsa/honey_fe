import { useState, type MouseEvent } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import "./SiteNav.css";

export type SectionLink = { id: string; label: string };

type Props = {
  sections?: SectionLink[];
};

function scrollToSection(id: string) {
  return (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
}

export default function SiteNav({ sections = [] }: Props) {
  // Phones only: the links sit in a panel behind the ☰ button.
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Close the phone panel once a link is chosen.
  function closeOnLinkClick(e: MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("a")) setOpen(false);
  }

  function onLogout() {
    setOpen(false);
    logout();
    navigate("/");
  }

  return (
    <nav className="site-nav" aria-label="Main">
      {/* <div id="logo">
        <img src="/logo.png" alt="" />
      </div> */}

      <div className="site-nav-inner">
        <NavLink to="/">హోమ్· Home</NavLink>

        <div
          id="site-nav-links"
          className={`nav-links${open ? " is-open" : ""}`}
          onClick={closeOnLinkClick}
        >
          {user ? (
            <>
              <NavLink to="/intro">Index</NavLink>

              {user.role === "admin" && (
                <>
                  <NavLink to="/admin">Admin</NavLink>
                  <NavLink to="/admin/orders">Orders</NavLink>
                </>
              )}
              {/* Opens on hover (CSS :hover) and on keyboard focus (:focus-within). */}
              {sections.length > 0 && (
                <div className="nav-menu">
                  <button type="button" className="nav-menu-trigger">
                    విషయసూచిక · Contents ▾
                  </button>
                  <div className="nav-submenu">
                    {sections.map((s) => (
                      <a
                        key={s.id}
                        href={`#${s.id}`}
                        onClick={scrollToSection(s.id)}
                      >
                        {s.label}
                      </a>
                    ))}
                  </div>
                </div>
              )}
              <div className="nav-menu">
                <button type="button" className="nav-menu-trigger">
                  తేనెటీగల పెంపకం ▾
                </button>
                <div className="nav-submenu">
                  <NavLink to="/beekeeping">తేనెటీగల పెంపకం1</NavLink>
                  <NavLink to="/beekeeping2">తేనెటీగల పెంపకం2</NavLink>
                </div>
              </div>
              <NavLink to="/contact">Service Areas</NavLink>
              <NavLink to="/checkout">Checkout</NavLink>

              <div className="nav-menu">
                <span className="nav-user" title={user.phone}>
                  {user.fullName}
                </span>
                <div className="nav-submenu">
                  <NavLink to="/my-orders" onClick={() => setOpen(false)}>
                    My Orders
                  </NavLink>
                  <NavLink to="/change-password" onClick={() => setOpen(false)}>
                    Change Password
                  </NavLink>
                  <div id="whatsapp">
                    <a
                      href="https://wa.me/919490681229?text=Hi, Let me know the details about honey"
                      target="_blank"
                    >
                      WhatsApp Us
                    </a>
                  </div>
                  <button
                    type="button"
                    className="nav-logout"
                    onClick={onLogout}
                  >
                    Logout
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="nav-menu">
                <button type="button" className="nav-menu-trigger">
                  Account ▾
                </button>
                <div className="nav-submenu">
                  <NavLink to="/register">నమోదు · Register</NavLink>
                  <NavLink to="/login">లాగిన్ · Login</NavLink>
                  <div id="whatsapp">
                    <a
                      href="https://wa.me/918074716323?text=Hi, Let me know the details about honey"
                      target="_blank"
                    >
                      WhatsApp Us
                    </a>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="site-nav-links"
          onClick={() => setOpen((o) => !o)}
        >
          ☰ మెనూ · Menu
        </button>
      </div>
    </nav>
  );
}
