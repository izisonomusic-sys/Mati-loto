"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowDownToLine, CheckCircle2, Clock3, CreditCard, LogOut, RefreshCw, ShieldCheck, Users, XCircle } from "lucide-react";

const SUPABASE_URL = "https://fiiekkzsrkfjonizubzg.supabase.co";
const SUPABASE_KEY = "sb_publishable_AuSzjofsIlreEw82M5c1Ig_S91vxbZY";
const ADMIN_FUNCTION = SUPABASE_URL + "/functions/v1/mati-loto-admin-dashboard";

type Payment = {
  id: string; order_id: string; payment_id?: string; last_name: string; first_name: string;
  whatsapp: string; email: string; payment_phone?: string; country_code?: string; network_code?: string;
  amount: number; currency: string; status: string; provider_status?: string; provider_reference?: string;
  provider_message?: string; created_at: string; paid_at?: string;
};
type Dashboard = { admin_email: string; stats: { total_members: number; paid: number; pending: number; failed: number; revenue_xof: number }; payments: Payment[]; refreshed_at: string };

function money(value: number) { return new Intl.NumberFormat("fr-FR").format(value) + " FCFA"; }
function date(value?: string) { return value ? new Date(value).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—"; }
function statusLabel(value: string) { return value === "paid" ? "Payé" : value === "pending" ? "En attente" : value === "failed" ? "Échoué" : value; }

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login"|"signup">("login");
  const [token, setToken] = useState("");
  const [data, setData] = useState<Dashboard|null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadDashboard(accessToken: string) {
    const response = await fetch(ADMIN_FUNCTION, { headers: { Authorization: "Bearer " + accessToken, apikey: SUPABASE_KEY }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Accès administrateur refusé.");
    setData(result);
    setToken(accessToken);
    sessionStorage.setItem("mati_loto_admin_token", accessToken);
    setError("");
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("mati_loto_admin_token");
    if (saved) loadDashboard(saved).catch(() => { sessionStorage.removeItem("mati_loto_admin_token"); });
  }, []);

  async function authenticate(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const endpoint = mode === "login" ? "/auth/v1/token?grant_type=password" : "/auth/v1/signup";
      const response = await fetch(SUPABASE_URL + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.msg || result.message || result.error_description || result.error || "Authentification impossible.");
      const accessToken = result.access_token || result.session?.access_token;
      if (!accessToken) {
        setMessage("Compte créé. Vérifie ta boîte e-mail pour confirmer l'adresse, puis connecte-toi ici.");
      } else {
        await loadDashboard(accessToken);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally { setBusy(false); }
  }

  function logout() {
    sessionStorage.removeItem("mati_loto_admin_token");
    setToken(""); setData(null); setPassword(""); setError(""); setMessage("");
  }

  async function refresh() {
    if (!token) return;
    setBusy(true);
    try { await loadDashboard(token); }
    catch (e) { setError(e instanceof Error ? e.message : "Actualisation impossible."); }
    finally { setBusy(false); }
  }

  if (!data) return (
    <main className="admin-shell">
      <div className="admin-login-card">
        <div className="admin-brand"><span><ShieldCheck size={25}/></span><div><b>MATI-LOTO VIP</b><small>ESPACE ADMINISTRATEUR</small></div></div>
        <div className="admin-login-icon"><ShieldCheck size={28}/></div>
        <h1>{mode === "login" ? "Connexion admin" : "Créer un compte admin"}</h1>
        <p>Accès privé réservé à l'administrateur autorisé de MATI-LOTO VIP.</p>
        <form onSubmit={authenticate}>
          <label>Adresse e-mail<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@exemple.com"/></label>
          <label>Mot de passe<input type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Ton mot de passe"/></label>
          {error && <div className="admin-alert">{error}</div>}
          {message && <div className="admin-message">{message}</div>}
          <button className="admin-primary" disabled={busy}>{busy ? "Patiente…" : mode === "login" ? "SE CONNECTER" : "CRÉER MON COMPTE"}</button>
        </form>
        <button className="admin-mode" onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");setMessage("");}}>{mode==="login"?"Première connexion ? Créer un compte":"Déjà un compte ? Se connecter"}</button>
        <a className="admin-back" href="/">← Retour au site public</a>
      </div>
    </main>
  );

  const stats = [
    { label: "Inscriptions", value: data.stats.total_members, icon: Users, note: "Tous les dossiers" },
    { label: "Paiements confirmés", value: data.stats.paid, icon: CheckCircle2, note: "Accès VIP validé" },
    { label: "En attente", value: data.stats.pending, icon: Clock3, note: "À vérifier" },
    { label: "Échoués", value: data.stats.failed, icon: XCircle, note: "Non validés" },
  ];
  return (
    <main className="admin-dashboard">
      <header className="admin-header"><a href="/" className="admin-brand"><span><ShieldCheck size={23}/></span><div><b>MATI-LOTO VIP</b><small>ADMINISTRATION</small></div></a><div className="admin-user"><span>{data.admin_email}</span><button onClick={refresh} title="Actualiser"><RefreshCw size={17}/></button><button onClick={logout} title="Déconnexion"><LogOut size={17}/></button></div></header>
      <div className="admin-content">
        <div className="admin-heading"><div><span className="admin-kicker">VUE D'ENSEMBLE</span><h1>Tableau de bord</h1><p>Suivi des inscriptions et des transactions MATI-LOTO VIP.</p></div><button className="admin-refresh" onClick={refresh} disabled={busy}><RefreshCw size={16}/> Actualiser</button></div>
        <section className="admin-stats">
          {stats.map((item,i)=><article className="admin-stat" key={item.label}><div className="admin-stat-top"><span>{item.label}</span><item.icon size={19}/></div><strong>{item.value.toLocaleString("fr-FR")}</strong><small>{item.note}</small></article>)}
        </section>
        <section className="admin-revenue"><div className="admin-revenue-icon"><CreditCard size={22}/></div><div><small>RECETTES CONFIRMÉES</small><strong>{money(data.stats.revenue_xof)}</strong></div><span><Activity size={15}/> Paiements validés uniquement</span></section>
        <section className="admin-table-card"><div className="admin-table-heading"><div><h2>Dernières inscriptions et paiements</h2><p>Les 100 dossiers les plus récents</p></div><span>{data.payments.length} dossier(s)</span></div>
          <div className="admin-table-wrap"><table><thead><tr><th>Membre</th><th>Contact</th><th>Pays / réseau</th><th>Montant</th><th>Statut</th><th>Date</th></tr></thead><tbody>
            {data.payments.map(row=><tr key={row.id}><td><b>{row.first_name} {row.last_name}</b><small>{row.order_id.slice(0,8)}…</small></td><td>{row.payment_phone || row.whatsapp}<small>{row.email}</small></td><td>{row.country_code || "—"}<small>{row.network_code || "—"}</small></td><td>{money(row.amount)}</td><td><span className={"admin-status "+row.status}>{statusLabel(row.status)}</span>{row.provider_status && <small>{row.provider_status}</small>}</td><td>{date(row.created_at)}{row.paid_at && <small>Payé : {date(row.paid_at)}</small>}</td></tr>)}
            {data.payments.length===0 && <tr><td colSpan={6} className="admin-empty">Aucune inscription pour le moment.</td></tr>}
          </tbody></table></div>
        </section>
        <p className="admin-footnote"><ShieldCheck size={14}/> Les données affichées sont accessibles uniquement aux comptes administrateurs autorisés. Dernière actualisation : {date(data.refreshed_at)}</p>
      </div>
    </main>
  );
}
