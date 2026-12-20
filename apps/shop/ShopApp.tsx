import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import QRCode from "qrcode";
import {
  Link,
  Route,
  Routes,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { appPath } from "../../packages/shared/appconfig";
import {
  ArrowRight,
  Package,
  Receipt,
  Inbox,
  Plus,
  Wallet,
  Mic,
  Printer,
  Download,
  Sun,
  AlertTriangle,
  FileText,
  FileBarChart,
  QrCode,
} from "lucide-react";
import {
  useData,
  updateData,
  log,
  money,
  uid,
} from "../../packages/shared/store";
import type {
  Bill,
  Data,
  Medicine,
  Request as ShopRequest,
} from "../../packages/shared/store";
import {
  PageTitle,
  Badge,
  Empty,
  Steps,
  SearchBox,
  Modal,
  Back,
  ActionTile,
  Notice,
} from "../../packages/shared/ui";
import "./shop.css";

const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const day = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const expired = (m: Medicine) => m.expiry < day();
const soon = (m: Medicine) =>
  m.expiry <= day(new Date(Date.now() + 90 * 86400000));
const phoneOK = (s: string) => /^[6-9]\d{9}$/.test(s);
const CREDIT_LIMIT = 5000;
const balance = (d: Data, name: string) =>
  round(
    d.ledger
      .filter((e) => e.name.toLowerCase() === name.trim().toLowerCase())
      .reduce((s, e) => s + e.amount, 0),
  );
const errText = (e: unknown) =>
  e instanceof Error ? e.message : "Unable to save. Please try again.";
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Heading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <>
      <Back to={appPath("shop")}>My shop</Back>
      <PageTitle
        eyebrow="SHOP WORKSPACE"
        title={title}
        description={description}
        action={action}
      />
    </>
  );
}

