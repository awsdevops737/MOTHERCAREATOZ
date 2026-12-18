import { useCallback, useEffect, useState } from 'react';
import './admin.css';
import { supabase } from '../lib/supabase';
import { LineChart, HBars } from './charts';
import AdminOrders from './AdminOrders';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const day = (d) => new Date(d).toLocaleDateString('en-CA');
const isSale = (o) => o.payment_status === 'Paid' && !['Cancelled', 'Returned'].includes(o.status);
const TABS = ['Dashboard', 'Orders', 'Payments', 'Refunds', 'Products', 'Customers', 'Reports', 'Coupons'];

function csv(name, rows) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]), esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const text = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = name; a.click();
}

async function storeImage(file, id) {
  if (!file.type.startsWith('image/')) return { error: 'not an image file (use JPG, PNG or WebP)' };
  if (file.size > 2 * 1024 * 1024) return { error: 'larger than 2 MB' };
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${id}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('product-images').upload(path, file, { cacheControl: '31536000' });
  if (error) return { error: error.message };
  return { url: supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl };
}
async function uploadImage(file, id) {
  const r = await storeImage(file, id);
  if (r.error) { alert('Image upload failed: ' + r.error); return null; }
  return r.url;
}

function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

export default function AdminPanel({ user, onExit }) {
  const [tab, setTab] = useState('Dashboard');
  const [d, setD] = useState({ orders: [], products: [], coupons: [], profiles: [] });
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    const q = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*').order('id'),
      supabase.from('coupons').select('*'),
      supabase.from('profiles').select('*'),
    ]);
    const bad = q.find((r) => r.error);
    setErr(bad ? bad.error.message : '');
    setD({ orders: q[0].data || [], products: q[1].data || [], coupons: q[2].data || [], profiles: q[3].data || [] });
  }, []);
  useEffect(() => { if (user?.role === 'admin') load(); }, [user, load]);

  if (user?.role !== 'admin') return <div className="adm-denied"><h2>Access denied</h2><p>Admin account required.</p>{onExit && <button className="btn" onClick={onExit}>Back to store</button>}</div>;

  const run = async (p) => { const { error } = await p; if (error) alert(error.message); await load(); };
  const props = { ...d, run, load };
  const pending = d.orders.filter((o) => ['Placed', 'Confirmed'].includes(o.status) && o.payment_status === 'Paid').length;

  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand">MotherCare <small>Admin</small></div>
        {TABS.map((t) => <button key={t} className={'adm-nav' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>{t}{t === 'Orders' && pending > 0 && <b className="badge">{pending}</b>}</button>)}
        <div className="adm-spacer" />
        <button className="adm-nav" onClick={load}>⟳ Refresh</button>
        {onExit && <button className="adm-nav" onClick={onExit}>⬅ Back to store</button>}
      </aside>
      <main className="adm-main">
        {err && <div className="adm-banner">{err}</div>}
        <h1>{tab}</h1>
        {tab === 'Dashboard' && <Dashboard {...props} />}
        {tab === 'Orders' && <AdminOrders user={user} embedded />}
        {tab === 'Payments' && <Payments {...props} />}
        {tab === 'Refunds' && <Refunds {...props} />}
        {tab === 'Products' && <Products {...props} />}
        {tab === 'Customers' && <Customers {...props} />}
        {tab === 'Reports' && <Reports {...props} />}
        {tab === 'Coupons' && <Coupons {...props} />}
      </main>
    </div>
  );
}

const Stat = ({ l, v }) => <div className="card stat"><div className="lbl">{l}</div><div className="val">{v}</div></div>;
const Table = ({ head, children }) => <div className="tbl-wrap"><table className="tbl"><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;

