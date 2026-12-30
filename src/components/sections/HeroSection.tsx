import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ShoppingBag, ArrowDown } from 'lucide-react';
import { Logo } from '../ui/Logo';
import {
  AnimatedPotionFlaskSvg,
  AnimatedChronosphereWatchSvg,
  AnimatedWaxSealQuillSvg
} from '../ui/UnderlandIllustrations';

interface HeroSectionProps {
  onOpenOrder: () => void;
  onExplorePacks: () => void;
}

const TITLE_WORDS = ['Chocolats', '&', 'Coffrets', 'du', 'Pays', 'des', 'Merveilles'];

export const HeroSection: React.FC<HeroSectionProps> = ({
  onOpenOrder,
  onExplorePacks
}) => {
  const rootRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const badgesRef = useRef<HTMLDivElement>(null);

  // Entrance choreography: logo unveils, title words rise in cascade, then CTAs and badges.
  // Everything animates FROM the natural state, so no-JS / reduced-motion still shows the hero.
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        logoRef.current,
        { y: 28, autoAlpha: 0, clipPath: 'inset(0% 0% 100% 0%)' },
        { y: 0, autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1 }
      )
        .fromTo(
          '.hero-word-inner',
          { yPercent: 115 },
          { yPercent: 0, duration: 0.85, stagger: 0.07 },
          '-=0.55'
        )
        .fromTo(
          eyebrowRef.current,
          { y: 14, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.6 },
          '-=0.45'
        )
        .fromTo(
          actionsRef.current?.children ?? [],
          { y: 18, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.1 },
          '-=0.35'
        )
        .fromTo(
          badgesRef.current?.children ?? [],
          { y: 16, autoAlpha: 0, scale: 0.96 },
          { y: 0, autoAlpha: 1, scale: 1, duration: 0.55, stagger: 0.09 },
          '-=0.3'
        );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={rootRef}
      className="relative min-h-screen flex flex-col items-center justify-center px-4 pt-24 pb-12 text-center overflow-hidden pointer-events-none"
    >
      {/* Halo doux derrière le logo central */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 46%, rgba(8, 10, 18, 0.7) 0%, rgba(8, 10, 18, 0.32) 48%, transparent 76%)'
        }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center pointer-events-auto max-w-2xl mx-auto w-full">
        {/* Logo Officiel Maison Alice */}
        <div ref={logoRef} className="w-full flex justify-center items-center select-none mb-2">
          <Logo size="hero" />
        </div>

        {/* Titre en français simple et direct */}
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-theme-text leading-tight">
          {TITLE_WORDS.map((word, i) => (
            <React.Fragment key={`${word}-${i}`}>
              <span className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em]">
                <span className="hero-word-inner inline-block will-change-transform">{word}</span>
              </span>{' '}
            </React.Fragment>
          ))}
        </h1>

        <p
          ref={eyebrowRef}
          className="mt-2 text-xs sm:text-sm uppercase tracking-[0.2em] text-theme-gold font-medium"
        >
          Coffrets Cadeaux Gourmands • Bamako
        </p>

        {/* Boutons d'action */}
        <div
          ref={actionsRef}
          className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full max-w-md"
        >
          <button
            type="button"
            onClick={onOpenOrder}
            className="w-full sm:w-auto py-3.5 px-8 rounded-full bg-theme-primary text-white font-semibold tracking-wider uppercase hover:brightness-110 active:scale-95 transition-all duration-300 shadow-glow-primary text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 flex-shrink-0" />
            <span>Commander</span>
          </button>
          <button
            type="button"
            onClick={onExplorePacks}
            className="w-full sm:w-auto py-3.5 px-8 rounded-full border border-theme-gold/45 bg-black/50 backdrop-blur-md text-theme-text font-semibold tracking-wider uppercase hover:bg-white/10 hover:border-theme-gold active:scale-95 transition-all duration-300 text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <span>Voir les Coffrets</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3 Badges illustrés en français simple */}
        <div ref={badgesRef} className="mt-9 grid grid-cols-3 gap-2.5 sm:gap-4 w-full max-w-lg">
          <div className="flex flex-col items-center justify-center p-3 rounded-2xl glass-panel text-center">
            <div className="text-theme-gold mb-1">
              <AnimatedPotionFlaskSvg className="w-9 h-9 sm:w-10 sm:h-10" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold text-theme-text">
              Résiste à la chaleur
            </span>
          </div>

          <div className="flex flex-col items-center justify-center p-3 rounded-2xl glass-panel text-center">
            <div className="text-theme-gold mb-1">
              <AnimatedChronosphereWatchSvg className="w-9 h-9 sm:w-10 sm:h-10" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold text-theme-text">
              Livraison gratuite
            </span>
          </div>

          <div className="flex flex-col items-center justify-center p-3 rounded-2xl glass-panel text-center">
            <div className="text-theme-gold mb-1">
              <AnimatedWaxSealQuillSvg className="w-9 h-9 sm:w-10 sm:h-10" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold text-theme-text">
              Carte cadeau offerte
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
