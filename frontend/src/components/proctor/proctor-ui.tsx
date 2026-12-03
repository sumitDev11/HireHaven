"use client";
import React, { useEffect, useRef } from "react";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  Maximize,
  ShieldAlert,
  UserX,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { FaceStatus, Proctor, ProctorWarning } from "./use-proctor";

/** Live camera preview bound to the proctoring stream */
export const CameraPreview = ({
  stream,
  className,
}: {
  stream: MediaStream | null;
  className?: string;
}) => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) {
      ref.current.srcObject = stream;
      if (stream) ref.current.play().catch(() => {});
    }
  }, [stream]);
  return (
    <video
      ref={ref}
      muted
      playsInline
      autoPlay
      className={cn("bg-slate-900 object-cover -scale-x-100", className)}
    />
  );
};

const STATUS: Record<FaceStatus, { text: string; cls: string; icon: React.ElementType }> = {
  starting: { text: "Starting camera…", cls: "bg-slate-600 text-white", icon: Loader2 },
  ok: { text: "Face detected", cls: "bg-green-600 text-white", icon: CheckCircle2 },
  no_face: { text: "Face not visible", cls: "bg-red-600 text-white", icon: UserX },
  multiple_faces: { text: "More than one person", cls: "bg-red-600 text-white", icon: Users },
  camera_off: { text: "Camera off", cls: "bg-red-600 text-white", icon: CameraOff },
};

export const FaceStatusPill = ({ status, className }: { status: FaceStatus; className?: string }) => {
  const s = STATUS[status];
  const Icon = s.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
        s.cls,
        className
      )}
      aria-live="polite"
    >
      <Icon size={12} className={status === "starting" ? "animate-spin" : ""} /> {s.text}
    </span>
  );
};

/** Pre-start check: camera on + exactly one clear face + consent */
export const CameraCheck = ({
  proctor,
  consent,
  setConsent,
}: {
  proctor: Proctor;
  consent: boolean;
  setConsent: (v: boolean) => void;
}) => {
  const { stream, cameraError, modelReady, modelError, faceStatus } = proctor;
  return (
    <div className="mt-6 rounded-xl border p-4">
      <p className="font-semibold flex items-center gap-2">
        <ShieldAlert size={18} className="text-blue-600" /> Proctored assessment
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Your camera stays on during the test. Face detection runs in your browser — video is not
        recorded. A few photos are saved only if a rule is broken.
      </p>

      <div className="mt-4 grid sm:grid-cols-[220px_1fr] gap-4 items-start">
        <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden border bg-slate-900">
          {stream ? (
            <>
              <CameraPreview stream={stream} className="h-full w-full" />
              <div className="absolute left-2 top-2">
                <FaceStatusPill status={modelReady ? faceStatus : "starting"} />
              </div>
            </>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-slate-300 p-3 text-center">
              <Camera size={28} />
              <span className="text-xs">Camera is off</span>
            </div>
          )}
        </div>

        <div className="text-sm space-y-2">
          {!stream && (
            <button
              type="button"
              onClick={proctor.startCamera}
              className="h-10 px-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-2"
            >
              <Camera size={16} /> Turn on camera
            </button>
          )}
          {cameraError && <p className="text-red-600 text-xs">{cameraError}</p>}
          {modelError && <p className="text-red-600 text-xs">{modelError}</p>}
          {stream && faceStatus === "no_face" && (
            <p className="text-amber-600 text-xs">
              We can&apos;t see your face clearly. Sit in front of the camera, move closer and make sure
              your face is well lit.
            </p>
          )}
          {stream && faceStatus === "multiple_faces" && (
            <p className="text-amber-600 text-xs">
              More than one person is visible. Only you may be in the camera view.
            </p>
          )}
          {stream && faceStatus === "ok" && (
            <p className="text-green-600 text-xs">✓ Your face is clearly visible. You&apos;re ready.</p>
          )}
          {!proctor.fullscreenSupported && (
            <p className="text-red-600 text-xs">
              Your browser doesn&apos;t support full-screen mode. Please use Chrome, Edge or Firefox on a
              laptop or desktop.
            </p>
          )}
        </div>
      </div>

      <label className="mt-4 flex items-start gap-2 text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-blue-600"
        />
        <span>
          I agree to keep my camera on, stay in full-screen, not switch tabs, and take the test
          alone. I understand that after <b>3 warnings</b> my test will be <b>terminated</b>.
        </span>
      </label>
    </div>
  );
};

/** Modal shown each time a warning is counted */
export const WarningModal = ({
  warning,
  onClose,
}: {
  warning: ProctorWarning | null;
  onClose: () => void;
}) => {
  if (!warning) return null;
  const last = warning.warnings >= warning.max;
  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl bg-background border shadow-2xl p-6">
        <div className="flex items-center gap-3">
          <div className={cn("h-11 w-11 rounded-full flex items-center justify-center", last ? "bg-red-100" : "bg-amber-100")}>
            <AlertTriangle className={last ? "text-red-600" : "text-amber-600"} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Warning {warning.warnings} of {warning.max}
            </p>
            <h3 className="text-lg font-bold">{warning.label}</h3>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5">
          {Array.from({ length: warning.max }).map((_, i) => (
            <span
              key={i}
              className={cn("h-2 flex-1 rounded-full", i < warning.warnings ? (last ? "bg-red-600" : "bg-amber-500") : "bg-muted")}
            />
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {last ? (
            <>
              <b className="text-red-600">This is your final warning.</b> The next violation will
              end your assessment immediately and you will be disqualified.
            </>
          ) : (
            <>
              Keep your face visible, stay on this tab in full-screen, and make sure no one else is
              in view. After {warning.max} warnings, the next violation ends your test.
            </>
          )}
        </p>
        <button
          onClick={onClose}
          className="mt-6 w-full h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold"
        >
          I understand — continue
        </button>
      </div>
    </div>
  );
};

/** Covers the test until full-screen / camera is restored */
export const BlockingOverlay = ({
  kind,
  onFix,
}: {
  kind: "fullscreen" | "camera";
  onFix: () => void;
}) => (
  <div className="fixed inset-0 z-[55] bg-slate-950/95 flex items-center justify-center p-4 text-white">
    <div className="max-w-md text-center">
      {kind === "fullscreen" ? <Maximize className="mx-auto" size={40} /> : <CameraOff className="mx-auto" size={40} />}
      <h3 className="mt-4 text-2xl font-bold">
        {kind === "fullscreen" ? "Return to full-screen to continue" : "Your camera is off"}
      </h3>
      <p className="mt-2 text-slate-300 text-sm">
        {kind === "fullscreen"
          ? "The assessment must stay in full-screen mode. Leaving full-screen counts as a warning. The timer is still running."
          : "The camera must stay on for the whole assessment. Turn it back on to continue. The timer is still running."}
      </p>
      <button
        onClick={onFix}
        className="mt-6 h-11 px-6 rounded-full bg-blue-600 hover:bg-blue-700 font-semibold inline-flex items-center gap-2"
      >
        {kind === "fullscreen" ? <Maximize size={16} /> : <Camera size={16} />}
        {kind === "fullscreen" ? "Enter full-screen" : "Turn camera on"}
      </button>
    </div>
  </div>
);
