import { Canvas } from "@react-three/fiber";
import { IfInSessionMode, XR } from "@react-three/xr";
import { xrStore } from "../../lib/xr";
import { Fade } from "./Fade";
import { GazeCursor } from "./GazeCursor";
import { LookControls } from "./LookControls";
import { Panorama } from "./Panorama";
import { VRMenu } from "./VRMenu";

/** The 3D world: one Canvas used both on screen (360° mode) and inside the headset (WebXR). */
export function Experience() {
  return (
    <Canvas
      className="!fixed inset-0"
      flat
      dpr={[1, 2]}
      camera={{ fov: 75, near: 0.05, far: 200, position: [0, 0, 0] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <XR store={xrStore}>
        <Panorama />
        <LookControls />
        <IfInSessionMode allow="immersive-vr">
          <VRMenu />
          <GazeCursor />
        </IfInSessionMode>
        <Fade />
      </XR>
    </Canvas>
  );
}
