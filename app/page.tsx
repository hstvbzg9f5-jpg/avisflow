"use client";

import Link from "next/link";

const benefits = [
  {
    number: "01",
    title: "Importez votre journée",
    text: "Déposez le fichier exporté depuis votre logiciel de réservation. Tayvia détecte automatiquement vos rendez-vous.",
  },
  {
    number: "02",
    title: "Programmez vos demandes",
    text: "Chaque client reçoit une demande personnalisée au moment idéal après sa visite.",
  },
  {
    number: "03",
    title: "Développez votre réputation",
    text: "Suivez vos demandes, les clics vers Google et les retours privés depuis un seul espace.",
  },
];

const stats = [
  { value: "1 h", label: "après la visite" },
  { value: "30 sec", label: "pour importer une journée" },
  { value: "100 %", label: "aux couleurs du salon" },
];

const advantages = [
  "Demandes d’avis personnalisées",
  "Retours privés centralisés",
  "Interface simple et rapide",
  "Expérience adaptée au mobile",
];

const bars = [34, 52, 44, 70, 58, 86, 66, 98, 88, 112, 102, 124];
async function ouvrirCheckout(plan: "starter" | "pro" | "premium") {
  try {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ plan }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "Une erreur est survenue.");
      return;
    }

    if (data.url) {
      window.location.href = data.url;
    }
  } catch (error) {
    console.error("Erreur Checkout :", error);
    alert("Impossible d'ouvrir le paiement.");
  }
}
export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#fafaff] text-[#111127]">
      <section className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[820px] bg-[radial-gradient(circle_at_10%_10%,rgba(124,58,237,0.16),transparent_34%),radial-gradient(circle_at_90%_5%,rgba(217,70,239,0.12),transparent_30%)]" />

        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-xl text-white shadow-lg shadow-violet-200/80">
              ★
            </span>

            <span className="text-xl font-extrabold tracking-tight">
              Tayvia
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a
              href="#fonctionnement"
              className="transition hover:text-violet-600"
            >
              Fonctionnement
            </a>

            <a
              href="#avantages"
              className="transition hover:text-violet-600"
            >
              Avantages
            </a>

            <a href="#tarifs" className="transition hover:text-violet-600">
              Tarifs
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/inscription"
              className="hidden rounded-full px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-white sm:block"
            >
              Se connecter
            </Link>

            <Link
              href="/inscription"
              className="rounded-full bg-[#17152d] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-300/40 transition hover:-translate-y-0.5 hover:bg-[#25213f] sm:px-6"
            >
              Essayer gratuitement
            </Link>
          </div>
        </nav>

        <div className="mx-auto grid min-h-[700px] max-w-7xl items-center gap-14 px-5 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:px-10 lg:pt-16">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/85 px-4 py-2 text-sm font-semibold text-violet-700 shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-violet-500" />
              La réputation locale, simplement
            </div>

            <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.03] tracking-[-0.05em] sm:text-6xl lg:text-[72px]">
              Transformez chaque visite en
              <span className="mt-2 block bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
                preuve de confiance.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl">
              Automatisez vos demandes d’avis, recueillez les retours privés et
              développez la réputation de votre salon sans ajouter de travail à
              votre journée.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/inscription"
                className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-7 py-4 text-center font-semibold text-white shadow-xl shadow-violet-200 transition hover:-translate-y-1 hover:shadow-2xl"
              >
                Commencer gratuitement
              </Link>

              <a
                href="#fonctionnement"
                className="rounded-full border border-slate-200 bg-white px-7 py-4 text-center font-semibold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md"
              >
                Découvrir le fonctionnement
              </a>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
              <span>✓ Sans carte bancaire</span>
              <span>✓ Installation simple</span>
              <span>✓ Adapté au mobile</span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-8 top-14 h-40 w-40 rounded-full bg-violet-300/40 blur-3xl" />
            <div className="absolute -right-8 bottom-10 h-52 w-52 rounded-full bg-fuchsia-200/50 blur-3xl" />

            <div className="relative rounded-[36px] border border-white/80 bg-white/75 p-3 shadow-[0_35px_100px_rgba(61,43,112,0.2)] backdrop-blur-xl sm:p-4">
              <div className="rounded-[29px] bg-[#111025] p-5 text-white sm:p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <div>
                    <p className="text-sm text-white/55">Bonjour Camille 👋</p>
                    <p className="mt-1 text-lg font-semibold">
                      Studio Élégance
                    </p>
                  </div>

                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-sm font-semibold">
                    CM
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl bg-gradient-to-br from-violet-500 to-violet-700 p-5 shadow-lg shadow-violet-950/20">
                    <p className="text-sm text-violet-100">
                      Demandes programmées
                    </p>
                    <p className="mt-4 text-4xl font-bold">42</p>
                    <p className="mt-2 text-sm text-violet-100">
                      Prochain envoi dans 1 heure
                    </p>
                  </div>

                  <div className="rounded-3xl bg-white p-5 text-[#17152d]">
                    <p className="text-sm text-slate-500">Clics vers Google</p>
                    <p className="mt-4 text-4xl font-bold">67 %</p>
                    <p className="mt-2 text-sm font-semibold text-emerald-600">
                      ↗ +12 % cette semaine
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-3xl bg-white p-5 text-[#17152d] sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-500">Aujourd’hui</p>
                      <p className="mt-1 text-xl font-bold">
                        Votre réputation progresse
                      </p>
                    </div>

                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                      Actif
                    </span>
                  </div>

                  <div className="mt-7 flex h-32 items-end gap-2">
                    {bars.map((height, index) => (
                      <div
                        key={index}
                        className="flex-1 rounded-t-xl bg-gradient-to-t from-violet-600 to-fuchsia-400 transition hover:opacity-80"
                        style={{ height }}
                      />
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#f6f4ff] px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold">Dernier import</p>
                      <p className="text-xs text-slate-500">
                        42 rendez-vous détectés
                      </p>
                    </div>

                    <span className="text-sm font-bold text-violet-600">
                      Terminé ✓
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200/70 bg-white">
        <div className="mx-auto grid max-w-7xl divide-y divide-slate-200 px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:px-10">
          {stats.map((stat) => (
            <div key={stat.label} className="px-6 py-9 text-center">
              <p className="text-3xl font-extrabold tracking-tight text-violet-600">
                {stat.value}
              </p>
              <p className="mt-2 text-sm text-slate-500">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="fonctionnement"
        className="mx-auto max-w-7xl px-5 py-24 sm:px-6 lg:px-10 lg:py-32"
      >
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-violet-600">
            Simple dès le premier jour
          </p>

          <h2 className="mt-4 text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">
            Votre réputation progresse pendant que vous vous concentrez sur vos clients.
          </h2>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Aucun outil compliqué à apprendre. Importez votre journée et Tayvia
            se charge du reste.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {benefits.map((benefit) => (
            <article
              key={benefit.number}
              className="group rounded-[30px] border border-slate-200 bg-white p-8 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-violet-200 hover:shadow-[0_24px_70px_rgba(91,54,170,0.12)]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-sm font-bold text-violet-600 transition group-hover:bg-violet-600 group-hover:text-white">
                {benefit.number}
              </div>

              <h3 className="mt-8 text-2xl font-bold tracking-tight">
                {benefit.title}
              </h3>

              <p className="mt-4 leading-7 text-slate-600">{benefit.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="avantages" className="px-5 pb-24 sm:px-6 lg:px-10 lg:pb-32">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[42px] bg-[#15132a] px-7 py-16 text-white shadow-[0_35px_90px_rgba(22,19,42,0.2)] sm:px-12 lg:px-20 lg:py-24">
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-violet-300">
                À votre image
              </p>

              <h2 className="mt-5 text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">
                Une expérience entièrement personnalisée.
              </h2>

              <p className="mt-6 max-w-xl text-lg leading-8 text-white/65">
                Votre identité, vos couleurs et votre univers restent au premier plan. Tayvia s'occupe du reste.
              </p>

              <div className="mt-9 grid gap-4 sm:grid-cols-2">
                {advantages.map((advantage) => (
                  <div
                    key={advantage}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm font-medium text-white/85"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500 text-xs">
                      ✓
                    </span>
                    {advantage}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[34px] bg-white p-4 text-[#17152d] shadow-2xl shadow-black/20 sm:p-6">
              <div className="flex h-40 items-end rounded-3xl bg-gradient-to-br from-[#d8c2ad] via-[#f5e9df] to-[#b78b72] p-5">
                <span className="rounded-full bg-white/85 px-4 py-2 text-sm font-semibold shadow-sm backdrop-blur">
                  Studio Élégance
                </span>
              </div>

              <div className="px-3 pb-5 pt-8 text-center sm:px-5">
                <p className="text-3xl font-bold">Merci Marie 💜</p>

                <p className="mx-auto mt-3 max-w-sm leading-7 text-slate-500">
                  Comment évalueriez-vous votre expérience au salon ?
                </p>

                <div className="mt-7 flex justify-center gap-2 text-4xl text-violet-500">
                  ☆ ☆ ☆ ☆ ☆
                </div>

                <button className="mt-8 w-full rounded-2xl border border-slate-200 px-5 py-4 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:bg-violet-50">
                  Envoyer un commentaire privé
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

     <section id="tarifs" className="px-5 pb-24 sm:px-6 lg:px-10 lg:pb-32">
  <div className="mx-auto max-w-7xl">
    <div className="mx-auto max-w-3xl text-center">
      <p className="text-sm font-bold uppercase tracking-[0.22em] text-violet-600">
        Nos formules
      </p>

      <h2 className="mt-5 text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">
        Choisissez la formule adaptée à votre activité.
      </h2>

      <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
        7 jours gratuits pour découvrir Tayvia. Carte bancaire demandée,
        aucune facturation aujourd&apos;hui et annulation possible avant la fin
        de l&apos;essai.
      </p>
    </div>

    <div className="mt-14 grid gap-6 lg:grid-cols-3">
      <article
  className="relative flex flex-col rounded-[32px] border border-slate-200 bg-white p-8 transition-all duration-300 ease-out hover:-translate-y-3 hover:scale-[1.02] hover:shadow-2xl hover:border-violet-400"
>
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-slate-500">
          Starter
        </p>

        <div className="mt-5 flex items-end gap-2">
          <span className="text-5xl font-extrabold tracking-tight">29 €</span>
          <span className="pb-1 text-slate-500">/ mois</span>
        </div>

        <p className="mt-5 leading-7 text-slate-600">
          Pour les indépendants et petites structures qui veulent automatiser
          leurs demandes d&apos;avis.
        </p>

        <ul className="mt-8 space-y-4 text-sm text-slate-700">
          <li>✓ Jusqu&apos;à 300 demandes par mois</li>
          <li>✓ 1 établissement</li>
          <li>✓ Demandes d&apos;avis automatisées</li>
          <li>✓ Retours privés</li>
          <li>✓ Tableau de bord</li>
        </ul>

        <button
          onClick={() => ouvrirCheckout("starter")}
          className="mt-10 w-full rounded-full border border-slate-300 px-6 py-4 font-semibold text-[#17152d] transition hover:border-violet-400 hover:bg-violet-50"
        >
          Essayer gratuitement
        </button>

        <p className="mt-3 text-center text-xs text-slate-400">
          7 jours gratuits
        </p>
      </article>

      <article className="relative flex flex-col rounded-[32px] border-2 border-violet-500 bg-[#17152d] p-8 transition-all duration-300 hover:-translate-y-3 hover:scale-[1.02] hover:shadow-2xl">
        <span className="absolute right-6 top-6 rounded-full bg-violet-500 px-3 py-1 text-xs font-bold">
          LE PLUS POPULAIRE
        </span>

        <p className="text-sm font-bold uppercase tracking-[0.16em] text-violet-300">
          Pro
        </p>

        <div className="mt-5 flex items-end gap-2">
          <span className="text-5xl font-extrabold tracking-tight">49 €</span>
          <span className="pb-1 text-white/55">/ mois</span>
        </div>

        <p className="mt-5 leading-7 text-white/65">
          Pour les établissements qui veulent accélérer leur réputation et
          profiter de toutes les fonctionnalités principales.
        </p>

        <ul className="mt-8 space-y-4 text-sm text-white/85">
          <li>✓ Jusqu&apos;à 1 500 demandes par mois</li>
          <li>✓ 1 établissement</li>
          <li>✓ Personnalisation complète</li>
          <li>✓ Statistiques avancées</li>
          <li>✓ Retours privés</li>
          <li>✓ Support prioritaire</li>
        </ul>

        <button
          onClick={() => ouvrirCheckout("pro")}
          className="mt-10 w-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-4 font-semibold text-white shadow-xl transition hover:-translate-y-1"
        >
          Essayer Pro gratuitement
        </button>

        <p className="mt-3 text-center text-xs text-white/45">
          7 jours gratuits
        </p>
      </article>

       <article
  className="relative flex flex-col rounded-[32px] border border-slate-200 bg-white p-8 transition-all duration-300 ease-out hover:-translate-y-3 hover:scale-[1.02] hover:shadow-2xl hover:border-violet-400"
>
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-slate-500">
          Premium
        </p>

        <div className="mt-5 flex items-end gap-2">
          <span className="text-5xl font-extrabold tracking-tight">79 €</span>
          <span className="pb-1 text-slate-500">/ mois</span>
        </div>

        <p className="mt-5 leading-7 text-slate-600">
          Pour les entreprises avec un volume important ou plusieurs
          établissements.
        </p>

        <ul className="mt-8 space-y-4 text-sm text-slate-700">
          <li>✓ Demandes illimitées</li>
          <li>✓ Plusieurs établissements</li>
          <li>✓ Membres d&apos;équipe</li>
          <li>✓ Statistiques avancées</li>
          <li>✓ Support prioritaire</li>
          <li>✓ Accès anticipé aux nouveautés</li>
        </ul>

        <button
          onClick={() => ouvrirCheckout("premium")}
          className="mt-10 w-full rounded-full border border-slate-300 px-6 py-4 font-semibold text-[#17152d] transition hover:border-violet-400 hover:bg-violet-50"
        >
          Essayer gratuitement
        </button>

        <p className="mt-3 text-center text-xs text-slate-400">
          7 jours gratuits
        </p>
      </article>
    </div>
  </div>
</section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-9 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white">
              ★
            </span>

            <div>
              <p className="font-bold text-[#17152d]">Tayvia</p>
              <p className="text-xs text-slate-500">
                La réputation locale, simplifiée.
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-500">
            © 2026 Tayvia. Tous droits réservés.
          </p>
        </div>
      </footer>
    </main>
  );
}