function Dashboard({ orders, products }) {
  const sales = orders.filter(isSale);
  const days = Array.from({ length: 14 }, (_, i) => day(Date.now() - (13 - i) * 86400000));
  const series = days.map((k) => ({ label: k, value: sales.filter((o) => day(o.created_at) === k).reduce((s, o) => s + o.total, 0) }));
  const qty = {};
  sales.forEach((o) => o.items.forEach((i) => { qty[i.name] = (qty[i.name] || 0) + i.qty; }));
  const top = Object.entries(qty).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
  const low = products.filter((p) => p.stock <= 5);
  return <>
    <div className="cards">
      <Stat l="Revenue" v={inr(sales.reduce((s, o) => s + o.total, 0))} />
      <Stat l="Orders" v={orders.length} />
      <Stat l="To ship" v={orders.filter((o) => ['Placed', 'Confirmed', 'Packed'].includes(o.status) && o.payment_status === 'Paid').length} />
      <Stat l="Low stock items" v={low.length} />
    </div>
    <div className="grid2">
      <div className="card"><h3>Revenue, last 14 days</h3><LineChart data={series} format={inr} /></div>
      <div className="card"><h3>Top products (units)</h3><HBars data={top} /></div>
    </div>
    {low.length > 0 && <div className="card"><h3>Low stock</h3>{low.map((p) => <div key={p.id}>{p.name}: <b>{p.stock}</b> left</div>)}</div>}
  </>;
}

function Payments({ orders }) {
  const [f, setF] = useState('');
  const rows = orders.filter((o) => !f || o.payment_status === f);
  return <>
    <div className="toolbar"><select value={f} onChange={(e) => setF(e.target.value)}><option value="">All payments</option>{['Paid', 'Pending', 'Refunded'].map((s) => <option key={s}>{s}</option>)}</select></div>
    <Table head={['Date', 'Order', 'Amount', 'Status', 'Razorpay payment id']}>{rows.map((o) => (
      <tr key={o.id}><td>{new Date(o.created_at).toLocaleString('en-IN')}</td><td>{o.id.slice(0, 8)}</td><td>{inr(o.total)}</td>
        <td><span className={'pill ' + ({ Paid: 'green', Pending: 'amber', Refunded: 'blue' }[o.payment_status] || '')}>{o.payment_status}</span></td><td>{o.razorpay_payment_id || '-'}</td></tr>))}</Table>
  </>;
}

function Refunds({ orders, load, run }) {
  const rows = orders.filter((o) => o.refund_status || o.return_status || (o.payment_status === 'Paid' && ['Cancelled', 'Returned'].includes(o.status)));
  const refund = async (o) => {
    if (!window.confirm(`Refund ${inr(o.total)} to the customer via Razorpay?`)) return;
    const { data: { session } } = await supabase.auth.getSession();
    const r = await fetch('/api/refund', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ orderId: o.id }) });
    const j = await r.json();
    if (!r.ok) alert(j.error);
    load();
  };
  const approve = (o) => run(supabase.from('orders').update({ status: 'Returned', return_status: 'Approved' }).eq('id', o.id));
  const reject = (o) => window.confirm('Reject this return request?') && run(supabase.from('orders').update({ status: 'Delivered', return_status: 'Rejected' }).eq('id', o.id));
  return <>
    <p className="muted">Customers can request a return within 7 days of delivery. Approve the return when the parcel is accepted back, then refund via Razorpay.</p>
    <Table head={['Order', 'Customer', 'Order status', 'Amount', 'Return reason', 'Refund', '']}>{rows.map((o) => (
      <tr key={o.id}><td>{o.id.slice(0, 8)}</td><td>{o.address?.name}</td><td>{o.status}</td><td>{inr(o.total)}</td>
        <td>{o.return_reason ? o.return_reason + (o.return_note ? ' - ' + o.return_note : '') : '-'}</td>
        <td>{o.refund_status ? <span className="pill green">{o.refund_status}</span>
          : o.return_status === 'Requested' ? <span className="pill amber">Return requested</span>
          : o.return_status === 'Rejected' ? <span className="pill">Return declined</span>
          : <span className="pill amber">Due</span>}</td>
        <td>{o.return_status === 'Requested'
          ? <><button className="btn sm" onClick={() => approve(o)}>Approve return</button> <button className="btn sm ghost" onClick={() => reject(o)}>Reject</button></>
          : !o.refund_status && o.return_status !== 'Rejected' && <button className="btn sm red" onClick={() => refund(o)}>Refund via Razorpay</button>}</td></tr>))}</Table>
    {!rows.length && <p className="muted">No returns or refunds due.</p>}
  </>;
}

const CATS = ['Diapers', 'Feeding', 'Bath & Care', 'Clothing', 'Toys', 'Daily Essentials'];