function Dashboard() {
  const d = useData(),
    shop = d.shops[0];
  const bills = d.bills.filter(
    (b) => b.status === "active" && day(new Date(b.date)) === day(),
  );
  const requests = d.requests.filter(
    (r) =>
      r.shopId === shop.id && !["picked", "not_available"].includes(r.status),
  );
  const low = d.medicines.filter((m) => m.qty <= m.min).length;
  return (
    <div className="stack shop-dashboard">
      <div className="welcome-strip">
        <span className="icon-tile">
          <Sun />
        </span>
        <div>
          <b>Namaste, {shop.owner.split(" ")[0]}</b>
          <small>{shop.name} · {shop.city}</small>
        </div>
      </div>

      <button
        className={`shop-open ${shop.open ? "" : "is-closed"}`}
        aria-pressed={shop.open}
        onClick={() =>
          updateData((next) => {
            next.shops[0].open = !next.shops[0].open;
            next.shops[0].updatedAt = new Date().toISOString();
            log(
              next,
              `Shop ${next.shops[0].open ? "opened" : "closed"}`,
              "Shop",
            );
          })
        }
      >
        <span>
          <b>{shop.open ? "Dukan khuli hai" : "Dukan band hai"}</b>
          <small>Tap to change what customers see.</small>
        </span>
        <span className="shop-toggle">
          {shop.open ? "OPEN" : "CLOSED"} <i />
        </span>
      </button>

      <div className="shop-stats">
        <div>
          <span>Today's sales</span>
          <strong>{money(bills.reduce((s, b) => s + b.total, 0))}</strong>
          <small>Active bills, after discount</small>
        </div>
        <Link to="bills">
          <span>Bills made</span>
          <strong>{bills.length.toString().padStart(2, "0")}</strong>
          <small>
            View bill book <ArrowRight size={13} />
          </small>
        </Link>
        <Link to="requests">
          <span>Open requests</span>
          <strong>{requests.length.toString().padStart(2, "0")}</strong>
          <small>
            Reply to customers <ArrowRight size={13} />
          </small>
        </Link>
      </div>

      <div className="section-heading">
        <h2>What do you want to do?</h2>
      </div>
      <div className="action-grid">
        <ActionTile
          to="bill/new"
          icon={<Receipt />}
          title="New bill"
          hint="3 easy steps"
          primary
        />
        <ActionTile
          to="requests"
          icon={<Inbox />}
          title="Dawa requests"
          hint={`${requests.length} waiting`}
        />
        <ActionTile
          to="stock"
          icon={<Package />}
          title="Stock"
          hint={`${low} low stock`}
        />
        <ActionTile
          to="expiry"
          icon={<AlertTriangle />}
          title="Expiry"
          hint={`${d.medicines.filter(soon).length} alerts`}
        />
        <ActionTile
          to="bills"
          icon={<FileText />}
          title="Bill book"
          hint="Receipts"
        />
        <ActionTile
          to="udhaar"
          icon={<Wallet />}
          title="Udhaar"
          hint={money(d.ledger.reduce((s, e) => s + e.amount, 0))}
        />
        <ActionTile
          to="reports"
          icon={<FileBarChart />}
          title="Reports"
          hint="Sales & CSV"
        />
        <ActionTile
          to="qr"
          icon={<QrCode />}
          title="Shop QR"
          hint="Print & share"
        />
      </div>

      {requests.length > 0 && (
        <section className="card">
          <div className="section-heading">
            <h2>Latest requests</h2>
            <Link to="requests">
              See all <ArrowRight size={15} />
            </Link>
          </div>
          {requests.slice(0, 3).map((r) => (
            <Link key={r.id} to="requests" className="shop-inbox-row">
              <span className="shop-initial">{r.name.charAt(0)}</span>
              <div>
                <b>
                  {r.medicine} <span className="muted">x {r.qty}</span>
                </b>
                <small>
                  {r.name} {r.night ? "/ Overnight" : "/ Pickup"}
                </small>
              </div>
              <ArrowRight size={19} />
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}

function Stock({ expiryOnly = false }: { expiryOnly?: boolean }) {
  const d = useData(),
    [params] = useSearchParams();
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState(params.get("filter") || "all");
  const [adding, setAdding] = useState(false),
    [adjust, setAdjust] = useState<Medicine | null>(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const items = d.medicines
    .filter(
      (m) =>
        (!expiryOnly || soon(m)) &&
        (filter !== "low" || m.qty <= m.min) &&
        `${m.name} ${m.salt} ${m.company} ${m.batch}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      expiryOnly
        ? a.expiry.localeCompare(b.expiry)
        : a.name.localeCompare(b.name),
    );
  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const str = (k: string) => String(f.get(k) || "").trim(),
      num = (k: string) => Number(f.get(k));
    try {
      if (!str("name") || !str("batch") || !str("salt") || !str("company"))
        throw new Error("Medicine, salt, company and batch are required.");
      if (
        !Number.isFinite(num("price")) ||
        num("price") <= 0 ||
        round(num("price")) !== num("price") ||
        !Number.isInteger(num("qty")) ||
        num("qty") < 0 ||
        !Number.isInteger(num("min")) ||
        num("min") < 0 ||
        ![0, 5, 12, 18, 28].includes(num("gst"))
      )
        throw new Error(
          "Enter a positive rate with at most two decimals and whole, non-negative quantities.",
        );
      if (!/^\d{4}-\d{2}-\d{2}$/.test(str("expiry")) || str("expiry") < day())
        throw new Error("Enter a current or future expiry date.");
      updateData((next) => {
        if (
          next.medicines.some(
            (m) =>
              m.name.toLowerCase() === str("name").toLowerCase() &&
              m.batch.toLowerCase() === str("batch").toLowerCase(),
          )
        )
          throw new Error(
            "This medicine batch already exists. Adjust its stock instead.",
          );
        next.medicines.push({
          id: uid("MED"),
          name: str("name"),
          salt: str("salt"),
          company: str("company"),
          batch: str("batch"),
          expiry: str("expiry"),
          price: round(num("price")),
          qty: num("qty"),
          min: num("min"),
          gst: num("gst"),
          rx: f.has("rx"),
        });
        log(next, `Added medicine ${str("name")} / ${str("batch")}`, "Shop");
      });
      setAdding(false);
      setError("");
      setMessage("Medicine batch added to stock.");
    } catch (e) {
      setError(errText(e));
    }
  }
  function adjustStock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!adjust) return;
    const f = new FormData(e.currentTarget),
      delta = Number(f.get("delta")),
      reason = String(f.get("reason") || "").trim();
    try {
      if (!Number.isInteger(delta) || !delta || !reason)
        throw new Error("Enter a non-zero whole adjustment and a reason.");
      updateData((next) => {
        const m = next.medicines.find((m) => m.id === adjust.id);
        if (!m || m.qty + delta < 0)
          throw new Error(
            "Adjustment would make stock negative. Recheck the current stock.",
          );
        m.qty += delta;
        log(
          next,
          `Stock ${m.name} (${m.batch}): ${delta > 0 ? "+" : ""}${delta}. Reason: ${reason}`,
          "Shop",
        );
      });
      setAdjust(null);
      setError("");
      setMessage("Stock adjusted and reason recorded.");
    } catch (e) {
      setError(errText(e));
    }
  }
  return (
    <div className="stack">
      <Heading
        title={expiryOnly ? "Expiry watch" : "Your medicine shelf"}
        description={
          expiryOnly
            ? "Review batches expiring within 90 days. Expired stock cannot be billed."
            : "A clear view of every batch, every strip, every day."
        }
        action={
          !expiryOnly && (
            <button
              className="btn"
              onClick={() => {
                setError("");
                setAdding(true);
              }}
            >
              <Plus size={18} /> Add medicine
            </button>
          )
        }
      />
      {message && <Notice>{message}</Notice>}
      <div className="shop-toolbar">
        <SearchBox value={search} onChange={setSearch} />
        <Field label="Stock view">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All batches</option>
            <option value="low">Low stock only</option>
          </select>
        </Field>
      </div>
      <div className="shop-medicines">
        {items.map((m) => (
          <article className="card shop-med" key={m.id}>
            <div className="section-heading">
              <span className="icon-tile">
                <Package />
              </span>
              <Badge
                tone={expired(m) ? "red" : m.qty <= m.min ? "amber" : "green"}
              >
                {expired(m)
                  ? "Expired / blocked"
                  : m.qty <= m.min
                    ? "Low stock"
                    : "In stock"}
              </Badge>
            </div>
            <h3>
              {m.name} {m.rx && <Badge tone="amber">Rx</Badge>}
            </h3>
            <p className="muted">
              {m.salt}
              <br />
              {m.company}
            </p>
            <dl>
              <div>
                <dt>Batch</dt>
                <dd>{m.batch}</dd>
              </div>
              <div>
                <dt>Expires</dt>
                <dd>{m.expiry}</dd>
              </div>
              <div>
                <dt>Rate / GST incl.</dt>
                <dd>
                  {money(m.price)} / {m.gst}%
                </dd>
              </div>
              <div>
                <dt>Available / minimum</dt>
                <dd>
                  {m.qty} / {m.min}
                </dd>
              </div>
            </dl>
            <button
              className="btn secondary"
              onClick={() => {
                setAdjust(m);
                setError("");
              }}
            >
              Adjust stock
            </button>
          </article>
        ))}
      </div>
      {!items.length && (
        <Empty title="No matching batches">
          Try a different search or add a medicine.
        </Empty>
      )}
      {adding && (
        <Modal title="Add medicine batch" onClose={() => setAdding(false)}>
          <form className="stack" onSubmit={add}>
            {error && <Notice tone="error">{error}</Notice>}
            <div className="grid-2">
              {[
                ["name", "Medicine name"],
                ["salt", "Salt / composition"],
                ["company", "Company"],
                ["batch", "Batch number"],
              ].map(([name, label]) => (
                <Field label={label} key={name}>
                  <input name={name} required maxLength={100} />
                </Field>
              ))}
              <Field label="Expiry date">
                <input type="date" name="expiry" min={day()} required />
              </Field>
              <Field label="GST-inclusive unit rate">
                <input
                  type="number"
                  name="price"
                  min="0.01"
                  step="0.01"
                  required
                />
              </Field>
              <Field label="Quantity">
                <input type="number" name="qty" min="0" step="1" required />
              </Field>
              <Field label="Low-stock threshold">
                <input
                  type="number"
                  name="min"
                  min="0"
                  step="1"
                  defaultValue="10"
                  required
                />
              </Field>
              <Field label="GST %">
                <select name="gst" defaultValue="12">
                  {[0, 5, 12, 18, 28].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </Field>
            </div>
            <label>
              <input type="checkbox" name="rx" /> Prescription required (Rx)
            </label>
            <button className="btn">Save medicine</button>
          </form>
        </Modal>
      )}
      {adjust && (
        <Modal title={`Adjust ${adjust.name}`} onClose={() => setAdjust(null)}>
          <form className="stack" noValidate onSubmit={adjustStock}>
            <p>
              Batch {adjust.batch}. Current stock:{" "}
              {d.medicines.find((m) => m.id === adjust.id)?.qty}.
            </p>
            {error && <Notice tone="error">{error}</Notice>}
            <Field label="Change in quantity (+ to add, - to remove)">
              <input name="delta" type="number" step="1" required />
            </Field>
            <Field label="Reason">
              <textarea
                name="reason"
                required
                maxLength={300}
                placeholder="e.g. Received supplier delivery"
              />
            </Field>
            <button className="btn">Save adjustment</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

const statuses: [ShopRequest["status"], string][] = [
  ["available", "Hai"],
  ["not_available", "Nahi"],
  ["tomorrow", "Kal"],
  ["ready", "Ready"],
  ["picked", "Picked"],
];
function RequestCard({ r }: { r: ShopRequest }) {
  const [note, setNote] = useState(r.note),
    [saved, setSaved] = useState("");
  function save(status: ShopRequest["status"]) {
    updateData((d) => {
      const item = d.requests.find((x) => x.id === r.id);
      if (item) {
        item.status = status;
        item.note = note.trim();
        log(d, `Request ${r.id}: ${status}; ${note.trim()}`, "Shop");
      }
    });
    setSaved("Reply saved. Visible to the customer in this demo.");
  }
  return (
    <article className="card stack">
      <div className="section-heading">
        <div>
          <div className="eyebrow">
            {r.id} {r.night && "/ OVERNIGHT"}
          </div>
          <h3>
            {r.medicine} x {r.qty}
          </h3>
          <p className="muted">
            {r.name} / {r.phone}
          </p>
          <small>{new Date(r.createdAt).toLocaleString("en-IN")}</small>
        </div>
        <Badge>{r.status.replace("_", " ")}</Badge>
      </div>
      <Field label="Note to customer">
        <textarea
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Availability or pickup details"
        />
      </Field>
      <div className="row shop-wrap">
        {statuses.map(([status, title]) => (
          <button
            key={status}
            className={`btn ${r.status === status ? "" : "secondary"}`}
            onClick={() => save(status)}
          >
            {title}
          </button>
        ))}
        <button className="btn ghost" onClick={() => save(r.status)}>
          Save note
        </button>
      </div>
      {saved && <Notice>{saved}</Notice>}
    </article>
  );
}
function Requests() {
  const d = useData(),
    [filter, setFilter] = useState("open");
  const requests = d.requests.filter(
    (r) =>
      r.shopId === d.shops[0].id &&
      (filter === "all" || !["picked", "not_available"].includes(r.status)),
  );
  return (
    <div className="stack">
      <Heading
        title="Request inbox"
        description="A quick reply helps your customers plan their visit."
      />
      <Field label="Show requests">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="open">Open requests</option>
          <option value="all">All requests</option>
        </select>
      </Field>
      {requests.map((r) => (
        <RequestCard key={r.id} r={r} />
      ))}
      {!requests.length && (
        <Empty title="You're all caught up">
          Customer requests will appear here.
        </Empty>
      )}
    </div>
  );
}

function NewBill() {
  const d = useData(),
    navigate = useNavigate(),
    locked = useRef(false);
  const [step, setStep] = useState(0),
    [search, setSearch] = useState(""),
    [cart, setCart] = useState<Record<string, number>>({}),
    [mode, setMode] = useState("Cash"),
    [customer, setCustomer] = useState(""),
    [phone, setPhone] = useState(""),
    [discount, setDiscount] = useState("0"),
    [cash, setCash] = useState("0"),
    [upi, setUpi] = useState("0"),
    [debt, setDebt] = useState("0"),
    [error, setError] = useState(""),
    [voice, setVoice] = useState(false),
    [rxChecked, setRxChecked] = useState(false);
  const items = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ med: d.medicines.find((m) => m.id === id)!, qty }))
    .filter((i) => i.med);
  const subtotal = round(items.reduce((s, i) => s + i.med.price * i.qty, 0)),
    total = round(subtotal - Number(discount));
  const tax = round(
    items.reduce(
      (s, i) =>
        s +
        (i.med.price * i.qty * (subtotal ? total / subtotal : 0) * i.med.gst) /
          (100 + i.med.gst),
      0,
    ),
  );
  const payments =
    mode === "Mixed"
      ? [
          { mode: "Cash", amount: Number(cash) },
          { mode: "UPI", amount: Number(upi) },
          { mode: "Udhaar", amount: Number(debt) },
        ]
      : [{ mode, amount: total }];
  function validate(data: Data, full = false) {
    if (
      Object.values(cart).some(
        (qty) => !Number.isFinite(qty) || !Number.isInteger(qty) || qty < 0,
      )
    )
      throw new Error(
        "Medicine quantities must be whole, non-negative numbers.",
      );
    if (!items.length) throw new Error("Add at least one medicine.");
    for (const [id, qty] of Object.entries(cart).filter(([, q]) => q > 0)) {
      const m = data.medicines.find((m) => m.id === id);
      if (!m || expired(m) || !Number.isInteger(qty) || qty > m.qty)
        throw new Error(
          `${m?.name || "Medicine"}: check stock, quantity and expiry before billing.`,
        );
      const shown = items.find((i) => i.med.id === id);
      if (!shown || shown.med.price !== m.price || shown.med.gst !== m.gst)
        throw new Error("Medicine rate changed. Please review again.");
    }
    if (items.some((i) => i.med.rx) && !rxChecked)
      throw new Error(
        "Confirm that a valid prescription has been checked for Rx medicines.",
      );
    if (!full) return;
    if (
      !Number.isFinite(Number(discount)) ||
      Number(discount) < 0 ||
      Number(discount) > subtotal ||
      round(Number(discount)) !== Number(discount)
    )
      throw new Error(
        "Discount must be between zero and subtotal, with at most two decimals.",
      );
    if (
      payments.some(
        (p) =>
          !Number.isFinite(p.amount) ||
          p.amount < 0 ||
          round(p.amount) !== p.amount,
      ) ||
      round(payments.reduce((s, p) => s + p.amount, 0)) !== total
    )
      throw new Error(
        "Payment allocations must be non-negative, use at most two decimals, and add up exactly to the total.",
      );
    if (phone && !phoneOK(phone))
      throw new Error("Enter a valid 10-digit Indian mobile number.");
    const credit = payments.find((p) => p.mode === "Udhaar")?.amount || 0;
    if (credit > 0) {
      if (!customer.trim() || !phoneOK(phone))
        throw new Error("Udhaar needs a customer name and valid phone number.");
      if (balance(data, customer) + credit > CREDIT_LIMIT)
        throw new Error(
          `This exceeds the sample credit limit of ${money(CREDIT_LIMIT)} per customer name.`,
        );
    }
  }
  function next() {
    try {
      validate(d, step > 0);
      setError("");
      setStep(step + 1);
    } catch (e) {
      setError(errText(e));
    }
  }
  function save() {
    if (locked.current) return;
    locked.current = true;
    try {
      let billId = "";
      updateData((data) => {
        validate(data, true);
        const date = new Date(),
          y =
            date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1,
          prefix = `DDH-${String(y).slice(-2)}${String(y + 1).slice(-2)}-`;
        const seq =
          Math.max(
            0,
            ...data.bills
              .filter((b) => b.id.startsWith(prefix))
              .map((b) => Number(b.id.slice(prefix.length)) || 0),
          ) + 1;
        billId = prefix + String(seq).padStart(4, "0");
        if (data.bills.some((b) => b.id === billId))
          throw new Error("Bill number already exists. Please try again.");
        const bill: Bill = {
          id: billId,
          date: date.toISOString(),
          customer: customer.trim() || "Walk-in customer",
          phone,
          items: items.map(({ med, qty }) => ({
            medId: med.id,
            name: med.name,
            qty,
            rate: med.price,
            gst: med.gst,
          })),
          total,
          discount: Number(discount),
          payments: payments.filter((p) => p.amount > 0),
          status: "active",
        };
        for (const i of bill.items)
          data.medicines.find((m) => m.id === i.medId)!.qty -= i.qty;
        data.bills.unshift(bill);
        const credit =
          bill.payments.find((p) => p.mode === "Udhaar")?.amount || 0;
        if (credit > 0)
          data.ledger.push({
            id: uid("LED"),
            name: bill.customer,
            amount: credit,
            note: `Bill ${billId}; phone ${phone}`,
            date: bill.date,
          });
        log(data, `Saved bill ${billId} / ${money(total)}`, "Shop");
      });
      navigate(`${appPath("shop", "bills")}?receipt=${encodeURIComponent(billId)}`);
    } catch (e) {
      setError(errText(e));
      locked.current = false;
    }
  }
  return (
    <div className="stack">
      <Heading
        title="A new bill"
        description="Simple at the counter. Clear in your books."
      />
      <Steps step={step} labels={["Medicines", "Payment", "Review"]} />
      {error && <Notice tone="error">{error}</Notice>}
      {step === 0 && (
        <>
          {items.length ? (
            <div className="bag-bar">
              <span className="bag-icon" aria-hidden="true">
                <Package />
                <span className="bag-count">{items.length}</span>
              </span>
              <span className="bag-info">
                <b>
                  {items.length} dawai ·{" "}
                  {money(
                    items.reduce((sum, item) => sum + item.med.price * item.qty, 0),
                  )}
                </b>
                <small>Your bag — review then pay</small>
              </span>
              <button className="btn" onClick={next}>
                Aage badhein <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <div className="bag-empty">
              Bag khali hai — neeche se dawai add karein.
            </div>
          )}
          <div className="shop-toolbar">
            <SearchBox value={search} onChange={setSearch} />
            <button className="btn secondary" onClick={() => setVoice(true)}>
              <Mic size={18} /> Try demo voice
            </button>
          </div>
          <div className="card stack">
            {d.medicines
              .filter((m) =>
                `${m.name} ${m.salt} ${m.batch}`
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )
              .map((m) => (
                <div className="shop-bill-item" key={m.id}>
                  <div>
                    <b>
                      {m.name} {m.rx && <Badge tone="amber">Rx</Badge>}
                    </b>
                    <small>
                      {m.batch} / Exp {m.expiry} / {m.qty} available
                    </small>
                    <span>
                      {money(m.price)} <small>GST {m.gst}% included</small>
                    </span>
                  </div>
                  {expired(m) ? (
                    <Badge tone="red">Expired / blocked</Badge>
                  ) : (
                    <div className="qty-stepper">
                      <button
                        type="button"
                        aria-label={`Remove one ${m.name}`}
                        onClick={() => {
                          setCart({
                            ...cart,
                            [m.id]: Math.max(0, (cart[m.id] || 0) - 1),
                          });
                          setRxChecked(false);
                        }}
                      >
                        −
                      </button>
                      <input
                        aria-label={`Quantity for ${m.name} batch ${m.batch}`}
                        type="number"
                        min="0"
                        max={m.qty}
                        step="1"
                        value={cart[m.id] || 0}
                        onChange={(e) => {
                          setCart({ ...cart, [m.id]: Number(e.target.value) });
                          setRxChecked(false);
                        }}
                      />
                      <button
                        type="button"
                        aria-label={`Add one ${m.name}`}
                        onClick={() => {
                          setCart({
                            ...cart,
                            [m.id]: Math.min(m.qty, (cart[m.id] || 0) + 1),
                          });
                          setRxChecked(false);
                        }}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
          {items.some((i) => i.med.rx) && (
            <label className="notice">
              <input
                type="checkbox"
                checked={rxChecked}
                onChange={(e) => setRxChecked(e.target.checked)}
              />{" "}
              I checked a valid prescription for all Rx items.
            </label>
          )}
        </>
      )}
      {step === 1 && (
        <div className="card stack">
          <Notice>
            Demo only. UPI is a bookkeeping entry: no payment provider, QR code
            or real money transfer.
          </Notice>
          <div className="grid-2">
            <Field label="Payment method">
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                {["Cash", "UPI", "Udhaar", "Mixed"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Discount (rupees)">
              <input
                type="number"
                min="0"
                max={subtotal}
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </Field>
            <Field label="Customer name (required for udhaar)">
              <input
                value={customer}
                maxLength={100}
                autoComplete="name"
                onChange={(e) => setCustomer(e.target.value)}
              />
            </Field>
            <Field label="Mobile number (required for udhaar)">
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              />
            </Field>
          </div>
          {mode === "Mixed" && (
            <div className="grid-3">
              {[
                ["Cash", cash, setCash],
                ["UPI", upi, setUpi],
                ["Udhaar", debt, setDebt],
              ].map(([label, value, setter]) => (
                <Field key={String(label)} label={String(label)}>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={String(value)}
                    onChange={(e) =>
                      (setter as (s: string) => void)(e.target.value)
                    }
                  />
                </Field>
              ))}
            </div>
          )}
          <small className="muted">
            Sample credit limit: {money(CREDIT_LIMIT)}. Balances are grouped by
            customer name in the shared demo ledger.
          </small>
        </div>
      )}
      {step === 2 && (
        <div className="card stack">
          <h2>Check once. Save with confidence.</h2>
          <p>
            {customer || "Walk-in customer"} {phone && `/ ${phone}`}
          </p>
          {items.map((i) => (
            <div className="section-heading" key={i.med.id}>
              <span>
                {i.med.name} x {i.qty}
                <small className="muted"> / {i.med.batch}</small>
              </span>
              <b>{money(i.med.price * i.qty)}</b>
            </div>
          ))}
          <p>Discount: {money(Number(discount))}</p>
          <p>
            Taxable value: {money(total - tax)} / included GST: {money(tax)}
          </p>
          <p>
            Payment:{" "}
            {payments.map((p) => `${p.mode} ${money(p.amount)}`).join(" + ")}
          </p>
          <Notice>
            Saving deducts stock and records any udhaar together. Saved bills
            cannot be edited; cancel with a reason if needed.
          </Notice>
        </div>
      )}
      <div className="shop-checkout">
        <div>
          <small>
            {items.reduce((s, i) => s + i.qty, 0)} units / GST inclusive
          </small>
          <strong>{money(Number.isFinite(total) ? total : 0)}</strong>
        </div>
        <div className="row">
          {step > 0 && (
            <button
              className="btn secondary"
              onClick={() => {
                setStep(step - 1);
                setError("");
              }}
            >
              Back
            </button>
          )}
          <button className="btn" onClick={step === 2 ? save : next}>
            {step === 2 ? "Save bill" : "Continue"} <ArrowRight size={17} />
          </button>
        </div>
      </div>
      {voice && (
        <Modal title="Simulated voice input" onClose={() => setVoice(false)}>
          <div className="stack">
            <Notice>
              No microphone or API is used. This is a sample transcript.
            </Notice>
            <blockquote>"Add two Dolo 650"</blockquote>
            <p>
              Confirm to add 2 units from the first available Dolo 650 batch.
            </p>
            <button
              className="btn"
              onClick={() => {
                const m = d.medicines.find(
                  (m) =>
                    m.name.toLowerCase() === "dolo 650" &&
                    !expired(m) &&
                    m.qty >= (cart[m.id] || 0) + 2,
                );
                if (m) {
                  setCart({ ...cart, [m.id]: (cart[m.id] || 0) + 2 });
                  setError("");
                } else
                  setError("No suitable Dolo 650 batch has sufficient stock.");
                setVoice(false);
              }}
            >
              Confirm and add
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ReceiptView({ bill }: { bill: Bill }) {
  const d = useData(),
    subtotal = bill.items.reduce((s, i) => s + i.rate * i.qty, 0);
  const tax = round(
    bill.items.reduce(
      (s, i) =>
        s +
        (i.rate * i.qty * (subtotal ? bill.total / subtotal : 0) * i.gst) /
          (100 + i.gst),
      0,
    ),
  );
  return (
    <div className="shop-receipt">
      <div className="eyebrow">DEMO RECEIPT / NOT A TAX INVOICE</div>
      <h2>{d.shops[0].name}</h2>
      <p>
        {d.shops[0].address}
        <br />
        {d.shops[0].phone}
      </p>
      <hr />
      <b>
        {bill.id} / {bill.status.toUpperCase()}
      </b>
      <p>
        {new Date(bill.date).toLocaleString("en-IN")}
        <br />
        {bill.customer} {bill.phone}
      </p>
      {bill.items.map((i, index) => (
        <div className="section-heading" key={`${i.medId}-${index}`}>
          <span>
            {i.name}
            <small>
              {i.qty} x {money(i.rate)} / GST {i.gst}% incl.
            </small>
          </span>
          <b>{money(i.qty * i.rate)}</b>
        </div>
      ))}
      <hr />
      <p>
        Subtotal: {money(subtotal)}
        <br />
        Discount: {money(bill.discount)}
        <br />
        Taxable value: {money(bill.total - tax)}
        <br />
        Included GST: {money(tax)}
      </p>
      <h2>Total {money(bill.total)}</h2>
      {bill.payments.map((p) => (
        <p key={p.mode}>
          {p.mode}: {money(p.amount)}
        </p>
      ))}
      {bill.reason && <Notice>Cancelled: {bill.reason}</Notice>}
      <p className="muted">
        Thank you for choosing your neighbourhood pharmacy.
        <br />
        Demo only. No money collected.
      </p>
      <button className="btn shop-no-print" onClick={() => window.print()}>
        <Printer size={17} /> Print receipt
      </button>
    </div>
  );
}
function Bills() {
  const d = useData(),
    [params, setParams] = useSearchParams(),
    [search, setSearch] = useState(""),
    [cancel, setCancel] = useState<Bill | null>(null),
    [reason, setReason] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const receipt = d.bills.find((b) => b.id === params.get("receipt"));
  function cancelBill(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cancel) return;
    try {
      if (!reason.trim()) throw new Error("A cancellation reason is required.");
      updateData((next) => {
        const b = next.bills.find((b) => b.id === cancel.id);
        if (!b || b.status !== "active")
          throw new Error("This bill is already cancelled.");
        b.status = "cancelled";
        b.reason = reason.trim();
        for (const i of b.items) {
          const m = next.medicines.find((m) => m.id === i.medId);
          if (m) m.qty += i.qty;
        }
        const debt = b.payments
          .filter((p) => p.mode === "Udhaar")
          .reduce((s, p) => s + p.amount, 0);
        if (debt)
          next.ledger.push({
            id: uid("LED"),
            name: b.customer,
            amount: -debt,
            note: `Cancellation reversal ${b.id}: ${reason.trim()}`,
            date: new Date().toISOString(),
          });
        log(
          next,
          `Cancelled ${b.id}: ${reason.trim()}; stock restored, credit reversed`,
          "Shop",
        );
      });
      setCancel(null);
      setMessage(
        "Bill cancelled. Stock restored and udhaar reversed. No real refund was processed.",
      );
    } catch (e) {
      setError(errText(e));
    }
  }
  const matches = d.bills.filter((b) =>
    `${b.id} ${b.customer} ${b.phone}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <div className="stack">
      <Heading
        title="Your bill book"
        description="Every sale has a story. Keep its record intact."
        action={
          <Link className="btn" to={appPath("shop", "bill/new")}>
            <Plus size={18} /> New bill
          </Link>
        }
      />
      {message && <Notice>{message}</Notice>}
      <SearchBox
        value={search}
        onChange={setSearch}
        placeholder="Search bill number, customer or phone..."
      />
      {matches.map((b) => (
        <article className="card shop-bill-row" key={b.id}>
          <div>
            <b>{b.id}</b>
            <small>
              {b.customer} / {new Date(b.date).toLocaleDateString("en-IN")}
            </small>
            <Badge tone={b.status === "active" ? "green" : "red"}>
              {b.status}
            </Badge>
          </div>
          <strong>{money(b.total)}</strong>
          <div className="row shop-wrap">
            <button
              className="btn secondary"
              onClick={() => setParams({ receipt: b.id })}
            >
              Receipt
            </button>
            {b.status === "active" && (
              <button
                className="btn ghost"
                onClick={() => {
                  setCancel(b);
                  setReason("");
                  setError("");
                }}
              >
                Cancel bill
              </button>
            )}
          </div>
        </article>
      ))}
      {!matches.length && (
        <Empty title="No bills found">
          Make a new bill or try another search.
        </Empty>
      )}
      {receipt && (
        <Modal title="Bill receipt" onClose={() => setParams({})}>
          <ReceiptView bill={receipt} />
        </Modal>
      )}
      {cancel && (
        <Modal title={`Cancel ${cancel.id}?`} onClose={() => setCancel(null)}>
          <form className="stack" onSubmit={cancelBill}>
            <Notice>
              This keeps the bill, restores its stock and appends an udhaar
              reversal. If goods were not returned, do not cancel. Cash/UPI
              refunds must be handled separately; this demo moves no money.
            </Notice>
            {error && <Notice tone="error">{error}</Notice>}
            <Field label="Required cancellation reason">
              <textarea
                required
                value={reason}
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
            <button className="btn danger">Confirm cancellation</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Udhaar() {
  const d = useData(),
    [name, setName] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const names = Array.from(
    new Map(d.ledger.map((e) => [e.name.toLowerCase(), e.name])).values(),
  );
  function deposit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      amount = Number(f.get("amount")),
      note = String(f.get("note") || "").trim();
    try {
      if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        round(amount) !== amount ||
        !note
      )
        throw new Error(
          "Enter a positive amount with at most two decimals and a reference.",
        );
      updateData((next) => {
        if (amount > balance(next, name))
          throw new Error(
            "Deposit cannot exceed the current outstanding balance.",
          );
        next.ledger.push({
          id: uid("LED"),
          name,
          amount: -amount,
          note: `Deposit: ${note}`,
          date: new Date().toISOString(),
        });
        log(next, `Udhaar deposit ${money(amount)} / ${name}`, "Shop");
      });
      setName("");
      setMessage("Deposit recorded as a new ledger entry.");
      setError("");
    } catch (e) {
      setError(errText(e));
    }
  }
  return (
    <div className="stack">
      <Heading
        title="Udhaar, remembered"
        description="Clear balances. Small deposits. No overwritten history."
      />
      <Notice>
        Sample credit limit: {money(CREDIT_LIMIT)} per customer name. New debt
        is added through billing. Negative balances are customer credits,
        including cancellation reversals.
      </Notice>
      {message && <Notice>{message}</Notice>}
      <div className="grid-2">
        {names.map((n) => {
          const due = balance(d, n);
          return (
            <section className="card stack" key={n}>
              <div className="section-heading">
                <h3>{n}</h3>
                <strong>{money(due)}</strong>
              </div>
              <Badge tone={due > 0 ? "amber" : "green"}>
                {due > 0
                  ? "Outstanding"
                  : due < 0
                    ? "Customer credit"
                    : "Settled"}
              </Badge>
              {d.ledger
                .filter((e) => e.name.toLowerCase() === n.toLowerCase())
                .map((e) => (
                  <div className="shop-ledger-row" key={e.id}>
                    <div>
                      {e.note}
                      <small>{new Date(e.date).toLocaleString("en-IN")}</small>
                    </div>
                    <b>
                      {e.amount > 0 ? "+" : ""}
                      {money(e.amount)}
                    </b>
                  </div>
                ))}
              <button
                className="btn secondary"
                disabled={due <= 0}
                onClick={() => {
                  setName(n);
                  setError("");
                }}
              >
                Record deposit
              </button>
            </section>
          );
        })}
      </div>
      {!names.length && (
        <Empty title="No outstanding stories">
          Udhaar bills will create ledger entries here.
        </Empty>
      )}
      {name && (
        <Modal title={`Deposit / ${name}`} onClose={() => setName("")}>
          <form className="stack" onSubmit={deposit}>
            <p>
              Outstanding: {money(balance(d, name))}. Partial deposits are
              welcome.
            </p>
            {error && <Notice tone="error">{error}</Notice>}
            <Field label="Deposit amount">
              <input
                name="amount"
                type="number"
                min="0.01"
                max={balance(d, name)}
                step="0.01"
                required
              />
            </Field>
            <Field label="Payment reference / note">
              <input
                name="note"
                required
                maxLength={200}
                placeholder="e.g. Cash received at counter"
              />
            </Field>
            <Notice>
              This records a demo deposit only. It does not collect money.
            </Notice>
            <button className="btn">Save deposit</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Reports() {
  const d = useData(),
    [period, setPeriod] = useState("7");
  const days = Array.from({ length: Number(period) }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - Number(period) + 1 + i);
    return day(date);
  });
  const bills = d.bills.filter(
    (b) => b.status === "active" && days.includes(day(new Date(b.date))),
  );
  const total = round(bills.reduce((s, b) => s + b.total, 0)),
    credit = round(
      bills.reduce(
        (s, b) =>
          s +
          b.payments
            .filter((p) => p.mode === "Udhaar")
            .reduce((a, p) => a + p.amount, 0),
        0,
      ),
    );
  const points = days.map((date) => ({
      date,
      amount: bills
        .filter((b) => day(new Date(b.date)) === date)
        .reduce((s, b) => s + b.total, 0),
    })),
    max = Math.max(1, ...points.map((p) => p.amount));
  function download() {
    const cell = (v: string | number) =>
      `"${String(v)
        .replace(/^[=+@\-\t\r]/, "'$&")
        .replace(/"/g, '""')}"`;
    const rows = [
      ["Bill", "Date", "Customer", "Total", "Discount", "Payment", "Status"],
      ...bills.map((b) => [
        b.id,
        b.date,
        b.customer,
        b.total,
        b.discount,
        b.payments.map((p) => `${p.mode}: ${p.amount}`).join("; "),
        b.status,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        ["\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `shop-sales-${day()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="stack">
      <Heading
        title="The bigger picture"
        description="Computed from your active bills. Cancelled bills are excluded."
        action={
          <button className="btn secondary" onClick={download}>
            <Download size={17} /> Download CSV
          </button>
        }
      />
      <Field label="Reporting period">
        <select value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </Field>
      <div className="shop-stats">
        <div>
          <span>Net sales</span>
          <strong>{money(total)}</strong>
          <small>{bills.length} active bills</small>
        </div>
        <div>
          <span>Cash + UPI on bills</span>
          <strong>{money(total - credit)}</strong>
          <small>Excludes ledger deposits</small>
        </div>
        <div>
          <span>Udhaar on bills</span>
          <strong>{money(credit)}</strong>
          <small>Credit sales in this period</small>
        </div>
      </div>
      <section className="card">
        <h2>Sales, day by day</h2>
        <div
          className="shop-chart"
          role="img"
          aria-label={`Daily sales for the last ${period} days. Total ${money(total)}.`}
        >
          {points.map((p) => (
            <div key={p.date} title={`${p.date}: ${money(p.amount)}`}>
              <span
                style={{ height: `${Math.max(2, (p.amount / max) * 150)}px` }}
              />
              <small>{p.date.slice(8)}</small>
            </div>
          ))}
        </div>
        <details>
          <summary>View accessible daily totals</summary>
          {points.map((p) => (
            <p key={p.date}>
              {p.date}: {money(p.amount)}
            </p>
          ))}
        </details>
      </section>
      {!bills.length && (
        <Empty title="A fresh page">
          Saved bills will bring this report to life.
        </Empty>
      )}
    </div>
  );
}

function Settings() {
  const d = useData(),
    shop = d.shops[0],
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      value = (key: string) => String(f.get(key) || "").trim();
    try {
      if (
        ["name", "owner", "city", "address", "hours", "nextOpen"].some(
          (k) => !value(k),
        ) ||
        !phoneOK(value("phone"))
      )
        throw new Error(
          "Complete all fields and enter a valid 10-digit mobile number.",
        );
      updateData((next) => {
        Object.assign(next.shops[0], {
          name: value("name"),
          owner: value("owner"),
          city: value("city"),
          address: value("address"),
          hours: value("hours"),
          nextOpen: value("nextOpen"),
          phone: value("phone"),
          updatedAt: new Date().toISOString(),
        });
        log(next, "Updated shop profile and opening hours", "Shop");
      });
      setError("");
      setMessage(
        "Shop details saved. Customer-facing shop information is updated.",
      );
    } catch (e) {
      setError(errText(e));
    }
  }
  return (
    <div className="stack">
      <Heading
        title="Make it your shop"
        description="The details your neighbourhood relies on."
      />
      {message && <Notice>{message}</Notice>}
      <form className="card stack" onSubmit={save}>
        {error && <Notice tone="error">{error}</Notice>}
        <h2>Shop profile & hours</h2>
        <div className="grid-2">
          {(
            [
              ["name", "Shop name"],
              ["owner", "Owner name"],
              ["city", "City"],
              ["phone", "Shop mobile"],
              ["address", "Address"],
              ["hours", "Opening hours"],
              ["nextOpen", "Next opening time"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <input
                name={key}
                defaultValue={shop[key]}
                type={key === "phone" ? "tel" : "text"}
                required
                maxLength={key === "phone" ? 10 : 200}
              />
            </Field>
          ))}
        </div>
        <button className="btn">Save shop details</button>
      </form>
      <section className="card stack">
        <div className="section-heading">
          <h2>Your sample plan</h2>
          <Badge>{shop.subscription}</Badge>
        </div>
        <p>
          A sample subscription display, not a live subscription. Planned
          pricing: Rs 1,000/month plus applicable GST.
        </p>
        <Notice>
          No checkout, automatic renewal or billing integration. No money is
          charged in this demo.
        </Notice>
      </section>
    </div>
  );
}

function ShopQr() {
  const d = useData();
  const shop = d.shops[0];
  const [png, setPng] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/customer/s/${shop.id}`;
  useEffect(() => {
    let alive = true;
    setError("");
    QRCode.toDataURL(link, {
      width: 720,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#0b3b2e", light: "#fffefb" },
    })
      .then((url) => { if (alive) setPng(url); })
      .catch(() => { if (alive) setError("Could not generate the QR image. Copy the link instead."); });
    return () => { alive = false; };
  }, [link]);
  function copy() {
    navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => setCopied(false));
  }
  function download() {
    if (!png) return;
    const a = document.createElement("a");
    a.href = png;
    a.download = `dawai-dukan-${shop.id}-qr.png`;
    a.click();
  }
  return (
    <div className="stack">
      <Heading
        title="Shop QR"
        description="Print this at your counter. Customers scan it to open your shop page — no app install or login."
      />
      <div className="shop-qr-layout">
        <section className="card shop-qr-card">
          <div className="shop-qr-brand">
            <span className="shop-qr-mark">+</span>
            <div><strong>Scan to open</strong><small>{shop.name}</small></div>
          </div>
          {png ? (
            <img src={png} alt={`QR code that opens the public page for ${shop.name}`} className="shop-qr-image" />
          ) : (
            <div className="shop-qr-placeholder">{error || "Preparing your QR…"}</div>
          )}
          <p className="muted">Point a phone camera at the code. It opens your public shop page with stock search, timings and the request form.</p>
          <code className="shop-qr-link">{link}</code>
          <div className="row shop-wrap">
            <button className="btn secondary" onClick={copy}>{copied ? "Link copied" : "Copy link"}</button>
            <button className="btn" onClick={download} disabled={!png}><Download size={17} /> Download PNG</button>
            <button className="btn ghost" onClick={() => window.print()}>Print</button>
          </div>
        </section>
        <section className="card stack shop-qr-help">
          <h2>Put it where people look</h2>
          <div className="shop-qr-tip"><span>1</span><p>Print and place it at the billing counter or shop entrance.</p></div>
          <div className="shop-qr-tip"><span>2</span><p>Customers scan with their own camera. No login is needed.</p></div>
          <div className="shop-qr-tip"><span>3</span><p>Requests and overnight messages arrive in your Request inbox.</p></div>
          <Notice>Demo page only. Anyone with the link opens sample shop data in their own browser. No live shop or database is connected.</Notice>
        </section>
      </div>
    </div>
  );
}

export default function ShopApp() {
  return (
    <div className="shop-app">
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="stock" element={<Stock />} />
        <Route path="expiry" element={<Stock expiryOnly />} />
        <Route path="requests" element={<Requests />} />
        <Route path="bill/new" element={<NewBill />} />
        <Route path="bills" element={<Bills />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="qr" element={<ShopQr />} />
        <Route path="udhaar" element={<Udhaar />} />
        <Route
          path="*"
          element={
            <div className="stack">
              <AlertTriangle />
              <Heading
                title="Page not found"
                description="Return to your shop dashboard to continue."
              />
            </div>
          }
        />
      </Routes>
    </div>
  );
}
