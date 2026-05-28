import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useToast } from "../components/Toast.jsx";
import Modal from "../components/Modal.jsx";

const EMPTY = { name: "", sku: "", price: "", quantity: "" };

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const load = () =>
    api.listProducts().then(setProducts).catch((e) => toast.error(e.message)).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setModalOpen(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ name: p.name, sku: p.sku, price: p.price, quantity: p.quantity });
    setModalOpen(true);
  };

  const submit = async () => {
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        price: form.price,
        quantity: Number(form.quantity),
      };
      if (editing) {
        await api.updateProduct(editing.id, body);
        toast.success("Product updated");
      } else {
        await api.createProduct(body);
        toast.success("Product created");
      }
      setModalOpen(false);
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try {
      await api.deleteProduct(p.id);
      toast.success("Product deleted");
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Products</h1>
          <p className="text-ink/50">{products.length} item(s)</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Add product</button>
      </header>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-ink/50">Loading…</p>
        ) : products.length === 0 ? (
          <p className="p-6 text-ink/50">No products yet. Add your first one.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-ink/[0.03] text-left text-ink/50">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 text-right font-semibold">Price</th>
                <th className="px-4 py-3 text-right font-semibold">Stock</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-ink/5">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-ink/60">{p.sku}</td>
                  <td className="px-4 py-3 text-right tnum">${Number(p.price).toFixed(2)}</td>
                  <td className={`px-4 py-3 text-right tnum ${p.quantity < 10 ? "font-semibold text-warn" : ""}`}>{p.quantity}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button className="btn-ghost px-3 py-1" onClick={() => openEdit(p)}>Edit</button>
                      <button className="btn-danger px-3 py-1" onClick={() => remove(p)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} title={editing ? "Edit product" : "Add product"} onClose={() => setModalOpen(false)}>
        <div className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">SKU / Code</label>
            <input className="input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Price</label>
              <input className="input tnum" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="label">Quantity</label>
              <input className="input tnum" type="number" min="0" step="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={submit} disabled={saving || !form.name || !form.sku || form.price === "" || form.quantity === ""}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
