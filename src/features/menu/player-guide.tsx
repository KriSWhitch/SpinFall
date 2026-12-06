import { ENEMY_VISUALS } from "@/game/arena/rendering/canvas-renderer.constants";
import type { EnemyVisual } from "@/game/arena/rendering/canvas-renderer.types";
import controls from "@/features/shared/controls.module.css";

import {
  PLAYER_GUIDE_CONTROLS,
  PLAYER_GUIDE_PROFILES,
  PLAYER_GUIDE_SECTIONS,
} from "./player-guide.content";
import menuStyles from "./main-menu.module.css";
import styles from "./player-guide.module.css";

interface PlayerGuideProps {
  readonly onClose: () => void;
}

type PlayerGuideProfile = (typeof PLAYER_GUIDE_PROFILES)[number];

export function PlayerGuide({ onClose }: PlayerGuideProps) {
  return (
    <main
      className={`grid h-dvh w-full grid-cols-1 content-start justify-items-center overflow-y-auto p-[clamp(20px,5vw,48px)] text-[#e0fbff] ${menuStyles.shell}`}
    >
      <section
        className={`my-auto grid w-[min(1080px,100%)] justify-items-center gap-5 rounded-[20px] p-[clamp(22px,5vw,44px)] text-center ${menuStyles.panel}`}
        aria-labelledby="player-guide-title"
      >
        <div className="flex w-full">
          <button
            className={`${controls.pauseButton} min-h-11 w-full px-4 py-2`}
            type="button"
            onClick={onClose}
          >
            Back to Menu
          </button>
        </div>
        <p className="m-0 font-mono text-[11px] tracking-[0.12em] text-[#67e8f9] uppercase">
          Core defense protocol
        </p>
        <h1
          className="m-0 font-mono text-[clamp(32px,8vw,48px)] font-bold tracking-[0.08em]"
          id="player-guide-title"
        >
          Guide
        </h1>
        <div className="grid w-full gap-3 text-left sm:grid-cols-2">
          {PLAYER_GUIDE_SECTIONS.map((section) => (
            <section
              className="grid content-start gap-2 rounded-xl border border-[rgba(103,232,249,0.16)] bg-[rgba(8,47,59,0.28)] p-4"
              key={section.title}
            >
              <h2 className="m-0 font-mono text-sm tracking-[0.08em] text-[#67e8f9] uppercase">
                {section.title}
              </h2>
              <p className="m-0 text-sm leading-6 text-[#b8c8d6]">
                {section.description}
              </p>
            </section>
          ))}
        </div>
        <section className="grid w-full gap-3 text-left" aria-labelledby="guide-controls-title">
          <h2
            className="m-0 font-mono text-sm tracking-[0.08em] text-[#67e8f9] uppercase"
            id="guide-controls-title"
          >
            Controls
          </h2>
          <dl className="m-0 grid gap-2 sm:grid-cols-2">
            {PLAYER_GUIDE_CONTROLS.map((control) => (
              <div
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg border border-[rgba(103,232,249,0.12)] px-3 py-2 text-sm"
                key={control.input}
              >
                <dt className="font-mono text-[#e0fbff]">{control.input}</dt>
                <dd className="m-0 text-right text-[#9eb0c1]">
                  {control.action}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section
          className="grid w-full gap-3 text-left"
          aria-labelledby="guide-threats-title"
        >
          <h2
            className="m-0 font-mono text-sm tracking-[0.08em] text-[#67e8f9] uppercase"
            id="guide-threats-title"
          >
            Enemy Profiles
          </h2>
          <div className={styles.profiles}>
            {PLAYER_GUIDE_PROFILES.map((profile) => (
              <EnemyProfileCard key={profile.id} profile={profile} />
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}

function EnemyProfileCard({ profile }: { readonly profile: PlayerGuideProfile }) {
  const visual = getProfileVisual(profile);
  const points = getPolygonPoints(visual.sides, visual.rotation);

  return (
    <article className={styles.profile}>
      <div className={styles.identity}>
        <svg
          aria-hidden="true"
          className={styles.visual}
          focusable="false"
          viewBox="0 0 64 64"
        >
          {renderProfileCue(profile.id)}
          <polygon
            fill={visual.fill}
            points={points}
            stroke={visual.stroke}
            strokeWidth="2"
            style={{ filter: `drop-shadow(0 0 6px ${visual.shadow})` }}
          />
          {profile.id === "obelisk" && (
            <path
              d="M32 20v24M26 32h12"
              fill="none"
              stroke="#a5f3fc"
              strokeLinecap="round"
              strokeWidth="2"
            />
          )}
        </svg>
        <h3 className={styles.name}>{profile.name}</h3>
      </div>
      <p className={styles.description}>{profile.description}</p>
    </article>
  );
}

function getProfileVisual(profile: PlayerGuideProfile): EnemyVisual {
  switch (profile.id) {
    case "eclipse":
      return {
        fill: "#7f1d3d",
        stroke: "#fda4af",
        shadow: "rgba(251, 113, 133, 0.9)",
        sides: 4,
        rotation: 0,
      };
    case "obelisk":
      return {
        fill: "#164e63",
        stroke: "#67e8f9",
        shadow: "rgba(34, 211, 238, 0.85)",
        sides: 4,
        rotation: Math.PI / 4,
      };
    default:
      return ENEMY_VISUALS[profile.id];
  }
}

function getPolygonPoints(sides: number, rotation: number): string {
  const center = 32;
  const radius = 20;

  return Array.from({ length: sides }, (_, index) => {
    const angle = rotation + (index * Math.PI * 2) / sides;
    const x = center + Math.cos(angle) * radius;
    const y = center + Math.sin(angle) * radius;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
}

function renderProfileCue(profileId: PlayerGuideProfile["id"]) {
  switch (profileId) {
    case "conductor":
      return (
        <circle
          cx="32"
          cy="32"
          fill="none"
          r="28"
          stroke="#22d3ee"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />
      );
    case "phaser":
      return (
        <path
          d="M32 32 55 18a28 28 0 0 1 5 18Z"
          fill="rgba(192, 132, 252, 0.24)"
          stroke="#d8b4fe"
          strokeWidth="1.5"
        />
      );
    case "bastion":
      return (
        <circle
          cx="32"
          cy="32"
          fill="none"
          r="28"
          stroke="#fde68a"
          strokeWidth="2"
        />
      );
    case "eclipse":
      return (
        <circle
          cx="32"
          cy="32"
          fill="none"
          r="28"
          stroke="#fb7185"
          strokeDasharray="3 3"
          strokeWidth="2"
        />
      );
    default:
      return null;
  }
}
