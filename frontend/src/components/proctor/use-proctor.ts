"use client";
/**
 * OA proctoring: camera + face detection (MediaPipe, runs fully in the
 * browser — no video leaves the device), tab-switch / full-screen /
 * copy-paste monitoring, and warning reports to the server.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { FaceDetector } from "@mediapipe/tasks-vision";

export type FaceStatus =
  | "starting" // camera / model loading
  | "ok" // exactly one clear face
  | "no_face"
  | "multiple_faces"
  | "camera_off";

export interface ProctorWarning {
  label: string;
  warnings: number;
  max: number;
}

interface Options {
  /** e.g. http://localhost:5003/api/job/assessment/<token> */
  apiBase: string;
  /** true while the candidate is answering (monitoring is armed) */
  active: boolean;
  initialWarnings?: number;
  maxWarnings?: number;
  onTerminated: () => void;
}

const DETECT_EVERY_MS = 700;
const NO_FACE_GRACE_MS = 4000; // face may leave the frame briefly
const MULTI_FACE_GRACE_MS = 2000;
const MIN_SCORE = 0.6;
const MIN_FACE_WIDTH = 0.12; // candidate's face must fill ≥12% of the frame width
const MIN_OTHER_FACE_WIDTH = 0.05; // any other face this size counts as a 2nd person
const LOG_ONLY_THROTTLE_MS = 10000;

