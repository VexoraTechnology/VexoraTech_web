import { m, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue, type TargetAndTransition, type Transition } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

// Everything is drawn on a 1040x960 grid that is shown at 520x480 CSS pixels, so one CSS pixel of travel is two units (K).
const K = 2;
const box = (origin: string): CSSProperties => ({ transformBox: "fill-box", transformOrigin: origin });
const loop = (duration: number, more: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: "easeInOut", ...more });

const BAG =
  "M252 858 C190 830 150 760 150 690 C150 610 175 548 233 498 C250 466 300 430 386 386 C430 372 480 380 520 392 C600 420 660 440 700 470 C770 505 840 545 880 590 C925 625 948 670 947 710 C946 745 920 780 880 810 C800 850 700 868 600 872 C500 876 380 876 252 858 Z";

// One pothos leaf: a heart with its notch at the top and its tip at the bottom, about 115 units tall.
const LEAF = "M0,-34 C-14,-62 -60,-50 -54,-6 C-50,22 -20,42 0,58 C20,42 50,22 54,-6 C60,-50 14,-62 0,-34 Z";
const LEAF_BLOTCH = "M0,-30 C-14,-56 -50,-46 -46,-8 C-42,16 -18,34 0,48 C-6,20 -8,-8 0,-30 Z";

interface LeafSpec {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  readonly size: number;
  readonly seconds: number;
}

// Leaves of the plant: a full cluster above the pot and a vine trailing down the left edge. turn = degrees, 0 points the tip down.
const LEAVES: readonly LeafSpec[] = [
  { x: 52, y: 248, turn: 150, size: 0.82, seconds: 4.2 },
  { x: 190, y: 305, turn: -62, size: 0.84, seconds: 3.6 },
  { x: 118, y: 322, turn: 18, size: 0.78, seconds: 4.8 },
  { x: 62, y: 372, turn: -34, size: 0.74, seconds: 3.9 },
  { x: 150, y: 392, turn: 72, size: 0.8, seconds: 4.4 },
  { x: 208, y: 432, turn: -108, size: 0.78, seconds: 5 },
  { x: 92, y: 440, turn: 196, size: 0.82, seconds: 3.7 },
  { x: 28, y: 462, turn: 164, size: 0.7, seconds: 4.6 },
  { x: 160, y: 496, turn: 26, size: 0.86, seconds: 3.8 },
  { x: 204, y: 506, turn: -44, size: 0.58, seconds: 4.9 },
  { x: 96, y: 576, turn: 8, size: 0.86, seconds: 4.1 },
  { x: 38, y: 654, turn: -12, size: 0.8, seconds: 5.2 },
  { x: 66, y: 728, turn: 14, size: 0.76, seconds: 4.3 },
  { x: 30, y: 802, turn: 2, size: 0.8, seconds: 3.9 },
  { x: 92, y: 868, turn: -22, size: 0.7, seconds: 4.7 },
  { x: 136, y: 880, turn: 62, size: 0.68, seconds: 4 },
];

const STEMS = [
  "M72 500 C70 440 40 330 46 262",
  "M76 500 C110 420 150 350 186 312",
  "M78 500 C90 440 110 380 120 328",
  "M74 500 C60 450 60 410 62 380",
  "M80 500 C120 470 140 430 150 398",
  "M82 500 C140 480 190 450 206 438",
  "M70 500 C70 470 80 450 92 446",
  "M70 500 C50 490 36 475 30 468",
  "M84 500 C110 500 140 500 158 500",
  "M64 504 C60 540 80 560 96 580 C70 600 30 620 38 660 C50 700 70 700 66 732 C60 770 30 780 30 806 C34 840 70 850 92 870 C110 880 124 884 136 884",
];

interface BurstPiece {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  readonly letter: string;
}

// Z letters that fly out when the character is clicked.
function ZBurst({ pieces }: { readonly pieces: readonly BurstPiece[] }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {pieces.map((piece) => (
        <m.text
          key={piece.id}
          x={560}
          y={250}
          className="vx-z"
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
          animate={{ x: piece.x, y: piece.y, opacity: 0, scale: 1.5, rotate: piece.turn }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        >
          {piece.letter}
        </m.text>
      ))}
    </g>
  );
}

