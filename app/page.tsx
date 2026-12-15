"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/supabase/client";
import { ouvrirStripe } from "@/lib/api-client";
import { PLANS, type Plan } from "@/lib/plans";
import {
  Apparition,
  Carte3D,
  Compteur,
  TitreMots,
  useProgression,
  useProgressionCollante,
  useVisible,
} from "@/components/accueil/animations";

async function ouvrirCheckout(plan: Plan) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  // Pas encore de compte : on le crée d'abord, le paiement s'ouvre ensuite automatiquement
  if (!session) {
    window.location.assign(`/inscription?plan=${plan}`);
    return;
  }
  const erreur = await ouvrirStripe("/api/checkout", { plan });
  if (erreur) window.location.assign("/parametres#abonnement");
}

const ETAPES = [
  {
    titre: "Importez la journée",
    texte: "L’export de votre logiciel de réservation suffit. Tayvia lit les clientes et les rendez-vous.",
  },
  {
    titre: "Envoyez en un clic",
    texte: "Une demande à votre nom part à chaque cliente, une fois son rendez-vous passé.",
  },
  {
    titre: "Suivez les résultats",
    texte: "Ouvertures, clics vers Google et retours privés, mis à jour en temps réel.",
  },
];

const DETAILS_PLANS: Record<Plan, string[]> = {
  starter: ["Import CSV de vos rendez-vous", "Retours privés", "Tableau de bord"],
  pro: ["Envoi groupé en un clic", "Statistiques d’ouverture et de clics", "Retours privés"],
  premium: ["Envoi groupé en un clic", "Statistiques d’ouverture et de clics", "Retours privés"],
};

const BARRES = [30, 45, 38, 60, 52, 74, 66, 88, 80, 100];

const PHRASE_PRIVEE =
  "Une cliente déçue vous écrit en privé. Vous la recontactez, et le problème se règle avant d’arriver sur Google.".split(
    " "
  );

/* ------------------------------------------------------------------ */

