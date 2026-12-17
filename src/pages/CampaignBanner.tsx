import { tr } from "../i18n/locale";
import type { ReactNode } from "react";
import { hashString } from "../lib/campaigns";

/** Own CSS/SVG banner art for campaigns: a gradient palette plus one fantasy motif. No images, no uploads. */
export const BANNER_PALETTES = [
  ["#5a1d1d", "#1d1416"], ["#1d3a5a", "#121620"], ["#2f4a26", "#121812"], ["#4a2a5a", "#16121c"],
  ["#5a4318", "#1a1610"], ["#1f4d4d", "#101818"], ["#5a2a3e", "#1a1015"],
];
export const bannerMotifs = () => [tr("Festung", "Fortress"), tr("Wald", "Forest"), tr("Meer", "Sea")];

export interface BannerStyle { palette: number; motif: number }

export function Banner({ seed, style, children, tall }: { seed: string; style?: BannerStyle; children?: ReactNode; tall?: boolean }) {
  const h = hashString(seed);
  const [a, b] = BANNER_PALETTES[(style?.palette ?? h) % BANNER_PALETTES.length];
  const motif = (style?.motif ?? h >> 4) % bannerMotifs().length;
  const angle = 100 + ((h >> 8) % 60);
  const peaks = Array.from({ length: 6 }, (_, i) => 30 + ((h >> (i * 3)) % 28));
  return (
    <div className={`camp-banner${tall ? " tall" : ""}`} style={{ background: `linear-gradient(${angle}deg, ${a}, ${b})` }}>
      <svg className="camp-banner-art" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={(h * (i + 3) * 37) % 400} cy={8 + ((h >> i) % 50)} r={i % 3 === 0 ? 1.4 : 0.8} fill="#fff" opacity=".5" />
        ))}
        {motif === 0 && (
          <>
            <circle cx={300 + (h % 60)} cy="34" r="14" fill="#f2e6c9" opacity=".22" />
            <path d={`M0 120 L0 ${120 - peaks[0]} L60 ${118 - peaks[1] * 1.6} L110 ${120 - peaks[2]} L170 ${116 - peaks[3] * 1.8} L230 ${120 - peaks[4]} L300 ${118 - peaks[5] * 1.5} L360 ${120 - peaks[0]} L400 ${118 - peaks[2]} L400 120 Z`} fill="#000" opacity=".35" />
            <path d="M262 120 V70 h-6 v-8 h6 v4 h6 v-4 h6 v4 h6 v-4 h6 v8 h-6 V120 Z M272 84 h6 v10 h-6 Z" fill="#000" opacity=".55" fillRule="evenodd" />
          </>
        )}
        {motif === 1 && (
          <>
            <circle cx={80 + (h % 80)} cy="38" r="18" fill="#f2e6c9" opacity=".2" />
            {Array.from({ length: 16 }, (_, i) => {
              const x = i * 26 + ((h >> i) % 10);
              const t = 38 + ((h >> (i + 2)) % 30);
              return <path key={i} d={`M${x} 120 L${x + 13} ${120 - t} L${x + 26} 120 Z`} fill="#000" opacity={i % 2 ? ".45" : ".3"} />;
            })}
          </>
        )}
        {motif === 2 && (
          <>
            <path d="M0 96 Q50 84 100 96 T200 96 T300 96 T400 96 V120 H0 Z" fill="#000" opacity=".3" />
            <path d="M0 106 Q50 96 100 106 T200 106 T300 106 T400 106 V120 H0 Z" fill="#000" opacity=".35" />
            <path d={`M${150 + (h % 90)} 92 h60 l-10 12 h-40 Z M${178 + (h % 90)} 90 V48 l24 38 Z M${174 + (h % 90)} 90 V56 l-18 30 Z`} fill="#000" opacity=".5" />
          </>
        )}
        <rect x="6" y="6" width="388" height="108" rx="6" fill="none" stroke="#d6a742" strokeOpacity=".18" />
      </svg>
      <div className="camp-banner-content">{children}</div>
    </div>
  );
}
