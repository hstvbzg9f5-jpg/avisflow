import Link from "next/link";
import { ReactNode } from "react";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-100 flex">
      <aside className="w-72 bg-[#14142B] text-white p-6 flex flex-col">
        <h1 className="text-3xl font-bold mb-10">AvisFlow</h1>

        <nav className="space-y-3">
          <Link href="/dashboard" className="block rounded-xl bg-violet-600 px-4 py-3">
            📊 Tableau de bord
          </Link>

          <Link href="/clients" className="block rounded-xl hover:bg-white/10 px-4 py-3">
            👥 Clients
          </Link>

          <a className="block rounded-xl hover:bg-white/10 px-4 py-3">
            ⭐ Avis Google
          </a>

          <a className="block rounded-xl hover:bg-white/10 px-4 py-3">
            💬 Retours privés
          </a>

          <a className="block rounded-xl hover:bg-white/10 px-4 py-3">
            📈 Statistiques
          </a>

          <a className="block rounded-xl hover:bg-white/10 px-4 py-3">
            ⚙️ Paramètres
          </a>
        </nav>

        <div className="mt-auto">
          <div className="rounded-2xl bg-violet-600 p-5">
            <p className="text-sm">Abonnement</p>
            <h2 className="text-3xl font-bold">39€</h2>
            <p className="text-sm">par mois</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-10">{children}</main>
    </div>
  );
}