export const useProctor = ({
  apiBase,
  active,
  initialWarnings = 0,
  maxWarnings = 3,
  onTerminated,
}: Options) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState("");
  const [modelReady, setModelReady] = useState(false);
  const [modelError, setModelError] = useState("");
  const [faceStatus, setFaceStatus] = useState<FaceStatus>("starting");
  const [faceCount, setFaceCount] = useState(0);
  const [warnings, setWarnings] = useState(initialWarnings);
  const [max, setMax] = useState(maxWarnings);
  const [terminated, setTerminated] = useState(false);
  const [lastWarning, setLastWarning] = useState<ProctorWarning | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null); // hidden, for detection
  const detectorRef = useRef<FaceDetector | null>(null);
  const badSinceRef = useRef<{ status: FaceStatus; since: number; reported: boolean } | null>(null);
  const logThrottle = useRef<Record<string, number>>({});
  const activeRef = useRef(active);
  const terminatedRef = useRef(false);
  const onTerminatedRef = useRef(onTerminated);
  activeRef.current = active;
  onTerminatedRef.current = onTerminated;

  useEffect(() => setWarnings(initialWarnings), [initialWarnings]);
  useEffect(() => setMax(maxWarnings), [maxWarnings]);

  /* ---------------- snapshot ---------------- */
  const captureSnapshot = useCallback((): string | undefined => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return undefined;
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = Math.round((v.videoHeight / v.videoWidth) * 320);
    const ctx = c.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.6);
  }, []);

  /* ---------------- report to server ---------------- */
  const report = useCallback(
    async (type: string, opts: { snapshot?: boolean; detail?: string; force?: boolean } = {}) => {
      if (terminatedRef.current) return;
      if (!opts.force && !activeRef.current) return;
      try {
        const res = await fetch(`${apiBase}/proctor`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: !opts.snapshot, // survive page hide (no big bodies)
          body: JSON.stringify({
            type,
            detail: opts.detail,
            snapshot: opts.snapshot ? captureSnapshot() : undefined,
          }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.warnings === "number") setWarnings(data.warnings);
        if (typeof data.max_warnings === "number") setMax(data.max_warnings);
        if (data.terminated && !terminatedRef.current) {
          terminatedRef.current = true;
          setTerminated(true);
          onTerminatedRef.current();
          return;
        }
        if (data.counted) {
          setLastWarning({ label: data.label, warnings: data.warnings, max: data.max_warnings });
        }
      } catch {
        /* network blip: ignore */
      }
    },
    [apiBase, captureSnapshot]
  );

  const logOnly = useCallback(
    (type: string) => {
      const now = Date.now();
      if (now - (logThrottle.current[type] || 0) < LOG_ONLY_THROTTLE_MS) return;
      logThrottle.current[type] = now;
      report(type);
    },
    [report]
  );

  /* ---------------- camera ---------------- */
  const startCamera = useCallback(async () => {
    setCameraError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      let v = videoRef.current;
      if (!v) {
        v = document.createElement("video");
        v.muted = true;
        v.playsInline = true;
        videoRef.current = v;
      }
      v.srcObject = s;
      await v.play().catch(() => {});
      s.getVideoTracks().forEach((t) =>
        t.addEventListener("ended", () => {
          setFaceStatus("camera_off");
          setStream(null);
          report("camera_off");
        })
      );
      setStream(s);
      setFaceStatus("starting");
      return true;
    } catch (e: any) {
      setCameraError(
        e?.name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in your browser's address bar and try again."
          : e?.name === "NotFoundError"
          ? "No camera was found. Connect a webcam to take this assessment."
          : "Could not start the camera. Close other apps using it (Zoom, Teams…) and try again."
      );
      return false;
    }
  }, [report]);

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
  }, [stream]);

  // stop camera when the page unmounts
  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);

  /* ---------------- face model ---------------- */
  useEffect(() => {
    // MediaPipe's WASM prints harmless "INFO: ..." lines through console.error,
    // which Next.js dev mode shows as an "Issue". Drop only those lines.
    const w = window as any;
    if (!w.__hhConsolePatched) {
      w.__hhConsolePatched = true;
      const orig = console.error.bind(console);
      console.error = (...args: unknown[]) => {
        if (typeof args[0] === "string" && args[0].startsWith("INFO: ")) return;
        orig(...args);
      };
    }

    let cancelled = false;
    (async () => {
      try {
        const { FilesetResolver, FaceDetector } = await import("@mediapipe/tasks-vision");
        const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
        const detector = await FaceDetector.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: "/mediapipe/blaze_face_short_range.tflite" },
          runningMode: "VIDEO",
          minDetectionConfidence: 0.5,
        });
        if (cancelled) return detector.close();
        detectorRef.current = detector;
        setModelReady(true);
      } catch (e) {
        console.error("Face detector failed to load", e);
        if (!cancelled) setModelError("Face detection could not be loaded. Please refresh the page.");
      }
    })();
    return () => {
      cancelled = true;
      detectorRef.current?.close();
      detectorRef.current = null;
    };
  }, []);

  /* ---------------- detection loop ---------------- */
  useEffect(() => {
    if (!stream || !modelReady) return;
    let lastTs = 0;
    const id = setInterval(() => {
      const v = videoRef.current;
      const det = detectorRef.current;
      if (!v || !det || v.readyState < 2 || !v.videoWidth) return;
      let ts = performance.now();
      if (ts <= lastTs) ts = lastTs + 1;
      lastTs = ts;
      let clear = 0; // faces big/clear enough to be the candidate
      let anyFace = 0; // any face, incl. someone further back in the room
      try {
        const { detections } = det.detectForVideo(v, ts);
        for (const d of detections) {
          const score = d.categories?.[0]?.score ?? 0;
          const w = (d.boundingBox?.width ?? 0) / v.videoWidth;
          if (score >= MIN_SCORE && w >= MIN_FACE_WIDTH) clear++;
          if (score >= MIN_SCORE && w >= MIN_OTHER_FACE_WIDTH) anyFace++;
        }
      } catch {
        return;
      }
      setFaceCount(anyFace);
      const status: FaceStatus =
        anyFace >= 2 ? "multiple_faces" : clear === 1 ? "ok" : "no_face";
      setFaceStatus(status);

      // Debounce: only report if the problem lasts beyond the grace period
      const now = Date.now();
      if (status === "ok") {
        badSinceRef.current = null;
        return;
      }
      const cur = badSinceRef.current;
      if (!cur || cur.status !== status) {
        badSinceRef.current = { status, since: now, reported: false };
        return;
      }
      const grace = status === "no_face" ? NO_FACE_GRACE_MS : MULTI_FACE_GRACE_MS;
      if (!cur.reported && now - cur.since >= grace && activeRef.current) {
        cur.reported = true; // one warning per episode
        report(status, { snapshot: true });
      }
    }, DETECT_EVERY_MS);
    return () => clearInterval(id);
  }, [stream, modelReady, report]);

  /* ---------------- browser activity monitoring ---------------- */
  useEffect(() => {
    const onFs = () => {
      const fs = !!document.fullscreenElement;
      setIsFullscreen(fs);
      if (!fs && activeRef.current) report("fullscreen_exit");
    };
    document.addEventListener("fullscreenchange", onFs);
    setIsFullscreen(!!document.fullscreenElement);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [report]);

  useEffect(() => {
    if (!active) return;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") report("tab_switch", { detail: "page hidden" });
    };
    const onBlur = () => report("tab_switch", { detail: "window lost focus" });
    const block = (type: string) => (e: Event) => {
      e.preventDefault();
      logOnly(type);
    };
    const onCopy = block("copy_paste");
    const onMenu = block("right_click");
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const devtools =
        k === "f12" ||
        (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(k)) ||
        (e.metaKey && e.altKey && ["i", "j", "c"].includes(k)) ||
        (e.ctrlKey && k === "u");
      if (devtools) {
        e.preventDefault();
        logOnly("devtools");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCopy);
    document.addEventListener("paste", onCopy);
    document.addEventListener("contextmenu", onMenu);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCopy);
      document.removeEventListener("paste", onCopy);
      document.removeEventListener("contextmenu", onMenu);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [active, report, logOnly]);

  const enterFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
      return true;
    } catch {
      return false;
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  return {
    stream,
    cameraError,
    modelReady,
    modelError,
    faceStatus,
    faceCount,
    warnings,
    max,
    terminated,
    lastWarning,
    dismissWarning: () => setLastWarning(null),
    isFullscreen,
    fullscreenSupported: typeof document !== "undefined" && !!document.fullscreenEnabled,
    startCamera,
    stopCamera,
    enterFullscreen,
    exitFullscreen,
    report,
    captureSnapshot,
  };
};

export type Proctor = ReturnType<typeof useProctor>;
