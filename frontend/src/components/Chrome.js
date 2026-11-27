import React, { useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Menu, LogOut, X } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";

export const NAV = [
  { to: "/groups", label: "Groups", id: "groups" },
  { to: "/wishlist", label: "My wishlist", id: "wishlist" },
  { to: "/judge", label: "Judge my gift", id: "judge" },
];

export function Header({ floating = false, hidden = false }) {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  // Santa's list lives under a group; use the group in the URL, else the last one visited.
  const gm = loc.pathname.match(/^\/groups\/([^/]+)/);
  if (gm && gm[1]) { try { localStorage.setItem("ss:lastGroup", gm[1]); } catch {} }
  let lastGroup = gm ? gm[1] : null;
  if (!lastGroup) { try { lastGroup = localStorage.getItem("ss:lastGroup"); } catch {} }
  const santasListHref = lastGroup ? `/groups/${lastGroup}/santas-list` : "/groups";

  return (
    <header className={`site-header ${floating ? "floating" : ""} ${hidden ? "hidden-up" : ""}`} data-testid="site-header">
      <div className="bar">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-4 py-2.5">
          <Link to="/home" className="brand" data-testid="header-brand-link" aria-label="Secret Santa home">
            Secret Santa
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`} data-testid={`nav-${n.id}-link`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden items-center gap-2 lg:flex">
                <span className="label-mono text-[color:var(--gold-soft)]" data-testid="header-user-name">
                  {user.name}
                </span>
                <button className="btn btn-ghost btn-sm" onClick={async () => { await signOut(); nav("/home"); }} data-testid="header-signout-button" aria-label="Sign out">
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            ) : (
              <Link to="/signin" className="btn btn-red btn-sm !hidden lg:!inline-flex" data-testid="header-signin-link">
                Sign in
              </Link>
            )}
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <button className="btn btn-ghost btn-sm lg:!hidden" aria-label="Open menu" data-testid="header-menu-button">
                  <Menu size={18} /> Menu
                </button>
              </SheetTrigger>
              <SheetContent side="top" className="tx-velvet mobile-menu w-full max-w-none border-b-2 border-[color:var(--gold)] p-0 text-[color:var(--cream-text)] [&>button]:hidden" data-testid="mobile-menu">
                <div className="knit-band" />
                <div className="flex items-center justify-between px-5 pt-5">
                  <SheetTitle className="font-script text-4xl font-normal text-[color:var(--cream-text)]">Secret Santa</SheetTitle>
                  <SheetClose asChild>
                    <button className="btn btn-ghost btn-sm" aria-label="Close menu" data-testid="menu-close-button"><X size={18} /></button>
                  </SheetClose>
                </div>
                {user && <p className="label-mono px-5 pt-2 text-[color:var(--gold-soft)]">Signed in as {user.name}</p>}
                <nav className="flex flex-col gap-1 px-3 py-5" aria-label="Mobile">
                  {NAV.map((n) => (
                    <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link text-xl ${isActive ? "active" : ""}`} data-testid={`mobile-nav-${n.id}-link`}>
                      {n.label}
                    </NavLink>
                  ))}
                  <NavLink to={santasListHref} onClick={() => setOpen(false)} className="nav-link text-xl" data-testid="mobile-nav-santas-list-link">
                    Santa{"\u2019"}s list
                  </NavLink>
                </nav>
                <div className="px-5 pb-5">
                  {user ? (
                    <button className="btn btn-ghost w-full" onClick={async () => { setOpen(false); await signOut(); nav("/home"); }} data-testid="mobile-signout-button">
                      <LogOut size={16} /> Sign out
                    </button>
                  ) : (
                    <Link to="/signin" onClick={() => setOpen(false)} className="btn btn-red w-full" data-testid="mobile-signin-link">Sign in</Link>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
      <div className="knit-band" aria-hidden="true" />
    </header>
  );
}

export function Footer() {
  return (
    <footer data-testid="global-footer">
      <div className="site-footer">
        <p><a href="https://app.emergent.sh/home?utm_source=viral_build&amp;utm_medium=organic_viral_build" target="_blank" rel="noopener noreferrer" data-testid="footer-emergent-link">Built with Emergent</a></p>
      </div>
    </footer>
  );
}
