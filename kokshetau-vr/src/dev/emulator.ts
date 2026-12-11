/**
 * Development aid: `npm run dev`, then open http://localhost:5173/?xr-emulator
 * to get a simulated Meta Quest 3 headset (WebXR) in an ordinary desktop browser.
 * The emulated device is exposed as window.__xrDevice so its head pose can be changed from the console:
 *   __xrDevice.quaternion.set(0, Math.sin(-0.3), 0, Math.cos(-0.3))  // turn head to the right
 */
export async function installEmulator() {
  const { XRDevice, metaQuest3 } = await import("iwer");
  const device = new XRDevice(metaQuest3);
  device.installRuntime({ forceInstall: true });
  device.position.set(0, 1.6, 0);
  Object.assign(window, { __xrDevice: device });
}
