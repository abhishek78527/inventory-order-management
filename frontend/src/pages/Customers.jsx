import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useToast } from "../components/Toast.jsx";
import Modal from "../components/Modal.jsx";

const EMPTY = { full_name: "", email: "", phone: "" };

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const load = () =>
    api.listCustomers().then(setCustomers).catch((e) => toast.error(e.message)).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const submit = async () => {
    setSaving(true);
    try {
      await api.createCustomer({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      toast.success("Customer added");
      setModalOpen(false);
      setForm(EMPTY);
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    if (!confirm(`Delete "${c.full_name}"?`)) return;
    try {
      await api.deleteCustomer(c.id);
      toast.success("Customer deleted");
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Customers</h1>
          <p className="text-ink/50">{customers.length} customer(s)</p>
        </div>
        <button className="btn-primary" onClick={() => { setForm(EMPTY); setModalOpen(true); }}>+ Add customer</button>
      </header>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-ink/50">Loading…</p>
        ) : customers.length === 0 ? (
          <p className="p-6 text-ink/50">No customers yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-ink/[0.03] text-left text-ink/50">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="border-t border-ink/5">
                  <td className="px-4 py-3 font-medium">{c.full_name}</td>
                  <td className="px-4 py-3 text-ink/60">{c.email}</td>
                  <td className="px-4 py-3 text-ink/60 tnum">{c.phone}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="btn-danger px-3 py-1" onClick={() => remove(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} title="Add customer" onClose={() => setModalOpen(false)}>
        <div className="space-y-4">
          <div>
            <label className="label">Full name</label>
            <input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input tnum" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={submit} disabled={saving || !form.full_name || !form.email || !form.phone}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