function BulkUpload({ products, run }) {
  const [csvFile, setCsvFile] = useState(null);
  const [imgs, setImgs] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    if (!csvFile) return alert('Choose your CSV file first.');
    setBusy(true); setMsg('Reading CSV…');
    const [head, ...body] = parseCSV((await csvFile.text()).replace(/^\uFEFF/, ''));
    const cols = (head || []).map((h) => h.trim().toLowerCase());
    const get = (r, k) => (r[cols.indexOf(k)] || '').trim();
    const files = {}; imgs.forEach((f) => { files[f.name.toLowerCase()] = f; });
    const rows = [], notes = [], seen = new Set();
    body.forEach((r, i) => {
      const n = i + 2, id = get(r, 'id'), name = get(r, 'name'), price = +get(r, 'price');
      const category = CATS.find((c) => c.toLowerCase() === get(r, 'category').toLowerCase());
      if (!id || !name || !(price > 0)) return notes.push(`Row ${n} skipped: id, name and a price above 0 are required`);
      if (!category) return notes.push(`Row ${n} skipped: category must be one of ${CATS.join(', ')}`);
      if (seen.has(id)) return notes.push(`Row ${n} skipped: id ${id} appears twice in the CSV`);
      seen.add(id);
      rows.push({ id, name, category, price, mrp: +get(r, 'mrp') || price, stock: +get(r, 'stock') || 0, image: get(r, 'image') });
    });
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const { image, ...p } = rows[i];
      const old = products.find((x) => x.id === p.id);
      let image_url = old?.image_url || null;
      if (/^https?:\/\//i.test(image)) image_url = image;
      else if (image) {
        const f = files[image.toLowerCase()];
        if (!f) notes.push(`${p.id}: photo "${image}" was not selected, so the product was saved without a new photo`);
        else {
          setMsg(`Uploading photo ${i + 1} of ${rows.length}…`);
          const r = await storeImage(f, p.id);
          if (r.error) notes.push(`${p.id}: photo "${image}" failed (${r.error})`); else image_url = r.url;
        }
      }
      out.push({ ...p, image_url });
    }
    let saved = 0;
    for (let i = 0; i < out.length; i += 50) {
      setMsg(`Saving products ${i + 1}–${Math.min(i + 50, out.length)}…`);
      const { error } = await supabase.from('products').upsert(out.slice(i, i + 50), { onConflict: 'id' });
      if (error) { notes.push('Save failed: ' + error.message); break; }
      saved += Math.min(50, out.length - i);
    }
    setMsg(`Done: ${saved} product(s) saved.` + (notes.length ? '\n' + notes.slice(0, 15).join('\n') + (notes.length > 15 ? `\n…and ${notes.length - 15} more` : '') : ''));
    setBusy(false);
    await run(Promise.resolve({ error: null }));
  };

  return (
    <div className="card form" style={{ marginBottom: 12 }}>
      <h3>Bulk upload (CSV + photos)</h3>
      <p className="muted">CSV columns: id, name, category, price, mrp, stock, image. The image column holds the photo file name (like p13.jpg) or a full https link. An id that already exists is updated.</p>
      <div className="row">
        <button className="btn sm ghost" onClick={() => csv('products-template.csv', [{ id: 'p13', name: 'Sample Product', category: 'Toys', price: 299, mrp: 399, stock: 20, image: 'p13.jpg' }])}>Download CSV template</button>
        <label>1. CSV file <input type="file" accept=".csv,text/csv" onChange={(e) => setCsvFile(e.target.files[0] || null)} /></label>
        <label>2. Photos (select many) <input type="file" accept="image/*" multiple onChange={(e) => setImgs([...e.target.files])} /></label>
        <button className="btn" disabled={busy} onClick={go}>{busy ? 'Working…' : 'Upload all'}</button>
      </div>
      {imgs.length > 0 && <p className="muted">{imgs.length} photo(s) selected</p>}
      {msg && <div style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>{msg}</div>}
    </div>
  );
}

