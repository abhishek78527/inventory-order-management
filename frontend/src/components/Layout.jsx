import { NavLink, Outlet } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/products", label: "Products" },
  { to: "/customers", label: "Customers" },
  { to: "/orders", label: "Orders" },
];

export default function Layout() {
  return (
    <div className="min-h-screen md:flex">
      {/* Sidebar */}
      <aside className="border-b border-ink/10 bg-white md:min-h-screen md:w-60 md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 px-6 py-5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-accent font-display text-lg font-extrabold text-white">
            S
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight">
            Stockpile
          </span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-4 pb-3 md:flex-col md:gap-1 md:pb-0">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-accent/10 text-accent-dark"
                    : "text-ink/60 hover:bg-ink/5 hover:text-ink"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 px-5 py-6 md:px-10 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
