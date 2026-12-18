/**
 * Ilustrações vetoriais da marca Fluenco.
 * Todas usam a paleta oficial (azul royal #1B3F8B + âmbar #F5A623) e
 * escalam sem perda — use `className` para definir largura/altura.
 * viewBox padrão das cenas: 320 × 160.
 */
import { cn } from "@/lib/utils";

const C = {
  blue: "#1B3F8B",
  blueMid: "#3360B8",
  blueLight: "#9DB4E6",
  sky: "#E4ECFA",
  amber: "#F5A623",
  amberLight: "#FFD58A",
  cream: "#FFF6E5",
  white: "#FFFFFF",
  red: "#E2574C",
  green: "#3FA66B",
  ink: "#1E2340",
};

type SvgProps = { className?: string; title?: string };

const Svg = ({ className, title, children, viewBox = "0 0 320 160" }: SvgProps & { children: React.ReactNode; viewBox?: string }) => (
  <svg
    viewBox={viewBox}
    xmlns="http://www.w3.org/2000/svg"
    className={cn("block", className)}
    role={title ? "img" : undefined}
    aria-hidden={title ? undefined : true}
    preserveAspectRatio="xMidYMid slice"
  >
    {title && <title>{title}</title>}
    {children}
  </svg>
);

const Cloud = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <ellipse cx="18" cy="10" rx="18" ry="9" fill={C.white} />
    <ellipse cx="34" cy="6" rx="13" ry="10" fill={C.white} />
    <ellipse cx="46" cy="11" rx="12" ry="8" fill={C.white} />
  </g>
);

/* ------------------------------------------------------------------ */
/* Paris — usada em banners e na tela de login                         */
/* ------------------------------------------------------------------ */
export const ParisScene = ({ className, title }: SvgProps) => (
  <Svg className={className} title={title}>
    <defs>
      <linearGradient id="paris-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.sky} />
        <stop offset="1" stopColor={C.cream} />
      </linearGradient>
    </defs>
    <rect width="320" height="160" fill="url(#paris-sky)" />
    <circle cx="250" cy="44" r="22" fill={C.amberLight} />
    <circle cx="250" cy="44" r="15" fill={C.amber} />
    <Cloud x={30} y={28} s={1} o={0.95} />
    <Cloud x={180} y={62} s={0.7} o={0.9} />
    {/* skyline */}
    <path d="M0 128 h24 v-18 h14 v10 h18 v-24 l10 -8 10 8 v24 h16 v-14 h20 v22 h22 V160 H0z" fill={C.blueLight} />
    <path d="M200 160 v-30 h16 v-16 h12 v-10 l8 -6 8 6 v26 h20 v-12 h18 v16 h22 v-6 h16 V160z" fill={C.blueLight} />
    {/* Torre Eiffel */}
    <g fill={C.blue}>
      <path d="M160 18 l3 0 1.4 22 h-5.8z" />
      <rect x="156.5" y="38" width="10" height="4" rx="1" />
      <path d="M157 42 h9 l5 38 h-19z" />
      <rect x="148" y="78" width="27" height="5" rx="1" />
      <path d="M150 83 h23 l16 66 h-12 c-3 -18 -8 -26 -15.5 -26 s-12.5 8 -15.5 26 h-12z" />
      <rect x="132" y="146" width="59" height="5" rx="1.5" />
    </g>
    <path d="M161.5 54 l0 22" stroke={C.amber} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
    {/* chão */}
    <rect y="150" width="320" height="10" fill={C.blue} opacity="0.12" />
  </Svg>
);

/* ------------------------------------------------------------------ */
/* Au marché                                                           */
/* ------------------------------------------------------------------ */
export const MarketScene = ({ className, title }: SvgProps) => (
  <Svg className={className} title={title}>
    <rect width="320" height="160" fill={C.cream} />
    <circle cx="276" cy="30" r="16" fill={C.amberLight} />
    <Cloud x={20} y={18} s={0.8} o={0.9} />
    {/* toldo listrado */}
    <rect x="40" y="40" width="240" height="10" fill={C.blue} />
    {Array.from({ length: 8 }).map((_, i) => (
      <g key={i}>
        <rect x={40 + i * 30} y="50" width="15" height="18" fill={C.blue} />
        <rect x={55 + i * 30} y="50" width="15" height="18" fill={C.white} />
        <path d={`M${40 + i * 30} 68 q7.5 9 15 0`} fill={C.blue} />
        <path d={`M${55 + i * 30} 68 q7.5 9 15 0`} fill={C.white} />
      </g>
    ))}
    {/* postes */}
    <rect x="46" y="68" width="5" height="80" fill={C.blueMid} />
    <rect x="269" y="68" width="5" height="80" fill={C.blueMid} />
    {/* balcão */}
    <rect x="56" y="118" width="208" height="34" rx="4" fill={C.amber} />
    <rect x="56" y="118" width="208" height="6" rx="3" fill="#E08E12" />
    {/* caixotes com frutas */}
    <g>
      <rect x="66" y="98" width="56" height="22" rx="3" fill="#C9772B" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={74 + i * 10} cy={96} r="6.5" fill={C.red} />
      ))}
      <rect x="132" y="98" width="56" height="22" rx="3" fill="#C9772B" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={140 + i * 10} cy={96} r="6.5" fill={C.amber} stroke="#E08E12" />
      ))}
      <rect x="198" y="98" width="56" height="22" rx="3" fill="#C9772B" />
      {[0, 1, 2, 3, 4].map((i) => (
        <ellipse key={i} cx={206 + i * 10} cy={95} rx="5.5" ry="7" fill={C.green} />
      ))}
    </g>
    {/* plaquinha de preço */}
    <g transform="translate(150 128)">
      <rect width="22" height="14" rx="2" fill={C.white} />
      <text x="11" y="10.5" fontSize="8" fontWeight="700" textAnchor="middle" fill={C.blue} fontFamily="Plus Jakarta Sans, sans-serif">
        2€
      </text>
    </g>
  </Svg>
);

