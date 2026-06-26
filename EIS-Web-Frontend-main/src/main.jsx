import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Bell,
  Building2,
  Camera,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileText,
  Languages,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Phone,
  Plus,
  RadioTower,
  RefreshCw,
  Search,
  Siren,
  Sun,
  UserRoundCog,
  Users,
  X,
  Upload
} from "lucide-react";
import {
  HOSPITALS,
  INCIDENTS,
  ROLE_PERMISSIONS,
  SERVICE_UNITS,
  STAFF,
  translations
} from "./systemData";
import { getEmergencyAlerts, updateEmergencyAlertStatus } from "./emergencyAlertsApi";
import { getPendingDispatch, updateDispatchStatus, assignUnitToDispatch } from "./dispatchApi";
import AiVideoUploadPage from "./AiVideoUploadPage";
import "./styles.css";

const EIS_LOGO_SRC = "/eis-logo.png";

const navItems = [
  { id: "dashboard", icon: LayoutDashboard },
  { id: "emergencyAlerts", icon: AlertTriangle },
  { id: "incidents", icon: Siren },
  { id: "dispatch", icon: Ambulance },
  { id: "hospitals", icon: Building2 },
  { id: "reports", icon: FileText },
  { id: "users", icon: Users },
  { id: "aiUpload", icon: Upload },
  { id: "settings", icon: UserRoundCog }
];

const severityRank = { critical: 4, high: 3, moderate: 2, low: 1 };

