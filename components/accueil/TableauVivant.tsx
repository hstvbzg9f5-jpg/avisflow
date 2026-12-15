"use client";

import { useEffect, useRef, useState } from "react";
import { useVisible } from "./animations";

/*
 * Tableau de bord de démonstration « en direct » pour la page d'accueil.
 * Les chiffres sont fictifs (c'est écrit dans l'en-tête) : ils servent à montrer
 * à quoi ressemble l'espace salon quand les demandes partent.
 */

const PRENOMS = ["Inès", "Sarah", "Maëva", "Léa", "Chloé", "Yasmine", "Emma", "Nadia", "Jade", "Lina"];
const NB_BARRES = 14;
const DEPART = { demandes: 42, clics: 28, retours: 3 };

type Evenement = { id: number; texte: string; type: "envoi" | "clic" | "retour" };

function mouvementReduit() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function barresDeDepart() {
  return Array.from({ length: NB_BARRES }, (_, i) => 28 + i * 4.5 + Math.sin(i * 1.3) * 9);
}

/** Courbe lissée (Catmull-Rom → Bézier) passant par les points. */
function cheminLisse(points: [number, number][]) {
  if (points.length < 2) return "";
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

export default function TableauVivant() {
  const [ref, visible] = useVisible<HTMLDivElement>(0.35);

  // Valeurs visées et valeurs affichées (les secondes rattrapent les premières en douceur)
  const cible = useRef({ ...DEPART, barres: barresDeDepart() });
  const [affiche, setAffiche] = useState({ demandes: 0, clics: 0, retours: 0, barres: Array(NB_BARRES).fill(3) as number[] });
  const [evenements, setEvenements] = useState<Evenement[]>([]);
  const [pulse, setPulse] = useState<"demandes" | "clics" | "retours" | null>(null);
  const compteur = useRef(0);

  // Boucle d'affichage : interpolation vers la cible, arrêtée dès que tout est arrivé
  const frame = useRef(0);
  const etat = useRef(affiche);
  const relancer = useRef<() => void>(() => {});

  useEffect(() => {
    if (!visible) return;
    if (mouvementReduit()) {
      const c = cible.current;
      const id = requestAnimationFrame(() => setAffiche({ ...c, barres: [...c.barres] }));
      return () => cancelAnimationFrame(id);
    }
    const v = (x: number, y: number, k: number) => (Math.abs(y - x) < 0.05 ? y : x + (y - x) * k);
    const pas = () => {
      const a = etat.current;
      const c = cible.current;
      const n = {
        demandes: v(a.demandes, c.demandes, 0.06),
        clics: v(a.clics, c.clics, 0.06),
        retours: v(a.retours, c.retours, 0.06),
        barres: a.barres.map((h, i) => v(h, c.barres[i], 0.08)),
      };
      etat.current = n;
      setAffiche(n);
      const fini =
        n.demandes === c.demandes &&
        n.clics === c.clics &&
        n.retours === c.retours &&
        n.barres.every((h, i) => h === c.barres[i]);
      frame.current = fini ? 0 : requestAnimationFrame(pas);
    };
    relancer.current = () => {
      if (!frame.current) frame.current = requestAnimationFrame(pas);
    };
    relancer.current();
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [visible]);

  // Simulation : un nouvel événement toutes les ~2,4 s tant que le tableau est visible
  useEffect(() => {
    if (!visible || mouvementReduit()) return;

    const ajouter = (texte: string, type: Evenement["type"]) => {
      compteur.current += 1;
      const ev = { id: compteur.current, texte, type };
      setEvenements((l) => [ev, ...l].slice(0, 3));
      setPulse(type === "envoi" ? "demandes" : type === "clic" ? "clics" : "retours");
      window.setTimeout(() => setPulse(null), 700);
    };

    const tic = () => {
      const c = cible.current;
      const prenom = PRENOMS[Math.floor(Math.random() * PRENOMS.length)];
      const tirage = Math.random();

      if (tirage < 0.55) {
        c.demandes += 1;
        ajouter(`Demande envoyée à ${prenom}`, "envoi");
      } else if (tirage < 0.92) {
        c.clics += 1;
        ajouter(`${prenom} a cliqué vers Google`, "clic");
      } else {
        c.retours += 1;
        ajouter(`Retour privé de ${prenom}`, "retour");
      }

      // Le graphique avance : la plus ancienne barre sort, une nouvelle arrive à droite
      const derniere = c.barres[c.barres.length - 1];
      const nouvelle = Math.min(100, Math.max(35, derniere + (Math.random() * 26 - 10)));
      c.barres = [...c.barres.slice(1), nouvelle];
      relancer.current();
    };

    const premier = window.setTimeout(tic, 1600);
    const intervalle = window.setInterval(tic, 2400);
    return () => {
      window.clearTimeout(premier);
      window.clearInterval(intervalle);
    };
  }, [visible]);

  const largeur = 100;
  const hauteur = 100;
  const points: [number, number][] = affiche.barres.map((h, i) => [
    ((i + 0.5) / NB_BARRES) * largeur,
    hauteur - h * 0.92,
  ]);
  const ligne = cheminLisse(points);
  const aire = ligne ? `${ligne} L ${points[points.length - 1][0]} ${hauteur} L ${points[0][0]} ${hauteur} Z` : "";

  const cartes = [
    { cle: "demandes" as const, libelle: "Demandes", valeur: affiche.demandes },
    { cle: "clics" as const, libelle: "Clics Google", valeur: affiche.clics },
    { cle: "retours" as const, libelle: "Retours privés", valeur: affiche.retours },
  ];

  return (
    <div ref={ref} className="relative">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-[#C3CBC5]">Exemple de tableau de bord · 30 derniers jours</p>
        <span className="flex items-center gap-1.5 rounded-full bg-[#434E48] px-2.5 py-1 text-[11px] font-semibold text-[#CFE3D6]">
          <span className="point-direct h-1.5 w-1.5 rounded-full bg-[#8FC4A6]" />
          En direct
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {cartes.map((c) => (
          <div
            key={c.cle}
            className="rounded-2xl p-4 transition-colors duration-500"
            style={{ backgroundColor: pulse === c.cle ? "#4F6D5D" : "#434E48" }}
          >
            <p className="text-xs text-[#C3CBC5]">{c.libelle}</p>
            <p
              className="mt-1.5 text-[30px] font-bold tabular-nums transition-transform duration-300"
              style={{ transform: pulse === c.cle ? "scale(1.12)" : "none", transformOrigin: "left center" }}
            >
              {Math.round(c.valeur)}
            </p>
          </div>
        ))}
      </div>

      <div className="relative mt-5 h-[140px]" aria-hidden="true">
        <div className="absolute inset-0 flex items-end gap-1.5">
          {affiche.barres.map((h, i) => (
            <div key={i} className="flex-1 rounded-md bg-[#8FC4A6]/55" style={{ height: `${h}%` }} />
          ))}
        </div>
        <svg viewBox={`0 0 ${largeur} ${hauteur}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id="aire-verte" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CFE3D6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#CFE3D6" stopOpacity="0" />
            </linearGradient>
          </defs>
          {aire && <path d={aire} fill="url(#aire-verte)" />}
          {ligne && (
            <path d={ligne} fill="none" stroke="#E9F3EC" strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          )}
          {points.length > 0 && (
            <circle
              cx={points[points.length - 1][0]}
              cy={points[points.length - 1][1]}
              r="1.6"
              fill="#FFFFFF"
              className="point-direct"
            />
          )}
        </svg>
      </div>

      {/* Notifications qui arrivent, empilées au-dessus du tableau */}
      <div className="pointer-events-none absolute -top-[68px] right-0 h-10 w-[min(280px,80%)]" aria-hidden="true">
        {evenements.map((ev, i) => (
          <div
            key={ev.id}
            className="notif absolute right-0 top-0 flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-[12px] font-medium text-[#1E2622] shadow-[0_10px_24px_rgba(0,0,0,0.22)] transition-all duration-500"
            style={{
              opacity: i === 0 ? 1 : i === 1 ? 0.5 : 0,
              transform: `translateY(${i * 10}px) scale(${1 - i * 0.06})`,
              zIndex: 10 - i,
            }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: ev.type === "envoi" ? "#1F5C46" : ev.type === "clic" ? "#E9B949" : "#C2410C" }}
            />
            <span className="truncate">{ev.texte}</span>
            <span className="ml-auto shrink-0 text-[#6B736D]">à l’instant</span>
          </div>
        ))}
      </div>
    </div>
  );
}
