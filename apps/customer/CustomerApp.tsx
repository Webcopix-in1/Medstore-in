import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { appPath } from "../../packages/shared/appconfig";
import { asset } from "../../packages/shared/asset";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Mic,
  Phone,
  Pill,
  Search,
  ShieldCheck,
  Star,
  Store,
  Truck,
} from "lucide-react";
import {
  getData,
  getStorageError,
  isEmergency,
  log,
  money,
  uid,
  updateData,
  useData,
  type Request as MedicineRequest,
} from "../../packages/shared/store";
import {
  Back,
  Badge,
  Empty,
  Modal,
  Notice,
  PageTitle,
  QuickLink,
  SearchBox,
  ActionTile,
  Steps,
} from "../../packages/shared/ui";
import "./customer.css";

const storageKey = "ddh-customer-request-ids";
function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function saveLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
const sessionIds = new Set<string>();
function ownRequest(request: MedicineRequest, phone: string) {
  const saved = readLocal<unknown>(storageKey, []);
  return (
    request.phone === phone ||
    sessionIds.has(request.id) ||
    (Array.isArray(saved) && saved.includes(request.id))
  );
}
const statusLabels: Record<MedicineRequest["status"], string> = {
  new: "Awaiting shop reply",
  available: "Available at shop",
  not_available: "Not available",
  tomorrow: "Expected tomorrow",
  ready: "Ready for pickup",
  picked: "Picked up",
};
function dateLabel(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
function useShop() {
  const data = useData();
  const { shopId } = useParams();
  const [params] = useSearchParams();
  const id =
    shopId ||
    params.get("shop") ||
    params.get("shopId") ||
    readLocal<string>("ddh-customer-shop", "sharma");
  const shop = data.shops.find((item) => item.id === id);
  const selectedId = shop?.id;
  useEffect(() => {
    if (selectedId) saveLocal("ddh-customer-shop", selectedId);
  }, [selectedId]);
  return shop;
}
function shopUrl(path: string, id: string) {
  return `${appPath("customer", path)}?shop=${encodeURIComponent(id)}`;
}
function MissingShop() {
  return (
    <>
      <PageTitle
        title="Shop not found"
        description="This portfolio may have moved. Open the sample shop to continue."
      />
      <Link className="btn" to={appPath("customer", "s/sharma")}>
        Visit Sharma Medical Store
      </Link>
    </>
  );
}
function Emergency({ text }: { text: string }) {
  return isEmergency(text) ? (
    <Notice tone="danger">
      This request service is not emergency care. For urgent help, call{" "}
      <a href="tel:112">112</a> or <a href="tel:108">108</a>. Do not wait for a
      shop reply.
    </Notice>
  ) : null;
}

function Portfolio() {
  const shop = useShop();
  const data = useData();
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  if (!shop) return <MissingShop />;
  const rating = data.reviews.length
    ? (
        data.reviews.reduce((sum, review) => sum + review.rating, 0) /
        data.reviews.length
      ).toFixed(1)
    : null;
  const search = (event: FormEvent) => {
    event.preventDefault();
    saveLocal("ddh-customer-shop", shop.id);
    navigate(`${shopUrl("search", shop.id)}&q=${encodeURIComponent(query)}`);
  };
  return (
    <div className="customer-portfolio">
      <div className="customer-breadcrumb">
        <Store size={15} /> YOUR NEIGHBOURHOOD PHARMACY{" "}
        <span>Care, a little closer.</span>
      </div>
      {data.cities.some((city) => city.name === shop.city && !city.online) && (
        <Notice tone="amber">
          Requests in {shop.city} are paused by city control, independently of
          shop opening hours. You can browse and track existing requests; please
          try sending a new request after the city is back online.{" "}
          <Link to={appPath("customer", "help")}>Get help</Link>.
        </Notice>
      )}
      <section className="pharmacy-card">
        <figure className="pharmacy-cover">
          <img
            src={asset("images/pharmacy.webp")}
            alt="Representative pharmacy interior with medicine shelves"
            loading="eager"
          />
          <div className="pharmacy-cover-top">
            <Badge tone={shop.open ? "green" : "amber"}>
              <span className={`customer-dot ${shop.open ? "" : "closed"}`} />
              {shop.open ? "Open now" : "Closed now"}
            </Badge>
            <Link
              className="pharmacy-rating"
              to={shopUrl("reviews", shop.id)}
              aria-label="Read and write shop reviews"
            >
              <Star size={15} fill="currentColor" />
              {rating ?? "New"} <span>· {data.reviews.length}</span>
            </Link>
          </div>
          <figcaption>Representative photo</figcaption>
        </figure>
        <div className="pharmacy-body">
          <div className="pharmacy-title">
            <div>
              <p className="eyebrow">YOUR NEIGHBOURHOOD PHARMACY</p>
              <h1>{shop.name}</h1>
            </div>
            <img
              className="pharmacy-owner"
              src={asset("images/doctor-avatar.webp")}
              alt="Representative shop owner portrait"
            />
          </div>
          <p className="pharmacy-owner-line">
            <strong>{shop.owner}</strong> · Shop owner
          </p>
          <p className="pharmacy-address">
            <MapPin size={18} />
            <span>
              {shop.address}{" "}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`}
                target="_blank"
                rel="noreferrer"
              >
                Map ↗
              </a>
            </span>
          </p>
          <div className="pharmacy-status">
            <div>
              <Clock3 size={20} />
              <span>
                <strong>{shop.open ? "Open now" : "Closed now"}</strong>
                <small>
                  {shop.open ? shop.hours : `Next opening: ${shop.nextOpen}`}
                </small>
              </span>
            </div>
            <span className="pharmacy-updated">
              Updated {dateLabel(shop.updatedAt)}
            </span>
          </div>
        </div>
      </section>
      <div className="action-grid">
        <ActionTile
          to={shopUrl("request", shop.id)}
          icon={<Pill />}
          title="Dawa maangein"
          hint="3 easy steps"
          primary
        />
        <ActionTile
          to={shopUrl("requests", shop.id)}
          icon={<MessageCircle />}
          title="My requests"
          hint="See shop reply"
        />
        <ActionTile
          to={shopUrl("search", shop.id)}
          icon={<Search />}
          title="Find medicine"
          hint="Check catalogue"
        />
        <ActionTile
          to={shopUrl("timings", shop.id)}
          icon={<Clock3 />}
          title="Timings"
          hint={shop.open ? "Open now" : "Plan visit"}
        />
      </div>
      <section className="customer-search-banner">
        <div>
          <div className="eyebrow">LESS GUESSWORK. FEWER EXTRA TRIPS.</div>
          <h2>Is your medicine available?</h2>
          <p>Search by medicine or salt name. Let the shop confirm the rest.</p>
        </div>
        <form onSubmit={search}>
          <div className="customer-search-input">
            <Search size={21} />
            <input
              aria-label="Medicine or salt name"
              placeholder="e.g. Dolo 650 or paracetamol"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button className="btn" type="submit" aria-label="Search medicines">
              <ArrowRight size={21} />
            </button>
          </div>
          <Link to={shopUrl("request", shop.id)}>
            Or send an availability request <ArrowRight size={16} />
          </Link>
        </form>
      </section>
      <section className="customer-care-note">
        <ShieldCheck size={27} />
        <div>
          <h3>A helpful connection, not medical advice.</h3>
          <p>
            Follow your clinician's prescription. Prescription medicines require
            a valid prescription checked at the shop. Availability is confirmed
            by the owner, not this catalogue.
          </p>
        </div>
        <Link to={appPath("customer", "help")}>
          Need a hand? <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
}

function normalise(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}
function fuzzy(query: string, value: string) {
  const needle = normalise(query),
    haystack = normalise(value);
  if (!needle || haystack.includes(needle)) return true;
  if (needle.length < 3) return false;
  let i = 0;
  for (const char of haystack) if (char === needle[i]) i++;
  return i === needle.length;
}
function MedicineSearch() {
  const shop = useShop(),
    data = useData();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  if (!shop) return <MissingShop />;
  const medicines = data.medicines.filter(
    (medicine) => fuzzy(query, medicine.name) || fuzzy(query, medicine.salt),
  );
  return (
    <div className="stack">
      <Back to={appPath("customer", `s/${shop.id}`)}>Shop portfolio</Back>
      <PageTitle
        eyebrow={shop.name}
        title="Find it before you visit."
        description="Search our demo catalogue by medicine or salt name. A request is not a prescription or a confirmed reservation."
      />
      <SearchBox
        value={query}
        onChange={(value) => {
          const next = new URLSearchParams(params);
          next.set("q", value);
          next.set("shop", shop.id);
          setParams(next, { replace: true });
        }}
      />
      <Emergency text={query} />
      {!shop.open && (
        <Notice>
          The shop is closed. Next opening: {shop.nextOpen}. Overnight requests
          are welcome; replies are not immediate.
        </Notice>
      )}
      <div className="section-heading">
        <h2>
          {medicines.length} {medicines.length === 1 ? "match" : "matches"}
        </h2>
        <span className="muted customer-small">
          Shared demo catalogue · Confirm with shop
        </span>
      </div>
      <div className="customer-medicine-grid">
        {medicines.map((medicine) => (
          <article className="card customer-medicine" key={medicine.id}>
            <div className="row">
              <span className="icon-tile">
                <Pill />
              </span>
              {medicine.rx && (
                <Badge tone="amber">Rx · Prescription required</Badge>
              )}
            </div>
            <h3>{medicine.name}</h3>
            <p className="muted">{medicine.salt}</p>
            <p className="customer-small muted">{medicine.company}</p>
            <div className="customer-medicine-bottom">
              <div>
                <strong>{money(medicine.price)}</strong>
                <small>Sample catalogue price</small>
              </div>
              <Link
                className="btn secondary"
                to={`${shopUrl("request", shop.id)}&medicine=${encodeURIComponent(medicine.name)}`}
              >
                Ask shop <ArrowRight size={16} />
              </Link>
            </div>
            <span className="customer-small muted">
              {medicine.qty > 0 &&
              medicine.expiry >= new Date().toISOString().slice(0, 10)
                ? "Listed in demo inventory; shop confirmation needed."
                : "Not currently listed as available. You can still ask."}
            </span>
          </article>
        ))}
      </div>
      {!medicines.length && (
        <Empty title="Not in the catalogue? You can still ask.">
          Try a shorter name or check the spelling. The owner can check
          medicines not listed here.
        </Empty>
      )}
      <Link
        className="btn"
        to={`${shopUrl("request", shop.id)}&medicine=${encodeURIComponent(query)}`}
      >
        Request a medicine by name <ArrowRight size={17} />
      </Link>
      <Notice>
        No medicine recommendations or substitutions are provided. Bring your
        prescription for Rx items.
      </Notice>
    </div>
  );
}

type Details = {
  medicine: string;
  qty: string;
  name: string;
  phone: string;
  age: string;
  guardian: string;
  guardianPhone: string;
  consent: boolean;
  whatsapp: boolean;
};
type Errors = Partial<Record<keyof Details, string>>;
function validate(form: Details, step: number): Errors {
  const errors: Errors = {};
  if (step === 0 || step === 2) {
    if (form.medicine.trim().length < 2 || form.medicine.trim().length > 160)
      errors.medicine = "Enter a medicine name between 2 and 160 characters.";
    if (
      !/^\d+$/.test(form.qty) ||
      Number(form.qty) < 1 ||
      Number(form.qty) > 99
    )
      errors.qty = "Enter a whole quantity from 1 to 99.";
  }
  if (step === 1 || step === 2) {
    if (form.name.trim().length < 2 || form.name.trim().length > 80)
      errors.name = "Enter a name between 2 and 80 characters.";
    if (!/^[6-9]\d{9}$/.test(form.phone))
      errors.phone = "Enter a valid 10-digit Indian mobile number.";
    if (
      !/^\d+$/.test(form.age) ||
      Number(form.age) < 1 ||
      Number(form.age) > 120
    )
      errors.age = "Enter an age from 1 to 120.";
    if (form.age !== "" && Number(form.age) < 18) {
      if (form.guardian.trim().length < 2 || form.guardian.trim().length > 80)
        errors.guardian =
          "Enter the parent or guardian name (2-80 characters).";
      if (!/^[6-9]\d{9}$/.test(form.guardianPhone))
        errors.guardianPhone = "Enter a valid 10-digit guardian mobile number.";
    }
    if (!form.consent)
      errors.consent = "Consent is required to send this availability request.";
  }
  return errors;
}
function RequestForm() {
  const shop = useShop(),
    data = useData();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Details>({
    medicine: params.get("medicine") || "",
    qty: "1",
    name: data.profile.name,
    phone: data.profile.phone,
    age: "",
    guardian: "",
    guardianPhone: "",
    consent: false,
    whatsapp: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [voice, setVoice] = useState(false);
  const [transcript, setTranscript] = useState("Dolo 650");
  const [success, setSuccess] = useState("");
  const [failure, setFailure] = useState("");
  const [savedLocally, setSavedLocally] = useState(true);
  const submitting = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  if (!shop) return <MissingShop />;
  const minor = form.age !== "" && Number(form.age) < 18;
  const whatsapp = !minor && form.whatsapp;
  const cityOffline = data.cities.some(
    (city) => city.name === shop.city && !city.online,
  );
  const medicine = data.medicines.find(
    (item) => normalise(item.name) === normalise(form.medicine),
  );
  const set = <K extends keyof Details>(key: K, value: Details[K]) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "age" && Number(value) < 18 ? { whatsapp: false } : {}),
    }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setFailure("");
  };
  const error = (key: keyof Details) =>
    errors[key] ? (
      <span id={`error-${key}`} className="customer-error">
        {errors[key]}
      </span>
    ) : null;
  const input = (
    key:
      | "medicine"
      | "qty"
      | "name"
      | "phone"
      | "age"
      | "guardian"
      | "guardianPhone",
    label: string,
    options: {
      type?: string;
      autoComplete?: string;
      maxLength?: number;
      placeholder?: string;
      inputMode?: "numeric" | "text" | "tel";
    } = {},
  ) => (
    <label className="field" htmlFor={`request-${key}`}>
      {label}
      <input
        id={`request-${key}`}
        name={key}
        value={form[key]}
        onChange={(event) => set(key, event.target.value)}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `error-${key}` : undefined}
        {...options}
      />
      {error(key)}
    </label>
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate(form, step);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      if (step === 2) setStep(nextErrors.medicine || nextErrors.qty ? 0 : 1);
      window.setTimeout(
        () =>
          formRef.current
            ?.querySelector<HTMLElement>('[aria-invalid="true"]')
            ?.focus(),
        0,
      );
      return;
    }
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    if (submitting.current) return;
    submitting.current = true;
    try {
      const id = uid("REQ");
      const currentShop = getData().shops.find((item) => item.id === shop.id);
      if (!currentShop)
        throw new Error(
          "The shop is no longer available. Please return to the portfolio.",
        );
      if (
        getData().cities.some(
          (city) => city.name === currentShop.city && !city.online,
        )
      )
        throw new Error(
          `Requests in ${currentShop.city} are paused by city control. Your details are still here. Try again when the city is back online, or visit Help.`,
        );
      const request: MedicineRequest = {
        id,
        medicine: form.medicine.trim(),
        qty: Number(form.qty),
        name: form.name.trim(),
        phone: minor ? form.guardianPhone : form.phone,
        status: "new",
        createdAt: new Date().toISOString(),
        night: !currentShop.open,
        note: "",
        shopId: shop.id,
      };
      updateData((d) => {
        d.requests.unshift(request);
        log(
          d,
          `Customer submitted ${id} to ${shop.name}${minor ? " with guardian consent" : " with consent"}; WhatsApp ${whatsapp ? "opted in (demo only)" : "off"}; marketing off`,
          "Customer",
        );
      });
      sessionIds.add(id);
      const saved = readLocal<unknown>(storageKey, []);
      const idsSaved = saveLocal(storageKey, [
        ...new Set([
          ...(Array.isArray(saved)
            ? saved.filter((item): item is string => typeof item === "string")
            : []),
          id,
        ]),
      ]);
      const detailsSaved = saveLocal(`ddh-customer-consent-${id}`, {
        age: Number(form.age),
        guardian: minor ? form.guardian.trim() : undefined,
        guardianPhone: minor ? form.guardianPhone : undefined,
        consent: true,
        whatsapp,
        marketing: false,
        at: request.createdAt,
      });
      setSavedLocally(idsSaved && detailsSaved && !getStorageError());
      setSuccess(id);
    } catch (cause) {
      setFailure(
        cause instanceof Error
          ? cause.message
          : "Unable to save. Your details are still here; please try again.",
      );
      submitting.current = false;
    }
  };
  if (success)
    return (
      <section className="card customer-success">
        <span className="customer-success-icon">
          <CheckCircle2 size={42} />
        </span>
        <div className="eyebrow">ONE LESS THING TO WONDER ABOUT</div>
        <h1>Your request is saved.</h1>
        <p>
          <strong>{shop.name}</strong> can reply in the shared demo workspace.
          No message was sent to a real pharmacy.
        </p>
        <div className="customer-summary">
          <strong>{form.medicine}</strong>
          <span>
            Quantity {form.qty} · {success}
          </span>
        </div>
        {!shop.open && (
          <Notice>
            Overnight request saved. Next opening: {shop.nextOpen}. Please do
            not wait here for urgent care.
          </Notice>
        )}
        {!savedLocally && (
          <Notice tone="amber">
            Browser storage is unavailable. Keep this page open; your tracking
            link may not remain accessible after closing it.
          </Notice>
        )}
        <div className="row">
          <Link className="btn" to={shopUrl(`requests/${success}`, shop.id)}>
            Track my request <ArrowRight size={18} />
          </Link>
          <Link className="btn secondary" to={appPath("customer", `s/${shop.id}`)}>
            Back to shop
          </Link>
        </div>
        <p className="muted customer-small">
          No payment taken. No stock reserved. Pickup only after shop
          confirmation.
        </p>
      </section>
    );
  return (
    <div className="customer-form-layout">
      <div className="stack">
        <Back to={appPath("customer", `s/${shop.id}`)}>Shop portfolio</Back>
        <PageTitle
          eyebrow={shop.name}
          title="A little ask. A simpler visit."
          description="Tell the shop what you need. Check its reply before you travel."
        />
        <Steps
          step={step}
          labels={["Medicine", "Your details", "Review & send"]}
        />
        <form
          className="card customer-request-form stack"
          ref={formRef}
          onSubmit={submit}
          noValidate
        >
          {step === 0 && (
            <>
              <div>
                <span className="eyebrow">STEP 01 / 03</span>
                <h2>What are you looking for?</h2>
                <p className="muted">
                  One medicine per request. Copy the exact name and strength
                  from your prescription or pack.
                </p>
              </div>
              {input("medicine", "Medicine name and strength", {
                maxLength: 160,
                placeholder: "e.g. Dolo 650",
              })}
              {input("qty", "Quantity (packs / units to confirm with shop)", {
                inputMode: "numeric",
                maxLength: 2,
              })}
              <button
                type="button"
                className="btn secondary customer-voice-button"
                onClick={() => setVoice(true)}
              >
                <Mic size={18} /> Try voice input{" "}
                <Badge tone="amber">Demo</Badge>
              </button>
              <Emergency text={form.medicine} />
              {medicine?.rx && (
                <Notice>
                  Rx medicine: bring a valid prescription for the pharmacist to
                  check. This request does not approve dispensing.
                </Notice>
              )}
            </>
          )}
          {step === 1 && (
            <>
              <div>
                <span className="eyebrow">STEP 02 / 03</span>
                <h2>A way to reach you.</h2>
                <p className="muted">
                  Use sample details only. This prototype stores information in
                  this browser.
                </p>
              </div>
              <div className="grid-2">
                {input("name", "Customer name", {
                  autoComplete: "name",
                  maxLength: 80,
                })}
                {input("phone", "Customer mobile number", {
                  type: "tel",
                  inputMode: "tel",
                  autoComplete: "tel-national",
                  maxLength: 10,
                  placeholder: "10-digit Indian number",
                })}
              </div>
              {input("age", "Customer age (years)", {
                inputMode: "numeric",
                maxLength: 3,
              })}
              {minor && (
                <div className="customer-guardian stack">
                  <h3>A parent or guardian must help.</h3>
                  <p className="muted">
                    The guardian's phone will be the contact number shared with
                    the shop.
                  </p>
                  {input("guardian", "Parent or guardian name", {
                    autoComplete: "off",
                    maxLength: 80,
                  })}
                  {input("guardianPhone", "Parent or guardian mobile number", {
                    type: "tel",
                    inputMode: "tel",
                    maxLength: 10,
                  })}
                </div>
              )}
              <label className="customer-checkbox">
                <input
                  id="request-consent"
                  type="checkbox"
                  checked={form.consent}
                  onChange={(event) => set("consent", event.target.checked)}
                  aria-invalid={!!errors.consent}
                  aria-describedby={
                    errors.consent ? "error-consent" : undefined
                  }
                />
                <span>
                  {minor
                    ? "I am the parent or guardian and consent to this request and sharing the customer name, medicine and my contact number with this shop."
                    : "I consent to sharing my name, medicine request and contact number with this shop to respond to this request."}{" "}
                  <Link to={appPath("customer", "privacy")}>Read privacy information</Link>
                </span>
              </label>
              {error("consent")}
              <label className="customer-checkbox">
                <input
                  type="checkbox"
                  checked={whatsapp}
                  disabled={minor}
                  onChange={(event) =>
                    set("whatsapp", !minor && event.target.checked)
                  }
                />
                <span>
                  {minor
                    ? "WhatsApp updates are unavailable for customers under 18, including guardian-contact requests."
                    : "Optional: WhatsApp updates about this request only. No WhatsApp message is sent in this demo."}
                </span>
              </label>
              <p className="customer-small muted">
                <ShieldCheck size={15} /> Marketing stays off. Consent is only
                for this request.
              </p>
            </>
          )}
          {step === 2 && (
            <>
              <div>
                <span className="eyebrow">STEP 03 / 03</span>
                <h2>Everything look right?</h2>
                <p className="muted">
                  Check the name, strength and contact number before sending.
                </p>
              </div>
              <dl className="customer-review-details">
                <div>
                  <dt>Shop</dt>
                  <dd>{shop.name}</dd>
                </div>
                <div>
                  <dt>Medicine</dt>
                  <dd>{form.medicine}</dd>
                </div>
                <div>
                  <dt>Quantity</dt>
                  <dd>{form.qty} (unit / pack size to confirm)</dd>
                </div>
                <div>
                  <dt>Customer</dt>
                  <dd>
                    {form.name} · Age {form.age}
                  </dd>
                </div>
                <div>
                  <dt>Contact</dt>
                  <dd>
                    {minor
                      ? `${form.guardian} (guardian) · ${form.guardianPhone}`
                      : form.phone}
                  </dd>
                </div>
                <div>
                  <dt>Preferences</dt>
                  <dd>
                    Consent given · WhatsApp{" "}
                    {minor
                      ? "unavailable for minors"
                      : whatsapp
                        ? "opted in (demo)"
                        : "off"}{" "}
                    · Marketing off
                  </dd>
                </div>
              </dl>
              <Notice>
                Availability and final price need shop confirmation. For
                prescription medicines, bring a valid prescription. No payment
                or delivery.
              </Notice>
              <Emergency text={form.medicine} />
            </>
          )}
          {cityOffline ? (
            <Notice tone="amber">
              Requests in {shop.city} are paused by city control. You can keep
              preparing your request, but it cannot be sent until the city is
              back online. <Link to={appPath("customer", "help")}>Get help</Link>.
            </Notice>
          ) : (
            !shop.open && (
              <Notice>
                Closed now · Next opening: {shop.nextOpen}. You may send an
                overnight request.
              </Notice>
            )
          )}
          {failure && (
            <div role="alert" className="customer-error">
              {failure}
            </div>
          )}
          <div className="customer-form-buttons">
            {step > 0 && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  setStep(step - 1);
                  setErrors({});
                }}
              >
                Back
              </button>
            )}
            <button type="submit" className="btn">
              {step === 2 ? "Send availability request" : "Continue"}
              <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </div>
      <aside className="customer-form-aside">
        <span className="icon-tile">
          <HeartHandshake size={28} />
        </span>
        <h2>
          Know before
          <br />
          you go.
        </h2>
        <p>A quick check today can save an extra trip tomorrow.</p>
        <div>
          <Check size={17} /> No online payment
        </div>
        <div>
          <Check size={17} /> Owner confirms availability
        </div>
        <div>
          <Check size={17} /> Collect at your local shop
        </div>
        <img
          src={asset("images/pharmacy.webp")}
          alt="Representative pharmacy interior"
        />
        <small>Representative photo</small>
        <Link to={appPath("customer", "help")}>
          Questions? We're here to help <ArrowRight size={15} />
        </Link>
      </aside>
      {voice && (
        <Modal
          title="Try a sample voice request"
          onClose={() => setVoice(false)}
        >
          <div className="stack">
            <Notice>
              Demo transcript only. Your microphone is not accessed and no audio
              is recorded or sent.
            </Notice>
            <label className="field">
              Edit the sample medicine name
              <textarea
                autoFocus
                value={transcript}
                maxLength={160}
                onChange={(event) => setTranscript(event.target.value)}
                rows={3}
              />
            </label>
            <Emergency text={transcript} />
            <p className="muted">
              Confirm the spelling and strength. This replaces the medicine name
              only; quantity stays unchanged.
            </p>
            <button
              type="button"
              className="btn"
              disabled={transcript.trim().length < 2}
              onClick={() => {
                set("medicine", transcript.trim());
                setVoice(false);
              }}
            >
              Confirm & use this name <Check size={17} />
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function RequestList() {
  const data = useData(),
    shop = useShop();
  const [filter, setFilter] = useState("all");
  if (!shop) return <MissingShop />;
  const requests = data.requests
    .filter(
      (request) =>
        ownRequest(request, data.profile.phone) &&
        (filter === "all" || request.shopId === shop.id),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="stack">
      <Back to={appPath("customer", `s/${shop.id}`)}>Shop portfolio</Back>
      <PageTitle
        eyebrow="YOUR REQUEST NOTEBOOK"
        title="A little clarity, right here."
        description="Track shop replies for your profile phone and requests submitted in this browser."
        action={
          <Link className="btn" to={shopUrl("request", shop.id)}>
            New request <ArrowRight size={17} />
          </Link>
        }
      />
      <Notice>
        Updates appear automatically from the shared demo store. No SMS or
        WhatsApp notification is sent. Browser-based matching is not secure
        authentication.
      </Notice>
      <div className="section-heading">
        <p className="muted">
          Profile phone: {data.profile.phone || "Not set"} ·{" "}
          <Link to={appPath("customer", "profile")}>Manage profile</Link>
        </p>
        <label className="field">
          Show
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All shops</option>
            <option value="shop">{shop.name}</option>
          </select>
        </label>
      </div>
      {requests.length ? (
        <div className="stack">
          {requests.map((request) => (
            <Link
              className="card customer-request-row"
              key={request.id}
              to={shopUrl(`requests/${request.id}`, request.shopId)}
            >
              <span className="icon-tile">
                <Pill />
              </span>
              <div className="customer-request-main">
                <span className="customer-small muted">
                  {request.id} · {dateLabel(request.createdAt)}
                </span>
                <h3>{request.medicine}</h3>
                <p className="muted">
                  Quantity {request.qty} ·{" "}
                  {data.shops.find((item) => item.id === request.shopId)
                    ?.name || "Shop unavailable"}
                </p>
                {request.note && (
                  <p className="customer-reply-preview">Shop: {request.note}</p>
                )}
              </div>
              <div className="customer-request-status">
                <Badge
                  tone={request.status === "not_available" ? "amber" : "green"}
                >
                  {statusLabels[request.status]}
                </Badge>
                {request.night && (
                  <small className="muted">Overnight request</small>
                )}
              </div>
              <ArrowRight size={19} />
            </Link>
          ))}
        </div>
      ) : (
        <Empty title="Your next visit starts here.">
          No requests to show. Send a medicine request and its updates will
          appear here.
        </Empty>
      )}
    </div>
  );
}

function RequestDetail() {
  const { id } = useParams(),
    data = useData();
  const request = data.requests.find(
    (item) => item.id === id && ownRequest(item, data.profile.phone),
  );
  if (!request)
    return (
      <div className="stack">
        <Back to={appPath("customer", "requests")}>My requests</Back>
        <Empty title="Request not found for this profile">
          Check your profile phone or open a request you submitted in this
          browser.
        </Empty>
        <Link className="btn secondary" to={appPath("customer", "profile")}>
          Check profile
        </Link>
      </div>
    );
  const shop = data.shops.find((item) => item.id === request.shopId);
  const progress =
    request.status === "picked"
      ? 3
      : request.status === "ready"
        ? 2
        : request.status === "new"
          ? 0
          : 1;
  return (
    <div className="stack customer-detail">
      <Back to={shopUrl("requests", request.shopId)}>My requests</Back>
      <PageTitle
        eyebrow={request.id}
        title={statusLabels[request.status]}
        description={`Sent ${dateLabel(request.createdAt)} to ${shop?.name || "shop unavailable"}.`}
      />
      <div className="card stack">
        <Steps
          step={progress}
          labels={["Sent", "Shop reply", "Ready", "Picked up"]}
        />
        <div className="customer-detail-medicine">
          <span className="icon-tile">
            <Pill />
          </span>
          <div>
            <h2>{request.medicine}</h2>
            <p className="muted">
              Quantity {request.qty} · {request.name}
            </p>
          </div>
          <Badge tone={request.status === "not_available" ? "amber" : "green"}>
            {statusLabels[request.status]}
          </Badge>
        </div>
        {request.night && (
          <Notice>
            This was submitted while the shop was closed.
            {shop && ` Next listed opening: ${shop.nextOpen}.`}
          </Notice>
        )}
        <section className="customer-owner-reply">
          <div className="row">
            <MessageCircle size={21} />
            <h3>From your shop</h3>
          </div>
          <p>
            {request.note ||
              (request.status === "new"
                ? "No reply yet. The owner will update this request in the demo workspace."
                : `The owner marked your request: ${statusLabels[request.status].toLowerCase()}. No additional message was added.`)}
          </p>
          <small className="muted">
            Live shared-store update · No automated availability promise
          </small>
        </section>
        {request.status === "not_available" && (
          <Notice>
            This request cannot currently be fulfilled. Contact the shop for
            clarification; do not substitute medicines without professional
            advice.
          </Notice>
        )}
        {request.status === "tomorrow" && (
          <Notice>
            Expected tomorrow is an estimate, not a pickup confirmation. Wait
            for a ready-for-pickup update.
          </Notice>
        )}
        {request.status === "ready" && (
          <Notice>
            Your demo request is ready. Confirm opening hours and bring a valid
            prescription for any Rx medicine.
          </Notice>
        )}
      </div>
      <div className="grid-2">
        <QuickLink
          to={shopUrl("timings", request.shopId)}
          icon={<MapPin />}
          title="Plan your pickup"
          description={shop?.address || "View shop details"}
        />
        <QuickLink
          to={shopUrl("reviews", request.shopId)}
          icon={<Star />}
          title="Share your experience"
          description="A request makes you eligible to leave a demo review."
        />
      </div>
      <Notice>
        No payment has been collected. This is a local demonstration, not a
        confirmed real-world order.
      </Notice>
    </div>
  );
}

function ReviewReport({
  review,
}: {
  review: { name: string; rating: number; text: string };
}) {
  const [ticketId, setTicketId] = useState("");
  const [emergency, setEmergency] = useState(false);
  const [error, setError] = useState("");
  const reporting = useRef(false);
  const report = () => {
    if (isEmergency(`${review.name} ${review.text}`)) {
      setEmergency(true);
      return;
    }
    if (reporting.current) return;
    reporting.current = true;
    try {
      const id = uid("SUP"),
        at = new Date().toISOString();
      updateData((d) => {
        d.tickets.unshift({
          id,
          subject: "Customer review report",
          role: "customer",
          status: "new",
          createdAt: at,
          messages: [
            {
              from: "customer",
              text: `Please review this shared demo community review for moderation. Author: ${review.name}. Rating: ${review.rating}/5. Reported text: ${review.text}`,
              at,
            },
          ],
        });
        log(d, `Customer reported a community review: ${id}`, "Customer");
      });
      setTicketId(id);
      setError(getStorageError());
    } catch {
      reporting.current = false;
      setError("The report could not be saved. Please try again.");
    }
  };
  return (
    <div className="stack">
      <button
        type="button"
        className="btn ghost"
        onClick={report}
        disabled={!!ticketId || emergency}
        aria-label={`Report review by ${review.name}`}
      >
        {ticketId ? "Review reported" : "Report review"}
      </button>
      {emergency && (
        <Notice tone="danger">
          Emergency wording detected; no support ticket was created. Reports are
          not monitored for urgent help and do not provide medical advice. If
          someone needs urgent help, call <a href="tel:112">112</a> or{" "}
          <a href="tel:108">108</a>; do not wait for a response here.
        </Notice>
      )}
      {ticketId && (
        <Notice>
          Local report {ticketId} created for moderation in this demo workspace.
          No external support service was contacted.{" "}
          <Link to={appPath("customer", "help")}>Open help</Link>.
        </Notice>
      )}
      {error && (
        <p className="customer-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Reviews() {
  const data = useData(),
    shop = useShop();
  const [rating, setRating] = useState("5"),
    [text, setText] = useState(""),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false);
  if (!shop) return <MissingShop />;
  const eligible =
    data.requests.some(
      (request) =>
        request.shopId === shop.id && ownRequest(request, data.profile.phone),
    ) ||
    data.bills.some(
      (bill) =>
        bill.status === "active" &&
        !!data.profile.phone &&
        bill.phone === data.profile.phone,
    );
  const key = `ddh-customer-review-${shop.id}-${data.profile.phone}`;
  const reviewed = sent || readLocal<boolean>(key, false);
  const average = data.reviews.length
    ? (
        data.reviews.reduce((total, review) => total + review.rating, 0) /
        data.reviews.length
      ).toFixed(1)
    : "—";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!eligible || reviewed) return;
    if (text.trim().length < 10 || text.trim().length > 500) {
      setError(
        "Write between 10 and 500 characters about your shop experience.",
      );
      return;
    }
    if (!data.profile.name.trim()) {
      setError("Add your name in your profile before leaving a review.");
      return;
    }
    updateData((d) => {
      d.reviews.unshift({
        name: `${d.profile.name} (demo)`,
        rating: Number(rating),
        text: text.trim(),
      });
      log(
        d,
        `Customer added a demo review after interacting with ${shop.name}`,
        "Customer",
      );
    });
    saveLocal(key, true);
    setSent(true);
    setText("");
    setError("");
  };
  return (
    <div className="stack">
      <Back to={appPath("customer", `s/${shop.id}`)}>Shop portfolio</Back>
      <PageTitle
        eyebrow="SMALL WORDS. HELPFUL EXPERIENCES."
        title="Care, in your words."
        description="Community feedback from this demo workspace. The shared review catalogue is not separated by shop."
      />
      <div className="customer-rating-panel">
        <strong>{average}</strong>
        <div>
          <span className="row">
            <Star fill="currentColor" size={20} /> out of 5
          </span>
          <p>{data.reviews.length} demo community reviews</p>
        </div>
      </div>
      <div className="grid-2">
        {data.reviews.map((review, index) => (
          <article
            key={`${index}-${review.name}`}
            className="card customer-review"
          >
            <div className="section-heading">
              <strong>{review.name}</strong>
              <span
                aria-label={`${review.rating} out of 5 stars`}
                className="customer-stars"
              >
                {"★".repeat(review.rating)}
              </span>
            </div>
            <p>{review.text}</p>
            <ReviewReport
              key={`${review.name}-${review.text}`}
              review={review}
            />
          </article>
        ))}
      </div>
      {!data.reviews.length && (
        <Empty title="No reviews yet">
          Share your experience after a request or purchase.
        </Empty>
      )}
      {reviewed ? (
        <Notice>
          Thank you. Your demo review is saved in this browser's shared
          workspace.
        </Notice>
      ) : eligible ? (
        <form onSubmit={submit} className="card stack customer-review-form">
          <h2>How was your experience?</h2>
          <p className="muted">
            You are eligible through a request or purchase. Please don't include
            phone numbers, health details or medical advice.
          </p>
          <label className="field">
            Your rating
            <select
              value={rating}
              onChange={(event) => setRating(event.target.value)}
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} {value === 1 ? "star" : "stars"}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Your review
            <textarea
              rows={4}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setError("");
              }}
              maxLength={500}
              aria-invalid={!!error}
              aria-describedby={error ? "review-error" : undefined}
              placeholder="What would help another customer plan their visit?"
            />
          </label>
          {error && (
            <p className="customer-error" id="review-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn" type="submit">
            Post demo review <ArrowRight size={17} />
          </button>
        </form>
      ) : (
        <Notice>
          Reviews are available after you submit a request to this shop or have
          a purchase linked to your profile phone.{" "}
          <Link to={shopUrl("request", shop.id)}>Start a request</Link>.
        </Notice>
      )}
    </div>
  );
}

function Timings() {
  const shop = useShop();
  if (!shop) return <MissingShop />;
  return (
    <div className="stack">
      <Back to={appPath("customer", `s/${shop.id}`)}>Shop portfolio</Back>
      <PageTitle
        eyebrow={shop.name}
        title="A good time to stop by."
        description="Check the latest shop status before planning your visit."
      />
      <div className="grid-2">
        <section className="card stack">
          <span className="icon-tile">
            <Clock3 />
          </span>
          <h2>Opening & pickup</h2>
          <Badge tone={shop.open ? "green" : "amber"}>
            {shop.open ? "Open now" : "Currently closed"}
          </Badge>
          <dl className="customer-review-details">
            <div>
              <dt>Usual hours</dt>
              <dd>{shop.hours}</dd>
            </div>
            <div>
              <dt>Next listed opening</dt>
              <dd>{shop.nextOpen}</dd>
            </div>
            <div>
              <dt>Status updated</dt>
              <dd>{dateLabel(shop.updatedAt)}</dd>
            </div>
          </dl>
          <p className="muted">
            Holiday hours may vary. The owner's current status takes priority
            over the usual hours.
          </p>
          <Link className="btn" to={shopUrl("request", shop.id)}>
            {shop.open ? "Ask before you visit" : "Leave an overnight request"}
            <ArrowRight size={17} />
          </Link>
        </section>
        <section className="card stack">
          <span className="icon-tile">
            <MapPin />
          </span>
          <h2>Find your local shop</h2>
          <p>{shop.address}</p>
          <p className="muted">
            {shop.city} · Owner: {shop.owner}
          </p>
          <div className="row">
            <Phone size={18} />
            <span>{shop.phone} · Demo phone, not a live contact</span>
          </div>
          <div className="row">
            <Truck size={18} />
            <span>In-store pickup only. No delivery.</span>
          </div>
          <Notice>
            This is a fictional demo shop. Photos and location details are
            illustrative; do not travel based on this demo.
          </Notice>
          <Link className="btn secondary" to={appPath("customer", "help")}>
            Get help <ArrowRight size={17} />
          </Link>
        </section>
      </div>
    </div>
  );
}

export default function CustomerApp() {
  const location = useLocation();
  return (
    <div className="customer-app">
      <Routes>
        <Route index element={<Portfolio />} />
        <Route path="s/:shopId" element={<Portfolio />} />
        <Route path="search" element={<MedicineSearch />} />
        <Route path="request" element={<RequestForm key={location.search} />} />
        <Route path="requests" element={<RequestList />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="reviews" element={<Reviews key={location.search} />} />
        <Route path="timings" element={<Timings />} />
        <Route
          path="*"
          element={
            <>
              <PageTitle title="Let's get you back to your shop." />
              <Link className="btn" to={appPath("customer")}>
                Open shop portfolio
              </Link>
            </>
          }
        />
      </Routes>
    </div>
  );
}
