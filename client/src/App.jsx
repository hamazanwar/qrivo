import { useEffect, useMemo, useState } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import {
  Download,
  FileImage,
  FileUp,
  History,
  LogIn,
  LogOut,
  Moon,
  QrCode,
  ScanLine,
  Sun,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import QRCode from "qrcode";
import jsPDF from "jspdf";
import api from "./api";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import QRPreview from "./components/QRPreview";
import Auth, { ForgotPassword } from "./pages/Auth";
import Scanner from "./pages/Scanner";
import "./styles.css";

const types = [
  ["url", "Website URL"],
  ["image", "Image"],
  ["text", "Text"],
  ["wifi", "Wi-Fi"],
  ["contact", "Contact"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["location", "Location"],
  ["pdf", "PDF"],
];
function AppShell() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState(
    localStorage.getItem("qrivo_theme") || "dark",
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("qrivo_theme", theme);
  }, [theme]);
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <QrCode size={22} />
          </span>
          QR<span>IVO</span>
        </Link>
        <nav>
          <NavLink to="/">Generator</NavLink>
          <NavLink to="/scanner">Scanner</NavLink>
          {user && <NavLink to="/library">My QR codes</NavLink>}
        </nav>
        <div className="top-actions">
          <button
            className="icon-button"
            title="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {user ? (
            <>
              <span className="user-chip">
                <UserRound size={15} />
                {user.name}
              </span>
              <button className="icon-button" title="Log out" onClick={logout}>
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <Link className="login-link" to="/login">
              <LogIn size={16} /> Log in
            </Link>
          )}
        </div>
      </header>
      <Routes>
        <Route path="/" element={<Generator />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/signup" element={<Auth mode="signup" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/scanner" element={<Scanner />} />
        <Route
          path="/library"
          element={
            <ProtectedRoute>
              <Library />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Generator />} />
      </Routes>
      <footer>
        © {new Date().getFullYear()} QRIVO{" "}
        <span>Create. Customize. Connect.</span>
      </footer>
    </div>
  );
}
function Generator() {
  const { user } = useAuth();
  const [type, setType] = useState("url");
  const [title, setTitle] = useState("My QR code");
  const [content, setContent] = useState("");
  const [fields, setFields] = useState({});
  const [settings, setSettings] = useState({
    foreground: "#171717",
    background: "#ffffff",
    size: 512,
    errorCorrectionLevel: "H",
  });
  const [logo, setLogo] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState(false);
  const set = (k, v) => setFields((p) => ({ ...p, [k]: v }));
  const encoded = useMemo(() => {
    if (type === "url" || type === "image" || type === "pdf" || type === "text")
      return content.trim();
    if (type === "wifi")
      return `WIFI:T:${fields.security || "WPA"};S:${fields.ssid || ""};P:${fields.password || ""};H:false;;`;
    if (type === "contact")
      return `BEGIN:VCARD\nVERSION:3.0\nFN:${fields.name || ""}\nTEL:${fields.phone || ""}\nEMAIL:${fields.email || ""}\nEND:VCARD`;
    if (type === "email")
      return `mailto:${fields.email || ""}?subject=${encodeURIComponent(fields.subject || "")}&body=${encodeURIComponent(fields.body || "")}`;
    if (type === "phone") return `tel:${fields.phone || ""}`;
    if (type === "location")
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${fields.latitude || ""},${fields.longitude || ""}`)}`;
    return "";
  }, [type, content, fields]);
  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    setNotice("");
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await api.post("/uploads", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setContent(data.url);
      setTitle(file.name.replace(/\.[^.]+$/, ""));
      setNotice("File uploaded. QR destination is ready.");
    } catch (e) {
      setNotice(
        e.response?.data?.message ||
          "Upload failed. Configure Cloudinary and log in.",
      );
    } finally {
      setBusy(false);
    }
  };
  const download = async (format) => {
    try {
      const canvas = document.querySelector(".qr-canvas");
      if (!canvas) return;
      let url;
      if (format === "svg") {
        const svg = await QRCode.toString(encoded, {
          type: "svg",
          width: Number(settings.size),
          margin: 2,
          errorCorrectionLevel: settings.errorCorrectionLevel,
          color: { dark: settings.foreground, light: settings.background },
        });
        url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      } else
        url = canvas.toDataURL(
          format === "jpg" ? "image/jpeg" : "image/png",
          0.95,
        );
      if (format === "pdf") {
        const pdf = new jsPDF();
        pdf.addImage(canvas.toDataURL("image/png"), "PNG", 25, 25, 160, 160);
        pdf.save("qrivo-code.pdf");
        return;
      }
      const a = document.createElement("a");
      a.href = url;
      a.download = `qrivo-code.${format}`;
      a.click();
      if (format === "svg") URL.revokeObjectURL(url);
    } catch {
      setNotice("Could not export this QR code.");
    }
  };
  const save = async () => {
    if (!user) {
      setNotice("Log in to save this QR code.");
      return;
    }
    try {
      await api.post("/qr", {
        title,
        qrType: type,
        content: encoded,
        customization: settings,
      });
      setSaved(true);
      setNotice("QR code saved to your library.");
    } catch (e) {
      setNotice(e.response?.data?.message || "Could not save QR code.");
    }
  };
  const ready = encoded.trim().length > 0;
  return (
    <main className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">MAKE IT SCANNABLE</p>
          <h1>
            One scan.
            <br />
            <span>Endless possibilities.</span>
          </h1>
          <p className="muted">
            Create clean, customizable QR codes for links, files and everyday
            sharing.
          </p>
        </div>
        <div className="hero-badge">
          <QrCode size={58} />
          <span>QRIVO STUDIO</span>
        </div>
      </section>
      <div className="generator-layout">
        <section className="panel editor">
          <div className="section-title">
            <div>
              <p className="eyebrow">01 / CONTENT</p>
              <h2>Choose QR type</h2>
            </div>
          </div>
          <div className="type-grid">
            {types.map(([id, label]) => (
              <button
                key={id}
                className={`type-button ${type === id ? "active" : ""}`}
                onClick={() => {
                  setType(id);
                  setContent("");
                  setFields({});
                  setSaved(false);
                }}
              >
                <span>
                  {id === "url"
                    ? "↗"
                    : id === "image"
                      ? "▧"
                      : id === "text"
                        ? "T"
                        : id === "wifi"
                          ? "⌁"
                          : id === "contact"
                            ? "◎"
                            : id === "email"
                              ? "✉"
                              : id === "phone"
                                ? "☎"
                                : id === "location"
                                  ? "⌖"
                                  : "▤"}
                </span>
                {label}
              </button>
            ))}
          </div>
          <div className="form-stack content-fields">
            <label>
              QR name
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your QR a name"
              />
            </label>
            {(type === "url" || type === "text") && (
              <label>
                {type === "url" ? "Website URL" : "Text content"}
                {type === "text" ? (
                  <textarea
                    rows="4"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Enter your text…"
                  />
                ) : (
                  <input
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="https://example.com"
                  />
                )}
              </label>
            )}
            {(type === "image" || type === "pdf") && (
              <div className="upload-box">
                <Upload size={22} />
                <b>Upload {type === "image" ? "an image" : "a PDF"}</b>
                <span>Up to 10 MB · Cloudinary storage</span>
                <input
                  type="file"
                  accept={type === "image" ? "image/*" : ".pdf,application/pdf"}
                  onChange={(e) => upload(e.target.files?.[0])}
                />
                {content && (
                  <small className="success">File uploaded and linked</small>
                )}
              </div>
            )}
            {type === "wifi" && (
              <>
                <label>
                  Network name
                  <input
                    value={fields.ssid || ""}
                    onChange={(e) => set("ssid", e.target.value)}
                  />
                </label>
                <label>
                  Password
                  <input
                    value={fields.password || ""}
                    onChange={(e) => set("password", e.target.value)}
                  />
                </label>
                <label>
                  Security
                  <select
                    value={fields.security || "WPA"}
                    onChange={(e) => set("security", e.target.value)}
                  >
                    <option>WPA</option>
                    <option>WEP</option>
                    <option>nopass</option>
                  </select>
                </label>
              </>
            )}
            {type === "contact" && (
              <>
                <label>
                  Full name
                  <input
                    value={fields.name || ""}
                    onChange={(e) => set("name", e.target.value)}
                  />
                </label>
                <label>
                  Phone
                  <input
                    value={fields.phone || ""}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </label>
                <label>
                  Email
                  <input
                    value={fields.email || ""}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </label>
              </>
            )}
            {type === "email" && (
              <>
                <label>
                  Email address
                  <input
                    value={fields.email || ""}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </label>
                <label>
                  Subject
                  <input
                    value={fields.subject || ""}
                    onChange={(e) => set("subject", e.target.value)}
                  />
                </label>
                <label>
                  Message
                  <textarea
                    rows="3"
                    value={fields.body || ""}
                    onChange={(e) => set("body", e.target.value)}
                  />
                </label>
              </>
            )}
            {type === "phone" && (
              <label>
                Phone number
                <input
                  value={fields.phone || ""}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+91…"
                />
              </label>
            )}
            {type === "location" && (
              <>
                <label>
                  Latitude
                  <input
                    value={fields.latitude || ""}
                    onChange={(e) => set("latitude", e.target.value)}
                    placeholder="11.05"
                  />
                </label>
                <label>
                  Longitude
                  <input
                    value={fields.longitude || ""}
                    onChange={(e) => set("longitude", e.target.value)}
                    placeholder="76.07"
                  />
                </label>
              </>
            )}
          </div>
          <div className="section-title settings-title">
            <div>
              <p className="eyebrow">02 / APPEARANCE</p>
              <h2>Customize</h2>
            </div>
          </div>
          <div className="custom-grid">
            <label>
              QR color
              <input
                type="color"
                value={settings.foreground}
                onChange={(e) =>
                  setSettings({ ...settings, foreground: e.target.value })
                }
              />
            </label>
            <label>
              Background
              <input
                type="color"
                value={settings.background}
                onChange={(e) =>
                  setSettings({ ...settings, background: e.target.value })
                }
              />
            </label>
            <label>
              Size
              <select
                value={settings.size}
                onChange={(e) =>
                  setSettings({ ...settings, size: Number(e.target.value) })
                }
              >
                <option value="256">256 px</option>
                <option value="512">512 px</option>
                <option value="1024">1024 px</option>
              </select>
            </label>
            <label>
              Error correction
              <select
                value={settings.errorCorrectionLevel}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    errorCorrectionLevel: e.target.value,
                  })
                }
              >
                <option value="L">Low</option>
                <option value="M">Medium</option>
                <option value="Q">Quartile</option>
                <option value="H">High (logo-ready)</option>
              </select>
            </label>
          </div>
          <label className="logo-upload">
            Center logo (optional)
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const r = new FileReader();
                  r.onload = () => setLogo(r.result);
                  r.readAsDataURL(f);
                }
              }}
            />
          </label>
        </section>
        <aside className="panel preview-panel">
          <p className="eyebrow">03 / LIVE PREVIEW</p>
          <h2>Your QR code</h2>
          <div className="qr-stage">
            {ready ? (
              <QRPreview value={encoded} settings={settings} logo={logo} />
            ) : (
              <div className="empty-qr">
                <QrCode size={64} />
                <span>Your QR preview appears here</span>
              </div>
            )}
          </div>
          <p className="preview-caption">
            {title || "Untitled QR"} · {type.toUpperCase()}
          </p>
          <div className="download-grid">
            <button
              className="secondary"
              disabled={!ready}
              onClick={() => download("png")}
            >
              <Download size={16} /> PNG
            </button>
            <button
              className="secondary"
              disabled={!ready}
              onClick={() => download("jpg")}
            >
              <FileImage size={16} /> JPG
            </button>
            <button
              className="secondary"
              disabled={!ready}
              onClick={() => download("pdf")}
            >
              <FileUp size={16} /> PDF
            </button>
            <button
              className="secondary"
              disabled={!ready}
              onClick={() => download("svg")}
            >
              <Download size={16} /> SVG*
            </button>
          </div>
          <button
            className="primary full"
            disabled={!ready || busy}
            onClick={save}
          >
            {saved
              ? "Saved to library"
              : user
                ? "Save QR code"
                : "Log in to save QR"}
          </button>
          <p className="tiny muted">
            No automatic expiry. Saved QR records stay in your account until you
            delete them.
          </p>
          {notice && <p className="notice">{notice}</p>}
        </aside>
      </div>
    </main>
  );
}