// The footer's illustration: a cube-headed developer in headphones, typing in a bean bag beside a lamp, books and a plant.
// All motion is Motion keyframes on SVG groups and is removed for visitors who prefer reduced motion, which leaves the still scene.
// The head follows the pointer by up to 4 degrees, and clicking the character releases a burst of z's.
export default function VexoraScene() {
  const reduce = useReducedMotion();
  const pointer = useMotionValue(0);
  const tilt = useSpring(useTransform(pointer, [-1, 1], [-4, 4]), { stiffness: 110, damping: 16, mass: 0.6 });
  const [pieces, setPieces] = useState<readonly BurstPiece[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    if (reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (event: PointerEvent) => pointer.set(Math.max(-1, Math.min(1, (event.clientX / window.innerWidth) * 2 - 1)));
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce, pointer]);

  const burst = useCallback(() => {
    if (reduce) return;
    const letters = ["z", "Z", "z", "Z", "z", "z"];
    const made = letters.map((letter, index) => ({
      id: nextId.current++,
      letter,
      x: -70 - index * 26 + (index % 2) * 90,
      y: -110 - ((index * 37) % 90),
      turn: (index % 2 ? 1 : -1) * (14 + index * 5),
    }));
    setPieces((current) => [...current, ...made]);
    window.setTimeout(() => setPieces((current) => current.filter((piece) => !made.includes(piece))), 1400);
  }, [reduce]);

  // Animation props that disappear entirely for reduced motion, so the still frame is the reference pose.
  const play = (animate: TargetAndTransition, transition: Transition) => (reduce ? {} : { animate, transition });
  const clickable: CSSProperties = { pointerEvents: "auto", cursor: "pointer" };

  return (
    <svg
      viewBox="0 0 1040 960"
      role="img"
      aria-label="Illustration of a cube-headed developer in headphones typing on a laptop in a blue bean bag, beside a lamp, books and a plant"
      className="vx-scene-svg"
    >
      <defs>
        <linearGradient id="vx-bag" x1="0.15" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#72869f" />
          <stop offset="0.5" stopColor="#5b6b86" />
          <stop offset="1" stopColor="#434f66" />
        </linearGradient>
        <radialGradient id="vx-bag-lit" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#92aad2" stopOpacity="0.85" />
          <stop offset="1" stopColor="#92aad2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vx-hoodie" x1="0.1" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#728cb2" />
          <stop offset="0.55" stopColor="#5d759b" />
          <stop offset="1" stopColor="#425874" />
        </linearGradient>
        <linearGradient id="vx-pants" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4ecd9" />
          <stop offset="0.6" stopColor="#e6dcc5" />
          <stop offset="1" stopColor="#cfc3a8" />
        </linearGradient>
        <linearGradient id="vx-pot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f2ecdf" />
          <stop offset="0.65" stopColor="#e7dfcc" />
          <stop offset="1" stopColor="#cfc4aa" />
        </linearGradient>
        <linearGradient id="vx-leaf" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#8fb83a" />
          <stop offset="0.5" stopColor="#3f8636" />
          <stop offset="1" stopColor="#235a2a" />
        </linearGradient>
        <linearGradient id="vx-face" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#f0c23c" />
          <stop offset="0.55" stopColor="#e1a92a" />
          <stop offset="1" stopColor="#cf9822" />
        </linearGradient>
        <linearGradient id="vx-top" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#f6d160" />
          <stop offset="1" stopColor="#efbf38" />
        </linearGradient>
        <linearGradient id="vx-foot" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#e8b836" />
          <stop offset="1" stopColor="#cf9b24" />
        </linearGradient>
        <linearGradient id="vx-lid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a5a29c" />
          <stop offset="1" stopColor="#85817b" />
        </linearGradient>
        <radialGradient id="vx-cap" cx="0.5" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.65" stopColor="#f8efd8" />
          <stop offset="1" stopColor="#e6d9ba" />
        </radialGradient>
        <linearGradient id="vx-stem" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9ccb0" />
          <stop offset="0.35" stopColor="#f6efdc" />
          <stop offset="1" stopColor="#e5d9bf" />
        </linearGradient>
        <radialGradient id="vx-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff1bf" stopOpacity="0.7" />
          <stop offset="0.4" stopColor="#ffe9a8" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
        <clipPath id="vx-bag-clip">
          <path d={BAG} />
        </clipPath>
        <filter id="vx-soft" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <filter id="vx-soft-small" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
        <pattern id="vx-fuzz" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.9" fill="#fff" opacity="0.07" />
          <circle cx="6" cy="5.5" r="0.9" fill="#1b2a4d" opacity="0.08" />
        </pattern>
      </defs>

      {/* Dappled window light on the wall */}
      <g filter="url(#vx-soft)" fill="#fff" opacity="0.42" aria-hidden="true">
        <ellipse cx="50" cy="130" rx="54" ry="30" />
        <ellipse cx="150" cy="190" rx="44" ry="26" />
        <ellipse cx="230" cy="110" rx="40" ry="22" />
        <ellipse cx="96" cy="262" rx="46" ry="24" />
        <ellipse cx="236" cy="262" rx="34" ry="20" />
      </g>

      {/* Floor shadows */}
      <g filter="url(#vx-soft)" fill="#6f5b3a" opacity="0.22">
        <ellipse cx="620" cy="874" rx="440" ry="22" />
        <ellipse cx="860" cy="888" rx="150" ry="14" />
        <ellipse cx="216" cy="874" rx="84" ry="10" />
        <ellipse cx="364" cy="908" rx="120" ry="10" />
        <ellipse cx="80" cy="800" rx="90" ry="9" />
      </g>

      {/* Bean bag: the whole shape, then light from the right and the fleece texture */}
      <g style={clickable} onClick={burst}>
        <path d={BAG} fill="url(#vx-bag)" />
        <ellipse cx="900" cy="650" rx="130" ry="150" fill="url(#vx-bag-lit)" opacity="0.75" clipPath="url(#vx-bag-clip)" />
        <path d={BAG} fill="url(#vx-fuzz)" />
        <path d="M200 540 C230 480 300 436 392 400" stroke="#c4d2ea" strokeOpacity="0.28" strokeWidth="14" fill="none" strokeLinecap="round" />
        <path d="M300 840 C420 868 560 872 690 862" stroke="#1d2a47" strokeOpacity="0.3" strokeWidth="24" fill="none" strokeLinecap="round" filter="url(#vx-soft-small)" />
      </g>

      {/* Plant pot */}
      <path d="M-6 484 L156 484 C160 560 158 700 152 776 C148 800 100 808 70 808 C30 808 0 802 -6 792 Z" fill="url(#vx-pot)" />
      <ellipse cx="75" cy="486" rx="82" ry="14" fill="#e8dfca" />
      <ellipse cx="75" cy="488" rx="72" ry="9" fill="#3a2d20" />

      {/* Sticky note on the wall */}
      <m.g style={{ ...box("50% 0%"), rotate: -9 }} {...play({ rotate: [-9, -6, -9] }, loop(4.5))}>
        <rect x="334" y="67" width="160" height="150" rx="3" fill="#6d5410" opacity="0.28" filter="url(#vx-soft-small)" />
        <rect x="324" y="55" width="160" height="150" rx="3" fill="#f9df66" />
        <path d="M324 55h160v36c-54 8-106 4-160-6Z" fill="#fff0a0" opacity="0.5" />
        <text x="404" y="118" textAnchor="middle" fontSize="30" className="vx-hand" textLength="132" lengthAdjust="spacingAndGlyphs">
          Compiling...
        </text>
        <text x="404" y="156" textAnchor="middle" fontSize="30" className="vx-hand" textLength="84" lengthAdjust="spacingAndGlyphs">
          myself.
        </text>
      </m.g>

      {/* Plant: stems and swaying leaves */}
      <g fill="none" stroke="#3b6a2a" strokeWidth="5" strokeLinecap="round">
        {STEMS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {LEAVES.map((leaf, index) => (
        <g key={`${leaf.x}-${leaf.y}`} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.turn}) scale(${leaf.size})`}>
          <m.g style={box("50% 0%")} {...play({ rotate: [-2, 3, -2] }, loop(leaf.seconds, { delay: index * 0.25 }))}>
            <path d={LEAF} fill="url(#vx-leaf)" />
            <path d={LEAF_BLOTCH} fill="#c4dc57" opacity="0.55" />
            <path d="M0 -30 C-2 6 -2 30 0 54" stroke="#e3ee9c" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.9" />
            <path d="M0 -4 C-14 -10 -28 -22 -38 -28M0 16 C-12 12 -26 6 -38 6M0 -4 C14 -10 28 -22 38 -28M0 16 C12 12 26 6 38 6" stroke="#d3e486" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
          </m.g>
        </g>
      ))}

      {/* Lamp: the glow breathes, the cap and stem stay still */}
      <m.ellipse
        cx="215"
        cy="680"
        rx="250"
        ry="210"
        fill="url(#vx-glow)"
        style={{ opacity: 0.7 }}
        {...play({ opacity: [0.55, 0.9, 0.55] }, loop(3))}
      />
      <rect x="172" y="688" width="88" height="184" rx="40" fill="url(#vx-stem)" />
      <path d="M100 668 C100 602 150 566 216 566 C286 566 330 612 332 672 C332 690 300 702 216 702 C138 702 100 690 100 668 Z" fill="url(#vx-cap)" />
      <path d="M104 674 C132 696 300 698 330 674 C326 694 292 704 216 704 C140 704 106 694 104 674 Z" fill="#ffefb8" opacity="0.95" />

      {/* Books */}
      <g>
        <path d="M262 828 L270 828 L345 790 L447 800 L459 811 L394 836 Z" fill="#f2d067" />
        <path d="M306 822 L322 804 L336 806 L322 826Z M352 826 L366 806 L380 808 L366 830Z" fill="#6f6d68" opacity="0.8" />
        <path d="M262 828 L394 836 L459 811 L457 828 L394 849 L262 851 Z" fill="#d9aa36" />
        <path d="M273 842 L394 849 L457 828 L459 833 L455 853 L397 873 L274 862 Z" fill="#6f89b0" />
        <path d="M314 856 L372 852 L376 868 L318 872Z" fill="#4c658e" opacity="0.55" />
        <path d="M262 862 L397 874 L457 858 L461 863 L459 877 L452 885 L398 904 L360 904 L271 892 Z" fill="#dc7b4d" />
        <circle cx="298" cy="882" r="4" fill="#9c4a2a" />
        <circle cx="392" cy="892" r="4" fill="#9c4a2a" />
      </g>

      {/* Character: legs, feet, hoodie, laptop, hands, head */}
      <g style={clickable} onClick={burst}>
        {/* Right leg and foot (behind) */}
        <path
          d="M757 626 C790 614 840 608 868 614 C884 640 904 690 936 724 L950 748 C925 762 890 766 866 758 C846 742 822 716 802 690 C782 664 768 646 757 626 Z"
          fill="url(#vx-pants)"
        />
        <path d="M752 660 C772 700 802 742 830 770" stroke="#a89a7c" strokeWidth="22" fill="none" strokeLinecap="round" opacity="0.4" filter="url(#vx-soft-small)" />
        <g strokeLinejoin="round" strokeWidth="14">
          <path d="M846 774 L874 762 L928 752 L956 760 L978 780 L930 794 L872 794Z" fill="#edbf40" stroke="#edbf40" />
          <path d="M846 774 L872 794 L930 794 L946 858 L890 862 L846 850Z" fill="url(#vx-foot)" stroke="#d9a52e" />
          <path d="M930 794 L978 780 L979 786 L946 858Z" fill="#b98820" stroke="#b98820" />
        </g>
        {/* Left leg and foot (in front) */}
        <path
          d="M556 650 C566 636 590 630 620 626 C660 620 720 620 757 628 C770 660 782 700 806 736 C816 750 832 760 846 768 C800 776 750 790 716 812 C702 826 696 842 696 856 C676 848 668 810 664 776 C660 744 654 722 636 706 C612 692 580 688 566 674 C556 666 552 656 556 650 Z"
          fill="url(#vx-pants)"
        />
        <path d="M846 768 C800 776 750 790 716 812 C702 826 696 842 696 856" stroke="#bfb193" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.7" />
        <path d="M650 716 C660 744 668 790 684 840" stroke="#c9bc9d" strokeWidth="12" fill="none" strokeLinecap="round" opacity="0.45" filter="url(#vx-soft-small)" />
        <path d="M606 690 C628 700 640 704 644 716" stroke="#d2c6ab" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.8" />
        <g strokeLinejoin="round" strokeWidth="14">
          <path d="M722 792 L754 774 L856 764 L866 770 L810 798 L742 806Z" fill="#edbf40" stroke="#edbf40" />
          <path d="M708 814 L742 806 L810 798 L818 872 L774 884 L746 878 L710 842Z" fill="url(#vx-foot)" stroke="#d9a52e" />
          <path d="M810 798 L866 770 L868 800 L818 872Z" fill="#b98820" stroke="#b98820" />
        </g>

        {/* Hoodie: the whole upper body breathes */}
        <m.g style={box("50% 100%")} {...play({ scaleY: [1, 1.025, 1] }, loop(4))}>
          <ellipse cx="438" cy="470" rx="46" ry="38" fill="#4a628d" transform="rotate(-20 438 470)" />
          <path
            d="M398 548 C394 496 432 468 484 470 L566 492 C620 504 668 500 690 522 L700 604 C664 628 606 642 560 650 C500 654 432 644 412 604 C402 584 398 566 398 548 Z"
            fill="url(#vx-hoodie)"
          />
          <path d="M412 512 C442 500 492 522 522 560 C542 590 574 610 604 626 C584 646 542 652 500 642 C452 628 420 592 410 552 Z" fill="#6a84aa" />
          <path d="M424 540 C440 580 480 612 540 632" stroke="#415a88" strokeWidth="8" fill="none" strokeLinecap="round" opacity="0.5" />
          <path d="M470 520 C494 530 516 552 530 580" stroke="#4a6592" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.5" />
          <path d="M548 498 C558 522 568 544 578 566 M606 504 C614 522 622 540 630 556" stroke="#dbe5f6" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="579" cy="570" r="5" fill="#dbe5f6" />
          <circle cx="632" cy="560" r="5" fill="#dbe5f6" />
          <path d="M540 616 C570 600 620 604 650 628 C620 650 580 652 548 646 Z" fill="#2d3e63" opacity="0.9" />
        </m.g>

        {/* Hands tapping under the laptop */}
        <m.g {...play({ y: [0, -7 * K, 0] }, loop(0.34))}>
          <rect x="582" y="598" width="44" height="26" rx="13" fill="#35497a" />
        </m.g>
        <m.g {...play({ y: [0, -7 * K, 0] }, loop(0.4, { delay: 0.13 }))}>
          <rect x="632" y="602" width="44" height="26" rx="13" fill="#2f4270" />
        </m.g>

        {/* Laptop seen from behind: keyboard base, then the lid */}
        <path d="M574 604 L690 620 L852 598 L848 607 L692 630 L578 613 Z" fill="#7a7771" />
        <path d="M735 477 L896 467 L851 597 L682 621 Z" fill="url(#vx-lid)" />
        <path d="M735 477 L896 467" stroke="#d6d4cf" strokeWidth="3" strokeLinecap="round" />
        <path d="M735 477 L682 621" stroke="#c9c6c0" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
        <path d="M742 488 L888 478 L848 590 L690 612 Z" fill="#fff" opacity="0.05" />

        {/* Head: pointer follow on the outer group, nodding on the inner one */}
        <m.g style={{ ...box("50% 100%"), rotate: reduce ? 0 : (tilt as MotionValue<number>) }}>
          <m.g style={box("50% 100%")} {...play({ rotate: [0, 4, 0], y: [0, 3 * K, 0] }, loop(3.2))}>
            {/* Back corner of the cube, peeking out above the headphone band */}
            <path d="M458 290 L478 252 Q482 246 491 247 L520 260 L500 298 Z" fill="#f5d263" stroke="#f5d263" strokeWidth="6" strokeLinejoin="round" />
            {/* Cube: a mid-yellow stroke with round joins gives the soft toy corners */}
            <path
              d="M449 430 L463 306 Q468 278 494 272 L558 279 L632 307 L672 327 Q702 342 704 372 L700 389 L638 486 L484 466 Z"
              fill="url(#vx-face)"
              stroke="#dfa62a"
              strokeWidth="16"
              strokeLinejoin="round"
            />
            <path d="M496 281 L558 287 L630 314 L670 334 Q694 346 698 368 L676 372 Q640 354 598 342 L534 326 Q508 318 498 302 Z" fill="url(#vx-top)" opacity="0.9" />
            <path d="M684 384 L698 380 L698 392 L638 486 L622 474 Z" fill="#b5821a" opacity="0.4" />
            <path d="M450 428 L464 308 L496 306 L486 464 Z" fill="#a87a18" opacity="0.28" />
            {/* Closed, sleepy eyes. The tilt sits on a plain wrapper: a CSS transform from the blink would replace a transform attribute. */}
            <g transform="rotate(15 541 437)">
              <m.rect
                x="520" y="431" width="42" height="11" rx="5.5" fill="#35210f"
                style={box("50% 50%")}
                {...play({ scaleY: [1, 1, 0.2, 1] }, { duration: 5, times: [0, 0.92, 0.95, 1], repeat: Infinity })}
              />
            </g>
            <g transform="rotate(15 626 463)">
              <m.rect
                x="606" y="457" width="40" height="11" rx="5.5" fill="#35210f"
                style={box("50% 50%")}
                {...play({ scaleY: [1, 1, 0.2, 1] }, { duration: 5, times: [0, 0.92, 0.95, 1], repeat: Infinity })}
              />
            </g>
            {/* Headphones: band over the top, ear cup on the left */}
            <path d="M452 314 C466 272 516 244 578 240 C640 238 684 278 690 330" stroke="#42537d" strokeWidth="26" fill="none" strokeLinecap="round" />
            <path d="M452 312 C466 270 516 242 578 237 C640 235 684 275 689 326" stroke="#5a70a0" strokeWidth="20" fill="none" strokeLinecap="round" />
            <path d="M462 296 C480 266 524 246 578 244" stroke="#8ea3cb" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.7" />
            <ellipse cx="446" cy="366" rx="46" ry="56" fill="#3f527e" transform="rotate(-12 446 366)" />
            <ellipse cx="430" cy="362" rx="52" ry="58" fill="#506798" transform="rotate(-12 430 362)" />
            <ellipse cx="425" cy="362" rx="40" ry="48" fill="#6a84b2" transform="rotate(-12 425 362)" />
            <ellipse cx="420" cy="352" rx="24" ry="30" fill="#8097c3" opacity="0.6" transform="rotate(-12 420 352)" />
          </m.g>
        </m.g>
      </g>

      {/* Code drifting up from the laptop and z's drifting up from the head */}
      {!reduce && (
        <g aria-hidden="true" pointerEvents="none" className="vx-code">
          {[
            { text: "</>", x: 760, delay: 0 },
            { text: "{ }", x: 830, delay: 1.4 },
            { text: ";", x: 890, delay: 2.8 },
          ].map((particle) => (
            <m.text
              key={particle.text}
              x={particle.x}
              y={450}
              initial={{ y: 0, opacity: 0 }}
              animate={{ y: -95 * K, opacity: [0, 1, 0] }}
              transition={{
                y: { duration: 4.2, ease: "easeOut", repeat: Infinity, delay: particle.delay },
                opacity: { duration: 4.2, times: [0, 0.18, 1], repeat: Infinity, delay: particle.delay },
              }}
            >
              {particle.text}
            </m.text>
          ))}
          {[
            { letter: "z", delay: 0, size: 40 },
            { letter: "Z", delay: 1.8, size: 52 },
          ].map((z) => (
            <m.text
              key={z.letter}
              x={596}
              y={232}
              className="vx-z"
              fontSize={z.size}
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.7 }}
              animate={{ x: -6 * K, y: -34 * K, opacity: [0, 1, 0], scale: [0.7, 1.1] }}
              transition={{
                x: { duration: 3.6, ease: "easeOut", repeat: Infinity, delay: z.delay },
                y: { duration: 3.6, ease: "easeOut", repeat: Infinity, delay: z.delay },
                scale: { duration: 3.6, ease: "easeOut", repeat: Infinity, delay: z.delay },
                opacity: { duration: 3.6, times: [0, 0.25, 1], repeat: Infinity, delay: z.delay },
              }}
            >
              {z.letter}
            </m.text>
          ))}
        </g>
      )}
      <ZBurst pieces={pieces} />
    </svg>
  );
}
