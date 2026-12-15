"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type MouseEvent as SourisEvent,
  type ReactNode,
  type RefObject,
} from "react";

/** Vrai si la personne a demandé à réduire les animations dans son système. */
function mouvementReduit() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/** Devient vrai une fois l'élément entré dans l'écran (une seule fois). */
export function useVisible<T extends Element>(seuil = 0.2): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (mouvementReduit() || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }
    const obs = new IntersectionObserver(
      ([entree]) => {
        if (entree.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: seuil, rootMargin: "0px 0px -8% 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [seuil]);

  return [ref, visible];
}

/**
 * Progression (0 → 1) d'un élément pendant qu'il traverse l'écran.
 * 0 : son haut arrive en bas de l'écran. 1 : son haut atteint `fin` (fraction de la hauteur d'écran).
 */
export function useProgression<T extends HTMLElement>(fin = 0.25): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (mouvementReduit()) {
      const id = requestAnimationFrame(() => setP(1));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const calculer = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const h = window.innerHeight || 1;
      const debut = h;
      const arrivee = h * fin;
      const valeur = (debut - r.top) / (debut - arrivee);
      setP(Math.min(1, Math.max(0, valeur)));
    };
    const surDefilement = () => {
      if (!frame) frame = requestAnimationFrame(calculer);
    };
    calculer();
    window.addEventListener("scroll", surDefilement, { passive: true });
    window.addEventListener("resize", surDefilement);
    return () => {
      window.removeEventListener("scroll", surDefilement);
      window.removeEventListener("resize", surDefilement);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [fin]);

  return [ref, p];
}

/** Progression (0 → 1) du défilement à l'intérieur d'une section haute qui contient un bloc collant. */
export function useProgressionCollante<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (mouvementReduit()) {
      const id = requestAnimationFrame(() => setP(1));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const calculer = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const course = r.height - window.innerHeight;
      const valeur = course > 0 ? -r.top / course : 1;
      setP(Math.min(1, Math.max(0, valeur)));
    };
    const surDefilement = () => {
      if (!frame) frame = requestAnimationFrame(calculer);
    };
    calculer();
    window.addEventListener("scroll", surDefilement, { passive: true });
    window.addEventListener("resize", surDefilement);
    return () => {
      window.removeEventListener("scroll", surDefilement);
      window.removeEventListener("resize", surDefilement);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return [ref, p];
}

/** Fait apparaître son contenu en douceur (fondu + glissement) quand il entre dans l'écran. */
export function Apparition({
  children,
  delai = 0,
  as: Balise = "div",
  className = "",
}: {
  children: ReactNode;
  delai?: number;
  as?: ElementType;
  className?: string;
}) {
  const [ref, visible] = useVisible<HTMLDivElement>();
  return (
    <Balise
      ref={ref}
      className={`apparition ${visible ? "est-visible" : ""} ${className}`}
      style={{ transitionDelay: `${delai}ms` } as CSSProperties}
    >
      {children}
    </Balise>
  );
}

/** Titre dont les mots montent un à un au chargement. */
export function TitreMots({ lignes, className = "" }: { lignes: string[][]; className?: string }) {
  const [ref, visible] = useVisible<HTMLHeadingElement>(0.1);
  let index = 0;
  return (
    <h1 ref={ref} className={className} aria-label={lignes.map((l) => l.join(" ")).join(" ")}>
      {lignes.map((mots, i) => (
        <span key={i} className="block" aria-hidden="true">
          {mots.map((mot) => {
            const delai = index++ * 90;
            return (
              <span key={`${i}-${mot}-${delai}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <span
                  className={`mot ${visible ? "est-visible" : ""}`}
                  style={{ transitionDelay: `${delai}ms` }}
                >
                  {mot}
                </span>
                {" "}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

/** Nombre qui défile de 0 à sa valeur quand il devient visible. */
export function Compteur({ valeur, duree = 1400 }: { valeur: number; duree?: number }) {
  const [ref, visible] = useVisible<HTMLSpanElement>(0.5);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!visible) return;
    if (mouvementReduit()) {
      const id = requestAnimationFrame(() => setN(valeur));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const depart = performance.now();
    const pas = (t: number) => {
      const x = Math.min(1, (t - depart) / duree);
      setN(Math.round(valeur * (1 - Math.pow(1 - x, 3))));
      if (x < 1) frame = requestAnimationFrame(pas);
    };
    frame = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(frame);
  }, [visible, valeur, duree]);

  return <span ref={ref}>{n}</span>;
}

/** Position de défilement de la page (en px), mise à jour à chaque image. */
export function useDefilement(): number {
  const [y, setY] = useState(0);
  useEffect(() => {
    if (mouvementReduit()) return;
    let frame = 0;
    const maj = () => {
      frame = 0;
      setY(window.scrollY);
    };
    const surDefilement = () => {
      if (!frame) frame = requestAnimationFrame(maj);
    };
    surDefilement();
    window.addEventListener("scroll", surDefilement, { passive: true });
    return () => {
      window.removeEventListener("scroll", surDefilement);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return y;
}

/** Carte qui pivote en 3D en suivant la souris. */
export function Carte3D({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [rot, setRot] = useState({ x: 0, y: 0, actif: false });

  function bouger(e: SourisEvent<HTMLDivElement>) {
    if (mouvementReduit() || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setRot({ x: -py * 10, y: px * 12, actif: true });
  }

  return (
    <div className="h-full [perspective:1000px]">
      <div
        ref={ref}
        onMouseMove={bouger}
        onMouseLeave={() => setRot({ x: 0, y: 0, actif: false })}
        className={className}
        style={{
          transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg) translateZ(${rot.actif ? 20 : 0}px)`,
          transition: rot.actif ? "transform 0.08s linear" : "transform 0.6s cubic-bezier(0.22,1,0.36,1)",
          transformStyle: "preserve-3d",
        }}
      >
        {children}
      </div>
    </div>
  );
}
