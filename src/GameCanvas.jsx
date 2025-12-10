import React, { useEffect, useRef } from "react";

export default function GameCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    // --- CONFIG ---
    const W = canvas.width;
    const H = canvas.height;
    const GROUND = H - 80;
    const gravity = 0.9;

    // expected sprite images (idle frames are individual PNGs)
    const SPRITES = {
      p1: {
        sheet: '/p1_sprites.png',
        idleFrames: Array.from({ length: 6 }, (_, i) => `/p1_sprites${i + 1}.png`),
        attackFrames: Array.from({ length: 10 }, (_, i) => `/p1_Attacksprites${i + 1}.png`),
        runFrames: Array.from({ length: 6 }, (_, i) => `/p1_Runsprites${i + 1}.png`),
        jumpFrames: Array.from({ length: 12 }, (_, i) => `/p1_Jumpsprites${i + 1}.png`)
      },
      p2: {
        sheet: '/p2_sprites.png',
        idleFrames: Array.from({ length: 6 }, (_, i) => `/p2_sprites${i + 1}.png`),
        attackFrames: Array.from({ length: 10 }, (_, i) => `/p2_Attacksprites${i + 1}.png`)
      }
    };

    function makeImage(src){
      const img = new Image();
      img.src = src;
      img.onerror = () => { img._failed = true; };
      return img;
    }

    const spriteAssets = {};
    for (const key of Object.keys(SPRITES)) {
      const cfg = SPRITES[key];
      const idle = (cfg.idleFrames || []).map(makeImage);
      const attack = (cfg.attackFrames || []).map(makeImage);
      const run = (cfg.runFrames || []).map(makeImage);
      const jump = (cfg.jumpFrames || []).map(makeImage);
      const sheet = cfg.sheet ? makeImage(cfg.sheet) : null;
      spriteAssets[key] = { sheet, idle, attack, run, jump };
    }

    function getCustomFrames(fighter, anim){
      const key = fighter && fighter.assetKey ? fighter.assetKey : null;
      const assets = key ? spriteAssets[key] : undefined;
      if (!assets) return null;
      if (anim === 'idle') return assets.idle;
      if (anim === 'run') return assets.run;
      if (anim === 'jump') return assets.jump;
      if (anim === 'attack1' || anim === 'attack2') return assets.attack;
      return null;
    }

    const cloudLayers = Array.from({ length: 7 }, (_, i) => ({
      x: ((i * 180 + 90) % (W + 200)) - 120,
      y: 48 + (i % 3) * 32,
      w: 160 + ((i * 41) % 90),
      h: 46 + (i % 2) * 18
    }));

    const petalDrift = Array.from({ length: 28 }, (_, i) => ({
      baseX: ((i * 130) % (W + 240)) - 120,
      baseY: 90 + ((i * 27) % 160),
      size: 6 + (i % 5),
      sway: 0.8 + (i % 4) * 0.35
    }));

    const lanternOffsets = [-260, -150, -40, 70, 180, 290];

    const distantRidges = Array.from({ length: 5 }, (_, i) => ({
      peakX: W * (0.1 + i * 0.18) + (i % 2 === 0 ? 30 : -20),
      baseY: GROUND - 140 - i * 18,
      height: 120 + i * 18,
      width: 360 + i * 30
    }));

    const sakuraClusters = [
      { x: W * 0.12, y: GROUND - 120, radius: 110 },
      { x: W * 0.82, y: GROUND - 126, radius: 130 }
    ];

    const koiTrails = Array.from({ length: 6 }, (_, i) => ({
      offset: i * 180,
      amplitude: 14 + (i % 3) * 6,
      speed: 0.03 + i * 0.004,
      size: 10 + (i % 2) * 4
    }));

    const lilyPads = Array.from({ length: 10 }, (_, i) => ({
      baseX: 80 + (i * 130) % (W - 160),
      baseY: GROUND - 90 - (i % 3) * 18,
      scale: 0.8 + (i % 4) * 0.12
    }));

    function drawBackdrop(timestamp){
      const lakeTop = GROUND - 74;
      const bridgeTop = GROUND - 26;

      const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0.0, '#fde9b8');
      sky.addColorStop(0.35, '#ffd3a1');
      sky.addColorStop(0.72, '#9fd5ff');
      sky.addColorStop(1, '#6b9edb');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND);

      const sunX = W * 0.72;
      const sunY = GROUND - 220;
      const sun = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 220);
      sun.addColorStop(0, 'rgba(255, 248, 205, 0.9)');
      sun.addColorStop(0.45, 'rgba(255, 194, 120, 0.55)');
      sun.addColorStop(1, 'rgba(255, 174, 88, 0)');
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 220, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      distantRidges.forEach((ridge, i) => {
        const left = ridge.peakX - ridge.width / 2;
        const right = ridge.peakX + ridge.width / 2;
        const ridgeGradient = ctx.createLinearGradient(0, ridge.baseY - ridge.height, 0, ridge.baseY + 20);
        ridgeGradient.addColorStop(0, `rgba(62, 92, 128, ${0.4 + i * 0.1})`);
        ridgeGradient.addColorStop(1, `rgba(22, 44, 62, ${0.55 + i * 0.08})`);
        ctx.fillStyle = ridgeGradient;
        ctx.beginPath();
        ctx.moveTo(left, ridge.baseY);
        ctx.lineTo(ridge.peakX, ridge.baseY - ridge.height);
        ctx.lineTo(right, ridge.baseY);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();

      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      cloudLayers.forEach((cloud, i) => {
        const drift = Math.sin(timestamp * 0.0002 + i) * 28;
        const bounce = Math.sin(timestamp * 0.00015 + i * 0.4) * 6;
        const baseX = cloud.x + drift;
        const baseY = cloud.y + bounce;
        const segments = 5;
        for (let s = 0; s < segments; s++) {
          const px = baseX + s * (cloud.w / segments) * 0.6;
          const py = baseY + Math.sin((s / segments) * Math.PI) * 8;
          const radiusX = cloud.w * 0.18 + (segments - s) * 4;
          const radiusY = cloud.h * 0.32;
          ctx.beginPath();
          ctx.ellipse(px, py, radiusX, radiusY, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();

      const mountainPeakX = W * 0.38;
      const mountainPeakY = GROUND - 212;
      const mountainBaseY = lakeTop + 12;
      const mountainHalfWidth = 220;

      const mountainGradient = ctx.createLinearGradient(mountainPeakX, mountainPeakY, mountainPeakX, mountainBaseY);
      mountainGradient.addColorStop(0, '#f4f6fb');
      mountainGradient.addColorStop(0.15, '#e6f0ff');
      mountainGradient.addColorStop(0.5, '#8aa9d8');
      mountainGradient.addColorStop(1, '#4c5d8d');

      ctx.beginPath();
      ctx.moveTo(mountainPeakX - mountainHalfWidth, mountainBaseY);
      ctx.lineTo(mountainPeakX, mountainPeakY);
      ctx.lineTo(mountainPeakX + mountainHalfWidth, mountainBaseY);
      ctx.closePath();
      ctx.fillStyle = mountainGradient;
      ctx.fill();

      ctx.fillStyle = '#fefdfd';
      ctx.beginPath();
      ctx.moveTo(mountainPeakX - 90, mountainPeakY + 34);
      ctx.lineTo(mountainPeakX, mountainPeakY);
      ctx.lineTo(mountainPeakX + 100, mountainPeakY + 40);
      ctx.lineTo(mountainPeakX + 40, mountainPeakY + 64);
      ctx.lineTo(mountainPeakX - 36, mountainPeakY + 58);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(0, lakeTop * 2);
      ctx.scale(1, -1);
      ctx.globalAlpha = 0.3;
      const reflectionGradient = ctx.createLinearGradient(mountainPeakX, mountainPeakY, mountainPeakX, mountainBaseY);
      reflectionGradient.addColorStop(0, '#d8e1f5');
      reflectionGradient.addColorStop(0.5, '#7a8fb7');
      reflectionGradient.addColorStop(1, '#2d3752');
      ctx.beginPath();
      ctx.moveTo(mountainPeakX - mountainHalfWidth, mountainBaseY);
      ctx.lineTo(mountainPeakX, mountainPeakY);
      ctx.lineTo(mountainPeakX + mountainHalfWidth, mountainBaseY);
      ctx.closePath();
      ctx.fillStyle = reflectionGradient;
      ctx.fill();
      ctx.restore();

      const treeLineTop = mountainBaseY - 6;
      const treeLineHeight = 48;
      const treeGradient = ctx.createLinearGradient(0, treeLineTop, 0, treeLineTop + treeLineHeight);
      treeGradient.addColorStop(0, '#234836');
      treeGradient.addColorStop(0.5, '#2f5f43');
      treeGradient.addColorStop(1, '#173326');
      ctx.fillStyle = treeGradient;
      ctx.fillRect(-40, treeLineTop, W + 80, treeLineHeight);

      sakuraClusters.forEach((cluster, idx) => {
        const bloomGradient = ctx.createRadialGradient(cluster.x, cluster.y, 0, cluster.x, cluster.y, cluster.radius + 60);
        bloomGradient.addColorStop(0, 'rgba(255, 210, 236, 0.9)');
        bloomGradient.addColorStop(0.6, 'rgba(246, 160, 206, 0.75)');
        bloomGradient.addColorStop(1, 'rgba(158, 86, 122, 0.0)');
        ctx.fillStyle = bloomGradient;
        ctx.beginPath();
        ctx.ellipse(cluster.x, cluster.y, cluster.radius * 1.2, cluster.radius, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = idx === 0 ? '#51312a' : '#45271f';
        ctx.fillRect(cluster.x - 12, cluster.y - cluster.radius - 40, 18, cluster.radius + 80);
      });

      ctx.save();
      ctx.fillStyle = 'rgba(18, 42, 30, 0.9)';
      for (let tx = -60; tx < W + 60; tx += 42) {
        ctx.beginPath();
        ctx.ellipse(tx, treeLineTop + 26, 28, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const lakeGradient = ctx.createLinearGradient(0, lakeTop, 0, GROUND + 120);
      lakeGradient.addColorStop(0, 'rgba(134, 196, 255, 0.92)');
      lakeGradient.addColorStop(0.45, 'rgba(92, 150, 210, 0.92)');
      lakeGradient.addColorStop(1, 'rgba(24, 42, 68, 0.94)');
      ctx.fillStyle = lakeGradient;
      ctx.fillRect(-40, lakeTop, W + 80, H - lakeTop);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.2;
      for (let y = lakeTop + 12; y < bridgeTop - 6; y += 12) {
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.quadraticCurveTo(W / 2, y + 6, W - 40, y);
        ctx.stroke();
      }
      ctx.restore();

      lilyPads.forEach((pad) => {
        const sway = Math.sin(timestamp * 0.002 + pad.baseX * 0.01) * 6;
        const x = pad.baseX + sway;
        const y = pad.baseY + Math.sin(timestamp * 0.0015 + pad.baseY * 0.02) * 4;
        ctx.fillStyle = '#2f7b55';
        ctx.beginPath();
        ctx.ellipse(x, y, 34 * pad.scale, 22 * pad.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#255a3d';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 34 * pad.scale, y);
        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.stroke();
      });

      ctx.save();
      ctx.globalAlpha = 0.18;
      koiTrails.forEach((trail, i) => {
        const t = (timestamp * trail.speed + trail.offset) % (W + 160);
        const x = t - 80;
        const y = lakeTop + 40 + Math.sin(timestamp * 0.001 + i) * trail.amplitude;
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.6;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 26, y + trail.amplitude * 0.4, x + 52, y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 194, 102, 0.35)';
        ctx.beginPath();
        ctx.ellipse(x + 18, y - 4, trail.size, trail.size * 0.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      const bridgeGradient = ctx.createLinearGradient(0, bridgeTop, 0, bridgeTop + 72);
      bridgeGradient.addColorStop(0, '#c68a4c');
      bridgeGradient.addColorStop(0.45, '#9c5d2b');
      bridgeGradient.addColorStop(1, '#703c1f');
      ctx.fillStyle = bridgeGradient;
      ctx.fillRect(-60, bridgeTop, W + 120, 72);

      ctx.save();
      ctx.strokeStyle = 'rgba(66, 32, 16, 0.75)';
      ctx.lineWidth = 3;
      for (let plank = -60; plank < W + 60; plank += 34) {
        ctx.beginPath();
        ctx.moveTo(plank, bridgeTop);
        ctx.lineTo(plank + 12, bridgeTop + 72);
        ctx.stroke();
      }
      ctx.restore();

      const backRailTop = bridgeTop - 58;
      const backRailMid = backRailTop + 18;
      const backRailBeam = backRailMid + 10;
      const railGradient = ctx.createLinearGradient(0, backRailTop, 0, backRailBeam + 4);
      railGradient.addColorStop(0, '#6d2d12');
      railGradient.addColorStop(1, '#361408');
      ctx.fillStyle = railGradient;
      ctx.fillRect(-40, backRailTop, W + 80, 12);
      ctx.fillRect(-40, backRailMid, W + 80, 10);

      ctx.save();
      const gateX = W * 0.18;
      const gateTop = backRailTop - 72;
      ctx.fillStyle = '#7b2113';
      ctx.fillRect(gateX - 60, gateTop, 120, 16);
      ctx.fillRect(gateX - 46, gateTop + 20, 92, 12);
      const gateLegHeight = backRailMid - (gateTop + 34);
      ctx.fillRect(gateX - 12, gateTop + 34, 24, gateLegHeight);
      ctx.fillRect(gateX + 54, gateTop + 34, 18, gateLegHeight);
      ctx.fillRect(gateX - 72, gateTop + 34, 18, gateLegHeight);
      ctx.restore();

      lanternOffsets.forEach((offset, idx) => {
        const centerX = W / 2 + offset;
        const postGradient = ctx.createLinearGradient(centerX, backRailTop - 30, centerX, bridgeTop + 74);
        postGradient.addColorStop(0, '#431c0b');
        postGradient.addColorStop(1, '#2d1407');
        ctx.fillStyle = postGradient;
        ctx.fillRect(centerX - 5, backRailMid, 10, bridgeTop + 70 - backRailMid);

        const lanternY = backRailTop - 16;
        const lanternGlow = ctx.createRadialGradient(centerX, lanternY, 4, centerX, lanternY, 28);
        lanternGlow.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
        lanternGlow.addColorStop(0.4, idx % 2 === 0 ? 'rgba(255, 180, 128, 0.75)' : 'rgba(255, 216, 160, 0.75)');
        lanternGlow.addColorStop(1, 'rgba(255, 144, 86, 0)');
        ctx.fillStyle = lanternGlow;
        ctx.beginPath();
        ctx.arc(centerX, lanternY, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = idx % 2 === 0 ? '#f9b36b' : '#f9d28a';
        ctx.beginPath();
        ctx.ellipse(centerX, lanternY, 14, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4b1f0c';
        ctx.fillRect(centerX - 16, lanternY - 2, 32, 4);
        ctx.fillRect(centerX - 16, lanternY + 18, 32, 4);

        const reflectionY = bridgeTop + 12;
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(255, 180, 128, 0.4)' : 'rgba(255, 216, 160, 0.4)';
        ctx.beginPath();
        ctx.ellipse(centerX, reflectionY + 34, 30, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.save();
      ctx.strokeStyle = 'rgba(40, 18, 10, 0.65)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-50, bridgeTop + 12);
      ctx.quadraticCurveTo(W * 0.25, bridgeTop - 34, W / 2, bridgeTop - 16);
      ctx.quadraticCurveTo(W * 0.75, bridgeTop + 8, W + 50, bridgeTop - 8);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      const fasciaGradient = ctx.createLinearGradient(0, bridgeTop + 8, 0, bridgeTop + 72);
      fasciaGradient.addColorStop(0, 'rgba(108, 58, 24, 0.68)');
      fasciaGradient.addColorStop(0.55, 'rgba(78, 42, 18, 0.88)');
      fasciaGradient.addColorStop(1, 'rgba(36, 20, 10, 0.95)');
      ctx.fillStyle = fasciaGradient;
      ctx.beginPath();
      ctx.moveTo(-60, bridgeTop + 18);
      ctx.quadraticCurveTo(W * 0.24, bridgeTop - 20, W / 2, bridgeTop - 6);
      ctx.quadraticCurveTo(W * 0.76, bridgeTop + 20, W + 60, bridgeTop + 4);
      ctx.lineTo(W + 60, bridgeTop + 72);
      ctx.lineTo(-60, bridgeTop + 72);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = 'rgba(255, 186, 212, 0.78)';
      const loopWidth = W + 320;
      petalDrift.forEach((petal, i) => {
        const px = ((petal.baseX + timestamp * 0.05 * petal.sway) % loopWidth + loopWidth) % loopWidth - 80;
        const py = 90 + ((petal.baseY + timestamp * 0.04 * petal.sway) % (lakeTop - 40));
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.sin(timestamp * 0.002 + i) * 0.8);
        ctx.beginPath();
        ctx.ellipse(0, 0, petal.size * 0.6, petal.size * 0.3, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    }

    function drawHUD(player1, player2, timeLeft){
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = 'rgba(10, 5, 24, 0.78)';
      ctx.fillRect(24, 18, 282, 54);
      ctx.fillRect(W - 306, 18, 282, 54);
      ctx.fillRect(W / 2 - 84, 18, 168, 54);

      ctx.strokeStyle = 'rgba(255, 199, 102, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 18, 282, 54);
      ctx.strokeRect(W - 306, 18, 282, 54);
      ctx.strokeRect(W / 2 - 84, 18, 168, 54);

      ctx.font = '12px "Press Start 2P"';
      ctx.fillStyle = '#8be0ff';
      ctx.textAlign = 'left';
      ctx.fillText('PLAYER ONE', 38, 36);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ff8eee';
      ctx.fillText('PLAYER TWO', W - 38, 36);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd36b';
      ctx.fillText('TIME', W / 2, 34);

      ctx.fillStyle = 'rgba(36, 14, 58, 0.65)';
      ctx.fillRect(80, 44, 186, 14);
      ctx.fillRect(W - 80 - 186, 44, 186, 14);

      const p1Ratio = Math.max(0, Math.min(1, player1.hp / 100));
      const p2Ratio = Math.max(0, Math.min(1, player2.hp / 100));
      const hpGradient1 = ctx.createLinearGradient(80, 44, 80 + 186, 44);
      hpGradient1.addColorStop(0, '#ffe8a1');
      hpGradient1.addColorStop(0.6, '#ff7f4d');
      hpGradient1.addColorStop(1, '#f0345e');
      ctx.fillStyle = hpGradient1;
      ctx.fillRect(80, 44, 186 * p1Ratio, 14);

      const hpGradient2 = ctx.createLinearGradient(W - 80 - 186, 44, W - 80, 44);
      hpGradient2.addColorStop(0, '#f0345e');
      hpGradient2.addColorStop(0.4, '#ff7f4d');
      hpGradient2.addColorStop(1, '#ffe8a1');
      ctx.fillStyle = hpGradient2;
      ctx.fillRect(W - 80 - 186 + (1 - p2Ratio) * 186, 44, 186 * p2Ratio, 14);

      ctx.font = '22px "Press Start 2P"';
      ctx.fillStyle = '#ffec8d';
      const displayTime = Math.max(0, Math.ceil(timeLeft));
      ctx.fillText(displayTime.toString().padStart(2, '0'), W / 2, 62);
      ctx.restore();
    }

    function drawEndScreen(result, sub){
      ctx.save();
      ctx.fillStyle = 'rgba(4, 0, 14, 0.82)';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255, 199, 102, 0.5)';
      ctx.lineWidth = 3;
      ctx.strokeRect(120, H / 2 - 130, W - 240, 260);

      ctx.textAlign = 'center';
      ctx.shadowColor = '#ffe97d';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#ffe97d';
      ctx.font = '28px "Press Start 2P"';
      ctx.fillText(result, W / 2, H / 2 - 36);

      ctx.shadowColor = '#8be0ff';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#8be0ff';
      ctx.font = '14px "Press Start 2P"';
      ctx.fillText(sub, W / 2, H / 2 + 6);

      ctx.shadowColor = '#ff8e8e';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#ff8e8e';
      ctx.font = '12px "Press Start 2P"';
      ctx.fillText('PRESS SPACE TO CONTINUE', W / 2, H / 2 + 84);
      ctx.restore();
    }

    function drawCRTEffect(){
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#000';
      for (let y = 0; y < H; y += 3) {
        ctx.fillRect(0, y, W, 1);
      }
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#fff';
      for (let x = 0; x < W; x += 4) {
        ctx.fillRect(x, 0, 1, H);
      }
      ctx.restore();
    }

    const SPRITE_PROFILE = {
      frameW: 128, frameH: 128,
      animations: {
        idle: {start:0, frames:6, speed:8},
        run: {start:4, frames:6, speed:6},
        jump: {start:10, frames:2, speed:10},
        attack1: {start:12, frames:4, speed:6},
        attack2: {start:16, frames:5, speed:6},
        special: {start:21, frames:8, speed:6},
        hit: {start:29, frames:2, speed:10}
      }
    };

    // input buffer for commands
    class InputBuffer {
      constructor(){ this.buf = []; }
      push(dir){ const t = performance.now(); this.buf.push({dir,t}); const cutoff = t - 900; this.buf = this.buf.filter(x=> x.t >= cutoff); }
      matchSequence(seq){ let idx = this.buf.length - 1; for (let s=seq.length-1; s>=0; s--){ const set = seq[s]; let found=false; while (idx>=0){ const entry=this.buf[idx]; if (set.includes(dirName(entry.dir))){ found=true; idx--; break; } idx--; } if(!found) return false; } return true; }
    }
    function dirName(d){ if (d===-1) return 'left'; if (d===1) return 'right'; if (d===2) return 'up'; if (d===3) return 'down'; return 'neutral'; }

    let last = performance.now(); let running = true; let roundTime = 99;
    let animationId = null;

    // keyboard state
    const keys = {};
    function onKeyDown(e){
      if (!running && e.code === 'Space') {
        e.preventDefault();
        resetMatch();
        return;
      }
      keys[e.code] = true;
      if (e.code === 'Digit1') { toggleCPU(); }
    }
    function onKeyUp(e){ keys[e.code] = false; }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // sound placeholders (if you add files to public folder they will play)
    const snd = {
      attack: new Audio('/attack.mp3'),
      hit: new Audio('/hit.mp3'),
      special: new Audio('/special.mp3'),
      ko: new Audio('/ko.mp3')
    };
    function playSound(audio){
      if (!audio) return;
      try {
        audio.currentTime = 0;
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(()=>{});
      } catch {}
    }

    // hitstop
    let hitstop = 0;

    // Fighter class
    class Fighter {
      constructor(x,color,controls,isCPU=false, assetKey='p1'){
        this.x=x; this.y=GROUND; this.vx=0; this.vy=0; this.w=56; this.h=96; this.color=color;
        this.facing = x < W/2 ? 1 : -1;
        this.onGround = true; this.hp=100; this.state='idle';
        this.attackBox=null; this.recovery=0; this.hitStun=0; this.guard=false;
        this.controls = controls; this.combo=0; this.airborne=false;
        this.spriteTimer=0; this.spriteFrame=0; this.anim='idle';
        this.isCPU = isCPU; this.inputBuffer = new InputBuffer();
        this.assetKey = assetKey;
        this._attackKeyDown=false; this._heavyKeyDown=false;
        this.aiThink = 0;
      }

      get centerX(){ return this.x + this.w/2; }

      update(dt, opponent){
        if (!this.onGround) { this.vy += gravity; this.y += this.vy; if (this.y >= GROUND){ this.y = GROUND; this.vy = 0; this.onGround = true; this.airborne = false; if (this.state==='jump') this.state='idle'; } }
        this.x += this.vx;
        if (this.x < 10) this.x = 10; if (this.x + this.w > W-10) this.x = W-10 - this.w;
        if (this.recovery > 0) this.recovery -= dt; if (this.hitStun>0){ this.hitStun -= dt; if (this.hitStun<=0 && this.state==='hit') this.state='idle'; }
        if (this.attackBox && this.attackBox.duration>0){ this.attackBox.duration -= dt; if (this.attackBox.duration<=0) this.attackBox=null; }
        if (this.isCPU) this.runAI(opponent);

        // sprite anim
        const p = SPRITE_PROFILE.animations[this.anim] || SPRITE_PROFILE.animations.idle;
        this.spriteTimer += dt;
        const speed = p.speed;
        if (this.spriteTimer >= (60 / speed)){
          const customFrames = getCustomFrames(this, this.anim);
          const frameCount = customFrames && customFrames.length > 0 ? customFrames.length : p.frames;
          if (frameCount > 0) {
            this.spriteFrame = (this.spriteFrame + 1) % frameCount;
          } else {
            this.spriteFrame = 0;
          }
          this.spriteTimer = 0;
        }

        // friction
        this.vx *= 0.85; if (Math.abs(this.vx) < 0.02) this.vx = 0;
      }

      draw(ctx){
        // shadow
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(this.x+this.w/2, this.y+8, this.w*0.8, 10, 0,0,Math.PI*2); ctx.fill();
        const imgKey = this.assetKey;
        const assets = spriteAssets[imgKey] || { idle: [], attack: [], run: [], jump: [], sheet: null };
        const destX = this.x - (SPRITE_PROFILE.frameW - this.w) / 2;
        const destY = this.y - this.h;
        const destW = SPRITE_PROFILE.frameW;
        const destH = SPRITE_PROFILE.frameH;

        let drawn = false;

        const customFrames = getCustomFrames(this, this.anim);
        if (customFrames && customFrames.length > 0) {
          const frame = customFrames[this.spriteFrame % customFrames.length];
          if (frame && frame.complete && frame.naturalWidth) {
            ctx.save();
            if (this.facing === -1) {
              ctx.translate(this.x + this.w / 2, 0);
              ctx.scale(-1, 1);
              ctx.translate(-(this.x + this.w / 2), 0);
            }
            ctx.drawImage(frame, destX, destY, destW, destH);
            ctx.restore();
            drawn = true;
          }
        }

        if (!drawn && assets.sheet && assets.sheet.complete && assets.sheet.naturalWidth){
          const anim = SPRITE_PROFILE.animations[this.anim] || SPRITE_PROFILE.animations.idle;
          const frameIndex = anim.frames > 0 ? this.spriteFrame % anim.frames : 0;
          const sx = (anim.start + frameIndex) * SPRITE_PROFILE.frameW;
          const sy = 0;
          ctx.save();
          if (this.facing === -1) {
            ctx.translate(this.x + this.w / 2, 0);
            ctx.scale(-1, 1);
            ctx.translate(-(this.x + this.w / 2), 0);
          }
          ctx.drawImage(assets.sheet, sx, sy, SPRITE_PROFILE.frameW, SPRITE_PROFILE.frameH, destX, destY, destW, destH);
          ctx.restore();
          drawn = true;
        }

        if (!drawn) {
          ctx.save();
          if (this.facing === -1) {
            ctx.translate(this.x + this.w/2, 0);
            ctx.scale(-1,1);
            ctx.translate(-(this.x + this.w/2), 0);
          }
          ctx.fillStyle = this.color;
          ctx.fillRect(this.x, this.y - this.h, this.w, this.h);
          ctx.restore();
        }

        if (this.attackBox && this.attackBox.duration > 0) {
          // Render a translucent strike flare in place of the debug hitbox.
          const box = this.attackBox;
          const rawProgress = box.maxDuration ? box.duration / box.maxDuration : 0;
          const progress = Math.max(0, Math.min(1, rawProgress));
          const cx = box.x + box.w / 2;
          const cy = box.y + box.h / 2;
          const rotation = this.facing === 1 ? -0.28 : 0.28;
          const glowX = box.w * (box.type === 'special' ? 1.4 : box.type === 'heavy' ? 1.15 : 0.95);
          const glowY = box.h * (box.type === 'special' ? 2.6 : box.type === 'heavy' ? 1.9 : 1.5);
          const innerAlpha = Math.min(1, (box.type === 'special' ? 0.85 : box.type === 'heavy' ? 0.7 : 0.55) * progress);
          const midAlpha = innerAlpha * 0.6;
          const outerAlpha = innerAlpha * 0.18;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowX * 1.2);
          glow.addColorStop(0, `rgba(255, 250, 230, ${innerAlpha})`);
          glow.addColorStop(0.45, `rgba(255, 188, 130, ${midAlpha})`);
          glow.addColorStop(1, `rgba(255, 90, 60, ${outerAlpha})`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.ellipse(cx, cy, glowX, glowY, rotation, 0, Math.PI * 2);
          ctx.fill();

          const slashAlpha = Math.min(1, 0.35 + progress * 0.6 + (box.type === 'special' ? 0.2 : 0));
          ctx.strokeStyle = `rgba(255, 255, 255, ${slashAlpha})`;
          ctx.lineWidth = box.type === 'special' ? 4.5 : box.type === 'heavy' ? 3.5 : 2.5;
          const slashLen = box.w * (box.type === 'special' ? 1.8 : box.type === 'heavy' ? 1.35 : 1.1);
          const angle = this.facing === 1 ? -0.22 : 0.22;
          ctx.beginPath();
          ctx.moveTo(cx - Math.cos(angle) * slashLen / 2, cy - Math.sin(angle) * slashLen / 2);
          ctx.lineTo(cx + Math.cos(angle) * slashLen / 2, cy + Math.sin(angle) * slashLen / 2);
          ctx.stroke();

          if (box.type !== 'light') {
            const ringAlpha = Math.min(1, progress * (box.type === 'special' ? 0.5 : 0.35));
            ctx.strokeStyle = `rgba(255, 220, 170, ${ringAlpha})`;
            ctx.lineWidth = box.type === 'special' ? 3 : 2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, glowX * 0.9, glowY * 0.6, rotation, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      startAttack(type='light'){
        if (this.recovery > 0 || this.hitStun > 0) return;
        if (type==='light'){
          this.anim='attack1';
          this.spriteFrame=0;
          this.attackBox={
            x:this.centerX + this.facing*(this.w/2+6),
            y:this.y - this.h/2 +36,
            w:48,
            h:20,
            damage:6,
            duration:10,
            maxDuration:10,
            owner:this,
            type:'light'
          };
          this.recovery=16;
          playSound(snd.attack);
        }
        else if (type==='heavy'){
          this.anim='attack2';
          this.spriteFrame=0;
          this.attackBox={
            x:this.centerX + this.facing*(this.w/2+12),
            y:this.y - this.h/2 +42,
            w:64,
            h:24,
            damage:12,
            duration:14,
            maxDuration:14,
            owner:this,
            type:'heavy'
          };
          this.recovery=28;
          playSound(snd.attack);
        }
        else if (type==='special'){
          this.anim='special';
          this.spriteFrame=0;
          this.attackBox={
            x:this.centerX + this.facing*(this.w/2+16),
            y:this.y - this.h/2 +32,
            w:90,
            h:30,
            damage:20,
            duration:30,
            maxDuration:30,
            owner:this,
            type:'special'
          };
          this.recovery=48;
          playSound(snd.special);
        }
      }

      takeHit(damage, knockback=6, stun=18){
        playSound(snd.hit);
        hitstop = 6;
        if (this.guard){ damage = Math.max(1, Math.floor(damage*0.35)); this.hp -= damage; this.x += knockback * this.facing; this.state='hit'; this.hitStun = Math.floor(stun/2); this.recovery = 6; } else { this.hp -= damage; this.state='hit'; this.hitStun = stun; this.vx = -this.facing * knockback; this.vy = -6; this.onGround = false; this.airborne = true; this.recovery = 12; } this.combo = 0; }

      registerInput(keyDir){ this.inputBuffer.push(keyDir); }

      runAI(opponent){
        const dx = opponent.centerX - this.centerX; const dir = Math.sign(dx) === 1 ? 1 : -1; if (Math.random() < 0.2) this.inputBuffer.push(dir === 1 ? 1 : -1);
        this.aiThink -= 1; if (this.aiThink <= 0){ this.aiThink = 18 + Math.floor(Math.random()*40); const dist = Math.abs(dx); if (dist > 220){ this.vx = 3 * Math.sign(dx); } else if (dist > 80){ if (Math.random() < 0.5) this.vx = 2 * Math.sign(dx); else this.vx = 0; if (Math.random()<0.08 && this.onGround){ this.vy=-12; this.onGround=false; this.airborne=true; } if (Math.random() < 0.35) this.startAttack('light'); } else { if (Math.random() < 0.18) this.startAttack('special'); else if (Math.random() < 0.55) this.startAttack('light'); else if (Math.random() < 0.35) this.startAttack('heavy'); if (Math.random() < 0.2) this.vx = 5 * Math.sign(dx); } }
        if (this.vx > 0) this.facing = 1; else if (this.vx < 0) this.facing = -1;
      }
    }

    // create players
    const p1 = new Fighter(140, '#ff5b5b', {left:'KeyA', right:'KeyD', jump:'KeyW', guard:'KeyS', attack:'KeyF', heavy:'KeyG'}, false, 'p1');
    let p2 = new Fighter(W-200, '#5b9bff', {left:'ArrowLeft', right:'ArrowRight', jump:'ArrowUp', guard:'ArrowDown', attack:'KeyK', heavy:'KeyL'}, true, 'p2');

    function resetFighter(f, x, isCPU){
      f.x = x;
      f.y = GROUND;
      f.vx = 0;
      f.vy = 0;
      f.w = 56;
      f.h = 96;
      f.onGround = true;
      f.airborne = false;
      f.hp = 100;
      f.state = 'idle';
      f.attackBox = null;
      f.recovery = 0;
      f.hitStun = 0;
      f.guard = false;
      f.combo = 0;
      f.spriteTimer = 0;
      f.spriteFrame = 0;
      f.anim = 'idle';
      f.facing = x < W/2 ? 1 : -1;
      f._attackKeyDown = false;
      f._heavyKeyDown = false;
      f.isCPU = isCPU;
    }

    function resetMatch(){
      resetFighter(p1, 140, false);
      resetFighter(p2, W-200, p2.isCPU);
      roundTime = 99;
      running = true;
      hitstop = 0;
      last = performance.now();
      for (const code in keys) keys[code] = false;
    }

    function loop(now){
      const dtMs = now - last; last = now;
      const dt = dtMs / (1000/60);
      update(dt);
      draw(now);
      animationId = requestAnimationFrame(loop);
    }
    animationId = requestAnimationFrame(loop);

    function update(dt){
      // === STOP ALL GAME LOGIC WHEN MATCH IS OVER ===
      if (!running) {
        p1.vx = 0;
        p1.vy = 0;
        p2.vx = 0;
        p2.vy = 0;

        p1.attackBox = null;
        p2.attackBox = null;

        return;
      }
      if (hitstop > 0){ hitstop--; return; }
      roundTime -= dt/60; if (roundTime <= 0){ running = false; }
      handlePlayerInput(p1, dt);
      if (!p2.isCPU) handlePlayerInput(p2, dt);
      detectCommands(p1, p2);
      if (!p2.isCPU) detectCommands(p2, p1);
      p1.update(dt, p2); p2.update(dt, p1);
      handleAttacks(p1,p2); handleAttacks(p2,p1);
      p1.hp = Math.max(0, p1.hp); p2.hp = Math.max(0, p2.hp);
      if (p1.hp <= 0 || p2.hp <= 0) running = false;
    }

    function handlePlayerInput(f, dt){
      const ctl = f.controls; let move = 0;
      if (keys[ctl.left]) { move -= 1; f.registerInput(-1); }
      if (keys[ctl.right]) { move += 1; f.registerInput(1); }
      if (!keys[ctl.left] && !keys[ctl.right]) f.registerInput(0);
      if (f.hitStun > 0 || f.recovery > 0) move = 0;
      if (move !== 0) {
        f.facing = move > 0 ? 1 : -1;
      }
      f.vx = move * 5;
      if (move !== 0 && f.onGround) f.anim = 'run'; else if (f.onGround && f.state !== 'attack') f.anim = 'idle';
      f.guard = !!keys[ctl.guard] && f.onGround && f.recovery <= 0;
      if (keys[ctl.jump] && f.onGround && f.recovery <= 0) { f.vy = -14; f.onGround=false; f.anim='jump'; }
      if (keys[ctl.attack]) { if (!f._attackKeyDown) { f.startAttack('light'); f._attackKeyDown = true; } } else f._attackKeyDown = false;
      if (keys[ctl.heavy]) { if (!f._heavyKeyDown) { f.startAttack('heavy'); f._heavyKeyDown = true; } } else f._heavyKeyDown = false;
    }

    function detectCommands(f, opp){
      const buffer = f.inputBuffer;
      const facingRight = (f.facing === 1);
      const forwardName = facingRight ? 'right' : 'left';
      const translatedSeq = [ ['down'], ['down', forwardName], [forwardName] ];
      if (buffer.matchSequence(translatedSeq)){
        if (keys[f.controls.attack]){ f.startAttack('special'); buffer.buf = []; }
      }
    }

    function handleAttacks(a,b){ if (!a.attackBox) return; const box = a.attackBox; const ax1 = box.x, ay1 = box.y, ax2 = box.x+box.w, ay2 = box.y+box.h; const bx1 = b.x, by1 = b.y - b.h, bx2 = b.x + b.w, by2 = b.y; if (ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1) { if (!a._hitRegistered) { a._hitRegistered = true; setTimeout(()=>{ a._hitRegistered=false; }, 220); a.combo = (a.combo || 0) + 1; setTimeout(()=>{ a.combo = 0; }, 900); const facingCorrect = b.facing === -a.facing; const isGuarding = b.guard && facingCorrect; if (isGuarding) b.takeHit(box.damage, 3, 8); else b.takeHit(box.damage, 10, 18); } } }

    function draw(timestamp){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);

      drawBackdrop(timestamp);

      if (p1.x < p2.x) {
        p1.draw(ctx);
        p2.draw(ctx);
      } else {
        p2.draw(ctx);
        p1.draw(ctx);
      }

      drawHUD(p1, p2, Math.max(roundTime, 0));

      if (running) {
        if (p1.combo > 1) {
          ctx.save();
          ctx.font = '14px "Press Start 2P"';
          ctx.fillStyle = '#ffe97d';
          ctx.shadowColor = '#ffe97d';
          ctx.shadowBlur = 10;
          ctx.textAlign = 'left';
          ctx.fillText(`${p1.combo} HIT`, 72, 110);
          ctx.restore();
        }
        if (p2.combo > 1) {
          ctx.save();
          ctx.font = '14px "Press Start 2P"';
          ctx.fillStyle = '#ffe97d';
          ctx.shadowColor = '#ffe97d';
          ctx.shadowBlur = 10;
          ctx.textAlign = 'right';
          ctx.fillText(`${p2.combo} HIT`, W - 72, 110);
          ctx.restore();
        }
      }

      if (!running) {
        let result = 'DOUBLE KO';
        let sub = 'NO CONTEST';
        if (p1.hp > p2.hp) {
          result = 'PLAYER ONE WINS';
          sub = 'CHALLENGER REMAINS';
        } else if (p2.hp > p1.hp) {
          result = 'PLAYER TWO WINS';
          sub = 'NEW CHAMPION RISES';
        }
        drawEndScreen(result, sub);
        drawCRTEffect();
        return;
      }

      drawCRTEffect();
    }

    function toggleCPU(){
      p2.isCPU = !p2.isCPU;
      if (!p2.isCPU) {
        p2 = new Fighter(p2.x, p2.color, p2.controls, false, 'p2');
      } else {
        p2 = new Fighter(p2.x, p2.color, p2.controls, true, 'p2');
      }
    }

    // cleanup
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (animationId !== null) cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas ref={canvasRef} id="screen" width={960} height={480} />
  );
}