function DetailsEditor({ products, run }) {
  const [id, setId] = useState('');
  const [f, setF] = useState({ description: '', bullets: '', attributes: '', images: '' });
  const pick = (v) => {
    setId(v);
    const p = products.find((x) => x.id === v) || {};
    setF({
      description: p.description || '',
      bullets: (p.bullets || []).join('\n'),
      attributes: Object.entries(p.attributes || {}).map(([k, val]) => `${k}: ${val}`).join('\n'),
      images: (p.images || []).join('\n'),
    });
  };
  const save = () => {
    if (!id) return alert('Choose a product first');
    const lines = (t) => t.split('\n').map((s) => s.trim()).filter(Boolean);
    const attributes = {};
    lines(f.attributes).forEach((l) => { const i = l.indexOf(':'); if (i > 0) attributes[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    run(supabase.from('products').update({ description: f.description.trim() || null, bullets: lines(f.bullets), attributes, images: lines(f.images) }).eq('id', id));
  };
  return (
    <div className="card form" style={{ marginBottom: 12 }}>
      <h3>Product details (shown on the product page)</h3>
      <select value={id} onChange={(e) => pick(e.target.value)}>
        <option value="">Choose a product…</option>
        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      {id && <>
        <label>Description<textarea rows="3" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
        <label>Bullet points (one per line)<textarea rows="5" value={f.bullets} onChange={(e) => setF({ ...f, bullets: e.target.value })} /></label>
        <label>Details table (one per line, like  Material: Cotton)<textarea rows="4" value={f.attributes} onChange={(e) => setF({ ...f, attributes: e.target.value })} /></label>
        <label>Extra photo links (one per line, optional)<textarea rows="2" value={f.images} onChange={(e) => setF({ ...f, images: e.target.value })} /></label>
        <div><button className="btn" onClick={save}>Save details</button></div>
      </>}
      <p className="muted">Leave a field empty to use the default text. The main photo is the one uploaded in the table below.</p>
    </div>
  );
}

function Products({ products, run }) {
  const empty = { id: '', name: '', category: '', price: '', mrp: '', stock: '' };
  const [n, setN] = useState(empty);
  const [file, setFile] = useState(null);
  const [fk, setFk] = useState(0);
  const [busy, setBusy] = useState('');
  const upd = (id, patch) => run(supabase.from('products').update(patch).eq('id', id));
  const add = async () => {
    if (!n.id || !n.name || !n.price) return alert('ID, name and price are required');
    setBusy('new');
    const image_url = file ? await uploadImage(file, n.id) : null;
    if (file && !image_url) return setBusy('');
    await run(supabase.from('products').insert({ ...n, price: +n.price, mrp: +n.mrp || +n.price, stock: +n.stock || 0, image_url }));
    setN(empty); setFile(null); setFk(fk + 1); setBusy('');
  };
  const replace = async (p, f) => {
    setBusy(p.id);
    const url = await uploadImage(f, p.id);
    if (url) await upd(p.id, { image_url: url });
    setBusy('');
  };
  return <>
    <DetailsEditor products={products} run={run} />
    <BulkUpload products={products} run={run} />
    <div className="card form" style={{ marginBottom: 12 }}><h3>Add product</h3><div className="row">
      {Object.keys(n).map((k) => <input key={k} placeholder={k} value={n[k]} onChange={(e) => setN({ ...n, [k]: e.target.value })} />)}
      <input key={fk} type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} />
      <button className="btn" disabled={busy === 'new'} onClick={add}>{busy === 'new' ? 'Saving…' : 'Add'}</button></div>
      <p className="muted">Photo is optional: JPG, PNG or WebP, under 2 MB. Square photos look best.</p></div>
    <Table head={['Image', 'ID', 'Name', 'Price', 'Stock', 'Active', '']}>{products.map((p) => (
      <tr key={p.id}>
        <td>
          {p.image_url ? <img src={p.image_url} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, display: 'block', marginBottom: 4 }} /> : <span className="muted">No photo</span>}
          <input type="file" accept="image/*" style={{ width: 170 }} disabled={busy === p.id} onChange={(e) => e.target.files[0] && replace(p, e.target.files[0])} />
          {p.image_url && <button className="btn sm ghost" onClick={() => upd(p.id, { image_url: null })}>Remove photo</button>}
        </td>
        <td>{p.id}</td><td>{p.name}</td>
        <td><input style={{ width: 80 }} defaultValue={p.price} onBlur={(e) => +e.target.value !== p.price && upd(p.id, { price: +e.target.value })} /></td>
        <td><input style={{ width: 70 }} defaultValue={p.stock} onBlur={(e) => +e.target.value !== p.stock && upd(p.id, { stock: +e.target.value })} /></td>
        <td><input type="checkbox" checked={p.active} onChange={(e) => upd(p.id, { active: e.target.checked })} /></td>
        <td><button className="btn sm ghost" onClick={() => window.confirm('Delete product?') && run(supabase.from('products').delete().eq('id', p.id))}>Delete</button></td></tr>))}</Table>
  </>;
}

