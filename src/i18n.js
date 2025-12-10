import React, { createContext, useContext, useMemo, useState } from "react";

const DEFAULT_LANGUAGE = "ja";

const TRANSLATIONS = {
  ja: {
    language: {
      label: "言語",
      english: "English",
      japanese: "日本語"
    },
    nav: {
      backToLobby: "← ロビーに戻る",
      backToLobbyCompact: "≪ ロビー"
    },
    home: {
      eyebrow: "エレクトリックシティ・ゲームセンター",
      title: "インサートコイン・ラウンジ",
      lede: "お気に入りの筐体を選んで、ネオンが輝くショーダウンや開発中のレトロアドベンチャーに飛び込みましょう。"
    },
    games: {
      fighter: {
        badge: "稼働中",
        title: "ハイパー・ブレイズ '91",
        subtitle: "キャビネット格闘",
        description:
          "富士を望む橋でCPUと対決。2人協力プレイ、チャージ攻撃、派手な演出を搭載。",
        era: "1991",
        actionLabel: "プレイ"
      },
      mario: {
        badge: "開発中",
        title: "レトロ配管工クエスト",
        subtitle: "2Dプラットフォーマー",
        description:
          "レンガと土管とクッパ軍団の世界を構築。新しい横スクロール冒険のプロトタイプ版。",
        era: "1985",
        actionLabel: "プレビュー"
      },
      monster: {
        badge: "新着",
        title: "ハンターズ・ドーン",
        subtitle: "モンスターハンター I",
        description:
          "月光の荒野で巨大な飛竜を追跡。動きを見切り、円を描いて回避し、溜め斬りで夜を生き延びよう。",
        era: "2004",
        actionLabel: "狩りに出る"
      },
      abyss: {
        badge: "最新作",
        title: "タイドブレイク・サバイバー",
        subtitle: "深淵の群れ",
        description:
          "青白い海底へ潜り、迫りくる深淵種を翻弄。遺物を強化しつつ、耐圧タイマーを生き延びろ。",
        era: "1987",
        actionLabel: "潜航"
      },
      fortnite: {
        badge: "完成版",
        title: "スカイフォール・ロワイヤル",
        subtitle: "バトルロイヤル",
        description:
          "縮むストームに滑空し、5種の武器で制圧。メドミストとシールドで粘り、勝利演出を披露しよう。",
        era: "2017",
        actionLabel: "ドロップ"
      },
      ps1: {
        badge: "試作版",
        title: "レトロ・ロワイヤル",
        subtitle: "PS1バトルTPS",
        description:
          "ローポリの島で武器と回復を集め、生き残りをかけてBOTと戦う肩越しTPS。安全地帯の縮小に注意！",
        era: "1998",
        actionLabel: "参戦"
      }
    },
    fighter: {
      marqueeTitle: "HYPER BLAZE '91",
      marqueeSubtitle: "NEO-ARCADE SHOWDOWN",
      signage: {
        galaxyPlaza: "ギャラクシー・プラザ",
        arcadeYear: "アーケード・1991年",
        left: "ゲームセンター",
        right: "東京 1991",
        sticker: "ハイパーファイト"
      },
      cabinetBadge: "コインを入れてください",
      startButton: "スタート",
      preStartHint: "コイン投入 = SPACE ・ プレイヤー2 CPU = 1",
      inGameHint: "P1: WASD + F/G ・ P2: 矢印 + K/L ・ コイン = SPACE"
    },
    mario: {
      stageLabel: "レトロ配管工アドベンチャー",
      hud: {
        coins: "コイン x{{count}}",
        world: "ワールド 1-1",
        time: "タイム {{time}}"
      },
      controls: {
        move: "移動: ← → または A/D",
        jump: "ジャンプ: スペース / Z"
      },
      banner: {
        tryAgain: "もう一度チャレンジ！"
      }
    },
    monster: {
      stageLabel: "月光のワイバーン討伐",
      hud: {
        time: "タイム {{time}}",
        monster: "ワイバーン {{percent}}%",
        health: "ハンター HP {{current}}/{{max}}"
      },
      controls: {
        move: "移動: WASD / 矢印",
        strike: "攻撃: スペース / J",
        aim: "停止で狙いを定める"
      },
      banner: {
        timeUp: "時間切れ",
        questFailed: "クエスト失敗",
        questComplete: "クエスト達成"
      }
    },
    abyss: {
      navBack: "← ロビーに戻る"
    },
    fortnite: {
      stageLabel: "バトルロイヤル島",
      navBack: "≪ ロビー",
      hud: {
        materials: {
          wood: "木材 {{count}}",
          brick: "レンガ {{count}}",
          metal: "金属 {{count}}"
        },
        heals: "回復 {{med}} | シールド {{shield}}",
        storm: "ストーム {{time}}",
        stormAwait: "ストーム準備中",
        alive: "残り {{count}}",
        elims: "撃破 {{count}}",
        skin: "{{name}}",
        hpLabel: "HP",
        shieldLabel: "シールド",
        emptySlot: "なし",
        slotKey: "{{index}}"
      },
      spectator: {
        watching: "{{name}}を観戦中",
        stats: "HP {{hp}} | シールド {{shield}}",
        alive: "残り {{count}}",
        eliminatedBy: "{{name}} による撃破",
        stormDamage: "ストームダメージ",
        retry: "リトライ"
      },
      controls: {
        drop: "降下: スペース",
        move: "移動: WASD / 矢印",
        aim: "エイム: マウス",
        fire: "射撃: マウス1",
        pickup: "自動取得: アイテムに接近",
        interact: "操作 (補給): E",
        heals: "回復: R (医療) / F (シールド)",
        skin: "スキン変更: X"
      },
      banner: {
        touchdown: "着地完了",
        findLoot: "戦利品を探せ",
        healUp: "回復を使おう",
        stormClosing: "ストーム迫る",
        victory: "ビクトリーロイヤル！"
      },
      actionFeed: {
        pickupWeapon: "{{weapon}}を入手",
        pickupAmmo: "弾薬を確保",
        supplyDrop: "補給物資を確保",
        medUsed: "HPを回復",
        shieldUsed: "シールドチャージ"
      }
    },
    ps1: {
      navBack: "≪ ロビー",
      hud: {
        survivors: "生存者",
        health: "体力",
        ammo: "弾数",
        zone: "安全地帯",
        victory: "勝利！",
        defeat: "敗北...",
        spectate: "続けて観戦",
        retry: "リトライ",
        outside: "安全地帯の外にいます"
      },
      notifications: {
        itemPicked: "{{item}}を拾った",
        healed: "回復 +{{value}}",
        damageTaken: "ダメージ -{{value}}",
        zoneShrinking: "安全地帯が縮小中",
        ammoLow: "弾薬が少ない"
      },
      controls: {
        move: "移動: WASD",
        dash: "ダッシュ: 左Shift",
        jump: "ジャンプ: スペース",
        aim: "エイム: マウス",
        fire: "射撃: 左クリック",
        heal: "回復: H"
      }
    }
  },
  en: {
    language: {
      label: "Language",
      english: "English",
      japanese: "Japanese"
    },
    nav: {
      backToLobby: "← LOBBY",
      backToLobbyCompact: "<< LOBBY"
    },
    home: {
      eyebrow: "Electric City Game Center",
      title: "Insert Coin Lounge",
      lede: "Browse the cabinets, pick your poison, and dive into neon showdowns or in-progress platforming adventures."
    },
    games: {
      fighter: {
        badge: "Now playing",
        title: "Hyper Blaze '91",
        subtitle: "Cabinet Fighter",
        description:
          "Face the neon CPU on a Fuji bridge showdown. Two-player controls, charged attacks, and splashy VFX included.",
        era: "1991",
        actionLabel: "PLAY"
      },
      mario: {
        badge: "In development",
        title: "Retro Plumber Quest",
        subtitle: "2D Platformer",
        description:
          "Build a scrolling world of bricks, pipes, and Koopas. A brand-new side-scrolling adventure prototyping in progress.",
        era: "1985",
        actionLabel: "PREVIEW"
      },
      monster: {
        badge: "New arrival",
        title: "Hunter's Dawn",
        subtitle: "Monster Hunter I",
        description:
          "Track a colossal wyvern through the Moonlit Wilds. Learn its tells, circle the arena, and land charged strikes to survive the night.",
        era: "2004",
        actionLabel: "HUNT"
      },
      abyss: {
        badge: "Fresh drop",
        title: "Tidebreak Survivor",
        subtitle: "Abyssal Horde",
        description:
          "Descend beneath bioluminescent waves where abyssal spawn close in. Kite the swarm, level relics, and outlast the pressure breach timer.",
        era: "1987",
        actionLabel: "DIVE"
      },
      fortnite: {
        badge: "Feature complete",
        title: "Skyfall Royale",
        subtitle: "Battle Royale",
        description:
          "Glide into a shrinking storm, scoop five weapon archetypes, out-heal with med mists and shield pots, and flex new skins mid-match.",
        era: "2017",
        actionLabel: "DROP"
      },
      ps1: {
        badge: "Prototype",
        title: "Retro Royale",
        subtitle: "PS1-style TPS",
        description:
          "Scavenge low-poly loot, outlast relentless bots, and survive the shrinking safe-zone in a shoulder camera shooter.",
        era: "1998",
        actionLabel: "DROP IN"
      }
    },
    fighter: {
      marqueeTitle: "HYPER BLAZE '91",
      marqueeSubtitle: "NEO-ARCADE SHOWDOWN",
      signage: {
        galaxyPlaza: "GALAXY PLAZA",
        arcadeYear: "ARCADE · 1991",
        left: "GAME CENTER",
        right: "TOKYO 1991",
        sticker: "HYPER FIGHT"
      },
      cabinetBadge: "INSERT COIN",
      startButton: "PRESS START",
      preStartHint: "INSERT COIN = SPACE · PLAYER 2 CPU = 1",
      inGameHint: "P1: WASD + F/G · P2: ARROWS + K/L · INSERT COIN = SPACE"
    },
    mario: {
      stageLabel: "Retro plumber adventure",
      hud: {
        coins: "COINS x{{count}}",
        world: "WORLD 1-1",
        time: "TIME {{time}}"
      },
      controls: {
        move: "MOVE: ← → or A/D",
        jump: "JUMP: SPACE / Z"
      },
      banner: {
        tryAgain: "TRY AGAIN"
      }
    },
    monster: {
      stageLabel: "Moonlit wyvern hunt",
      hud: {
        time: "TIME {{time}}",
        monster: "WYVERN {{percent}}%",
        health: "HUNTER HP {{current}}/{{max}}"
      },
      controls: {
        move: "MOVE: WASD / ARROWS",
        strike: "STRIKE: SPACE / J",
        aim: "HOLD POSITION TO AIM"
      },
      banner: {
        timeUp: "TIME UP",
        questFailed: "QUEST FAILED",
        questComplete: "QUEST COMPLETE"
      }
    },
    abyss: {
      navBack: "← LOBBY"
    },
    fortnite: {
      stageLabel: "Battle Royale Island",
      navBack: "<< LOBBY",
      hud: {
        materials: {
          wood: "WOOD {{count}}",
          brick: "BRICK {{count}}",
          metal: "METAL {{count}}"
        },
        heals: "MED {{med}} | SHIELD {{shield}}",
        storm: "STORM {{time}}",
        stormAwait: "STORM INBOUND",
        alive: "ALIVE {{count}}",
        elims: "ELIMS {{count}}",
        skin: "{{name}}",
        hpLabel: "HP",
        shieldLabel: "SHIELD",
        emptySlot: "EMPTY",
        slotKey: "{{index}}"
      },
      spectator: {
        watching: "SPECTATING {{name}}",
        stats: "HP {{hp}} | SHIELD {{shield}}",
        alive: "ALIVE {{count}}",
        eliminatedBy: "ELIMINATED BY {{name}}",
        stormDamage: "STORM DAMAGE",
        retry: "RETRY"
      },
      controls: {
        drop: "DROP: SPACE",
        move: "MOVE: WASD / ARROWS",
        aim: "AIM: MOUSE",
        fire: "FIRE: MOUSE 1",
        pickup: "AUTO PICKUP: WALK OVER LOOT",
        interact: "INTERACT (SUPPLY): E",
        heals: "HEALS: R (MED) / F (SHIELD)",
        skin: "SKIN SWAP: X"
      },
      banner: {
        touchdown: "TOUCHDOWN",
        findLoot: "FIND LOOT",
        healUp: "USE A HEAL",
        stormClosing: "STORM CLOSING",
        victory: "VICTORY ROYALE"
      },
      actionFeed: {
        pickupWeapon: "Picked up {{weapon}}",
        pickupAmmo: "Ammo acquired",
        supplyDrop: "Secured a supply drop",
        medUsed: "Med mist applied",
        shieldUsed: "Shield restored"
      }
    },
    ps1: {
      navBack: "<< LOBBY",
      hud: {
        survivors: "Survivors",
        health: "Health",
        ammo: "Ammo",
        zone: "Safe Zone",
        victory: "Victory!",
        defeat: "Defeat...",
        spectate: "Keep Watching",
        retry: "Retry",
        outside: "Outside the safe zone"
      },
      notifications: {
        itemPicked: "Picked up {{item}}",
        healed: "Healed +{{value}}",
        damageTaken: "Hit -{{value}}",
        zoneShrinking: "Safe zone shrinking",
        ammoLow: "Ammo low"
      },
      controls: {
        move: "Move: WASD",
        dash: "Dash: Left Shift",
        jump: "Jump: Space",
        aim: "Aim: Mouse",
        fire: "Fire: Left Click",
        heal: "Heal: H"
      }
    }
  }
};