function Navigation() {
  const [defile, setDefile] = useState(false);
  useEffect(() => {
    const maj = () => setDefile(window.scrollY > 8);
    maj();
    window.addEventListener("scroll", maj, { passive: true });
    return () => window.removeEventListener("scroll", maj);
  }, []);

  return (
    <nav
      className={`sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        defile
          ? "border-b border-[#E6E8E2] bg-[#FBFBF8]/80 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="text-[22px] font-bold tracking-[-0.02em] text-[#1E2622]">
          Tayvia
        </Link>
        <div className="flex flex-wrap items-center gap-5 text-sm text-[#4A524C] sm:gap-7">
          <a href="#etapes" className="hidden transition-colors hover:text-[#1E2622] sm:inline">
            Fonctionnement
          </a>
          <a href="#offres" className="hidden transition-colors hover:text-[#1E2622] sm:inline">
            Tarifs
          </a>
          <Link href="/inscription?mode=connexion" className="transition-colors hover:text-[#1E2622]">
            Se connecter
          </Link>
          <Link
            href="/inscription"
            className="bouton rounded-full bg-[#36403B] px-[18px] py-[10px] font-semibold text-[#FBFBF8]"
          >
            Essai gratuit
          </Link>
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  // Le haut de page reste épinglé pendant ~1,4 écran de défilement
  const [ref, p] = useProgressionCollante<HTMLElement>();
  const fondu = Math.min(1, Math.max(0, (p - 0.15) / 0.85)); // commence après un court temps de pause
  const doux = fondu * fondu * (3 - 2 * fondu); // courbe adoucie

  return (
    <section ref={ref} className="relative h-[240vh]">
      <div className="sticky top-0 isolate flex h-screen items-center justify-center overflow-hidden">
        <div
          aria-hidden="true"
          className="halo pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[520px] w-[min(820px,100vw)] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ opacity: 1 - doux * 0.6 }}
        />
        <div
          className="mx-auto max-w-[1120px] px-6 pt-10 text-center"
          style={{
            transform: `translateY(${doux * -80}px) scale(${1 + doux * 0.28})`,
            opacity: 1 - doux,
            filter: `blur(${doux * 10}px)`,
            pointerEvents: doux > 0.6 ? "none" : "auto",
          }}
        >
          <Apparition>
            <p className="mb-5 text-[15px] font-semibold text-[#1F5C46]">Avis Google pour salons de beauté</p>
          </Apparition>
          <TitreMots
            lignes={[
              ["Chaque", "visite."],
              ["Un", "avis", "de", "plus."],
            ]}
            className="mx-auto max-w-[900px] text-[52px] font-bold leading-[1.02] tracking-[-0.045em] text-[#1E2622] sm:text-[96px]"
          />
          <Apparition delai={850}>
            <p className="mx-auto mt-7 max-w-[620px] text-lg leading-relaxed text-[#4A524C] sm:text-[21px]">
              Tayvia envoie à vos clientes une demande d’avis à votre nom, et garde les critiques entre vous et elles.
            </p>
          </Apparition>
          <Apparition delai={1050}>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                href="/inscription"
                className="bouton rounded-full bg-[#1F5C46] px-7 py-4 text-[17px] font-semibold text-white"
              >
                Essayer 7 jours gratuits
              </Link>
              <a href="#etapes" className="group rounded-full px-7 py-4 text-[17px] font-semibold text-[#1F5C46]">
                Voir comment ça marche{" "}
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">›</span>
              </a>
            </div>
            <p className="mt-4 text-sm text-[#6B736D]">Sans carte bancaire · sans engagement</p>
          </Apparition>
        </div>

        {/* Invitation à défiler, qui s'efface dès qu'on descend */}
        <div
          aria-hidden="true"
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-[#6B736D]"
          style={{ opacity: Math.max(0, 1 - p * 6) }}
        >
          <div className="defiler h-10 w-6 rounded-full border-2 border-current">
            <span className="mx-auto mt-2 block h-2 w-1 rounded-full bg-current" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** L'aperçu produit part très incliné et se redresse pendant le défilement, comme sur apple.com. */
function Apercu() {
  const [ref, p] = useProgression<HTMLDivElement>(-0.1);
  const [refBarres, barresVisibles] = useVisible<HTMLDivElement>(0.4);
  const e = 1 - Math.pow(1 - p, 2); // ralentit en fin de course
  const inclinaison = (1 - e) * 48;
  const echelle = 0.7 + e * 0.3;

  return (
    <section className="mx-auto max-w-[1120px] px-6 pb-32 pt-4 [perspective:1400px]">
      <div
        ref={ref}
        className="rounded-[36px] bg-[#DCE8DF] px-5 py-12 shadow-[0_40px_80px_rgba(30,38,34,0.12)] will-change-transform sm:px-7 sm:py-14"
        style={{
          transform: `rotateX(${inclinaison}deg) scale(${echelle})`,
          transformOrigin: "50% 100%",
          opacity: 0.35 + e * 0.65,
        }}
      >
        <div className="flex flex-wrap items-end justify-center gap-7">
          <div
            className="w-full max-w-[300px]"
            style={{ transform: `translateY(${(1 - e) * 140}px) rotate(${(1 - e) * -8}deg)` }}
          >
            <div className="flottant rounded-[28px] bg-white px-6 py-7 text-left shadow-[0_24px_48px_rgba(30,38,34,0.16)]">
              <p className="text-[13px] font-semibold text-[#1F5C46]">Studio Élégance</p>
              <p className="mt-3.5 text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-[#1E2622]">
                Merci pour votre visite, Camille.
              </p>
              <p className="mt-2.5 text-sm leading-normal text-[#4A524C]">Cela ne prend que quelques secondes.</p>
              <div className="mt-5 rounded-[14px] bg-[#1F5C46] py-3.5 text-center text-sm font-semibold text-white">
                Donner mon avis
              </div>
              <div className="mt-2 rounded-[14px] bg-[#F1F3EE] py-3 text-center text-sm text-[#4A524C]">
                Écrire au salon en privé
              </div>
            </div>
          </div>

          <div
            className="min-w-0 flex-[1_1_440px] rounded-[28px] bg-[#36403B] p-7 text-left text-[#FBFBF8]"
            style={{ transform: `translateY(${(1 - e) * 70}px)` }}
          >
            <p className="text-[13px] text-[#C3CBC5]">Exemple de tableau de bord · 30 derniers jours</p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                { libelle: "Demandes", valeur: 42 },
                { libelle: "Clics Google", valeur: 28 },
                { libelle: "Retours privés", valeur: 3 },
              ].map((c) => (
                <div key={c.libelle} className="rounded-2xl bg-[#434E48] p-4">
                  <p className="text-xs text-[#C3CBC5]">{c.libelle}</p>
                  <p className="mt-1.5 text-[30px] font-bold tabular-nums">
                    <Compteur valeur={c.valeur} />
                  </p>
                </div>
              ))}
            </div>
            <div ref={refBarres} className="mt-5 flex h-[120px] items-end gap-1.5" aria-hidden="true">
              {BARRES.map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-md bg-[#8FC4A6] transition-[height] duration-[1200ms] ease-out"
                  style={{ height: barresVisibles ? `${h}%` : "4%", transitionDelay: `${i * 110}ms` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Scène collante : le texte de gauche change d'étape, l'écran de droite suit. */
function Etapes() {
  const [ref, p] = useProgressionCollante<HTMLElement>();
  const active = Math.min(ETAPES.length - 1, Math.floor(p * ETAPES.length));

  return (
    <section id="etapes" ref={ref} className="relative h-[460vh] scroll-mt-0">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-[1120px] items-center gap-10 px-6 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-[#1F5C46]">Simple comme un clic</p>
            <div className="relative mt-4 h-[300px] sm:h-[260px]">
              {ETAPES.map((e, i) => (
                <div
                  key={e.titre}
                  className="absolute inset-0 transition-all duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    opacity: i === active ? 1 : 0,
                    transform: `translateY(${(i - active) * 40}px)`,
                  }}
                  aria-hidden={i !== active}
                >
                  <p className="text-[96px] font-bold leading-none tracking-[-0.05em] text-[#DCE8DF]">0{i + 1}</p>
                  <h2 className="mt-2 text-[40px] font-bold leading-[1.05] tracking-[-0.04em] text-[#1E2622] sm:text-[52px]">
                    {e.titre}
                  </h2>
                  <p className="mt-4 max-w-[440px] text-lg leading-relaxed text-[#4A524C]">{e.texte}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex gap-2" aria-hidden="true">
              {ETAPES.map((e, i) => (
                <span
                  key={e.titre}
                  className="h-1.5 rounded-full bg-[#1F5C46] transition-all duration-500"
                  style={{ width: i === active ? 48 : 12, opacity: i === active ? 1 : 0.25 }}
                />
              ))}
            </div>
          </div>

          <div className="relative hidden h-[440px] md:block" aria-hidden="true">
            {/* Étape 1 : un fichier qui tombe dans la zone d'import */}
            <div className="scene" style={{ opacity: active === 0 ? 1 : 0, transform: `scale(${active === 0 ? 1 : 0.92})` }}>
              <div className="flex h-full flex-col items-center justify-center gap-6 rounded-[32px] border-2 border-dashed border-[#A3C6B0] bg-white">
                <div className="fichier rounded-2xl bg-[#DCE8DF] px-6 py-4 font-semibold text-[#1F5C46]">rendez-vous.csv</div>
                <p className="text-[#4A524C]">14 clientes reconnues</p>
              </div>
            </div>
            {/* Étape 2 : les e-mails qui partent */}
            <div className="scene" style={{ opacity: active === 1 ? 1 : 0, transform: `scale(${active === 1 ? 1 : 0.92})` }}>
              <div className="flex h-full flex-col justify-center gap-3 rounded-[32px] bg-[#36403B] p-8">
                {["Camille", "Inès", "Sarah", "Maëva"].map((n, i) => (
                  <div
                    key={n}
                    className="flex items-center justify-between rounded-2xl bg-[#434E48] px-5 py-4 text-[#FBFBF8] transition-all duration-[900ms]"
                    style={{
                      transform: active === 1 ? "none" : "translateX(60px)",
                      opacity: active === 1 ? 1 : 0,
                      transitionDelay: `${active === 1 ? 200 + i * 260 : 0}ms`,
                    }}
                  >
                    <span>{n}</span>
                    <span className="rounded-full bg-[#8FC4A6] px-3 py-1 text-sm font-semibold text-[#1E2622]">Envoyé ✓</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Étape 3 : le graphique qui monte */}
            <div className="scene" style={{ opacity: active === 2 ? 1 : 0, transform: `scale(${active === 2 ? 1 : 0.92})` }}>
              <div className="flex h-full flex-col rounded-[32px] bg-[#DCE8DF] p-8">
                <p className="font-semibold text-[#1F5C46]">Clics vers Google</p>
                <div className="mt-auto flex h-[280px] items-end gap-2">
                  {BARRES.map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-lg bg-[#1F5C46] transition-[height] duration-[1200ms] ease-out"
                      style={{ height: active === 2 ? `${h}%` : "3%", transitionDelay: `${200 + i * 100}ms` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Bandeau collant : la phrase se colore mot par mot pendant le défilement. */
function RetoursPrives() {
  const [ref, p] = useProgressionCollante<HTMLElement>();
  const allumes = Math.round(p * 1.1 * PHRASE_PRIVEE.length);

  return (
    <section ref={ref} className="relative h-[300vh] bg-[#36403B]">
      <div className="sticky top-0 flex h-screen items-center">
        <div className="mx-auto max-w-[1120px] px-6 text-center text-[#FBFBF8]">
          <h2 className="mx-auto max-w-[820px] text-[42px] font-bold leading-[1.02] tracking-[-0.045em] sm:text-[64px]">
            Les critiques restent
            <br />
            <span className="text-[#8FC4A6]">entre vous.</span>
          </h2>
          <p className="mx-auto mt-7 max-w-[640px] text-xl leading-relaxed sm:text-2xl">
            {PHRASE_PRIVEE.map((mot, i) => (
              <span
                key={i}
                className="transition-colors duration-700"
                style={{ color: i < allumes ? "#FBFBF8" : "rgba(251,251,248,0.28)" }}
              >
                {mot}{" "}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}

function Offres() {
  const [chargement, setChargement] = useState<Plan | null>(null);

  async function choisir(plan: Plan) {
    setChargement(plan);
    await ouvrirCheckout(plan);
    setChargement(null);
  }

  return (
    <section id="offres" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 py-28">
      <Apparition>
        <h2 className="mb-3 text-center text-[40px] font-bold tracking-[-0.04em] text-[#1E2622] sm:text-[56px]">
          Une formule pour chaque salon.
        </h2>
        <p className="mb-12 text-center text-lg text-[#4A524C]">7 jours offerts, résiliable à tout moment.</p>
      </Apparition>

      <div className="grid gap-5 md:grid-cols-3">
        {(Object.keys(PLANS) as Plan[]).map((cle, i) => {
          const plan = PLANS[cle];
          const vedette = cle === "pro";
          return (
            <Apparition key={cle} delai={i * 200}>
              <Carte3D
                className={`flex h-full flex-col rounded-[28px] p-8 shadow-[0_20px_40px_rgba(30,38,34,0.06)] sm:p-9 ${
                  vedette ? "bg-[#1F5C46] text-white" : "border border-[#E6E8E2] bg-white text-[#1E2622]"
                }`}
              >
                <p className="text-xl font-bold">
                  {plan.nom}
                  {vedette ? " · le plus choisi" : ""}
                </p>
                <p className="mt-3.5 text-[56px] font-bold tracking-[-0.04em]">
                  {plan.prix} €
                  <span className={`text-base font-medium ${vedette ? "text-[#CFE3D6]" : "text-[#6B736D]"}`}>
                    {" "}
                    /mois
                  </span>
                </p>
                <p className={`mb-5 mt-2 font-semibold ${vedette ? "text-[#CFE3D6]" : "text-[#1F5C46]"}`}>
                  {plan.quota === null ? "Demandes illimitées" : `${plan.quota} demandes par mois`}
                </p>
                <ul className={`flex-1 space-y-2 ${vedette ? "text-white" : "text-[#4A524C]"}`}>
                  {DETAILS_PLANS[cle].map((d) => (
                    <li key={d} className="flex gap-2">
                      <span aria-hidden="true" className={vedette ? "text-[#CFE3D6]" : "text-[#1F5C46]"}>
                        ✓
                      </span>
                      {d}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => choisir(cle)}
                  disabled={chargement !== null}
                  className={`bouton mt-8 rounded-full px-5 py-3.5 font-semibold disabled:opacity-60 ${
                    vedette ? "bg-white text-[#1F5C46]" : "bg-[#36403B] text-[#FBFBF8]"
                  }`}
                >
                  {chargement === cle ? "Redirection…" : "Démarrer l’essai"}
                </button>
              </Carte3D>
            </Apparition>
          );
        })}
      </div>
    </section>
  );
}

function AppelFinal() {
  return (
    <section className="mx-auto max-w-[1120px] px-6 pb-28 text-center">
      <Apparition>
        <div className="rounded-[36px] bg-[#DCE8DF] px-6 py-20">
          <h2 className="mx-auto max-w-[760px] text-[40px] font-bold leading-[1.02] tracking-[-0.045em] text-[#1E2622] sm:text-[60px]">
            Votre prochaine cliente lit déjà vos avis.
          </h2>
          <Link
            href="/inscription"
            className="bouton mt-9 inline-block rounded-full bg-[#1F5C46] px-8 py-[18px] text-[17px] font-semibold text-white"
          >
            Commencer l’essai gratuit
          </Link>
          <p className="mt-4 text-sm text-[#4A524C]">Sans carte bancaire · sans engagement</p>
        </div>
      </Apparition>
    </section>
  );
}

export default function Accueil() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#FBFBF8] text-[#1E2622]">
      <Navigation />
      <main>
        <Hero />
        <Apercu />
        <Etapes />
        <RetoursPrives />
        <Offres />
        <AppelFinal />
      </main>
      <footer className="border-t border-[#E6E8E2]">
        <div className="mx-auto flex max-w-[1120px] flex-wrap justify-between gap-3 px-6 py-6 text-[13px] text-[#6B736D]">
          <span>© {new Date().getFullYear()} Tayvia</span>
          <span>Mentions légales · CGV · Confidentialité</span>
        </div>
      </footer>
    </div>
  );
}
