const benefits = [
  {
    number: "01",
    title: "Importez votre journée",
    text: "Déposez le fichier exporté depuis votre logiciel de réservation.",
  },
  {
    number: "02",
    title: "AvisFlow programme les demandes",
    text: "Chaque client reçoit un message une heure après son rendez-vous.",
  },
  {
    number: "03",
    title: "Développez votre réputation",
    text: "Suivez les clics vers Google et les commentaires privés reçus.",
  },
];

const stats = [
  { value: "1 h", label: "après la visite" },
  { value: "30 sec", label: "pour importer une journée" },
  { value: "100 %", label: "personnalisé au salon" },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#faf9ff] text-[#111127]">
      <section className="relative">
        <div className="absolute inset-x-0 top-0 -z-10 h-[760px] bg-[radial-gradient(circle_at_15%_20%,rgba(124,58,237,0.18),transparent_34%),radial-gradient(circle_at_85%_10%,rgba(236,72,153,0.13),transparent_30%)]" />

        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
          <a href="#" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-xl text-white shadow-lg shadow-violet-200">
              ★
            </span>
            <span className="text-xl font-bold tracking-tight">AvisFlow</span>
          </a>

          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#fonctionnement" className="transition hover:text-violet-600">
              Fonctionnement
            </a>
            <a href="#avantages" className="transition hover:text-violet-600">
              Avantages
            </a>
            <a href="#tarifs" className="transition hover:text-violet-600">
              Tarifs
            </a>
          </div>

          <div className="flex items-center gap-3">
            <button className="hidden rounded-full px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-white sm:block">
              Se connecter
            </button>
            <a
  href="/inscription"
  className="rounded-full bg-[#17152d] px-5 py-3 text-white transition hover:opacity-90"
>
  Essayer gratuitement
</a>
          </div>
        </nav>

        <div className="mx-auto grid min-h-[690px] max-w-7xl items-center gap-14 px-6 pb-20 pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:px-10 lg:pt-20">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 text-sm font-semibold text-violet-700 shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-violet-500" />
              Conçu pour les salons de coiffure
            </div>

            <h1 className="max-w-3xl text-5xl font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              Transformez chaque visite en
              <span className="block bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
                preuve de confiance.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl">
              Importez vos rendez-vous, programmez automatiquement vos demandes
              d’avis et offrez à chaque client une page aux couleurs de votre
              salon.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <button className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-7 py-4 font-semibold text-white shadow-xl shadow-violet-200 transition hover:-translate-y-1">
                Commencer gratuitement
              </button>
              <button className="rounded-full border border-slate-200 bg-white px-7 py-4 font-semibold text-slate-800 shadow-sm transition hover:border-violet-300">
                Voir la démonstration
              </button>
            </div>

            <p className="mt-5 text-sm text-slate-500">
              Sans carte bancaire · Installation simple · Envoi programmé à +1 h
            </p>
          </div>

          <div className="relative">
            <div className="absolute -left-8 top-14 h-40 w-40 rounded-full bg-violet-300/40 blur-3xl" />
            <div className="absolute -right-8 bottom-10 h-52 w-52 rounded-full bg-fuchsia-200/50 blur-3xl" />

            <div className="relative rounded-[34px] border border-white/80 bg-white/75 p-4 shadow-[0_35px_100px_rgba(61,43,112,0.18)] backdrop-blur-xl">
              <div className="rounded-[27px] bg-[#111025] p-5 text-white">
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <div>
                    <p className="text-sm text-white/55">Bonjour Camille 👋</p>
                    <p className="mt-1 text-lg font-semibold">Studio Élégance</p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
                    CM
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl bg-gradient-to-br from-violet-500 to-violet-700 p-5">
                    <p className="text-sm text-violet-100">Demandes programmées</p>
                    <p className="mt-4 text-4xl font-bold">42</p>
                    <p className="mt-2 text-sm text-violet-100">
                      Envoi dans une heure
                    </p>
                  </div>

                  <div className="rounded-3xl bg-white p-5 text-[#17152d]">
                    <p className="text-sm text-slate-500">Clics vers Google</p>
                    <p className="mt-4 text-4xl font-bold">67 %</p>
                    <p className="mt-2 text-sm font-medium text-emerald-600">
                      +12 % cette semaine
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-3xl bg-white p-5 text-[#17152d]">
                  <div className="flex items-center justify-between">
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

                  <div className="mt-6 flex h-32 items-end gap-2">
                    {[32, 51, 43, 72, 59, 88, 68, 102, 91, 118, 108, 126].map(
                      (height, index) => (
                        <div
                          key={index}
                          className="flex-1 rounded-t-xl bg-gradient-to-t from-violet-600 to-fuchsia-400"
                          style={{ height }}
                        />
                      ),
                    )}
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
              <p className="text-3xl font-bold tracking-tight text-violet-600">
                {stat.value}
              </p>
              <p className="mt-2 text-sm text-slate-500">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="fonctionnement"
        className="mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-32"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-violet-600">
            Simple dès le premier jour
          </p>
          <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Votre réputation travaille pendant que vous coiffez.
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            Aucun client à saisir manuellement et aucune campagne compliquée à
            configurer.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {benefits.map((benefit) => (
            <article
              key={benefit.number}
              className="rounded-[30px] border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <span className="text-sm font-bold text-violet-500">
                {benefit.number}
              </span>
              <h3 className="mt-8 text-2xl font-bold">{benefit.title}</h3>
              <p className="mt-4 leading-7 text-slate-600">{benefit.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="avantages" className="px-6 pb-24 lg:px-10 lg:pb-32">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[40px] bg-[#15132a] px-7 py-16 text-white sm:px-12 lg:px-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-violet-300">
                Chaque salon est unique
              </p>
              <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
                Une page client qui ressemble vraiment à votre salon.
              </h2>
              <p className="mt-6 max-w-xl text-lg leading-8 text-white/65">
                Vos photos, votre logo et vos couleurs transforment chaque
                demande d’avis en une expérience reconnaissable et rassurante.
              </p>
            </div>

            <div className="rounded-[32px] bg-white p-6 text-[#17152d]">
              <div className="h-40 rounded-3xl bg-gradient-to-br from-[#d8c2ad] via-[#f5e9df] to-[#b78b72]" />
              <div className="px-4 pb-5 pt-7 text-center">
                <p className="text-3xl font-bold">Merci Marie 💜</p>
                <p className="mt-3 text-slate-500">
                  Comment évalueriez-vous votre expérience ?
                </p>
                <div className="mt-7 flex justify-center gap-3 text-4xl text-violet-500">
                  ☆ ☆ ☆ ☆ ☆
                </div>
                <p className="mt-7 text-sm font-semibold text-violet-600">
                  Envoyer un commentaire privé
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="tarifs" className="px-6 pb-24 lg:px-10 lg:pb-32">
        <div className="mx-auto max-w-4xl rounded-[40px] border border-violet-200 bg-gradient-to-br from-violet-50 to-fuchsia-50 px-7 py-16 text-center shadow-xl shadow-violet-100/50 sm:px-14">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-violet-600">
            Prêt à commencer ?
          </p>
          <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
            Faites de chaque client satisfait un ambassadeur.
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Lancez votre espace AvisFlow et importez votre première journée de
            rendez-vous.
          </p>
          <button className="mt-9 rounded-full bg-[#17152d] px-8 py-4 font-semibold text-white shadow-xl transition hover:-translate-y-1">
            Créer mon espace gratuitement
          </button>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <p>© 2026 AvisFlow</p>
          <p>La réputation locale, sans travail supplémentaire.</p>
        </div>
      </footer>
    </main>
  );
}