const LanguageContext = createContext({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  t: (key) => key
});

function resolveTranslation(language, key) {
  const source = TRANSLATIONS[language] ?? TRANSLATIONS[DEFAULT_LANGUAGE];
  return key.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), source);
}

function formatWithReplacements(value, replacements) {
  if (typeof value !== "string") {
    return value;
  }
  if (!replacements) {
    return value;
  }
  return value.replace(/\{\{(.*?)\}\}/g, (match, token) => {
    const trimmed = token.trim();
    if (trimmed in replacements) {
      return String(replacements[trimmed]);
    }
    return match;
  });
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);

  const contextValue = useMemo(() => {
    const translate = (key, replacements) => {
      const value = resolveTranslation(language, key);
      if (value === undefined) {
        const fallback = resolveTranslation("en", key);
        return formatWithReplacements(fallback ?? key, replacements);
      }
      if (typeof value === "string") {
        return formatWithReplacements(value, replacements);
      }
      return value;
    };

    return {
      language,
      setLanguage,
      t: translate
    };
  }, [language]);

  return React.createElement(LanguageContext.Provider, { value: contextValue }, children);
}

export function useI18n() {
  return useContext(LanguageContext);
}

export const SUPPORTED_LANGUAGES = [
  { id: "ja", label: TRANSLATIONS.ja.language.japanese },
  { id: "en", label: TRANSLATIONS.en.language.english }
];
