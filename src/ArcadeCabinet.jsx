import React, { useMemo, useState } from "react";
import GameCanvas from "./GameCanvas";
import { useI18n } from "./i18n";

export default function ArcadeCabinet({ onExit }) {
  const { t } = useI18n();
  const [started, setStarted] = useState(false);
  const copy = useMemo(() => {
    const signage = t("fighter.signage") || {};
    return {
      navBack: t("nav.backToLobby"),
      marqueeTitle: t("fighter.marqueeTitle"),
      marqueeSubtitle: t("fighter.marqueeSubtitle"),
      signage: {
        galaxyPlaza: signage.galaxyPlaza ?? "",
        arcadeYear: signage.arcadeYear ?? "",
        left: signage.left ?? "",
        right: signage.right ?? "",
        sticker: signage.sticker ?? ""
      },
      cabinetBadge: t("fighter.cabinetBadge"),
      startButton: t("fighter.startButton"),
      preStartHint: t("fighter.preStartHint"),
      inGameHint: t("fighter.inGameHint"),
      title: t("fighter.marqueeTitle"),
      subtitle: t("fighter.marqueeSubtitle")
    };
  }, [t]);
  const shellClass = started ? "app-shell game-active" : "app-shell";
  const controlsClass = started ? "cabinet-controls controls-compact" : "cabinet-controls";

  const unlockAudio = () => {
    const audio = new Audio("/hit.mp3");
    audio.volume = 0;
    audio.play().catch(() => {});
  };

  const startGame = () => {
    unlockAudio();
    setStarted(true);
  };

  const handleExit = () => {
    setStarted(false);
    onExit?.();
  };

  return (
    <div className="game-experience game-experience--fighter">
      <button type="button" className="nav-back-button" onClick={handleExit}>
        {copy.navBack}
      </button>

      <div className="arcade-scene">
        <div className="arcade-backdrop" aria-hidden="true">
          <div className="backdrop-neon neon-left"></div>
          <div className="backdrop-neon neon-right"></div>
          <div className="arcade-sign" aria-hidden="true">
            <span className="sign-heading">{copy.signage.galaxyPlaza}</span>
            <span className="sign-year">{copy.signage.arcadeYear}</span>
          </div>
          <div className="arcade-poster poster-left" aria-hidden="true"></div>
          <div className="arcade-poster poster-right" aria-hidden="true"></div>
          <div className="arcade-wall-light" aria-hidden="true"></div>
          <span className="backdrop-sign sign-left" aria-hidden="true">
            {copy.signage.left}
          </span>
          <span className="backdrop-sign sign-right" aria-hidden="true">
            {copy.signage.right}
          </span>
          <div className="arcade-wall-sticker" aria-hidden="true">
            <span className="sticker-text">{copy.signage.sticker}</span>
          </div>
        </div>

        <div className="arcade-overhead-light" aria-hidden="true">
          <span className="overhead-strip strip-left"></span>
          <span className="overhead-strip strip-right"></span>
          <span className="overhead-housing"></span>
        </div>

        <div className="cabinet">
          <div className="cabinet-top-trim">
            <span className="trim-strip"></span>
            <span className="trim-strip trim-bottom"></span>
            <span className="cabinet-speaker speaker-left" aria-hidden="true"></span>
            <span className="cabinet-speaker speaker-right" aria-hidden="true"></span>
            <span className="cabinet-badge">{copy.cabinetBadge}</span>
          </div>
          <header className="cabinet-marquee" aria-hidden="true">
            <span className="marquee-title">{copy.marqueeTitle}</span>
            <span className="marquee-subtitle">{copy.marqueeSubtitle}</span>
          </header>

          <div className="cabinet-monitor">
            <div className={shellClass}>
              <h1 className={started ? "title-hidden" : undefined}>{copy.title}</h1>
              <p className={started ? "subtitle subtitle-hidden" : "subtitle"}>{copy.subtitle}</p>

              {!started && (
                <>
                  <button onClick={startGame} className="start-button">
                    {copy.startButton}
                  </button>
                  <p className="hud-hint">
                    {copy.preStartHint}
                  </p>
                </>
              )}

              {started && (
                <>
                  <GameCanvas />
                  <p className="hud-hint">
                    {copy.inGameHint}
                  </p>
                </>
              )}
            </div>
          </div>

          <div className={controlsClass} aria-hidden="true">
            <div className="control-pad">
              <span className="stick"></span>
            </div>
            <div className="control-buttons">
              <span className="button button-red"></span>
              <span className="button button-blue"></span>
              <span className="button button-yellow"></span>
            </div>
            <div className="coin-slot">
              <span className="slot"></span>
              <span className="return-slot"></span>
            </div>
          </div>

          <div className="cabinet-base" aria-hidden="true"></div>
        </div>

        <div className="cabinet-shadow" aria-hidden="true"></div>
        <div className="arcade-floor" aria-hidden="true"></div>
        <div className="arcade-floor-grid" aria-hidden="true"></div>
      </div>
    </div>
  );
}