/* ------------------------------------------------------------------ */
/* Chez le médecin                                                     */
/* ------------------------------------------------------------------ */
export const DoctorScene = ({ className, title }: SvgProps) => (
  <Svg className={className} title={title}>
    <rect width="320" height="160" fill={C.sky} />
    <Cloud x={230} y={22} s={0.9} o={0.95} />
    <Cloud x={24} y={34} s={0.6} o={0.8} />
    {/* prédio */}
    <rect x="70" y="40" width="180" height="120" rx="6" fill={C.white} />
    <rect x="70" y="40" width="180" height="16" rx="6" fill={C.blue} />
    {/* janelas */}
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={84 + i * 42} y="68" width="28" height="22" rx="3" fill={C.blueLight} />
    ))}
    {/* porta */}
    <rect x="140" y="108" width="40" height="52" rx="4" fill={C.blueMid} />
    <circle cx="172" cy="134" r="2" fill={C.amberLight} />
    {/* placa com cruz */}
    <circle cx="160" cy="48" r="20" fill={C.white} stroke={C.blue} strokeWidth="4" />
    <rect x="154" y="36" width="12" height="24" rx="2" fill={C.red} />
    <rect x="148" y="42" width="24" height="12" rx="2" fill={C.red} />
    {/* coração e estetoscópio */}
    <path d="M96 118 c-6 -8 6 -14 10 -6 c4 -8 16 -2 10 6 l-10 10z" fill={C.amber} />
    <path d="M220 104 v14 a12 12 0 0 0 24 0 v-14" fill="none" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
    <circle cx="232" cy="138" r="5" fill={C.amber} stroke={C.ink} strokeWidth="2" />
    <path d="M232 130 v3" stroke={C.ink} strokeWidth="3" />
  </Svg>
);

/* ------------------------------------------------------------------ */
/* Au restaurant                                                       */
/* ------------------------------------------------------------------ */
export const RestaurantScene = ({ className, title }: SvgProps) => (
  <Svg className={className} title={title}>
    <rect width="320" height="160" fill={C.cream} />
    {/* parede com janela */}
    <rect x="30" y="20" width="110" height="80" rx="6" fill={C.sky} />
    <path d="M85 20 v80 M30 60 h110" stroke={C.white} strokeWidth="4" />
    <circle cx="112" cy="42" r="10" fill={C.amberLight} />
    {/* placa "Café" */}
    <rect x="180" y="24" width="100" height="34" rx="8" fill={C.blue} />
    <text x="230" y="47" fontSize="17" fontWeight="800" textAnchor="middle" fill={C.white} fontFamily="Plus Jakarta Sans, sans-serif">
      Café
    </text>
    <circle cx="192" cy="41" r="3" fill={C.amber} />
    <circle cx="268" cy="41" r="3" fill={C.amber} />
    {/* mesa */}
    <ellipse cx="170" cy="112" rx="110" ry="14" fill={C.white} />
    <rect x="58" y="110" width="224" height="10" fill={C.white} />
    <path d="M70 120 h200 l-8 6 h-184z" fill="#EFE3CC" />
    <rect x="164" y="124" width="12" height="36" fill={C.blueMid} />
    {/* prato com croissant */}
    <ellipse cx="140" cy="106" rx="34" ry="8" fill={C.white} stroke={C.blueLight} strokeWidth="2" />
    <path d="M118 104 q22 -26 44 0 q-22 -8 -44 0z" fill={C.amber} />
    <path d="M128 100 l4 -8 M140 96 v-9 M152 100 l-4 -8" stroke="#E08E12" strokeWidth="2" strokeLinecap="round" />
    {/* xícara */}
    <rect x="200" y="88" width="24" height="18" rx="4" fill={C.white} stroke={C.blue} strokeWidth="2.5" />
    <path d="M224 92 a6 6 0 0 1 0 10" fill="none" stroke={C.blue} strokeWidth="2.5" />
    <path d="M206 82 q3 -5 0 -10 M214 82 q3 -5 0 -10" stroke={C.blueLight} strokeWidth="2" fill="none" strokeLinecap="round" />
    {/* baguete */}
    <g transform="rotate(-18 252 96)">
      <rect x="236" y="90" width="44" height="12" rx="6" fill="#E3A44A" />
      <path d="M244 92 l4 8 M254 92 l4 8 M264 92 l4 8" stroke="#C9772B" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  </Svg>
);