function App() {
  const [language, setLanguage] = useState(() => localStorage.getItem("eis_dashboard_language") || "en");
  const [theme, setTheme] = useState(() => localStorage.getItem("eis_theme") || "light");
  const [authMode, setAuthMode] = useState("login");
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("eis_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [page, setPage] = useState(() => localStorage.getItem("eis_page") || "dashboard");
  const [incidents, setIncidents] = useState(INCIDENTS);
  const [emergencyAlerts, setEmergencyAlerts] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [alertStatusFilter, setAlertStatusFilter] = useState("PENDING");
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [alertsError, setAlertsError] = useState("");
  const [newAlertIds, setNewAlertIds] = useState([]);
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const t = {
    ...translations.en,
    ...translations[language],
    filters: { ...translations.en.filters, ...translations[language].filters },
    severityLabels: { ...translations.en.severityLabels, ...translations[language].severityLabels },
    statusLabels: { ...translations.en.statusLabels, ...translations[language].statusLabels },
    alertStatusLabels: { ...translations.en.alertStatusLabels, ...(translations[language].alertStatusLabels || {}) },
    alertTypeLabels: { ...translations.en.alertTypeLabels, ...(translations[language].alertTypeLabels || {}) },
    sourceLabels: { ...translations.en.sourceLabels, ...(translations[language].sourceLabels || {}) },
    booleanLabels: { ...translations.en.booleanLabels, ...(translations[language].booleanLabels || {}) },
    unitStatus: { ...translations.en.unitStatus, ...translations[language].unitStatus },
    unitTypes: { ...translations.en.unitTypes, ...translations[language].unitTypes },
    hospitalStatus: { ...translations.en.hospitalStatus, ...translations[language].hospitalStatus },
    timelineLabels: { ...translations.en.timelineLabels, ...translations[language].timelineLabels },
    roles: { ...translations.en.roles, ...translations[language].roles }
  };
  const rtl = language === "ar";

  useEffect(() => {
    localStorage.setItem("eis_dashboard_language", language);
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.documentElement.lang = language;
  }, [language, rtl]);

  const accessibleNav = navItems.filter((item) =>
    currentUser ? ROLE_PERMISSIONS[currentUser.role].includes(item.id) : false
  );

  const filteredIncidents = useMemo(() => {
    return incidents
      .filter((incident) => filter === "all" || incident.severity === filter || incident.status === filter)
      .filter((incident) => {
        const text = `${incident.id} ${incident.location} ${incident.region}`.toLowerCase();
        return text.includes(query.toLowerCase());
      })
      .sort((a, b) => severityRank[b.severity] - severityRank[a.severity]);
  }, [incidents, filter, query]);

  const filteredEmergencyAlerts = useMemo(() => {
    return emergencyAlerts.filter((alert) => {
      const text = [
        alert.id,
        alert.status,
        alert.driver?.fullName,
        alert.driver?.phoneNumber,
        alert.vehicle?.plateNumber,
        alert.vehicle?.vehicleType,
        alert.medical?.bloodType,
        alert.emergencyContact?.contactName,
        alert.reporterName,
        alert.reporterPhone,
        alert.description
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesQuery = text.includes(query.toLowerCase());
      const matchesStatus = alertStatusFilter === "ALL" || alert.status === alertStatusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [emergencyAlerts, alertStatusFilter, query]);

  const stats = useMemo(() => {
    const active = incidents.filter((item) => item.status !== "closed").length;
    return {
      total: incidents.length,
      active,
      pending: incidents.filter((item) => item.status === "pending").length,
      dispatched: incidents.filter((item) => ["enRoute", "onScene"].includes(item.status)).length,
      closed: incidents.filter((item) => item.status === "closed").length,
      victims: incidents.reduce((sum, item) => sum + item.victims, 0)
    };
  }, [incidents]);

  const alertStats = useMemo(() => {
    return {
      total: emergencyAlerts.length,
      pending: emergencyAlerts.filter((item) => item.status === "PENDING").length,
      inProgress: emergencyAlerts.filter((item) => item.status === "IN_PROGRESS").length,
      resolved: emergencyAlerts.filter((item) => item.status === "RESOLVED").length
    };
  }, [emergencyAlerts]);

  const loadEmergencyAlerts = async (silent = false) => {
    if (!silent) {
      setAlertsLoading(true);
    }
    setAlertsError("");

    try {
      const latestAlerts = await getEmergencyAlerts(alertStatusFilter);
      setEmergencyAlerts((previousAlerts) => {
        const previousIds = new Set(previousAlerts.map((item) => item.id));
        const freshIds = latestAlerts
          .filter((item) => !previousIds.has(item.id))
          .map((item) => item.id);

        if (previousAlerts.length > 0 && freshIds.length > 0) {
          setNewAlertIds(freshIds);
          window.setTimeout(() => {
            setNewAlertIds((ids) => ids.filter((id) => !freshIds.includes(id)));
          }, 12000);
        }

        return latestAlerts;
      });
    } catch (error) {
      setAlertsError(error.message || t.alertsLoadFailed);
    } finally {
      setAlertsLoading(false);
    }
  };

  const loadDispatches = async (silent = false) => {
    try {
      const data = await getPendingDispatch();
      const mapped = data.map(d => ({
        id: `AI-${d.reportId}`,
        dbId: d.reportId,
        location: d.locationName || t.unknownLocation,
        region: d.locationName ? d.locationName.split(',')[0] : t.unknownLocation,
        coords: d.latitude ? `${d.latitude} N, ${d.longitude} E` : t.unavailable,
        severity: d.severity ? d.severity.toLowerCase() : 'moderate',
        status: d.status === 'PENDING' ? 'pending' : ['EN_ROUTE', 'ARRIVED', 'IN_PROGRESS'].includes(d.status) ? 'enRoute' : 'closed',
        time: new Date(d.createdAt).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
        victims: d.detectedPeople?.count || 0,
        vehicles: d.aiResults?.vehicles || 0,
        confidence: d.accidentConfidence ? Math.round(d.accidentConfidence * 100) : 0,
        cameraNode: d.aiResults?.cameraId || 'AI-CAM',
        unit: d.assignedUnitId || "",
        hospital: "",
        summary: d.description || d.title || t.aiDetectedCollision,
        equipment: ["Ambulance"],
        notes: [],
        timeline: [{ time: new Date(d.createdAt).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }), label: "created", actor: "AI Node" }],
        videoUrl: d.videoUrl,
        aiResultsData: d.aiResults,
        requesterSnapshot: d.requesterSnapshot,
        matchedDriverId: d.matchedDriverId,
        driverSessionId: d.driverSessionId,
        plateNumber: d.plateNumber,
        cameraId: d.cameraId,
        driverMatchConfidence: d.driverMatchConfidence == null ? d.requesterSnapshot?.matchConfidence : d.driverMatchConfidence,
        driverIdentifiedBy: d.driverIdentifiedBy || d.requesterSnapshot?.identifiedBy,
        dbStatus: d.status,
        dispatchId: d.dispatchId,
        assignedAt: d.assignedAt,
      }));
      setIncidents(mapped);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!currentUser) return undefined;

    loadEmergencyAlerts();
    loadDispatches();
    const intervalId = window.setInterval(() => {
      loadEmergencyAlerts(true);
      loadDispatches(true);
    }, 3000);
    return () => window.clearInterval(intervalId);
  }, [currentUser, alertStatusFilter]);

  useEffect(() => {
    if (currentUser) localStorage.setItem("eis_user", JSON.stringify(currentUser));
    else localStorage.removeItem("eis_user");
  }, [currentUser]);

  useEffect(() => { localStorage.setItem("eis_dashboard_language", language); }, [language]);
  useEffect(() => { localStorage.setItem("eis_theme", theme); }, [theme]);
  useEffect(() => { localStorage.setItem("eis_page", page); }, [page]);

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const can = (section) => currentUser && ROLE_PERMISSIONS[currentUser.role].includes(section);

  const updateIncident = async (id, patch) => {
    // If it's an AI incident from DB, we can update status
    const incident = incidents.find(i => i.id === id);
    if (incident && incident.dbId && patch.status) {
      try {
        const dbStatus = patch.status === 'enRoute' ? 'IN_PROGRESS' : patch.status === 'closed' ? 'RESOLVED' : 'PENDING';
        await updateDispatchStatus(incident.dbId, dbStatus);
      } catch(e) {
        console.error("Failed to update status on backend:", e);
      }
    }
    setIncidents((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const updateAlertStatus = async (alert, status) => {
    try {
      const updatedAlert = await updateEmergencyAlertStatus(alert.id, status);
      setEmergencyAlerts((items) => items.map((item) => (item.id === alert.id ? updatedAlert : item)));
      setSelectedAlert(updatedAlert);
      notify(t.alertStatusUpdated);
    } catch (error) {
      notify(error.message || t.alertStatusUpdateFailed);
    }
  };

  if (!currentUser) {
    return (
      <AuthScreen
        authMode={authMode}
        setAuthMode={setAuthMode}
        language={language}
        setLanguage={setLanguage}
        theme={theme}
        setTheme={setTheme}
        setCurrentUser={setCurrentUser}
        t={t}
        rtl={rtl}
      />
    );
  }

  const pageTitle = t[page];

  return (
    <div className={`app-shell ${theme} ${rtl ? "rtl" : ""}`} dir={rtl ? "rtl" : "ltr"}>
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <img src={EIS_LOGO_SRC} alt="EIS" />
          </div>
          <div>
            <strong>{t.appShort}</strong>
            <span>{t.centerName}</span>
          </div>
        </div>

        <nav className="nav-list">
          {accessibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={page === item.id ? "active" : ""}
                key={item.id}
                onClick={() => {
                  setPage(item.id);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{t[item.id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="operator-card">
          <div className="avatar">{initials(currentUser.name)}</div>
          <div>
            <strong>{currentUser.name}</strong>
            <span>{t.roles[currentUser.role]}</span>
          </div>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div>
            <span className="eyebrow">{t.governmentSystem}</span>
            <h1>{pageTitle}</h1>
          </div>
          <div className="topbar-actions">
            <button className="quiet-button" onClick={() => setLanguage(language === "en" ? "ar" : "en")}>
              <Languages size={17} />
              {language === "en" ? "العربية" : "English"}
            </button>
            <button className="icon-button" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className="icon-button has-dot" aria-label={t.notifications}>
              <Bell size={18} />
            </button>
            <button className="quiet-button" onClick={() => setCurrentUser(null)}>
              <LogOut size={17} />
              {t.logout}
            </button>
          </div>
        </header>

        <section className="content">
          {page === "dashboard" && (
            <Dashboard
              t={t}
              stats={stats}
              alertStats={alertStats}
              incidents={filteredIncidents}
              emergencyAlerts={emergencyAlerts}
              setPage={setPage}
              setSelectedIncident={setSelectedIncident}
              setSelectedAlert={setSelectedAlert}
            />
          )}
          {page === "emergencyAlerts" && (
            <EmergencyAlerts
              t={t}
              alerts={filteredEmergencyAlerts}
              loading={alertsLoading}
              error={alertsError}
              query={query}
              setQuery={setQuery}
              filter={alertStatusFilter}
              setFilter={setAlertStatusFilter}
              newAlertIds={newAlertIds}
              refresh={() => loadEmergencyAlerts()}
              setSelectedAlert={setSelectedAlert}
            />
          )}
          {page === "incidents" && (
            <Incidents
              t={t}
              incidents={filteredIncidents}
              query={query}
              setQuery={setQuery}
              filter={filter}
              setFilter={setFilter}
              setSelectedIncident={setSelectedIncident}
            />
          )}
          {page === "dispatch" && (
            <Dispatch
              t={t}
              incidents={incidents}
              updateIncident={updateIncident}
              notify={notify}
              canDispatch={can("dispatch")}
            />
          )}
          {page === "hospitals" && <Hospitals t={t} />}
          {page === "reports" && <Reports t={t} incidents={incidents} />}
          {page === "users" && <UsersPage t={t} canManage={currentUser.role === "nationalCommander"} />}
          {page === "aiUpload" && <AiVideoUploadPage t={t} rtl={rtl} />}
          {page === "settings" && (
            <Settings
              t={t}
              currentUser={currentUser}
              language={language}
              setLanguage={setLanguage}
              theme={theme}
              setTheme={setTheme}
            />
          )}
        </section>
      </main>

      {sidebarOpen && <button className="scrim" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />}
      {selectedIncident && (
        <IncidentPanel
          incident={incidents.find((item) => item.id === selectedIncident.id)}
          t={t}
          canDispatch={can("dispatch")}
          close={() => setSelectedIncident(null)}
          updateIncident={updateIncident}
          notify={notify}
        />
      )}
      {selectedAlert && (
        <EmergencyAlertPanel
          alert={emergencyAlerts.find((item) => item.id === selectedAlert.id) || selectedAlert}
          t={t}
          close={() => setSelectedAlert(null)}
          updateAlertStatus={updateAlertStatus}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function AuthScreen({ authMode, setAuthMode, language, setLanguage, theme, setTheme, setCurrentUser, t, rtl }) {
  const [form, setForm] = useState({ name: "", email: "dispatch@nerc.gov", password: "gov2026", role: "dispatchOfficer" });
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    if (authMode === "signup") {
      setCurrentUser({
        id: 99,
        name: form.name || "New Government Employee",
        email: form.email,
        role: form.role,
        region: "Pending Assignment"
      });
      return;
    }

    const user = STAFF.find((item) => item.email === form.email && item.password === form.password);
    if (!user) {
      setError(t.invalidCredentials);
      return;
    }
    setCurrentUser(user);
  };

  return (
    <div className={`auth-page ${theme} ${rtl ? "rtl" : ""}`} dir={rtl ? "rtl" : "ltr"}>
      <div className="auth-toolbar">
        <button className="quiet-button" onClick={() => setLanguage(language === "en" ? "ar" : "en")}>
          <Languages size={17} />
          {language === "en" ? "العربية" : "English"}
        </button>
        <button className="icon-button" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </div>
      <section className="auth-panel">
        <div className="seal">
          <img src={EIS_LOGO_SRC} alt="EIS" />
        </div>
        <span className="eyebrow">{t.governmentAccess}</span>
        <h1>{t.centerName}</h1>
        <p>{t.authIntro}</p>

        <div className="mode-switch">
          <button className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}>
            {t.login}
          </button>
          <button className={authMode === "signup" ? "active" : ""} onClick={() => setAuthMode("signup")}>
            {t.signup}
          </button>
        </div>

        <form onSubmit={submit} className="form-grid">
          {authMode === "signup" && (
            <label>
              {t.fullName}
              <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
          )}
          <label>
            {t.email}
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              required
            />
          </label>
          <label>
            {t.password}
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
          </label>
          {authMode === "signup" && (
            <label>
              {t.role}
              <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                {Object.entries(t.roles).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
          )}
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button" type="submit">
            <LockKeyhole size={18} />
            {authMode === "login" ? t.login : t.createAccount}
          </button>
        </form>

        <div className="demo-credentials">
          <strong>{t.demoCredentials}</strong>
          <span>commander@nerc.gov / gov2026</span>
          <span>dispatch@nerc.gov / gov2026</span>
        </div>
      </section>
    </div>
  );
}

function Dashboard({ t, stats, alertStats, incidents, emergencyAlerts, setPage, setSelectedIncident, setSelectedAlert }) {
  const topIncident = incidents[0];
  const latestAlert = emergencyAlerts[0];

  return (
    <div className="dashboard-grid">
      <div className="stat-grid">
        <Metric icon={RadioTower} label={t.totalIncidents} value={stats.total} />
        <Metric icon={AlertTriangle} label={t.pendingEmergencyAlerts} value={alertStats.pending} tone="danger" />
        <Metric icon={Ambulance} label={t.dispatched} value={stats.dispatched} />
        <Metric icon={CheckCircle2} label={t.resolved} value={alertStats.resolved + stats.closed} tone="success" />
      </div>

      <section className="panel main-alert emergency-feed">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">{t.driverAppFeed}</span>
            <h2>{t.latestEmergencyAlert}</h2>
          </div>
          <button className="quiet-button" onClick={() => setPage("emergencyAlerts")}>
            {t.viewAll}
            <ChevronRight size={16} />
          </button>
        </div>
        {latestAlert ? (
          <button className="latest-alert-card" onClick={() => setSelectedAlert(latestAlert)}>
            <span className={`status-pill ${latestAlert.status}`}>{formatStatus(latestAlert.status, t)}</span>
            <h3>{latestAlert.driver?.fullName || t.unknownDriver}</h3>
            <p>{latestAlert.vehicle?.plateNumber} · {latestAlert.vehicle?.vehicleType || t.vehicle}</p>
            <div className="case-meta">
              <span><Phone size={15} />{latestAlert.driver?.phoneNumber || t.unavailable}</span>
              <span><MapPin size={15} />{formatLocation(latestAlert, t)}</span>
              <span><Activity size={15} />{formatDate(latestAlert.createdAt, t)}</span>
            </div>
          </button>
        ) : (
          <EmptyState title={t.noEmergencyAlerts} body={t.noEmergencyAlertsHint} />
        )}
      </section>

      <section className="panel main-alert">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">{t.aiFeed}</span>
            <h2>{t.highestPriority}</h2>
          </div>
          <button className="quiet-button" onClick={() => setPage("incidents")}>
            {t.viewAll}
            <ChevronRight size={16} />
          </button>
        </div>
        {topIncident && (
          <div className="priority-case">
            <div className={`severity-badge ${topIncident.severity}`}>{formatSeverity(topIncident.severity, t)}</div>
            <h3>{topIncident.location}</h3>
            <p>{topIncident.summary}</p>
            <div className="case-meta">
              <span><MapPin size={15} />{topIncident.region}</span>
              <span><Camera size={15} />{topIncident.cameraNode}</span>
              <span><Activity size={15} />{topIncident.confidence}%</span>
            </div>
            <button className="primary-button" onClick={() => setSelectedIncident(topIncident)}>
              <ClipboardList size={18} />
              {t.openCase}
            </button>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h2>{t.commandQueue}</h2>
        </div>
        <div className="queue-list">
          {incidents.slice(0, 5).map((incident) => (
            <button key={incident.id} onClick={() => setSelectedIncident(incident)} className="queue-item">
              <span className={`status-dot ${incident.status}`} />
              <div>
                <strong>{incident.id}</strong>
                <small>{incident.location}</small>
              </div>
              <span>{incident.time}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel map-panel">
        <div className="panel-heading">
          <h2>{t.operationalMap}</h2>
        </div>
        <div className="map-canvas">
          {incidents.slice(0, 4).map((incident, index) => (
            <button
              key={incident.id}
              className={`map-pin ${incident.severity}`}
              style={{ left: `${22 + index * 17}%`, top: `${30 + (index % 2) * 25}%` }}
              title={incident.location}
            >
              <Siren size={16} />
            </button>
          ))}
          <div className="map-grid-line horizontal" />
          <div className="map-grid-line vertical" />
        </div>
      </section>
    </div>
  );
}

function EmergencyAlerts({
  t,
  alerts,
  loading,
  error,
  query,
  setQuery,
  filter,
  setFilter,
  newAlertIds,
  refresh,
  setSelectedAlert
}) {
  return (
    <section className="panel">
      <div className="table-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.searchEmergencyAlerts} />
        </div>
        <div className="segmented">
          {["PENDING", "IN_PROGRESS", "RESOLVED", "ALL"].map((item) => (
            <button key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>
              {formatStatus(item, t)}
            </button>
          ))}
        </div>
        <button className="icon-button" onClick={refresh} aria-label={t.refresh}>
          {loading ? <LoaderCircle className="spin" size={18} /> : <RefreshCw size={18} />}
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      {alerts.length === 0 && !loading ? (
        <EmptyState title={t.noEmergencyAlerts} body={t.noEmergencyAlertsHint} />
      ) : (
        <div className="alert-card-grid">
          {alerts.map((alert) => (
            <button
              key={alert.id}
              className={`emergency-alert-card ${newAlertIds.includes(alert.id) ? "new" : ""}`}
              onClick={() => setSelectedAlert(alert)}
            >
              <div className="alert-card-head">
                <span className={`status-pill ${alert.status}`}>{formatStatus(alert.status, t)}</span>
                <strong>#{alert.id}</strong>
                {alert.alertType === "CITIZEN_ACCIDENT_REPORT" && (
                  <span className="status-pill IN_PROGRESS" style={{ marginLeft: "auto" }}>
                    {formatAlertType(alert.alertType, t)}
                  </span>
                )}
              </div>
              {alert.alertType === "CITIZEN_ACCIDENT_REPORT" ? (
                <>
                  <h3>{alert.reporterName || t.unavailable}</h3>
                  <div className="alert-info-grid">
                    <span>{t.phoneNumber}<strong>{alert.reporterPhone || t.unavailable}</strong></span>
                    <span>{t.time}<strong>{formatDate(alert.createdAt, t)}</strong></span>
                  </div>
                  <p>{t.description}: {alert.description || t.unavailable}</p>
                  <p>{t.location}: {formatLocation(alert, t)}</p>
                  {alert.photoUrl && (
                    <div style={{ marginTop: 8 }}>
                      <img src={alert.photoUrl} alt={t.accidentPhoto} style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 8 }} />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h3>{alert.driver?.fullName || t.unknownDriver}</h3>
                  <div className="alert-info-grid">
                    <span>{t.phoneNumber}<strong>{alert.driver?.phoneNumber || t.unavailable}</strong></span>
                    <span>{t.plateNumber}<strong>{alert.vehicle?.plateNumber || t.unavailable}</strong></span>
                    <span>{t.bloodType}<strong>{alert.medical?.bloodType || t.unavailable}</strong></span>
                    <span>{t.time}<strong>{formatDate(alert.createdAt, t)}</strong></span>
                  </div>
                  <p>{t.chronicDiseases}: {formatList(alert.medical?.chronicDiseases, t)}</p>
                  <p>{t.drugAllergies}: {alert.medical?.drugAllergies || t.unavailable}</p>
                  <p>{t.emergencyContact}: {alert.emergencyContact?.contactName || t.unavailable} · {alert.emergencyContact?.contactPhone || t.unavailable}</p>
                  <p>{t.location}: {formatLocation(alert, t)}</p>
                </>
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function EmergencyAlertPanel({ alert, t, close, updateAlertStatus }) {
  if (!alert) return null;

  return (
    <div className="modal-backdrop" onClick={(event) => event.target === event.currentTarget && close()}>
      <article className="incident-panel alert-panel">
        <header>
          <div>
            <span className="eyebrow">
              {t.emergencyAlerts} #{alert.id} 
              {alert.alertType === "CITIZEN_ACCIDENT_REPORT" && ` - ${formatAlertType(alert.alertType, t)}`}
            </span>
            <h2>{alert.alertType === "CITIZEN_ACCIDENT_REPORT" ? alert.reporterName : (alert.driver?.fullName || t.unknownDriver)}</h2>
          </div>
          <button className="icon-button" onClick={close} aria-label={t.close}>
            <X size={18} />
          </button>
        </header>

        <div className="incident-detail-grid">
          {alert.alertType === "CITIZEN_ACCIDENT_REPORT" ? (
            <>
              <DetailSection
                title={t.reporterInformation}
                emptyLabel={t.unavailable}
                rows={[
                  [t.fullName, alert.reporterName],
                  [t.phoneNumber, alert.reporterPhone],
                  [t.description, alert.description]
                ]}
              />
              {alert.photoUrl && (
                <section>
                  <h3>{t.accidentPhoto}</h3>
                  <img src={alert.photoUrl} alt={t.accidentPhoto} style={{ width: "100%", maxHeight: 300, objectFit: "contain", borderRadius: 8, marginTop: 8 }} />
                </section>
              )}
            </>
          ) : (
            <>
              <DetailSection
                title={t.driverInformation}
                emptyLabel={t.unavailable}
                rows={[
                  [t.fullName, alert.driver?.fullName],
                  [t.phoneNumber, alert.driver?.phoneNumber]
                ]}
              />
              <DetailSection
                title={t.vehicleInformation}
                emptyLabel={t.unavailable}
                rows={[
                  [t.plateNumber, alert.vehicle?.plateNumber],
                  [t.vehicleType, alert.vehicle?.vehicleType],
                  [t.vehicleColor, alert.vehicle?.vehicleColor],
                  [t.manufacturingYear, alert.vehicle?.manufacturingYear]
                ]}
              />
              <DetailSection
                title={t.medicalInformation}
                emptyLabel={t.unavailable}
                rows={[
                  [t.bloodType, alert.medical?.bloodType],
                  [t.chronicDiseases, formatList(alert.medical?.chronicDiseases, t)],
                  [t.drugAllergies, alert.medical?.drugAllergies],
                  [t.currentMedications, alert.medical?.currentMedications],
                  [t.medicalNotes, alert.medical?.medicalNotes]
                ]}
              />
              <DetailSection
                title={t.emergencyContact}
                emptyLabel={t.unavailable}
                rows={[
                  [t.name, alert.emergencyContact?.contactName],
                  [t.phoneNumber, alert.emergencyContact?.contactPhone],
                  [t.relationship, alert.emergencyContact?.relationship]
                ]}
              />
            </>
          )}
          <DetailSection
            title={t.alertInformation}
            emptyLabel={t.unavailable}
            rows={[
              [t.requestType, formatAlertType(alert.requestType || alert.alertType, t)],
              [t.source, formatSource(alert.source, t)],
              [t.status, formatStatus(alert.status, t)],
              [t.createdAt, formatDate(alert.createdAt, t)],
              [t.location, formatLocation(alert, t)]
            ]}
          />
          <section>
            <h3>{t.actions}</h3>
            <div className="alert-actions">
              <button className="primary-button" disabled={alert.status === "IN_PROGRESS"} onClick={() => updateAlertStatus(alert, "IN_PROGRESS")}>
                {t.markInProgress}
              </button>
              <button className="secondary-button" disabled={alert.status === "RESOLVED"} onClick={() => updateAlertStatus(alert, "RESOLVED")}>
                {t.markResolved}
              </button>
              <button className="secondary-button danger-action" disabled={alert.status === "CANCELLED"} onClick={() => updateAlertStatus(alert, "CANCELLED")}>
                {t.cancelAlert}
              </button>
            </div>
          </section>
        </div>
      </article>
    </div>
  );
}

function DetailSection({ title, rows, emptyLabel = "—" }) {
  return (
    <section>
      <h3>{title}</h3>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || emptyLabel}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function EmptyState({ title, body }) {
  return (
    <div className="empty-state">
      <AlertTriangle size={24} />
      <strong>{title}</strong>
      <span>{body}</span>
    </div>
  );
}

function 
Incidents({ t, incidents, query, setQuery, filter, setFilter, setSelectedIncident }) {
  return (
    <section className="panel">
      <div className="table-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.searchIncidents} />
        </div>
        <div className="segmented">
          {["all", "critical", "high", "pending"].map((item) => (
            <button key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>
              {t.filters[item]}
            </button>
          ))}
        </div>
      </div>
      <div className="responsive-table">
        <table>
          <thead>
            <tr>
              <th>{t.incidentId}</th>
              <th>{t.location}</th>
              <th>{t.severity}</th>
              <th>{t.status}</th>
              <th>{t.unit}</th>
              <th>{t.time}</th>
              <th>{t.actions}</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr key={incident.id}>
                <td><strong>{incident.id}</strong></td>
                <td>{incident.location}</td>
                <td><span className={`severity-badge ${incident.severity}`}>{formatSeverity(incident.severity, t)}</span></td>
                <td><span className={`status-pill ${incident.status}`}>{formatStatus(incident.status, t)}</span></td>
                <td>{incident.unit || t.unassigned}</td>
                <td>{incident.time}</td>
                <td>
                  <button className="quiet-button" onClick={() => setSelectedIncident(incident)}>
                    {t.review}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Dispatch({ t, incidents, updateIncident, notify, canDispatch }) {
  const [confirmUnit, setConfirmUnit] = React.useState(null);
  const [confirmIncident, setConfirmIncident] = React.useState(null);

  const pending = incidents.filter((incident) => incident.status === "pending");
  const enRoute = incidents.filter((incident) => ["enRoute", "inProgress", "arrived"].includes(incident.status));

  const promptDispatch = (incident, unit) => {
    if (!canDispatch) return;
    setConfirmIncident(incident);
    setConfirmUnit(unit);
  };

  const confirmDispatch = async () => {
    if (!confirmUnit || !confirmIncident) return;
    try {
      const result = await assignUnitToDispatch(confirmIncident.dbId, confirmUnit.id, confirmUnit.type);
      updateIncident(confirmIncident.id, {
        status: "enRoute",
        unit: confirmUnit.id,
        timeline: [
          ...confirmIncident.timeline,
          { time: nowTime(), label: "unitDispatched", actor: "Dispatch desk" }
        ]
      });

      // Show toast based on Telegram result
      const telegramSent = result?.telegram?.sent;
      if (telegramSent) {
        notify(t.dispatchedTelegramSent.replace("{unit}", confirmUnit.id));
      } else {
        notify(t.dispatchedTelegramFailed.replace("{unit}", confirmUnit.id));
      }
    } catch (e) {
      notify(t.assignUnitFailed.replace("{message}", e.message));
    } finally {
      // Always close the modal regardless of success or error
      setConfirmUnit(null);
      setConfirmIncident(null);
    }
  };

  const changeStatus = async (incident, statusStr, localStatus) => {
    try {
      await updateDispatchStatus(incident.dbId, statusStr);
      updateIncident(incident.id, { status: localStatus });
      notify(t.statusUpdated.replace("{status}", formatStatus(statusStr, t)));
    } catch (e) {
      notify(t.statusUpdateFailed.replace("{message}", e.message));
    }
  };

  return (
    <div className="dispatch-grid">
      {confirmUnit && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ backgroundColor: 'var(--surface)', padding: '24px', borderRadius: '12px', maxWidth: '400px', width: '100%' }}>
            <h2 style={{ marginTop: 0, marginBottom: '16px' }}>{t.dispatchUnitQuestion}</h2>
            <p style={{ marginBottom: '24px', color: 'var(--text-secondary)' }}>
              {t.dispatchUnitConfirm.replace("{unit}", `${confirmUnit.id} ${formatUnitType(confirmUnit.type, t)}`).replace("{incident}", confirmIncident.id)}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="secondary-button" onClick={() => setConfirmUnit(null)}>{t.close}</button>
              <button className="primary-button" onClick={confirmDispatch}>{t.dispatchUnit}</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <section className="panel">
          <div className="panel-heading">
            <h2>{t.pendingDispatch}</h2>
          </div>
          <div className="queue-list">
            {pending.map((incident) => (
              <div className="dispatch-card" key={incident.id}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)', fontSize: '13px' }}>#{incident.id}</span>
                    <span className={`severity-badge ${incident.severity}`}>{formatSeverity(incident.severity, t)}</span>
                  </div>
                  <h3>{incident.location}</h3>
                  <p>{incident.summary}</p>
                  
                  {incident.coords && incident.coords !== t.unavailable && (
                    <a href={`https://www.google.com/maps?q=${incident.coords.replace(' N,', ',').replace(' E', '')}`} target="_blank" rel="noreferrer" style={{ fontSize: '13px', color: 'var(--primary)', textDecoration: 'none', display: 'inline-block', marginTop: '4px' }}>
                      <MapPin size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                      {t.viewLocationOnMap}
                    </a>
                  )}

                  {incident.videoUrl && (
                    <div style={{ marginTop: '12px' }}>
                      <video src={incident.videoUrl} controls style={{ width: '100%', borderRadius: '8px', maxHeight: '180px', backgroundColor: '#000' }} />
                    </div>
                  )}
                  {incident.requesterSnapshot && (
                    <div style={{ marginTop: '12px', padding: '12px', backgroundColor: 'var(--surface-sunken)', borderRadius: '8px', fontSize: '13px' }}>
                      <strong style={{ display: 'block', marginBottom: '4px', color: 'var(--text-primary)' }}>{t.driverIdentified}</strong>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        {incident.requesterSnapshot.fullName} ({incident.requesterSnapshot.phone})<br/>
                        <strong>{t.identificationMethod}:</strong> {formatDriverIdentificationMethod(incident.driverIdentifiedBy || incident.requesterSnapshot.identifiedBy, t)}<br/>
                        <strong>{t.matchConfidence}:</strong> {formatConfidence(incident.driverMatchConfidence || incident.requesterSnapshot.matchConfidence, t)}<br/>
                        <strong>{t.bloodType}:</strong> {incident.requesterSnapshot.bloodType || t.notAvailable}<br/>
                        <strong>{t.chronicDiseases}:</strong> {incident.requesterSnapshot.chronicDiseases || t.none}<br/>
                        <strong>{t.drugAllergies}:</strong> {incident.requesterSnapshot.drugAllergies || t.none}<br/>
                      </div>
                    </div>
                  )}
                  {!incident.requesterSnapshot && (
                    <div style={{ marginTop: '12px', padding: '12px', backgroundColor: 'var(--surface-sunken)', borderRadius: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <strong style={{ display: 'block', marginBottom: '4px', color: 'var(--text-primary)' }}>{t.noRegisteredDriverMatched}</strong>
                    </div>
                  )}
                </div>
                <div className="unit-list">
                  {SERVICE_UNITS.filter((unit) => unit.status === "available").slice(0, 3).map((unit) => (
                    <button key={unit.id} disabled={!canDispatch} onClick={() => promptDispatch(incident, unit)}>
                      <Ambulance size={17} />
                      <span>{unit.id}</span>
                      <small>{formatUnitType(unit.type, t)}</small>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {pending.length === 0 && <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>{t.noPendingDispatches}</div>}
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>{t.enRouteActive}</h2>
          </div>
          <div className="queue-list">
            {enRoute.map((incident) => (
              <div className="dispatch-card" key={incident.id}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)', fontSize: '13px' }}>#{incident.id}</span>
                    <span className="status-pill enRoute">{formatStatus(incident.status, t)}</span>
                  </div>
                  <h3>{incident.location}</h3>
                  <p>{incident.summary}</p>
                </div>
                <div className="unit-list" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', backgroundColor: 'var(--success-surface)', color: 'var(--success-text)', borderRadius: '8px', width: '100%', fontWeight: 500, marginBottom: '12px' }}>
                    <CheckCircle2 size={18} />
                    <span>{t.assignedUnit}: {incident.unit}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                    {incident.status !== 'arrived' && (
                      <button className="primary-button" style={{ flex: 1 }} disabled={!canDispatch} onClick={() => changeStatus(incident, 'ARRIVED', 'arrived')}>
                        {t.markArrived}
                      </button>
                    )}
                    <button className="secondary-button" style={{ flex: 1 }} disabled={!canDispatch} onClick={() => changeStatus(incident, 'RESOLVED', 'closed')}>{t.resolve}</button>
                  </div>
                </div>
              </div>
            ))}
            {enRoute.length === 0 && <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>{t.noActiveDispatches}</div>}
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <h2>{t.availableUnits}</h2>
        </div>
        <div className="resource-list">
          {SERVICE_UNITS.map((unit) => (
            <div className="resource-row" key={unit.id}>
              <Ambulance size={19} />
              <div>
                <strong>{unit.id} ? {formatUnitType(unit.type, t)}</strong>
                <span>{unit.region} · {unit.crew} {t.crewMembers}</span>
              </div>
              <span className={`status-pill ${unit.status}`}>{formatStatus(unit.status, t)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Hospitals({ t }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">{t.hospitalRouting}</span>
          <h2>{t.hospitalCapacity}</h2>
        </div>
      </div>
      <div className="hospital-grid">
        {HOSPITALS.map((hospital) => (
          <article className="hospital-card" key={hospital.id}>
            <div className="hospital-icon">
              <Building2 size={22} />
            </div>
            <div>
              <h3>{hospital.name}</h3>
              <p>{hospital.region} · {hospital.distance}</p>
            </div>
            <div className="capacity-line">
              <span>{hospital.beds} {t.beds}</span>
              <span className={`status-pill ${hospital.status}`}>{t.hospitalStatus[hospital.status]}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Reports({ t, incidents }) {
  const open = incidents.filter((incident) => incident.status !== "closed").length;
  const completed = incidents.filter((incident) => incident.status === "closed").length;

  return (
    <div className="reports-grid">
      <Metric icon={FileText} label={t.dailyReports} value={incidents.length} />
      <Metric icon={Siren} label={t.openIncidents} value={open} tone="danger" />
      <Metric icon={Activity} label={t.completedOperations} value={completed} />
      <section className="panel report-preview">
        <div className="panel-heading">
          <h2>{t.caseReport}</h2>
          <button className="primary-button">
            <FileText size={18} />
            {t.generateReport}
          </button>
        </div>
        <div className="report-sheet">
          <strong>{t.executiveSummary}</strong>
          <p>{t.reportCopy}</p>
          <div className="report-lines">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </section>
    </div>
  );
}

function UsersPage({ t, canManage }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>{t.userManagement}</h2>
        <button className="primary-button" disabled={!canManage}>
          <Plus size={18} />
          {t.addEmployee}
        </button>
      </div>
      <div className="responsive-table">
        <table>
          <thead>
            <tr>
              <th>{t.fullName}</th>
              <th>{t.email}</th>
              <th>{t.role}</th>
              <th>{t.region}</th>
              <th>{t.lastLogin}</th>
            </tr>
          </thead>
          <tbody>
            {STAFF.map((person) => (
              <tr key={person.id}>
                <td><strong>{person.name}</strong></td>
                <td>{person.email}</td>
                <td>{t.roles[person.role]}</td>
                <td>{person.region}</td>
                <td>{person.lastLogin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Settings({ t, currentUser, language, setLanguage, theme, setTheme }) {
  return (
    <section className="panel settings-panel">
      <div className="operator-card large">
        <div className="avatar">{initials(currentUser.name)}</div>
        <div>
          <strong>{currentUser.name}</strong>
          <span>{currentUser.email}</span>
          <small>{t.roles[currentUser.role]}</small>
        </div>
      </div>

      <div className="settings-row">
        <div>
          <strong>{t.language}</strong>
          <span>{t.languageHint}</span>
        </div>
        <div className="segmented">
          <button className={language === "en" ? "active" : ""} onClick={() => setLanguage("en")}>English</button>
          <button className={language === "ar" ? "active" : ""} onClick={() => setLanguage("ar")}>العربية</button>
        </div>
      </div>
      <div className="settings-row">
        <div>
          <strong>{t.appearance}</strong>
          <span>{t.appearanceHint}</span>
        </div>
        <div className="segmented">
          <button className={theme === "light" ? "active" : ""} onClick={() => setTheme("light")}>{t.light}</button>
          <button className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}>{t.dark}</button>
        </div>
      </div>
    </section>
  );
}

function IncidentPanel({ incident, t, close, updateIncident, notify, canDispatch }) {
  const [note, setNote] = useState("");

  if (!incident) return null;

  const notifyHospital = () => {
    updateIncident(incident.id, {
      hospital: HOSPITALS[0].name,
      timeline: [...incident.timeline, { time: nowTime(), label: "hospitalNotified", actor: "System routing" }]
    });
    notify(t.hospitalNotified);
  };

  const closeCase = () => {
    updateIncident(incident.id, {
      status: "closed",
      timeline: [...incident.timeline, { time: nowTime(), label: "caseClosed", actor: "Operations center" }]
    });
    notify(t.caseClosed);
    close();
  };

  const addNote = () => {
    if (!note.trim()) return;
    updateIncident(incident.id, {
      notes: [...incident.notes, { author: "Operator", time: nowTime(), text: note }]
    });
    setNote("");
  };

  return (
    <div className="modal-backdrop" onClick={(event) => event.target === event.currentTarget && close()}>
      <article className="incident-panel">
        <header>
          <div>
            <span className="eyebrow">{incident.id}</span>
            <h2>{incident.location}</h2>
          </div>
          <button className="icon-button" onClick={close} aria-label={t.close}>
            <X size={18} />
          </button>
        </header>

        {incident.videoUrl && (
          <div className="incident-video">
            <video src={incident.videoUrl} controls autoPlay muted style={{ width: '100%', borderRadius: '8px', marginBottom: '16px', maxHeight: '300px', backgroundColor: '#000' }}></video>
          </div>
        )}

        <div className="incident-detail-grid">
          <section>
            <h3>{t.aiAnalysis}</h3>
            <p>{incident.summary}</p>
            <dl>
              <div><dt>{t.cameraNode}</dt><dd>{incident.cameraNode}</dd></div>
              <div><dt>{t.coordinates}</dt><dd>{incident.coords}</dd></div>
              <div><dt>{t.confidence}</dt><dd>{incident.confidence}%</dd></div>
            </dl>
          </section>
          
          <section>
            <h3>{incident.requesterSnapshot ? t.driverIdentified : t.noRegisteredDriverMatched}</h3>
            {incident.requesterSnapshot ? (
              <dl>
                <div><dt>{t.driverName}</dt><dd>{incident.requesterSnapshot.fullName || t.notAvailable}</dd></div>
                <div><dt>{t.phone}</dt><dd>{incident.requesterSnapshot.phone || t.notAvailable}</dd></div>
                <div><dt>{t.plate}</dt><dd>{incident.requesterSnapshot.vehiclePlate || incident.plateNumber || t.notAvailable}</dd></div>
                <div><dt>{t.identificationMethod}</dt><dd>{formatDriverIdentificationMethod(incident.driverIdentifiedBy || incident.requesterSnapshot.identifiedBy, t)}</dd></div>
                <div><dt>{t.matchConfidence}</dt><dd>{formatConfidence(incident.driverMatchConfidence || incident.requesterSnapshot.matchConfidence, t)}</dd></div>
                <div><dt>{t.bloodType}</dt><dd>{incident.requesterSnapshot.bloodType || t.notAvailable}</dd></div>
                <div><dt>{t.chronicDiseases}</dt><dd>{incident.requesterSnapshot.chronicDiseases || t.none}</dd></div>
                <div><dt>{t.drugAllergies}</dt><dd>{incident.requesterSnapshot.drugAllergies || t.none}</dd></div>
                <div><dt>{t.currentMedications}</dt><dd>{incident.requesterSnapshot.currentMedications || t.none}</dd></div>
                <div><dt>{t.medicalNotes}</dt><dd>{incident.requesterSnapshot.medicalNotes || incident.requesterSnapshot.consentNote || t.none}</dd></div>
                <div><dt>{t.emergencyContact}</dt><dd>{incident.requesterSnapshot.emergencyContactName || t.notAvailable} · {incident.requesterSnapshot.emergencyContactPhone || t.notAvailable}</dd></div>
              </dl>
            ) : (
              <p>{t.noRegisteredDriverMatched}</p>
            )}
          </section>

          <section>
            <h3>{t.recommendedAction}</h3>
            <div className="equipment-list">
              {incident.equipment.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
            <button className="primary-button" disabled={!canDispatch} onClick={notifyHospital}>
              <Building2 size={18} />
              {t.notifyHospital}
            </button>
            <button className="secondary-button" disabled={!canDispatch} onClick={closeCase}>
              <CheckCircle2 size={18} />
              {t.closeCase}
            </button>
          </section>
        </div>

        <div className="notes-grid">
          <section>
            <h3>{t.timeline}</h3>
            <div className="timeline">
              {incident.timeline.map((item, index) => (
                <div key={`${item.time}-${index}`}>
                  <span />
                  <strong>{t.timelineLabels[item.label]}</strong>
                  <small>{item.time} · {item.actor}</small>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h3>{t.caseNotes}</h3>
            <div className="note-list">
              {incident.notes.map((item, index) => (
                <p key={index}><strong>{item.author}</strong> {item.text}</p>
              ))}
            </div>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder={t.addNote} />
            <button className="quiet-button" onClick={addNote}>{t.saveNote}</button>
          </section>
        </div>
      </article>
    </div>
  );
}

function Metric({ icon: Icon, label, value, tone = "neutral" }) {
  return (
    <article className={`metric ${tone}`}>
      <div><Icon size={21} /></div>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function nowTime() {
  return new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" });
}

function formatStatus(value, t) {
  if (value === undefined || value === null || value === "") return t.unavailable;
  return t.statusLabels?.[value] || t.alertStatusLabels?.[value] || String(value);
}

function formatSeverity(value, t) {
  if (value === undefined || value === null || value === "") return t.unavailable;
  return t.severityLabels?.[value] || String(value);
}

function formatDriverIdentificationMethod(value, t) {
  if (value === "FACE_RECOGNITION") return t.faceRecognition;
  if (value === "PLATE_NUMBER") return t.plateNumberMethod;
  return value || t.notAvailable || t.unavailable;
}

function formatConfidence(value, t) {
  if (value === undefined || value === null || value === "") return t.notAvailable || t.unavailable;
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) return String(value);
  return `${Math.round(numericValue * 100)}%`;
}

function formatAlertType(value, t) {
  if (value === undefined || value === null || value === "") return t.unavailable;
  return t.alertTypeLabels?.[value] || String(value);
}

function formatSource(value, t) {
  if (value === undefined || value === null || value === "") return t.unavailable;
  return t.sourceLabels?.[value] || String(value);
}

function formatUnitType(value, t) {
  if (value === undefined || value === null || value === "") return t.unavailable;
  return t.unitTypes?.[value] || String(value);
}

function formatBoolean(value, t) {
  return value ? t.yes : t.no;
}

function formatDate(value, t) {
  if (!value) return t?.unavailable || "—";
  return new Date(value).toLocaleString();
}

function formatLocation(alert, t) {
  const latitude = alert.location?.latitude;
  const longitude = alert.location?.longitude;
  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return t?.unavailable || "—";
  }

  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

function formatList(items, t) {
  return Array.isArray(items) && items.length ? items.join(", ") : (t?.unavailable || "—");
}

createRoot(document.getElementById("root")).render(<App />);