const customers = (orders, profiles) => profiles.filter((p) => p.role === 'customer').map((p) => {
  const mine = orders.filter((o) => o.user_id === p.id), paid = mine.filter(isSale);
  return { name: p.name, email: p.email, orders: mine.length, spent: paid.reduce((s, o) => s + o.total, 0), last: mine[0]?.created_at || '' };
});

function Customers({ orders, profiles }) {
  const rows = customers(orders, profiles).sort((a, b) => b.spent - a.spent);
  return <Table head={['Name', 'Email', 'Orders', 'Spent', 'Last order']}>{rows.map((c) => (
    <tr key={c.email}><td>{c.name}</td><td>{c.email}</td><td>{c.orders}</td><td>{inr(c.spent)}</td><td>{c.last ? new Date(c.last).toLocaleDateString('en-IN') : '-'}</td></tr>))}</Table>;
}

function Reports({ orders, products, profiles }) {
  const items = orders.flatMap((o) => o.items.map((i) => ({ order: o.id, date: o.created_at, product: i.name, qty: i.qty, price: i.price, payment: o.payment_status, status: o.status })));
  return <div className="cards">
    {[['Orders', () => csv('orders.csv', orders.map((o) => ({ id: o.id, date: o.created_at, customer: o.address?.name, phone: o.address?.phone, total: o.total, coupon: o.coupon, payment: o.payment_status, status: o.status, razorpay_payment_id: o.razorpay_payment_id })))],
      ['Items sold', () => csv('items.csv', items)], ['Products & stock', () => csv('products.csv', products)], ['Customers', () => csv('customers.csv', customers(orders, profiles))]]
      .map(([l, fn]) => <div className="card" key={l}><h3>{l}</h3><button className="btn sm" onClick={fn}>Download CSV</button></div>)}
  </div>;
}

function Coupons({ coupons, run }) {
  const [n, setN] = useState({ code: '', type: 'percent', value: '', min_order: '0' });
  const add = async () => {
    if (!n.code || !n.value) return alert('Code and value required');
    await run(supabase.from('coupons').insert({ ...n, code: n.code.toUpperCase(), value: +n.value, min_order: +n.min_order || 0 }));
    setN({ code: '', type: 'percent', value: '', min_order: '0' });
  };
  return <>
    <div className="card form" style={{ marginBottom: 12 }}><div className="row">
      <input placeholder="CODE" value={n.code} onChange={(e) => setN({ ...n, code: e.target.value })} />
      <select value={n.type} onChange={(e) => setN({ ...n, type: e.target.value })}><option value="percent">% off</option><option value="flat">₹ off</option></select>
      <input placeholder="value" value={n.value} onChange={(e) => setN({ ...n, value: e.target.value })} />
      <input placeholder="min order ₹" value={n.min_order} onChange={(e) => setN({ ...n, min_order: e.target.value })} />
      <button className="btn" onClick={add}>Add coupon</button></div></div>
    <Table head={['Code', 'Discount', 'Min order', 'Active', '']}>{coupons.map((c) => (
      <tr key={c.code}><td><b>{c.code}</b></td><td>{c.type === 'percent' ? c.value + '%' : inr(c.value)}</td><td>{inr(c.min_order)}</td>
        <td><input type="checkbox" checked={c.active} onChange={(e) => run(supabase.from('coupons').update({ active: e.target.checked }).eq('code', c.code))} /></td>
        <td><button className="btn sm ghost" onClick={() => run(supabase.from('coupons').delete().eq('code', c.code))}>Delete</button></td></tr>))}</Table>
  </>;
}