function Library() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [selectedQR, setSelectedQR] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [success, setSuccess] = useState("");

  const load = async () => {
    try {
      const { data } = await api.get("/qr");
      setItems(data);
    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Could not load saved QR codes."
      );
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Open custom delete modal
  const remove = (item) => {
    setSelectedQR(item);
    setError("");
    setSuccess("");
  };

  // Confirm deletion
  const confirmDelete = async () => {
    if (!selectedQR || deleting) return;

    setDeleting(true);
    setError("");

    try {
      await api.delete(`/qr/${selectedQR._id}`);

      setItems((prev) =>
        prev.filter((item) => item._id !== selectedQR._id)
      );

      setSelectedQR(null);
      setSuccess("QR code deleted successfully.");

      setTimeout(() => setSuccess(""), 3000);
    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Failed to delete QR code."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="page">
      <div className="page-heading">
        <p className="eyebrow">YOUR COLLECTION</p>
        <h1>My QR codes</h1>
        <p className="muted">
          Your saved QR codes stay here until you choose to delete them.
        </p>
      </div>

      {error && !selectedQR && (
        <p className="error">{error}</p>
      )}

      {success && (
        <p className="success">{success}</p>
      )}

      {!items.length ? (
        <div className="panel empty-library">
          <History size={38} />
          <h2>No saved QR codes yet</h2>
          <p className="muted">
            Create a QR code and save it to your library.
          </p>
          <Link className="primary button-link" to="/">
            Create a QR code
          </Link>
        </div>
      ) : (
        <div className="library-grid">
          {items.map((item) => (
            <article className="library-card" key={item._id}>
              <div className="library-qr">
                <QRPreview
                  value={item.content}
                  settings={
                    item.customization || {
                      foreground: "#171717",
                      background: "#ffffff",
                      size: 256,
                      errorCorrectionLevel: "H",
                    }
                  }
                />
              </div>

              <div className="library-info">
                <b>{item.title}</b>

                <span>
                  {item.qrType.toUpperCase()} ·{" "}
                  {new Date(item.createdAt).toLocaleDateString()}
                </span>

                <p className="break">{item.content}</p>

                <button
                  className="danger-button"
                  onClick={() => remove(item)}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* QRIVO DELETE CONFIRMATION MODAL */}
      {selectedQR && (
        <div
          className="delete-modal-overlay"
          onClick={() => !deleting && setSelectedQR(null)}
        >
          <div
            className="delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="delete-modal-header">
              <div className="brand">
                <QrCode size={21} />
                QR<span>IVO</span>
              </div>

              <button
                className="icon-button"
                onClick={() => setSelectedQR(null)}
                disabled={deleting}
              >
                ×
              </button>
            </div>

            <div className="delete-modal-content">
              <div className="delete-icon">
                <Trash2 size={27} />
              </div>

              <h2>Delete this QR code?</h2>

              <p>
                Are you sure you want to delete{" "}
                <strong>{selectedQR.title}</strong>?
              </p>

              <p className="delete-warning">
                This action cannot be undone. Your saved QR
                record will be permanently removed.
              </p>

              {error && (
                <p className="error">{error}</p>
              )}
            </div>

            <div className="delete-modal-actions">
              <button
                className="secondary"
                onClick={() => setSelectedQR(null)}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                className="delete-confirm-button"
                onClick={confirmDelete}
                disabled={deleting}
              >
                <Trash2 size={16} />
                {deleting ? "Deleting..." : "Delete QR"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}