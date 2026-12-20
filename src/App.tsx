import { createPortal } from "react-dom";
import {
  Component,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  Clock3,
  Download,
  FileBarChart,
  FileText,
  HeartHandshake,
  Home,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  MoreVertical,
  Package,
  Pill,
  QrCode,
  Receipt,
  RotateCcw,
  ScrollText,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  User,
  Wallet,
  X,
} from "lucide-react";
import CustomerApp from "../apps/customer/CustomerApp";
import ShopApp from "../apps/shop/ShopApp";
import AdminApp from "../apps/admin/AdminApp";
import {
  getStorageError,
  isEmergency,
  log,
  resetDemo,
  uid,
  updateData,
  useData,
  type Role,
} from "../packages/shared/store";
import { Badge, Modal, Notice, PageTitle } from "../packages/shared/ui";
import { appPath, singleRole } from "../packages/shared/appconfig";
import { asset } from "../packages/shared/asset";

const names: Record<Role, string> = {
  customer: "Customer",
  shop: "Shop owner",
  admin: "Super admin",
};
type MenuItem = {
  path: string;
  title: string;
  hint: string;
  icon: ReactNode;
};
const menus: Record<Role, MenuItem[]> = {
  customer: [
    { path: "", title: "Shop", hint: "Your pharmacy", icon: <Home /> },
    { path: "search", title: "Find", hint: "Search dawa", icon: <Search /> },
    { path: "request", title: "Request", hint: "3 easy steps", icon: <Pill /> },
    { path: "requests", title: "My requests", hint: "Track replies", icon: <Inbox /> },
    { path: "reviews", title: "Reviews", hint: "Ratings", icon: <Star /> },
    { path: "timings", title: "Timings", hint: "Open / closed", icon: <Clock3 /> },
  ],
  shop: [
    { path: "", title: "Home", hint: "Today at a glance", icon: <LayoutDashboard /> },
    { path: "bill/new", title: "New bill", hint: "3 easy steps", icon: <Receipt /> },
    { path: "requests", title: "Requests", hint: "Customer dawa", icon: <Inbox /> },
    { path: "stock", title: "Stock", hint: "Medicines", icon: <Package /> },
    { path: "expiry", title: "Expiry", hint: "Batch alerts", icon: <AlertTriangle /> },
    { path: "bills", title: "Bill book", hint: "Receipts", icon: <FileText /> },
    { path: "udhaar", title: "Udhaar", hint: "Credit khaata", icon: <Wallet /> },
    { path: "reports", title: "Reports", hint: "Sales & CSV", icon: <FileBarChart /> },
    { path: "qr", title: "Shop QR", hint: "Share shop", icon: <QrCode /> },
    { path: "settings", title: "Settings", hint: "Shop details", icon: <SettingsIcon /> },
  ],
  admin: [
    { path: "", title: "Home", hint: "Overview", icon: <LayoutDashboard /> },
    { path: "shops", title: "Shops", hint: "Directory", icon: <Building2 /> },
    { path: "tickets", title: "Support", hint: "Tickets", icon: <LifeBuoy /> },
    { path: "reports", title: "Reports", hint: "Exports", icon: <FileBarChart /> },
    { path: "cities", title: "Cities", hint: "Availability", icon: <MapPin /> },
    { path: "policies", title: "Policies", hint: "Drafts", icon: <ScrollText /> },
    { path: "rights", title: "Data rights", hint: "Requests", icon: <ShieldCheck /> },
    { path: "logs", title: "Audit trail", hint: "Activity", icon: <SlidersHorizontal /> },
  ],
};
const bottomNav: Record<Role, MenuItem[]> = {
  customer: [
    { path: "", title: "Home", hint: "", icon: <Home /> },
    { path: "search", title: "Find", hint: "", icon: <Search /> },
    { path: "request", title: "Request", hint: "", icon: <Pill /> },
    { path: "requests", title: "Requests", hint: "", icon: <Inbox /> },
  ],
  shop: [
    { path: "", title: "Home", hint: "", icon: <Home /> },
    { path: "bill/new", title: "Bill", hint: "", icon: <Receipt /> },
    { path: "stock", title: "Stock", hint: "", icon: <Package /> },
    { path: "udhaar", title: "Udhaar", hint: "", icon: <Wallet /> },
  ],
  admin: [
    { path: "", title: "Home", hint: "", icon: <Home /> },
    { path: "shops", title: "Shops", hint: "", icon: <Building2 /> },
    { path: "tickets", title: "Support", hint: "", icon: <LifeBuoy /> },
    { path: "reports", title: "Reports", hint: "", icon: <FileBarChart /> },
  ],
};
function roleIcon(role: Role) {
  if (role === "customer") return <Pill />;
  if (role === "shop") return <Package />;
  return <ShieldCheck />;
}
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Demo remains available without persistent preferences. */
  }
}
function Logo() {
  return (
    <span className="brand">
      <img src={asset("brand.svg")} width="43" height="43" alt="" />
      <span>
        Dawai Dukan
        <span>
          HELPER <i>Care, connected.</i>
        </span>
      </span>
    </span>
  );
}
function Splash({ role }: { role: Role }) {
  const [shown, setShown] = useState(() => {
    try {
      return !sessionStorage.getItem(`ddh-splash-${role}`);
    } catch {
      return true;
    }
  });
  useEffect(() => {
    const id = setTimeout(
      () => {
        setShown(false);
        try {
          sessionStorage.setItem(`ddh-splash-${role}`, "1");
        } catch {
          /* No persistence needed. */
        }
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 150 : 1000,
    );
    return () => clearTimeout(id);
  }, [role]);
  return shown ? (
    <div
      className="splash"
      role="status"
      aria-label="Opening Dawai Dukan Helper"
    >
      <Logo />
      <p>A little closer to better care.</p>
      <div className="splash-progress">
        <span />
      </div>
      <small>{names[role]} · Demo mode</small>
    </div>
  ) : null;
}
function Login({ role, onLogin }: { role: Role; onLogin: () => void }) {
  const navigate = useNavigate(),
    location = useLocation(),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState("");
  const usernameDemo =
    role === "admin"
      ? "admin@demo.local"
      : role === "shop"
        ? "9876501234"
        : "customer@demo.local";
  function submit(e: FormEvent) {
    e.preventDefault();
    if (username.trim() !== usernameDemo || password !== "Demo1234") {
      setError("These details do not match. Use the sample credentials below.");
      return;
    }
    write(`ddh-session-${role}`, "demo");
    onLogin();
    const loginPath = appPath(role, "login");
    const here = location.pathname.replace(loginPath, "").replace(/\/$/, "");
    navigate(here && here !== "/login" ? here : appPath(role), { replace: true });
  }
  return (
    <section className="login-layout">
      <div className="login-story">
        <div className="eyebrow">YOUR NEIGHBOURHOOD. BETTER CONNECTED.</div>
        <h1>
          {role === "shop" ? (
            <>
              Less paperwork.
              <br />
              More time for people.
            </>
          ) : role === "admin" ? (
            <>
              A little oversight.
              <br />A lot of possibility.
            </>
          ) : (
            <>
              Your local pharmacy,
              <br />a little closer.
            </>
          )}
        </h1>
        <p>
          A simpler everyday companion for customers and the people who care for
          them.
        </p>
        <img
          src={asset("images/pharmacy.webp")}
          alt="Representative pharmacy interior"
        />
        <span>Representative image · Sample shops only</span>
      </div>
      <div className="card login-card">
        <span className="icon-tile">
          <ShieldCheck />
        </span>
        <PageTitle
          eyebrow={`${names[role]} ACCESS`}
          title="A warm welcome back."
          description="Explore a local demo. No real account is needed."
        />
        <form className="stack" onSubmit={submit}>
          <label className="field">
            {role === "shop" ? "Mobile number" : "Demo email"}
            <input
              autoComplete="username"
              inputMode={role === "shop" ? "numeric" : "email"}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label className="field">
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <Notice tone="error">{error}</Notice>}
          <button className="btn">
            Enter demo workspace <ArrowRight size={18} />
          </button>
        </form>
        <div className="demo-credentials">
          <strong>Your sample credentials</strong>
          <span>{usernameDemo}</span>
          <code>Demo1234</code>
          <button
            className="btn secondary"
            onClick={() => {
              setUsername(usernameDemo);
              setPassword("Demo1234");
              setError("");
            }}
          >
            Fill demo details
          </button>
        </div>
        {role === "customer" && (
          <Link className="back-link" to={appPath("customer")}>
            Continue without login <ArrowRight size={16} />
          </Link>
        )}
        <small className="muted">
          Local UI access only. This is not secure production authentication.
        </small>
      </div>
    </section>
  );
}
function CookieBanner({
  openSettings,
  changed,
}: {
  openSettings: () => void;
  changed: number;
}) {
  const [choice, setChoice] = useState(read("ddh-cookies"));
  useEffect(() => setChoice(read("ddh-cookies")), [changed]);
  if (choice) return null;
  return (
    <aside className="cookie-card" aria-label="Cookie and storage choices">
      <span className="cookie-symbol">
        <ShieldCheck size={23} />
      </span>
      <div>
        <strong>Your privacy, your choice.</strong>
        <p>
          Only local storage keeps this demo running. No analytics, tracking or
          external services.
        </p>
      </div>
      <div className="cookie-actions">
        <button
          className="btn secondary"
          onClick={() => {
            write("ddh-cookies", "essential");
            setChoice("essential");
          }}
        >
          Reject optional
        </button>
        <button className="btn ghost" onClick={openSettings}>
          Choose
        </button>
        <button
          className="btn"
          onClick={() => {
            write("ddh-cookies", "all");
            setChoice("all");
          }}
        >
          Accept all
        </button>
      </div>
    </aside>
  );
}
function Chat({ role }: { role: Role }) {
  const data = useData(),
    [text, setText] = useState(""),
    [reply, setReply] = useState(""),
    [emergency, setEmergency] = useState(false),
    [message, setMessage] = useState("");
  const faqs: [string, string][] = [
    [
      "Dawa hai?",
      "Search the demo catalogue, then send a request. Only the shop can confirm availability. We do not recommend medicines.",
    ],
    [
      "Dukan kab khulti hai?",
      `${data.shops[0].name}: ${data.shops[0].hours}. Check its portfolio for the manual open/closed status.`,
    ],
    [
      "Mera request kahan hai?",
      "Open My requests from your profile menu. Shop replies appear there in this browser.",
    ],
    [
      "Bill kaise banayein?",
      "Shop workspace: New bill > Items > Payment > Review & save. A valid prescription must be checked for Rx items.",
    ],
    [
      "Udhaar kaise?",
      "Choose Udhaar at billing, enter customer details, then review. Record partial deposits in Udhaar accounts. No reminder is sent.",
    ],
    [
      "Support kab milega?",
      "Live-service target: first reply in 24 hours, resolution in 72 hours. This is only a demo. You can reply yourself in the Admin support desk.",
    ],
  ];
  function check(value: string) {
    const urgent = isEmergency(value);
    setEmergency(urgent);
    return urgent;
  }
  function send(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    if (check(text)) {
      setReply("");
      return;
    }
    const q = text.toLowerCase();
    setReply(
      q.includes("bill")
        ? faqs[3][1]
        : q.includes("udhaar")
          ? faqs[4][1]
          : q.includes("time") || q.includes("khul")
            ? faqs[1][1]
            : q.includes("request")
              ? faqs[2][1]
              : "I can help with app features, not medical questions. Choose a topic or create a demo ticket for the admin.",
    );
  }
  function ticket() {
    if (!text.trim()) {
      setMessage("Write your question before creating a ticket.");
      return;
    }
    if (check(text)) {
      setReply("");
      return;
    }
    const id = uid("SUP");
    updateData((d) => {
      d.tickets.unshift({
        id,
        subject: text.trim().slice(0, 200),
        role,
        status: "new",
        createdAt: new Date().toISOString(),
        messages: [
          { from: role, text: text.trim(), at: new Date().toISOString() },
        ],
      });
      log(d, `Support ticket ${id} created`, role);
    });
    setMessage(
      `${id} created locally. Open the Admin support desk to simulate a reply.`,
    );
    setText("");
    setReply("");
  }
  return (
    <div className="stack">
      <div className="help-intro">
        <span className="icon-tile">
          <HeartHandshake />
        </span>
        <h2>A little help goes a long way.</h2>
        <p className="muted">Rule-based help. No AI, no medical advice.</p>
      </div>
      <div className="faq-chips">
        {faqs.map(([q, a]) => (
          <button
            className="btn secondary"
            key={q}
            onClick={() => {
              if (check(text)) return;
              setReply(a);
            }}
          >
            {q}
          </button>
        ))}
      </div>
      <form onSubmit={send} className="stack">
        <label className="field">
          How can we help?
          <textarea
            value={text}
            maxLength={1000}
            onChange={(e) => {
              setText(e.target.value);
              check(e.target.value);
              setReply("");
              setMessage("");
            }}
            placeholder="Ask about a request, billing or using the app..."
          />
        </label>
        {emergency ? (
          <div className="emergency" role="alert">
            <h2>Call 108 or 112 now</h2>
            <p>
              This app is not emergency care. Do not wait for a shop or support
              reply. No support ticket has been created.
            </p>
            <div className="row">
              <a className="btn danger" href="tel:108">
                Call 108
              </a>
              <a className="btn danger" href="tel:112">
                Call 112
              </a>
            </div>
          </div>
        ) : (
          <div className="row">
            <button className="btn">
              Get help <ArrowRight size={17} />
            </button>
            <button className="btn secondary" type="button" onClick={ticket}>
              Talk to admin
            </button>
          </div>
        )}
      </form>
      {reply && <Notice>{reply}</Notice>}
      {message && <Notice>{message}</Notice>}
      <div className="section-heading">
        <h3>Your demo support tickets</h3>
        <Badge>{data.tickets.filter((t) => t.role === role).length}</Badge>
      </div>
      {data.tickets
        .filter((t) => t.role === role)
        .map((t) => (
          <article className="ticket-mini" key={t.id}>
            <div className="section-heading">
              <strong>{t.subject}</strong>
              <Badge>{t.status}</Badge>
            </div>
            <small className="muted">{t.id}</small>
            {t.messages.map((m, i) => (
              <p key={i}>
                <b>{m.from === "admin" ? "Admin" : "You"}:</b> {m.text}
              </p>
            ))}
          </article>
        ))}
    </div>
  );
}
function Help({ role }: { role: Role }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [downloaded, setDownloaded] = useState(false);
  async function guide() {
    setBusy(true);
    setError("");
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF();
      pdf.setFontSize(20);
      pdf.text("Dawai Dukan Helper", 20, 25);
      pdf.setFontSize(12);
      const lines = [
        `${names[role]} demo guide / v1.0`,
        "",
        ...(role === "customer"
          ? [
              "1. Open /customer/s/sharma to visit a shop without login.",
              "2. Search a medicine, then choose Request availability.",
              "3. Enter details and age/guardian consent; review and send.",
              "4. Open My requests to see shop replies and pickup updates.",
              "5. Change optional consent in Profile; use My data for rights.",
            ]
          : role === "shop"
            ? [
                "1. Sign in using the sample credentials on the login screen.",
                "2. Toggle open/closed from the dashboard.",
                "3. Review overnight requests and reply with availability.",
                "4. Add stock with a batch and expiry; review expiry alerts.",
                "5. New bill: select items, payment and then review/save.",
                "6. Use Bill book to print or cancel with a reason.",
                "7. Record partial deposits in Udhaar and export reports.",
              ]
            : [
                "1. Sign in with the displayed demo admin credentials.",
                "2. Open shop details and record an access reason.",
                "3. Answer support tickets; review overdue filters.",
                "4. Manage cities, policy drafts and data-rights requests.",
                "5. Audit logs record local changes. Export reports as CSV.",
              ]),
        "",
        "No backend, notifications, real payments or medical advice.",
        "Use Help for rule-based FAQs and a local support ticket.",
        "Emergency: call 108 or 112 now. Do not wait for a ticket.",
        "All sample data is local to this browser.",
      ];
      let y = 42;
      lines.forEach((line) => {
        const wrapped = pdf.splitTextToSize(line, 170);
        pdf.text(wrapped, 20, y);
        y += wrapped.length * 7;
      });
      pdf.save(`dawai-${role}-guide.pdf`);
      setDownloaded(true);
    } catch {
      setError(
        "Could not create the guide. Try again or use the on-screen help.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <PageTitle
        eyebrow="A HELPING HAND"
        title="Let's make it simple."
        description="Practical help for your everyday tasks."
        action={
          <button className="btn secondary" onClick={guide} disabled={busy}>
            <Download size={17} />
            {busy ? "Preparing..." : "Download guide PDF"}
          </button>
        }
      />
      {error && <Notice tone="error">{error}</Notice>}
      {downloaded && (
        <Notice>Guide prepared. Check your browser downloads.</Notice>
      )}
      <div className="card">
        <Chat role={role} />
      </div>
    </div>
  );
}
function Privacy({ role }: { role: Role }) {
  const d = useData(),
    [kind, setKind] = useState("Access"),
    [message, setMessage] = useState(""),
    [confirm, setConfirm] = useState(false);
  function request() {
    updateData((data) => {
      const id = uid("DR");
      data.rights.unshift({
        id,
        type: kind,
        name: role === "customer" ? data.profile.name : names[role],
        status: "received",
        createdAt: new Date().toISOString(),
      });
      if (kind === "Withdraw consent") {
        data.profile.whatsapp = false;
        data.profile.marketing = false;
      }
      log(data, `Data-rights ${kind} requested`, role);
    });
    setMessage(
      "Request recorded locally. Track it in the Admin data-rights screen. No production data is changed.",
    );
    setConfirm(false);
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              profile: d.profile,
              requests: d.requests.filter((r) => r.phone === d.profile.phone),
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-demo-data.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Your local demo-data export is ready.");
  }
  return (
    <div className="stack">
      <PageTitle
        eyebrow="YOUR DATA, YOUR CHOICE"
        title="Privacy, without the fine print."
        description="This frontend demo stores data in your browser only. All policies are drafts pending legal review."
      />
      <div className="grid-2">
        <section className="card stack">
          <ShieldCheck className="feature-icon" />
          <h2>My data</h2>
          <p className="muted">
            Ask to access, correct or erase personal data, or withdraw consent.
            Erasure is a request, not an automatic deletion of legal records.
          </p>
          <label className="field">
            Request type
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {["Access", "Correction", "Erasure", "Withdraw consent"].map(
                (v) => (
                  <option key={v}>{v}</option>
                ),
              )}
            </select>
          </label>
          <button className="btn" onClick={() => setConfirm(true)}>
            Review data request
          </button>
          <button className="btn secondary" onClick={download}>
            <Download size={17} />
            Export my demo data
          </button>
          {message && <Notice>{message}</Notice>}
        </section>
        <section className="card stack">
          <h2>Privacy by default</h2>
          <p>
            No analytics, third-party trackers, external notifications or
            backend calls.
          </p>
          <p>
            WhatsApp and marketing choices start unchecked. Voice input is a
            simulated transcript and always asks for your confirmation.
          </p>
          <Link className="btn secondary" to={appPath(role, "profile")}>
            Manage my choices <ArrowRight size={17} />
          </Link>
          <div className="notice">
            Grievance officer: not appointed for this prototype. No live contact
            details. Use Help to create a local demonstration grievance ticket.
          </div>
        </section>
      </div>
      {d.policies.map((p) => (
        <article className="card stack" key={p.title}>
          <div className="section-heading">
            <h2>{p.title}</h2>
            <Badge tone="amber">Draft v{p.version}</Badge>
          </div>
          <p>{p.text}</p>
        </article>
      ))}
      {confirm && (
        <Modal
          title={`Submit ${kind.toLowerCase()} request?`}
          onClose={() => setConfirm(false)}
        >
          <p>
            This creates a local record for demo admin review. It does not
            contact any real organisation.
          </p>
          <button className="btn" onClick={request}>
            Confirm request
          </button>
        </Modal>
      )}
    </div>
  );
}
function Profile({ role }: { role: Role }) {
  const d = useData(),
    [name, setName] = useState(
      role === "customer"
        ? d.profile.name
        : role === "shop"
          ? d.shops[0].owner
          : "Demo administrator",
    ),
    [phone, setPhone] = useState(d.profile.phone),
    [wa, setWa] = useState(d.profile.whatsapp),
    [marketing, setMarketing] = useState(d.profile.marketing),
    [message, setMessage] = useState("");
  function save(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || !/^[6-9]\d{9}$/.test(phone)) {
      setMessage("Enter a name and a valid 10-digit Indian mobile number.");
      return;
    }
    updateData((data) => {
      if (role === "customer")
        data.profile = { name: name.trim(), phone, whatsapp: wa, marketing };
      else if (role === "shop") {
        data.shops[0].owner = name.trim();
        data.shops[0].phone = phone;
      }
      log(data, "Profile / consent updated (policy v1.0)", role);
    });
    setMessage(
      role === "admin"
        ? "Demo preferences recorded. No real administrator profile is changed."
        : "Profile and consent choices saved locally.",
    );
  }
  return (
    <div className="stack narrow">
      <PageTitle
        eyebrow="MAKE YOURSELF AT HOME"
        title="Your profile & choices"
        description="Use sample information only. This is not a live account."
      />
      <form className="card stack" onSubmit={save}>
        <span className="profile-large">
          <User size={30} />
        </span>
        <label className="field">
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label className="field">
          Mobile number
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            maxLength={10}
            required
          />
        </label>
        {role === "customer" && (
          <>
            <h3>Optional preferences</h3>
            <label className="check-label">
              <input
                type="checkbox"
                checked={wa}
                onChange={(e) => setWa(e.target.checked)}
              />
              I am 18+ and want WhatsApp reminders (simulation only).
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={marketing}
                onChange={(e) => setMarketing(e.target.checked)}
              />
              I am 18+ and consent to marketing (simulation only).
            </label>
            <small className="muted">
              Nothing is sent. You may withdraw either choice at any time.
            </small>
          </>
        )}
        <button className="btn">Save profile</button>
        {message && <Notice>{message}</Notice>}
      </form>
      <Link className="btn secondary" to={appPath(role, "privacy")}>
        My data & privacy rights <ArrowRight size={17} />
      </Link>
    </div>
  );
}
function Shell({ role }: { role: Role }) {
  const location = useLocation(),
    navigate = useNavigate(),
    data = useData();
  const [menu, setMenu] = useState(false),
    [cookies, setCookies] = useState(false),
    [optional, setOptional] = useState(false),
    [cookieChanged, setCookieChanged] = useState(0),
    [reset, setReset] = useState(false),
    [authenticated, setAuthenticated] = useState(
      read(`ddh-session-${role}`) === "demo",
    ),
    [large, setLarge] = useState(read("ddh-large-text") === "1");
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
    document.title = `${names[role]} | Dawai Dukan Helper`;
  }, [location.pathname, role]);
  useEffect(() => {
    document.documentElement.style.fontSize = large ? "18px" : "16px";
    write("ddh-large-text", large ? "1" : "0");
  }, [large]);
  const login = location.pathname === appPath(role, "login");
  const gated = role !== "customer" && !authenticated;
  const profileName =
    role === "customer"
      ? data.profile.name.split(" ")[0]
      : role === "shop"
        ? data.shops[0].owner.split(" ")[0]
        : "Admin";
  return (
    <>
      <Splash role={role} />
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="app-header">
        <span className="app-header-blob" aria-hidden="true" />
        <div className="app-header-inner">
          <Link
            className="app-header-brand"
            to={appPath(role)}
            aria-label="Dawai Dukan Helper home"
          >
            <span className="app-header-icon">{roleIcon(role)}</span>
            <span className="app-header-text">
              <small>Dawai Dukan</small>
              <b>{names[role]}</b>
            </span>
          </Link>
          <div ref={menuRef} className="menu-wrap">
            <button
              className="app-header-menu"
              aria-label="Open profile menu"
              aria-expanded={menu}
              aria-controls="main-menu"
              onClick={() => setMenu(!menu)}
            >
              <span className="avatar">
                {role === "shop" ? (
                  <img src={asset("images/doctor-avatar.webp")} alt="" />
                ) : (
                  <User />
                )}
              </span>
              <span className="profile-name">{profileName}</span>
              <MoreVertical />
            </button>
              {menu &&
                createPortal(
                  <>
                    <div className="menu-scrim" onClick={() => setMenu(false)} />
                    <nav
                      id="main-menu"
                      className="menu-panel"
                      aria-label={`${names[role]} navigation`}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setMenu(false);
                      }}
                    >
                      <div className="menu-panel-head">
                        <span className="avatar avatar-lg">
                          {role === "shop" ? (
                            <img src={asset("images/doctor-avatar.webp")} alt="" />
                          ) : (
                            <User />
                          )}
                        </span>
                        <div>
                          <b>{profileName}</b>
                          <small>{names[role]} · Demo workspace</small>
                        </div>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label="Close menu"
                          onClick={() => setMenu(false)}
                        >
                          <X />
                        </button>
                      </div>
                      <div className="menu-grid">
                        {menus[role].map((item) => (
                          <Link
                            className={
                              location.pathname ===
                              appPath(role, item.path)
                                ? "menu-tile active"
                                : "menu-tile"
                            }
                            key={item.path || "home"}
                            to={appPath(role, item.path)}
                          >
                            <span className="menu-tile-icon">{item.icon}</span>
                            <b>{item.title}</b>
                            <small>{item.hint}</small>
                          </Link>
                        ))}
                      </div>
                      <div className="menu-divider" />
                      <div className="menu-list">
                        <Link to={appPath(role, "profile")}>Profile</Link>
                        <Link
                          to={
                            role === "shop"
                              ? appPath(role, "settings")
                              : appPath(role, "profile")
                          }
                        >
                          Settings
                        </Link>
                        <Link to={appPath(role, "help")}>Help & guide</Link>
                        <Link to={appPath(role, "privacy")}>Privacy & data</Link>
                        <button
                          onClick={() => {
                            setCookies(true);
                            setMenu(false);
                          }}
                        >
                          Cookie preferences
                        </button>
                        <button onClick={() => setLarge(!large)}>
                          {large ? "Standard text size" : "Larger text size"}
                        </button>
                        <button
                          onClick={() => {
                            setReset(true);
                            setMenu(false);
                          }}
                        >
                          <RotateCcw size={16} /> Reset sample data
                        </button>
                        {authenticated ? (
                          <button
                            onClick={() => {
                              write(`ddh-session-${role}`, "");
                              setAuthenticated(false);
                              navigate(appPath(role, "login"));
                            }}
                          >
                            <LogOut size={16} /> Log out
                          </button>
                        ) : (
                          <Link to={appPath(role, "login")}>Demo login</Link>
                        )}
                      </div>
                    </nav>
                  </>,
                  document.body,
                )}
          </div>
        </div>
      </header>
      <main id="main" className="main-container">
        <div className="demo-inline">
          <span className="demo-dot" />
          Demo mode · Sample data, saved only in this browser
        </div>
        {getStorageError() && <Notice tone="error">{getStorageError()}</Notice>}
        {login || gated ? (
          <Login role={role} onLogin={() => setAuthenticated(true)} />
        ) : (
          <Routes>
            <Route path="help" element={<Help role={role} />} />
            <Route path="chat" element={<Help role={role} />} />
            <Route path="privacy" element={<Privacy role={role} />} />
            <Route path="terms" element={<Privacy role={role} />} />
            <Route path="refund" element={<Privacy role={role} />} />
            <Route path="grievance" element={<Help role={role} />} />
            <Route path="profile" element={<Profile role={role} />} />
            <Route
              path="*"
              element={
                role === "customer" ? (
                  <CustomerApp />
                ) : role === "shop" ? (
                  <ShopApp />
                ) : (
                  <AdminApp />
                )
              }
            />
          </Routes>
        )}
      </main>
      <nav className="bottom-nav" aria-label={`${names[role]} quick navigation`}>
        {bottomNav[role].map((item) => {
          const to = appPath(role, item.path);
          const active = item.path
            ? location.pathname === to || location.pathname.startsWith(`${to}/`)
            : location.pathname === to;
          return (
            <Link
              key={item.path || "home"}
              to={to}
              className={active ? "bottom-nav-item active" : "bottom-nav-item"}
            >
              <span className="bottom-nav-icon">{item.icon}</span>
              <small>{item.title}</small>
            </Link>
          );
        })}
      </nav>
      <footer className="footer">
        <div className="footer-top">
          <Logo />
          <span>Thoughtfully local. Simply helpful.</span>
          <div>
            <Link to={appPath(role, "privacy")}>Privacy & terms</Link>
            <Link to={appPath(role, "help")}>Help & grievance</Link>
          </div>
        </div>
        <p>
          Frontend demo only · No medical advice, real payments or live pharmacy
          connection.
        </p>
        <p>
          Grievance officer and contact details: not appointed in demo. Policies
          require legal review.
        </p>
        <small>
          Sample workspace · {data.shops.length} neighbourhood shops · Made for
          everyday care in India
        </small>
      </footer>
      <CookieBanner
        changed={cookieChanged}
        openSettings={() => setCookies(true)}
      />
      {cookies && (
        <Modal
          title="Your storage preferences"
          onClose={() => setCookies(false)}
        >
          <div className="stack">
            <Notice>
              Necessary local storage keeps the demo data and choices. It is
              always on.
            </Notice>
            <label className="check-label">
              <input
                type="checkbox"
                checked={optional}
                onChange={(e) => setOptional(e.target.checked)}
              />
              Allow optional analytics (not used in this demo)
            </label>
            <button
              className="btn"
              onClick={() => {
                write("ddh-cookies", optional ? "all" : "essential");
                setCookieChanged((c) => c + 1);
                setCookies(false);
              }}
            >
              <Check size={18} />
              Save choices
            </button>
          </div>
        </Modal>
      )}
      {reset && (
        <Modal title="Reset all demo data?" onClose={() => setReset(false)}>
          <div className="stack">
            <p>
              This replaces locally created requests, bills, support tickets and
              changes in all three apps with sample data. It cannot be undone.
            </p>
            <button
              className="btn danger"
              onClick={() => {
                resetDemo();
                setReset(false);
                navigate(appPath(role));
              }}
            >
              Reset sample data
            </button>
            <button className="btn secondary" onClick={() => setReset(false)}>
              Keep my changes
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="error-screen">
        <img src={asset("brand.svg")} width="60" alt="Dawai Dukan Helper" />
        <h1>Let's get you back on track.</h1>
        <p>
          The demo couldn't open this screen. Try reloading, or reset the demo
          data if it is corrupted.
        </p>
        <button className="btn" onClick={() => window.location.reload()}>
          Reload
        </button>
        <button
          className="btn secondary"
          onClick={() => {
            resetDemo();
            window.location.assign(appPath("customer"));
          }}
        >
          Reset demo & open customer app
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function App() {
  if (singleRole) {
    return (
      <ErrorBoundary>
        <Routes>
          <Route path="/*" element={<Shell key={singleRole} role={singleRole} />} />
        </Routes>
      </ErrorBoundary>
    );
  }
  return (
    <ErrorBoundary>
      <Routes>
        <Route
          path="/customer/*"
          element={<Shell key="customer" role="customer" />}
        />
        <Route path="/shop/*" element={<Shell key="shop" role="shop" />} />
        <Route path="/admin/*" element={<Shell key="admin" role="admin" />} />
        <Route path="*" element={<Navigate to="/customer" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}
