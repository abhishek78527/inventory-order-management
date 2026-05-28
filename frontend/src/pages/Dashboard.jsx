import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useToast } from "../components/Toast.jsx";

function StatCard({ label, value, accent }) {
  return (
    <div className="card p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">
        {label}
      </p>
      <p
        className={`mt-2 font-display text-4xl font-extrabold tnum ${
          accent ? "text-warn" : "text-ink"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const toast = useToast();

  useEffect(() => {
    api.dashboard().then(setStats).catch((e) => toast.error(e.message));
  }, []);

  if (!stats) return <p className="text-ink/50">Loading…</p>;

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          Dashboard
        </h1>
        <p className="text-ink/50">Overview of your inventory and orders.</p>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Products" value={stats.total_products} />
        <StatCard label="Customers" value={stats.total_customers} />
        <StatCard label="Orders" value={stats.total_orders} />
        <StatCard
          label="Low stock"
          value={stats.low_stock_products.length}
          accent
        />
      </div>

      <section className="card mt-6 p-6">
        <h2 className="mb-4 font-display text-lg font-bold">
          Low stock products{" "}
          <span className="text-sm font-normal text-ink/40">
            (under 10 units)
          </span>
        </h2>
        {stats.low_stock_products.length === 0 ? (
          <p className="text-sm text-ink/50">Everything is well stocked. 🎉</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink/50">
                <th className="pb-2 font-semibold">Product</th>
                <th className="pb-2 font-semibold">SKU</th>
                <th className="pb-2 text-right font-semibold">In stock</th>
              </tr>
            </thead>
            <tbody>
              {stats.low_stock_products.map((p) => (
                <tr key={p.id} className="border-t border-ink/5">
                  <td className="py-2">{p.name}</td>
                  <td className="py-2 text-ink/60">{p.sku}</td>
                  <td className="py-2 text-right font-semibold text-warn tnum">
                    {p.quantity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
