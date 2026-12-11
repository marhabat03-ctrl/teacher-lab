import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { HOME, LOCATIONS, locationById, type TourLocation } from "../../data/locations";
import { COLORS, FONT, SERIF, drawCover, roundRect, wrapText } from "../../lib/canvasUi";
import { getThumbnail } from "../../lib/media";
import { exitVR, finishInVR } from "../../lib/xr";
import { goTo, useTour } from "../../state/tourStore";
import { CanvasPlane } from "./CanvasPlane";
import { useInteractive } from "./interactive";

/*
 * Compact location menu floating at the right edge of the student's view (≈ 30° to the right,
 * 1.25 m away, a little below eye level). When the student turns far away it glides after
 * them, so it is always within reach — but it never sits in the middle of the view.
 */
const DISTANCE = 1.25;
const SIDE = THREE.MathUtils.degToRad(-30); // negative yaw = to the right
const FOLLOW_AFTER = THREE.MathUtils.degToRad(70);
const W = 0.56; // panel content width, metres
const CARD_PX: [number, number] = [1024, 196];
const CARD_H = (W * CARD_PX[1]) / CARD_PX[0];
const GAP = 0.014;

export function VRMenu() {
  const group = useRef<THREE.Group>(null);
  const [infoOpen, setInfoOpen] = useState(true);
  const locationId = useTour((s) => s.locationId);
  const visited = useTour((s) => s.visited);
  const tmp = useMemo(() => ({ head: new THREE.Vector3(), fwd: new THREE.Vector3() }), []);
  const follow = useRef({ yaw: 0, init: false, moving: false });

  // Re-open the info card on each new location.
  useEffect(() => setInfoOpen(true), [locationId]);

  useFrame(({ camera }, delta) => {
    const g = group.current;
    if (!g) return;
    camera.getWorldPosition(tmp.head);
    camera.getWorldDirection(tmp.fwd);
    const headYaw = Math.atan2(-tmp.fwd.x, -tmp.fwd.z);
    const f = follow.current;
    const want = headYaw + SIDE;
    const diff = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
    if (!f.init) {
      f.yaw = want;
      f.init = true;
    } else if (f.moving || Math.abs(diff) > FOLLOW_AFTER) {
      f.moving = Math.abs(diff) > 0.03;
      f.yaw += diff * (1 - Math.exp(-Math.min(delta, 0.1) * 3));
    }
    g.position.set(tmp.head.x - Math.sin(f.yaw) * DISTANCE, Math.max(0.9, tmp.head.y - 0.12), tmp.head.z - Math.cos(f.yaw) * DISTANCE);
    g.rotation.set(0, f.yaw, 0);
  });

  const top = 0.46;
  const rowY = (i: number) => top - 0.085 - i * (CARD_H + GAP) - CARD_H / 2;
  const afterCards = rowY(LOCATIONS.length - 1) - CARD_H / 2 - GAP;

  return (
    <group ref={group}>
      {/* background panel */}
      <CanvasPlane
        width={W + 0.05}
        pixels={[610, 880]}
        position={[0, 0.04, -0.01]}
        renderOrder={1}
        deps={[]}
        draw={(ctx, w, h) => {
          ctx.fillStyle = COLORS.panel;
          roundRect(ctx, 2, 2, w - 4, h - 4, 34);
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.18)";
          ctx.lineWidth = 3;
          ctx.stroke();
        }}
      />
      <CanvasPlane
        width={W}
        pixels={[1024, 110]}
        position={[0, top - 0.035, 0]}
        renderOrder={2}
        deps={[locationId]}
        draw={(ctx) => {
          ctx.fillStyle = "rgba(255,255,255,0.65)";
          ctx.font = `600 30px ${FONT}`;
          ctx.fillText("КӨКШЕТАУ · ЛОКАЦИЯЛАР", 14, 40);
          ctx.fillStyle = COLORS.snow;
          ctx.font = `600 52px ${SERIF}`;
          ctx.fillText(`Қазір: ${locationById(locationId).name}`, 14, 98);
        }}
      />
      {LOCATIONS.map((loc, i) => (
        <MenuCard key={loc.id} loc={loc} index={i} y={rowY(i)} active={loc.id === locationId} visited={visited.includes(loc.id)} />
      ))}
      <MenuButton label="⌂  Басты көрініс" x={-W / 4 - 0.004} y={afterCards - 0.035} width={W / 2 - 0.008} onSelect={() => goTo(HOME.id)} disabled={locationId === HOME.id} />
      <MenuButton label={infoOpen ? "Ақпаратты жабу" : "ⓘ  Ақпарат"} x={W / 4 + 0.004} y={afterCards - 0.035} width={W / 2 - 0.008} onSelect={() => setInfoOpen((v) => !v)} />
      <MenuButton label={`Сұрақтарға өту (${visited.filter((v) => v !== "home").length}/5)`} x={-W / 4 - 0.004} y={afterCards - 0.115} width={W / 2 - 0.008} onSelect={finishInVR} accent />
      <MenuButton label="VR-дан шығу" x={W / 4 + 0.004} y={afterCards - 0.115} width={W / 2 - 0.008} onSelect={exitVR} />
      {infoOpen && <InfoPanel loc={locationById(locationId)} />}
    </group>
  );
}

