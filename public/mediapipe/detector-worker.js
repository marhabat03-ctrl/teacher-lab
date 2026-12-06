/* global importScripts, Vision */
/**
 * TEACHER LAB · «Оқушы таңдау»: person detection off the main thread, so the page and the
 * whiteboard stay responsive while the model works. A classic worker (not bundled) so the
 * MediaPipe runtime can load its WebAssembly with importScripts.
 */
importScripts("/mediapipe/vision_bundle.js");

const MODEL = "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite2/float16/latest/efficientdet_lite2.tflite";
const MIN_SCORE = 0.3;
let detector = null;

async function init() {
  const files = await Vision.FilesetResolver.forVisionTasks("/mediapipe");
  const options = (delegate) => ({
    baseOptions: { modelAssetPath: MODEL, delegate },
    runningMode: "IMAGE",
    scoreThreshold: MIN_SCORE,
    maxResults: 40,
    categoryAllowlist: ["person"],
  });
  try {
    detector = await Vision.ObjectDetector.createFromOptions(files, options("GPU"));
  } catch {
    detector = await Vision.ObjectDetector.createFromOptions(files, options("CPU"));
  }
}

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg.type === "init") {
    try {
      await init();
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({ type: "error", message: String(err) });
    }
    return;
  }
  const started = performance.now();
  try {
    if (!detector) throw new Error("not ready");
    const res = detector.detect(msg.frame);
    const s = msg.scale;
    const boxes = res.detections
      .filter((d) => d.boundingBox && (d.categories[0] ? d.categories[0].score : 0) >= MIN_SCORE)
      .map((d) => ({ x: d.boundingBox.originX * s, y: d.boundingBox.originY * s, w: d.boundingBox.width * s, h: d.boundingBox.height * s, score: d.categories[0] ? d.categories[0].score : 0 }));
    self.postMessage({ type: "result", id: msg.id, boxes, ms: performance.now() - started });
  } catch (err) {
    self.postMessage({ type: "result", id: msg.id, boxes: [], ms: performance.now() - started, error: String(err) });
  } finally {
    msg.frame.close();
  }
};
