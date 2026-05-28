import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useToast } from "../components/Toast.jsx";
import Modal from "../components/Modal.jsx";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  // create-order form state
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState([{ product_id: "", quantity: 1 }]);

  const load = () =>
    Promise.all([api.listOrders(), api.listProducts(), api.listCustomers()])
      .then(([o, p, c]) => { setOrders(o); setProducts(p); setCustomers(c); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const productById = (id) => products.find((p) => p.id === Number(id));

  const liveTotal = lines.reduce((sum, l) => {
    const p = productById(l.product_id);
    return p ? sum + Number(p.price) * Number(l.quantity || 0) : sum;
  }, 0);

  const openCreate = () => {
    setCustomerId("");
    setLines([{ product_id: "", quantity: 1 }]);
    setCreateOpen(true);
  };

  const updateLine = (i, patch) =>
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const addLine = () => setLines((ls) => [...ls, { product_id: "", quantity: 1 }]);
  const removeLine = (i) => setLines((ls) => ls.filter((_, idx) => idx !== i));

  const submit = async () => {
    setSaving(true);
    try {
      const items = lines
        .filter((l) => l.product_id && Number(l.quantity) > 0)
        .map((l) => ({ product_id: Number(l.product_id), quantity: Number(l.quantity) }));
      if (!customerId) throw new Error("Select a customer");
      if (items.length === 0) throw new Error("Add at least one product");
      await api.createOrder({ customer_id: Number(customerId), items });
      toast.success("Order created");
      setCreateOpen(false);
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (o) => {
    if (!confirm(`Cancel order #${o.id}? Stock will be restored.`)) return;
    try {
      await api.deleteOrder(o.id);
      toast.success("Order cancelled");
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const customerName = (id) =>
    customers.find((c) => c.id === id)?.full_name || `#${id}`;
  const productName = (id) =>
    products.find((p) => p.id === id)?.name || `#${id}`;

  return (
    <div>
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Orders</h1>
          <p className="text-ink/50">{orders.length} order(s)</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ New order</button>
      </header>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-ink/50">Loading…</p>
        ) : orders.length === 0 ? (
          <p className="p-6 text-ink/50">No orders yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-ink/[0.03] text-left text-ink/50">
              <tr>
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 text-right font-semibold">Items</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-ink/5">
                  <td className="px-4 py-3 font-semibold tnum">#{o.id}</td>
                  <td className="px-4 py-3">{customerName(o.customer_id)}</td>
                  <td className="px-4 py-3 text-right tnum">{o.items.length}</td>
                  <td className="px-4 py-3 text-right font-semibold tnum">${Number(o.total_amount).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button className="btn-ghost px-3 py-1" onClick={() => setDetail(o)}>View</button>
                      <button className="btn-danger px-3 py-1" onClick={() => remove(o)}>Cancel</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create order modal */}
      <Modal open={createOpen} title="New order" onClose={() => setCreateOpen(false)}>
        <div className="space-y-4">
          <div>
            <label className="label">Customer</label>
            <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Select a customer…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Items</label>
            <div className="space-y-2">
              {lines.map((l, i) => {
                const p = productById(l.product_id);
                return (
                  <div key={i} className="flex items-center gap-2">
                    <select
                      className="input flex-1"
                      value={l.product_id}
                      onChange={(e) => updateLine(i, { product_id: e.target.value })}
                    >
                      <option value="">Product…</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id} disabled={p.quantity === 0}>
                          {p.name} — ${Number(p.price).toFixed(2)} ({p.quantity} in stock)
                        </option>
                      ))}
                    </select>
                    <input
                      className="input tnum w-20"
                      type="number"
                      min="1"
                      max={p ? p.quantity : undefined}
                      value={l.quantity}
                      onChange={(e) => updateLine(i, { quantity: e.target.value })}
                    />
                    {lines.length > 1 && (
                      <button className="btn-ghost px-3 py-2" onClick={() => removeLine(i)}>✕</button>
                    )}
                  </div>
                );
              })}
            </div>
            <button className="mt-2 text-sm font-semibold text-accent hover:underline" onClick={addLine}>
              + Add another product
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-ink/10 pt-3">
            <span className="text-sm text-ink/60">Estimated total</span>
            <span className="font-display text-xl font-extrabold tnum">${liveTotal.toFixed(2)}</span>
          </div>

          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={submit} disabled={saving}>
              {saving ? "Placing…" : "Place order"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Order detail modal */}
      <Modal open={!!detail} title={detail ? `Order #${detail.id}` : ""} onClose={() => setDetail(null)}>
        {detail && (
          <div className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-ink/60">Customer</span>
              <span className="font-medium">{customerName(detail.customer_id)}</span>
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-ink/50">
                <tr>
                  <th className="pb-2 font-semibold">Product</th>
                  <th className="pb-2 text-right font-semibold">Qty</th>
                  <th className="pb-2 text-right font-semibold">Unit</th>
                  <th className="pb-2 text-right font-semibold">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detail.items.map((it) => (
                  <tr key={it.id} className="border-t border-ink/5">
                    <td className="py-2">{productName(it.product_id)}</td>
                    <td className="py-2 text-right tnum">{it.quantity}</td>
                    <td className="py-2 text-right tnum">${Number(it.unit_price).toFixed(2)}</td>
                    <td className="py-2 text-right tnum">${(Number(it.unit_price) * it.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-between border-t border-ink/10 pt-3">
              <span className="font-semibold">Total</span>
              <span className="font-display text-xl font-extrabold tnum">${Number(detail.total_amount).toFixed(2)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
