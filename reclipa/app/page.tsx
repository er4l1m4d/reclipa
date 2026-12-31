"use client";

import { useState, useCallback, useEffect } from "react";
import { ArrowClockwise } from "@phosphor-icons/react";
import { AppShell } from "@/components/app-shell";

import { UploadSection } from "@/components/upload-section";
import { ClipsSection } from "@/components/clips-section";
import { ProfilesSection } from "@/components/profiles-section";
import { ReferencesSection } from "@/components/references-section";
import { ExportSection } from "@/components/export-section";
import { HelpSection } from "@/components/help-section";
import { useUploadPipeline } from "@/lib/use-upload-pipeline";
import { useClipAnalysis } from "@/lib/use-clip-analysis";
import { useRenderExport } from "@/lib/use-render-export";
import { useProfile } from "@/lib/use-profile";
import type { Stage } from "@/types";

export default function Home() {
  const [activeSection, setActiveSection] = useState("upload");

  useEffect(() => {
    const h = window.location.hash.replace("#", "");
    if (["upload", "clips", "export", "references", "profiles", "help"].includes(h)) {
      setActiveSection(h);
    }
  }, []);

  const navigate = useCallback((section: string) => {
    setActiveSection(section);
    window.history.replaceState(null, "", `#${section}`);
  }, []);
  const [status, setStatus] = useState("idle");
  const [stage, setStage] = useState<Stage>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const {
    agencyRules,
    setAgencyRules,
    strategicAngle,
    setStrategicAngle,
    isSaving: isSavingProfile,
  } = useProfile();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const upload = useUploadPipeline({ setStage, setStatus, setErrorMessage });
  const clips = useClipAnalysis({ transcript: upload.transcript, agencyRules, strategicAngle, setStage, setStatus, setErrorMessage });
  const renderExport = useRenderExport({ videoFile: upload.videoFile, approvedClips: clips.approvedClips, transcript: upload.transcript, words: upload.words, setStage, setStatus, setErrorMessage });

  // Keyboard shortcut for clip nudge (J/L/I/O)
  useEffect(() => {
    const selectedId = clips.selectedClipId;
    if (!selectedId) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      const keyMap: Record<string, { field: "start" | "end"; delta: number }> = {
        j: { field: "start", delta: -0.5 }, l: { field: "start", delta: 0.5 },
        i: { field: "end", delta: -0.5 }, o: { field: "end", delta: 0.5 },
      };
      const mapping = keyMap[e.key.toLowerCase()];
      if (!mapping) return;
      e.preventDefault();
      clips.adjustClip(selectedId, mapping.field, mapping.delta);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [clips.selectedClipId, clips.adjustClip]);

  const resetAll = useCallback(() => {
    setStatus("idle"); setStage("idle"); setErrorMessage("");
    upload.reset();
    clips.reset();
    renderExport.reset();
  }, [upload.reset, clips.reset, renderExport.reset]);

  const stagePercent: Record<Stage, number> = {
    idle: 0,
    extracting: 8,
    transcribing: 22,
    analysing: 50,
    ready: 72,
    rendering: 80,
    "render-complete": 100,
    error: 0,
  };
  const rp = renderExport.renderProgress;
  const progress =
    stage === "rendering" && rp && rp.total > 0
      ? 80 + (rp.current / rp.total) * 20
      : stagePercent[stage] ?? 0;
  const progressLabel: Record<Stage, string> = {
    idle: "",
    extracting: "Extracting audio",
    transcribing: "Transcribing",
    analysing: "Finding clips",
    ready: "Clips ready",
    rendering: "Rendering",
    "render-complete": "Done",
    error: "Error",
  };

  return (
    <AppShell
      section={activeSection}
      onNavigate={navigate}
      fileName={upload.fileName}
      live={stage !== "idle"}
      approvedCount={clips.approvedClips.length}
      onReset={resetAll}
      progress={progress}
      progressLabel={progressLabel[stage]}
    >
      <div className="mx-auto flex min-h-full max-w-6xl flex-col px-4 py-6 md:px-8 md:py-8">
            {/* Upload Section */}
            {activeSection === "upload" && (
              <UploadSection
                processFile={upload.processFile}
                mediaUrl={upload.mediaUrl}
                setMediaUrl={upload.setMediaUrl}
                isFetchingUrl={upload.isFetchingUrl}
                fetchUrlError={upload.fetchUrlError}
                fetchFromUrl={upload.fetchFromUrl}
                ffmpegAvailable={upload.ffmpegLoaded}
                showSizeWarning={upload.showSizeWarning}
                showCompressDialog={upload.showCompressDialog}
                pendingBlob={upload.pendingBlob}
                isCompressing={upload.isCompressing}
                compressProgress={upload.compressProgress}
                compressAndTranscribe={upload.compressAndTranscribe}
                skipCompression={upload.skipCompression}
                setShowCompressDialog={upload.setShowCompressDialog}
                setPendingFile={upload.setPendingFile}
                setPendingBlob={upload.setPendingBlob}
                setStage={setStage}
                setStatus={setStatus}
                errorMessage={errorMessage}
                setErrorMessage={setErrorMessage}
                status={status}
                stage={stage}
                audioBlob={upload.audioBlob}
                fileName={upload.fileName}
                transcript={upload.transcript}
                setActiveSection={setActiveSection}
                setIsDragging={upload.setIsDragging}
              />
            )}

            {/* Clips Section */}
            {activeSection === "clips" && (
              <ClipsSection
                transcript={upload.transcript}
                clips={clips.clips}
                approvedClips={clips.approvedClips}
                selectedClipId={clips.selectedClipId}
                setSelectedClipId={clips.setSelectedClipId}
                findClips={clips.findClips}
                adjustClip={clips.adjustClip}
                setClipRange={clips.setClipRange}
                approveClip={clips.approveClip}
                deleteClip={clips.deleteClip}
                stage={stage}
                agencyRules={agencyRules}
                setAgencyRules={setAgencyRules}
                strategicAngle={strategicAngle}
                setStrategicAngle={setStrategicAngle}
                setActiveSection={setActiveSection}
                videoFile={upload.videoFile}
              />
            )}

            {/* References Section */}
            {activeSection === "references" && (
              <ReferencesSection />
            )}

            {/* Profiles Section */}
            {activeSection === "profiles" && (
              <ProfilesSection
                agencyRules={agencyRules}
                setAgencyRules={setAgencyRules}
                strategicAngle={strategicAngle}
                setStrategicAngle={setStrategicAngle}
                isSaving={isSavingProfile}
              />
            )}

            {/* Export Section */}
            {activeSection === "export" && (
              <ExportSection
                approvedClips={clips.approvedClips}
                transcript={upload.transcript}
                exportFileName={renderExport.exportFileName}
                setExportFileName={renderExport.setExportFileName}
                setActiveSection={setActiveSection}
                ffmpegAvailable={upload.ffmpegLoaded}
                videoFile={upload.videoFile}
                stage={stage}
                onRenderClips={renderExport.renderApprovedClips}
                renderProgress={renderExport.renderProgress}
                renderedClips={renderExport.renderedClips}
              />
            )}

            {/* Help Section */}
            {activeSection === "help" && (
              <HelpSection />
            )}
      </div>
    </AppShell>
  );
}

