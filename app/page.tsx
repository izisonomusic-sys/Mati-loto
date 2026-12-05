"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, CheckCircle2, ChevronLeft, Crown, Gem, LockKeyhole, MessageCircle, ShieldCheck, Sparkles, Trophy, Users, Wallet, LoaderCircle, AlertCircle } from "lucide-react";

type Details = { lastName: string; firstName: string; whatsapp: string; email: string };
const initial: Details = { lastName: "", firstName: "", whatsapp: "", email: "" };
const SUPABASE_FUNCTIONS = "https://fiiekkzsrkfjonizubzg.supabase.co/functions/v1";

export default function Home() {
  const [step, setStep] = useState(0);
  const [details, setDetails] = useState<Details>(initial);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"idle"|"pending"|"failed"|"paid">("idle");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  const update = (key: keyof Details, value: string) => setDetails(old => ({ ...old, [key]: value }));
  const validPhone = details.whatsapp.replace(/\D/g, "").length >= 8;
  const canContinue = Boolean(details.lastName.trim() && details.firstName.trim() && validPhone);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email);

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
          setPaymentStatus("failed"); setNotice("Le paiement a échoué ou a été annulé. Aucun accès au groupe n'a été accordé. Vous pouvez réessayer.");
        }
      } catch { /* retry on the next interval */ }
    };
    check();
    const timer = window.setInterval(check, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [orderId, paymentStatus]);

  async function startPayment() {
    if (!validEmail || busy) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch(`${SUPABASE_FUNCTIONS}/mati-loto-create-payment`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ last_name: details.lastName, first_name: details.firstName, whatsapp: details.whatsapp, email: details.email })
      });
      const data = await response.json();
      if (!response.ok || !data.order_id) throw new Error(data.error || "Impossible de démarrer le paiement.");
      setOrderId(data.order_id); setPaymentStatus("pending");
      setNotice("Demande envoyée à SasPay. Validez la notification Mobile Money sur votre téléphone. Nous vérifions automatiquement le paiement.");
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
          <div className="section-heading"><span className="eyebrow dark">INSCRIPTION MEMBRE</span><h2>Rejoignez MATI-LOTO <em>VIP</em></h2><p>Suivez les trois étapes pour demander votre accès.</p></div>
          <div className="signup-card">
            <div className="steps">
              {[["01","Informations"],["02","Paiement"],["03","Accès VIP"]].map(([num,label],i)=><div className={`step ${step===i+1?"active":step>i+1?"done":""}`} key={num}><div className="step-number">{step>i+1?<Check size={17}/>:num}</div><span>{label}</span></div>)}
            </div>
            {step===0 && <div className="step-content welcome-step"><div className="form-emblem"><Crown size={29}/></div><span className="eyebrow dark">ACCÈS MEMBRE</span><h3>Votre aventure VIP commence ici.</h3><p>Préparez vos informations. L'inscription se fait en quelques instants.</p><div className="price-line"><span>Adhésion unique</span><strong>10 000 <small>F CFA</small></strong></div><button className="primary-button" onClick={()=>setStep(1)}>COMMENCER L'INSCRIPTION <ArrowRight size={17}/></button></div>}
            {step===1 && <div className="step-content"><span className="eyebrow dark">ÉTAPE 1 SUR 3</span><h3>Vos informations</h3><p>Renseignez les informations qui serviront à identifier votre adhésion.</p><div className="fields two"><label>Nom<input value={details.lastName} onChange={e=>update("lastName",e.target.value)} placeholder="Votre nom" autoComplete="family-name"/></label><label>Prénom<input value={details.firstName} onChange={e=>update("firstName",e.target.value)} placeholder="Votre prénom" autoComplete="given-name"/></label></div><label>Numéro WhatsApp<input value={details.whatsapp} onChange={e=>update("whatsapp",e.target.value)} placeholder="+228 90 00 00 00" inputMode="tel" autoComplete="tel"/></label><div className="form-actions"><button className="back-button" onClick={()=>setStep(0)}><ChevronLeft size={17}/> Retour</button><button className="primary-button" disabled={!canContinue} onClick={()=>{setStep(2);setNotice("");}}>CONTINUER <ArrowRight size={17}/></button></div></div>}
            {step===2 && <div className="step-content"><span className="eyebrow dark">ÉTAPE 2 SUR 3</span><h3>Finalisez votre adhésion</h3><p>Vérifiez votre numéro et ajoutez votre adresse e-mail avant de lancer le paiement.</p><div className="summary-row"><span>Nom du membre</span><strong>{details.firstName} {details.lastName}</strong></div><div className="summary-row"><span>WhatsApp</span><strong>{details.whatsapp}</strong></div><label>Adresse e-mail<input type="email" value={details.email} onChange={e=>update("email",e.target.value)} placeholder="exemple@email.com" autoComplete="email"/></label><div className="payment-total"><span>Montant à régler</span><strong>10 000 F CFA</strong></div><div className="payment-info"><Wallet size={19}/><span>Paiement Mobile Money via SasPay SoftPay. Une notification de confirmation sera envoyée sur votre téléphone.</span></div>
              {paymentStatus==="pending" && <div className="payment-wait"><LoaderCircle className="spin" size={22}/><div><strong>Paiement en attente</strong><span>Confirmez la demande sur votre téléphone. Vérification automatique en cours…</span></div></div>}
              {paymentStatus==="failed" && <div className="notice error-notice"><AlertCircle size={17}/>{notice}</div>}
              {paymentStatus==="pending" && notice && <div className="notice">{notice}</div>}
              {paymentStatus==="idle" && notice && <div className="notice error-notice">{notice}</div>}
              <div className="form-actions"><button className="back-button" disabled={busy||paymentStatus==="pending"} onClick={()=>{setStep(1);setNotice("");}}><ChevronLeft size={17}/> Retour</button><button className="primary-button" onClick={startPayment} disabled={!validEmail||busy||paymentStatus==="pending"}>{busy?<><LoaderCircle className="spin" size={17}/> ENVOI…</>:paymentStatus==="failed"?"RÉESSAYER LE PAIEMENT": "EFFECTUER LE PAIEMENT"} <ArrowRight size={17}/></button></div>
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
