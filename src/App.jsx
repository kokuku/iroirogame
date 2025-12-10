import React, { useMemo, useState } from "react";
import ArcadeCabinet from "./ArcadeCabinet";
import MarioGame from "./MarioGame";
import MonsterHunterGame from "./MonsterHunterGame";
import AbyssSurvivorGame from "./AbyssSurvivorGame";
import FortniteBattleRoyale from "./FortniteBattleRoyale";
import Ps1GameScene from "./ps1/GameScene";
import { SUPPORTED_LANGUAGES, useI18n } from "./i18n";

const GAME_IDS = ["fighter", "mario", "monster", "abyss", "fortnite", "ps1"];
const GAME_COMPONENTS = {
  fighter: ArcadeCabinet,
  mario: MarioGame,
  monster: MonsterHunterGame,
  abyss: AbyssSurvivorGame,
  fortnite: FortniteBattleRoyale,
  ps1: Ps1GameScene
};

export default function App() {
  const { language } = useI18n();
  const [activeView, setActiveView] = useState("home");

  const handleSelectGame = (gameId) => {
    setActiveView(gameId);
  };

  const handleReturnHome = () => {
    setActiveView("home");
  };

  const ActiveGame = activeView === "home" ? null : GAME_COMPONENTS[activeView] || null;

  return (
    <div className={`app-root ${activeView !== "home" ? "app-root--in-game" : ""}`} key={language}>
      {ActiveGame && <ActiveGame onExit={handleReturnHome} />}
      {activeView === "home" && <HomeScreen onSelectGame={handleSelectGame} />}
    </div>
  );
}

function HomeScreen({ onSelectGame }) {
  const { t, language, setLanguage } = useI18n();

  const copy = useMemo(
    () => ({
      eyebrow: t("home.eyebrow"),
      title: t("home.title"),
      lede: t("home.lede"),
      toolbarLabel: t("language.label"),
      games: GAME_IDS.map((id) => {
        const meta = t(`games.${id}`) || {};
        return {
          id,
          badge: meta.badge ?? "",
          title: meta.title ?? "",
          subtitle: meta.subtitle ?? "",
          description: meta.description ?? "",
          era: meta.era ?? "",
          actionLabel: meta.actionLabel ?? ""
        };
      })
    }),
    [language, t]
  );

  return (
    <main className="home-screen" aria-label="Arcade lobby">
      <div className="home-toolbar" role="group" aria-label={copy.toolbarLabel}>
        <label className="language-label" htmlFor="language-switcher">
          {copy.toolbarLabel}
        </label>
        <select
          id="language-switcher"
          className="language-select"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
        >
          {SUPPORTED_LANGUAGES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <header className="home-header">
        <p className="home-eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="home-lede">{copy.lede}</p>
      </header>

      <section className="game-grid" aria-label="Available games">
        {copy.games.map((game) => (
          <article className="game-card" key={game.id}>
            <header className="game-card__meta">
              <span className="game-card__badge">{game.badge}</span>
              <div>
                <h2>{game.title}</h2>
                <p>{game.subtitle}</p>
              </div>
              <span className="game-card__era">{game.era}</span>
            </header>
            <p className="game-card__description">{game.description}</p>
            <div className="game-card__actions">
              <button type="button" className="game-card__button" onClick={() => onSelectGame(game.id)}>
                {game.actionLabel}
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}