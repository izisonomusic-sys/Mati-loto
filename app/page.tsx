"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, CheckCircle2, ChevronLeft, Crown, Gem, LockKeyhole, MessageCircle, ShieldCheck, Sparkles, Trophy, Users, Wallet, LoaderCircle, AlertCircle, Smartphone } from "lucide-react";

type Details = { lastName: string; firstName: string; email: string; paymentPhone: string };
type Method = { country_code: string; country_name: string; currency: string; network_code: string; network_name: string; payin: { available: boolean; otp_required: boolean; otp_instructions?: string; tiers?: { min_amount?: number; max_amount?: number }[] } };
const initial: Details = { lastName: "", firstName: "", email: "", paymentPhone: "" };
const COUNTRIES = [
  { code: "TG", name: "Togo", prefix: "+228" },
  { code: "BJ", name: "Bénin", prefix: "+229" },
  { code: "CI", name: "Côte d’Ivoire", prefix: "+225" },
];
const SUPABASE_FUNCTIONS = "https://fiiekkzsrkfjonizubzg.supabase.co/functions/v1";
const PRICE = 10000;

export default function Home() {
  const [step, setStep] = useState(0);
  const [details, setDetails] = useState<Details>(initial);
  const [country, setCountry] = useState("TG");
  const [network, setNetwork] = useState("");
  const [methods, setMethods] = useState<Method[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [prepaymentOtp, setPrepaymentOtp] = useState("");
  const [notice, setNotice] = useState("");
  const [instructions, setInstructions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"idle"|"pending"|"failed"|"paid">("idle");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  const update = (key: keyof Details, value: string) => setDetails(old => ({ ...old, [key]: value }));
  const countryInfo = COUNTRIES.find(c => c.code === country)!;
  const countryMethods = useMemo(() => methods.filter(m => m.country_code === country && m.payin?.available), [methods, country]);
  const selectedMethod = countryMethods.find(m => m.network_code === network) || null;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email);
  const phoneDigits = details.paymentPhone.replace(/\D/g, "");
  const validPhone = phoneDigits.length >= 8 && phoneDigits.length <= 15;
  const validIdentity = Boolean(details.lastName.trim() && details.firstName.trim());
  const canPay = validIdentity && validEmail && validPhone && Boolean(selectedMethod) && (!selectedMethod?.payin?.otp_required || /^\d{4,8}$/.test(prepaymentOtp));

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/payment-methods", { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok || !payload?.ok || !payload?.catalog?.success || !Array.isArray(payload?.catalog?.data)) {
          throw new Error(payload?.error || "Les moyens de paiement sont momentanément indisponibles.");
        }
        const available = payload.catalog.data.filter((m: Method) => ["TG", "BJ", "CI"].includes(m.country_code) && m.payin?.available && (m.payin?.tiers || []).some(t => PRICE >= Number(t.min_amount ?? 0) && PRICE <= Number(t.max_amount ?? Number.MAX_SAFE_INTEGER)));
        if (active) {
          setMethods(available);
          setCatalogError(available.length ? "" : "Aucun opérateur n'est actuellement disponible pour ces trois pays.");
        }
      } catch (error) {
        if (active) setCatalogError(error instanceof Error ? error.message : "Impossible de charger les opérateurs.");
      } finally { if (active) setCatalogLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const first = methods.find(m => m.country_code === country);
    setNetwork(first?.network_code || "");
    setPrepaymentOtp("");
  }, [country, methods]);

  useEffect(() => {
    if (!orderId || paymentStatus !== "pending") return;
    let active = true;
    const check = async () => {
      try {
        const response = await fetch(`${SUPABASE_FUNCTIONS}/mati-loto-payment-status`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_id: orderId })
        });
        const data = await response.json();
        if (!active) return;
        if (data.status === "paid" && data.paid === true && data.whatsapp_url) {
          setPaymentStatus("paid"); setWhatsappUrl(data.whatsapp_url); setStep(3); setNotice("");
        } else if (data.status === "failed") {
          setPaymentStatus("failed"); setNotice(data.message || "Le paiement a échoué ou a été annulé. Aucun accès au groupe n'a été accordé. Vous pouvez réessayer.");
        }
      } catch { /* retry on the next interval */ }
    };
    check();
    const timer = window.setInterval(check, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [orderId, paymentStatus]);

  async function startPayment() {
    if (!canPay || busy || !selectedMethod) return;
    setBusy(true); setNotice(""); setInstructions([]);
    try {
      const response = await fetch(`${SUPABASE_FUNCTIONS}/mati-loto-create-payment`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          last_name: details.lastName, first_name: details.firstName,
          whatsapp: details.paymentPhone, payment_phone: details.paymentPhone,
          email: details.email, country, currency: "XOF", network,
          amount: PRICE, prepayment_otp: prepaymentOtp
        })
      });
      const data = await response.json();
      if (!response.ok || !data.order_id) throw new Error(data.error || "Impossible de démarrer le paiement.");
      setOrderId(data.order_id); setPaymentStatus("pending");
      const nextInstructions = Array.isArray(data.instructions) ? data.instructions.map((x: unknown) => typeof x === "string" ? x : JSON.stringify(x)) : [];
      setInstructions(nextInstructions);
      setNotice(data.message || "Demande envoyée à SasPay. Confirmez la notification Mobile Money sur votre téléphone. Le paiement sera vérifié automatiquement.");
      if (data.checkout_url) window.location.assign(data.checkout_url);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Une erreur est survenue. Réessayez.");
    } finally { setBusy(false); }
  }

  return (
    <main>
      <div className="topbar"><div className="wrap topbar-inner"><a className="brand" href="#"><span className="brand-mark"><Gem size={23}/></span><span>MATI-LOTO <b>VIP</b></span></a><span className="secure"><LockKeyhole size={13}/> ESPACE MEMBRES</span></div></div>
      <section className="hero">
        <div className="hero-glow glow-one"/><div className="hero-glow glow-two"/>
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={14}/> LE RENDEZ-VOUS DES PASSIONNÉS</div>
            <h1>Cap sur la<br/><span>victoire.</span></h1>
            <p className="hero-lead">Rejoignez MATI-LOTO VIP : une communauté de passionnés, des animations et un seul état d’esprit — viser la victoire, avec passion et responsabilité.</p>
            <div className="hero-points"><span><CheckCircle2/> Communauté privée WhatsApp</span><span><ShieldCheck/> Paiement vérifié et sécurisé</span></div>
            <button className="join-button" onClick={() => { setStep(1); setNotice(""); document.getElementById("inscription")?.scrollIntoView({ behavior: "smooth" }); }}>
              <span className="join-icon"><Crown size={23}/></span><span>REJOINDRE LE VIP<small>Accès membre · 10 000 F CFA</small></span><ArrowRight className="join-arrow"/>
            </button>
            <div className="hero-note"><LockKeyhole size={13}/> Inscription en 3 étapes · Accès après confirmation du paiement</div>
          </div>
          <div className="lotto-art" aria-label="Illustration de boules de loto dorées et vertes">
            <div className="art-orbit orbit-a"/><div className="art-orbit orbit-b"/>
            <div className="confetti c1"/><div className="confetti c2"/><div className="confetti c3"/>
            <div className="ball ball-large">07</div><div className="ball ball-mid">18</div><div className="ball ball-small">24</div><div className="ball ball-four">36</div><div className="ball ball-five">42</div>
            <div className="art-label"><span>MATI-LOTO</span><b>VIP</b><small>LA COMMUNAUTÉ PRIVÉE</small></div>
            <div className="art-spark spark-a">✦</div><div className="art-spark spark-b">✧</div>
          </div>
        </div>
        <div className="hero-bottom"><div className="wrap ticker"><span>✦ MATI-LOTO VIP</span><i/><span>UNE COMMUNAUTÉ PRIVÉE</span><i/><span>REJOIGNEZ-NOUS</span><i/><span>✦ MATI-LOTO VIP</span></div></div>
      </section>
      <section className="benefits wrap">
        <div className="section-heading"><span className="eyebrow dark">VOTRE ESPACE PRIVÉ</span><h2>Le VIP commence <em>ici.</em></h2><p>Une adhésion simple, un parcours clair et un accès réservé aux membres dont le paiement est confirmé.</p></div>
        <div className="benefit-grid">
          <article className="benefit-card"><div className="benefit-icon"><Users/></div><h3>Communauté privée</h3><p>Retrouvez les autres membres dans votre groupe WhatsApp privé.</p></article>
          <article className="benefit-card"><div className="benefit-icon"><Trophy/></div><h3>Objectif victoire</h3><p>Gardez le cap, partagez la passion du loto et vivez chaque tirage avec enthousiasme. Aucun résultat n’est garanti.</p></article>
          <article className="benefit-card"><div className="benefit-icon"><ShieldCheck/></div><h3>Accès contrôlé</h3><p>Le lien du groupe est présenté uniquement après vérification du paiement.</p></article>
        </div>
      </section>
      <section className="signup-section" id="inscription">
        <div className="wrap signup-wrap">
          <div className="section-heading"><span className="eyebrow dark">INSCRIPTION MEMBRE</span><h2>Rejoignez MATI-LOTO <em>VIP</em></h2><p>Choisissez votre pays et votre opérateur. Le tarif est de 10 000 FCFA au Togo, au Bénin et en Côte d’Ivoire.</p></div>
          <div className="signup-card">
            <div className="steps">
              {[[ "01","Informations" ],[ "02","Paiement" ],[ "03","Accès VIP" ]].map(([num,label],i)=><div className={`step ${step===i+1?"active":step>i+1?"done":""}`} key={num}><div className="step-number">{step>i+1?<Check size={17}/>:num}</div><span>{label}</span></div>)}
            </div>
            {step===0 && <div className="step-content welcome-step"><div className="form-emblem"><Crown size={29}/></div><span className="eyebrow dark">ACCÈS MEMBRE</span><h3>Votre aventure VIP commence ici.</h3><p>Préparez vos informations. L'inscription se fait en quelques instants.</p><div className="price-line"><span>Adhésion unique</span><strong>10 000 <small>F CFA</small></strong></div><button className="primary-button" onClick={()=>setStep(1)}>COMMENCER L'INSCRIPTION <ArrowRight size={17}/></button></div>}
            {step===1 && <div className="step-content"><span className="eyebrow dark">ÉTAPE 1 SUR 3</span><h3>Vos informations</h3><p>Renseignez votre nom et votre prénom pour créer votre dossier membre.</p><div className="fields two"><label>Nom<input value={details.lastName} onChange={e=>update("lastName",e.target.value)} placeholder="Votre nom" autoComplete="family-name"/></label><label>Prénom<input value={details.firstName} onChange={e=>update("firstName",e.target.value)} placeholder="Votre prénom" autoComplete="given-name"/></label></div><div className="form-actions"><button className="back-button" onClick={()=>setStep(0)}><ChevronLeft size={17}/> Retour</button><button className="primary-button" disabled={!validIdentity} onClick={()=>{setStep(2);setNotice("");}}>CONTINUER <ArrowRight size={17}/></button></div></div>}
            {step===2 && <div className="step-content"><span className="eyebrow dark">ÉTAPE 2 SUR 3</span><h3>Finalisez votre adhésion</h3><p>Vos nom et prénom sont conservés. Sélectionnez votre pays, votre opérateur et le numéro qui reçoit votre argent Mobile Money.</p><div className="summary-row"><span>Nom du membre</span><strong>{details.firstName} {details.lastName}</strong></div>
              <div className="fields two"><label>Pays<select value={country} onChange={e=>{setCountry(e.target.value);setNotice("");}}>{COUNTRIES.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></label><label>Opérateur / réseau<select value={network} onChange={e=>{setNetwork(e.target.value);setPrepaymentOtp("");}} disabled={catalogLoading||countryMethods.length===0}><option value="">Choisir un opérateur</option>{countryMethods.map(m=><option key={m.network_code} value={m.network_code}>{m.network_name}</option>)}</select></label></div>
              <label>Numéro Mobile Money<input value={details.paymentPhone} onChange={e=>update("paymentPhone",e.target.value)} placeholder={`${countryInfo.prefix} 90 00 00 00`} inputMode="tel" autoComplete="tel"/></label>
              <label>Adresse e-mail<input type="email" value={details.email} onChange={e=>update("email",e.target.value)} placeholder="exemple@email.com" autoComplete="email"/></label>
              {selectedMethod?.payin?.otp_required && <div className="otp-panel"><strong>Code OTP préalable requis</strong><p>{selectedMethod.payin.otp_instructions || "Obtenez le code auprès de votre opérateur, puis saisissez-le ici."}</p><label>Code OTP<input value={prepaymentOtp} onChange={e=>setPrepaymentOtp(e.target.value.replace(/\D/g,"").slice(0,8))} inputMode="numeric" placeholder="Code à 4 à 8 chiffres"/></label></div>}
              <div className="payment-total"><span>Montant à régler</span><strong>10 000 F CFA</strong></div>
              <div className="payment-info"><Wallet size={19}/><span>Paiement Mobile Money via SasPay. La demande sera envoyée au numéro indiqué ci-dessus. L'accès WhatsApp sera débloqué uniquement après confirmation effective du paiement.</span></div>
              {catalogLoading && <div className="notice"><LoaderCircle className="spin" size={16}/> Chargement des opérateurs disponibles…</div>}
              {!catalogLoading && catalogError && <div className="notice error-notice"><AlertCircle size={17}/>{catalogError}</div>}
              {paymentStatus==="pending" && <div className="payment-wait"><LoaderCircle className="spin" size={22}/><div><strong>Paiement en attente</strong><span>Confirmez la demande sur votre téléphone. Vérification automatique en cours…</span></div></div>}
              {instructions.map((item,i)=><div className="notice" key={i}>{item}</div>)}
              {notice && <div className={`notice ${paymentStatus==="failed"||paymentStatus==="idle"?"error-notice":""}`}>{paymentStatus==="failed"||paymentStatus==="idle"?<AlertCircle size={17}/>:null}{notice}</div>}
              <div className="form-actions"><button className="back-button" disabled={busy||paymentStatus==="pending"} onClick={()=>{setStep(1);setNotice("");}}><ChevronLeft size={17}/> Retour</button><button className="primary-button" onClick={startPayment} disabled={!canPay||busy||paymentStatus==="pending"||catalogLoading}>{busy?<><LoaderCircle className="spin" size={17}/> ENVOI…</>:paymentStatus==="failed"?"RÉESSAYER LE PAIEMENT":"EFFECTUER LE PAIEMENT"} <ArrowRight size={17}/></button></div>
            </div>}
            {step===3 && paymentStatus==="paid" && <div className="step-content success-step"><div className="success-icon"><CheckCircle2 size={38}/></div><span className="eyebrow dark">ÉTAPE 3 SUR 3</span><h3>Paiement approuvé !</h3><p>Votre paiement de 10 000 F CFA a été confirmé par SasPay. Vous pouvez maintenant rejoindre le groupe WhatsApp MATI-LOTO VIP.</p>{whatsappUrl && <a className="primary-button whatsapp-button" href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={19}/> REJOINDRE LE GROUPE WHATSAPP</a>}<small className="muted">Votre adhésion est validée. Bienvenue dans MATI-LOTO VIP !</small></div>}
          </div>
          <div className="under-card"><LockKeyhole size={14}/> Vos informations sont utilisées uniquement pour traiter votre adhésion.</div>
        </div>
      </section>
      <footer><div className="wrap footer-inner"><a className="brand" href="#"><span className="brand-mark"><Gem size={20}/></span><span>MATI-LOTO <b>VIP</b></span></a><span>© {new Date().getFullYear()} MATI-LOTO VIP. Tous droits réservés.</span><span className="footer-responsible">Jouez de manière responsable · 18+</span></div></footer>
    </main>
  );
}