function MenuCard({ loc, index, y, active, visited }: { loc: TourLocation; index: number; y: number; active: boolean; visited: boolean }) {
  const { ref, hovered, handlers } = useInteractive(() => goTo(loc.id), !active);
  const [thumb, setThumb] = useState<CanvasImageSource & { width: number; height: number } | null>(null);
  useEffect(() => {
    void getThumbnail(loc.id).then((t) => setThumb(t.image as HTMLCanvasElement));
  }, [loc.id]);

  return (
    <CanvasPlane
      meshRef={ref}
      {...handlers}
      width={W}
      pixels={CARD_PX}
      position={[0, y, hovered ? 0.012 : 0]}
      scale={hovered ? 1.03 : 1}
      renderOrder={2}
      deps={[hovered, active, visited, thumb]}
      draw={(ctx, w, h) => {
        ctx.fillStyle = active ? COLORS.lake : hovered ? COLORS.cardHover : COLORS.card;
        roundRect(ctx, 4, 4, w - 8, h - 8, 30);
        ctx.fill();
        if (hovered) {
          ctx.strokeStyle = COLORS.lake;
          ctx.lineWidth = 8;
          ctx.stroke();
        }
        if (thumb) drawCover(ctx, thumb, 18, 18, 250, h - 36, 20);
        else {
          ctx.fillStyle = "#c9dbe6";
          roundRect(ctx, 18, 18, 250, h - 36, 20);
          ctx.fill();
        }
        // number badge
        ctx.fillStyle = "rgba(6,24,40,0.75)";
        ctx.beginPath();
        ctx.arc(52, 52, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = `700 30px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(String(index + 1), 52, 62);
        ctx.textAlign = "left";

        ctx.fillStyle = active ? "#ffffff" : COLORS.ink;
        ctx.font = `600 50px ${SERIF}`;
        ctx.fillText(loc.name, 296, 82);
        ctx.fillStyle = active ? "rgba(255,255,255,0.85)" : COLORS.muted;
        ctx.font = `400 29px ${FONT}`;
        wrapText(ctx, loc.short, 296, 128, 470, 34, 2);
        if (visited && !active) {
          ctx.fillStyle = COLORS.pine;
          ctx.font = `600 26px ${FONT}`;
          ctx.fillText("✓ Көрілді", 296, 172);
        }
        // action pill
        const label = active ? "Осындасыз" : "Таңдау";
        ctx.font = `600 32px ${FONT}`;
        const pw = ctx.measureText(label).width + 56;
        const px = w - pw - 28;
        const py = h / 2 - 34;
        ctx.fillStyle = active ? "rgba(255,255,255,0.22)" : hovered ? COLORS.lakeDark : COLORS.lake;
        roundRect(ctx, px, py, pw, 68, 34);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(label, px + 28, py + 45);
      }}
    />
  );
}

function MenuButton({ label, x, y, width, onSelect, disabled = false, accent = false }: { label: string; x: number; y: number; width: number; onSelect: () => void; disabled?: boolean; accent?: boolean }) {
  const { ref, hovered, handlers } = useInteractive(onSelect, !disabled);
  return (
    <CanvasPlane
      meshRef={ref}
      {...handlers}
      width={width}
      pixels={[512, 128]}
      position={[x, y, hovered ? 0.01 : 0]}
      renderOrder={2}
      deps={[label, hovered, disabled, accent]}
      draw={(ctx, w, h) => {
        ctx.globalAlpha = disabled ? 0.55 : 1;
        ctx.fillStyle = accent ? (hovered ? "#2a7a4f" : COLORS.pine) : hovered ? "#ffffff" : "rgba(245,250,252,0.9)";
        roundRect(ctx, 4, 4, w - 8, h - 8, 40);
        ctx.fill();
        if (hovered) {
          ctx.strokeStyle = accent ? "#bfe8cf" : COLORS.lake;
          ctx.lineWidth = 7;
          ctx.stroke();
        }
        ctx.fillStyle = accent ? "#fff" : COLORS.ink;
        ctx.font = `600 ${label.length > 18 ? 34 : 40}px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(label, w / 2, h / 2 + 14);
      }}
    />
  );
}

/** Description and the poem connection: a "reading desk" low in front of the student — look down to read, look up to see the view. */
function InfoPanel({ loc }: { loc: TourLocation }) {
  return (
    <CanvasPlane
      width={0.5}
      pixels={[900, 1000]}
      position={[-(W / 2 + 0.28), -0.36, 0.16]}
      rotation={[-0.55, 0.32, 0.12]}
      renderOrder={2}
      deps={[loc.id]}
      draw={(ctx, w, h) => {
        ctx.fillStyle = "rgba(7, 26, 41, 0.86)";
        roundRect(ctx, 2, 2, w - 4, h - 4, 34);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = `600 28px ${FONT}`;
        ctx.fillText(loc.id === "home" ? "БАСТЫ КӨРІНІС" : "ЛОКАЦИЯ", 50, 76);
        ctx.fillStyle = "#fff";
        ctx.font = `600 66px ${SERIF}`;
        ctx.fillText(loc.name, 50, 150);
        ctx.font = `400 33px ${FONT}`;
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        let y = wrapText(ctx, loc.description, 50, 215, w - 100, 46, 7);
        y += 24;
        ctx.fillStyle = "#8fd0ef";
        ctx.font = `600 28px ${FONT}`;
        ctx.fillText("ПОЭМАМЕН БАЙЛАНЫСЫ", 50, y);
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.font = `italic 400 32px ${SERIF}`;
        y = wrapText(ctx, loc.poem, 50, y + 50, w - 100, 44, 6);
        if (loc.excerpt) {
          ctx.font = `italic 400 30px ${SERIF}`;
          wrapText(ctx, loc.excerpt, 50, y + 20, w - 100, 40, 4);
        }
      }}
    />
  );
}