/* ------------------------------------------------------------------ */
/* À la gare                                                           */
/* ------------------------------------------------------------------ */
export const StationScene = ({ className, title }: SvgProps) => (
  <Svg className={className} title={title}>
    <rect width="320" height="160" fill={C.sky} />
    <Cloud x={200} y={20} s={0.8} o={0.95} />
    {/* estrutura da estação */}
    <path d="M10 70 q150 -70 300 0 v8 H10z" fill={C.blue} opacity="0.15" />
    <path d="M10 70 q150 -70 300 0" fill="none" stroke={C.blue} strokeWidth="5" />
    {/* relógio */}
    <rect x="58" y="58" width="4" height="70" fill={C.blueMid} />
    <circle cx="60" cy="56" r="16" fill={C.white} stroke={C.blue} strokeWidth="4" />
    <path d="M60 56 v-9 M60 56 l7 4" stroke={C.ink} strokeWidth="2.5" strokeLinecap="round" />
    {/* trem */}
    <rect x="120" y="66" width="150" height="66" rx="18" fill={C.white} />
    <rect x="120" y="66" width="150" height="66" rx="18" fill="none" stroke={C.blue} strokeWidth="4" />
    <rect x="132" y="78" width="48" height="26" rx="6" fill={C.blueLight} />
    <rect x="190" y="78" width="30" height="26" rx="6" fill={C.blueLight} />
    <rect x="228" y="78" width="30" height="26" rx="6" fill={C.blueLight} />
    <rect x="120" y="110" width="150" height="8" fill={C.amber} />
    <circle cx="138" cy="122" r="4" fill={C.amberLight} />
    <circle cx="252" cy="122" r="4" fill={C.amberLight} />
    {/* trilhos */}
    <rect x="0" y="136" width="320" height="6" fill={C.blue} />
    {Array.from({ length: 12 }).map((_, i) => (
      <rect key={i} x={6 + i * 28} y="142" width="14" height="10" rx="1.5" fill={C.blueMid} opacity="0.6" />
    ))}
  </Svg>
);

/* ------------------------------------------------------------------ */
/* Genérica — balões de conversa "Bonjour !"                           */
/* ------------------------------------------------------------------ */
export const ConversationScene = ({ className, title }: SvgProps) => (
  <Svg className={className} title={title}>
    <rect width="320" height="160" fill={C.sky} />
    <circle cx="40" cy="130" r="60" fill={C.blueLight} opacity="0.35" />
    <circle cx="300" cy="20" r="50" fill={C.amberLight} opacity="0.6" />
    <g>
      <rect x="54" y="36" width="130" height="46" rx="16" fill={C.blue} />
      <path d="M78 82 l-6 16 18 -16z" fill={C.blue} />
      <text x="119" y="66" fontSize="18" fontWeight="800" textAnchor="middle" fill={C.white} fontFamily="Plus Jakarta Sans, sans-serif">
        Bonjour !
      </text>
    </g>
    <g>
      <rect x="150" y="90" width="120" height="40" rx="14" fill={C.amber} />
      <path d="M246 130 l8 14 -18 -14z" fill={C.amber} />
      <text x="210" y="115.5" fontSize="15" fontWeight="800" textAnchor="middle" fill={C.ink} fontFamily="Plus Jakarta Sans, sans-serif">
        Ça va ?
      </text>
    </g>
  </Svg>
);

/* ------------------------------------------------------------------ */
/* Mapa: id da lição → ilustração + cor                               */
/* ------------------------------------------------------------------ */
const SCENES: Record<string, (p: SvgProps) => JSX.Element> = {
  "au-marche": MarketScene,
  "chez-le-medecin": DoctorScene,
  "au-restaurant": RestaurantScene,
  "a-la-gare": StationScene,
};

/** Capa ilustrada de uma lição situacional. Lições sem arte própria usam a cena genérica. */
export const LessonCover = ({ lessonId, className, title }: SvgProps & { lessonId: string }) => {
  const Scene = SCENES[lessonId] ?? ConversationScene;
  return <Scene className={className} title={title} />;
};
