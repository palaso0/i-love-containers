import React, { useEffect, useState } from "react";
import { ArrowUpCircle, Download, ExternalLink, X } from "lucide-react";
import { useAppStore } from "@/stores/useAppStore";
import {
  checkForAppUpdate,
  getSkippedVersion,
  openExternalUpdateUrl,
  shouldAutoCheckForUpdates,
  skipUpdateVersion,
  UpdateInfo,
} from "@/lib/updater";

export const UpdateNotification: React.FC = () => {
  const { t } = useAppStore();
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!shouldAutoCheckForUpdates()) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      checkForAppUpdate()
        .then((info) => {
          if (cancelled || !info.hasUpdate) return;
          if (getSkippedVersion() === info.latestVersion) return;
          setUpdateInfo(info);
        })
        .catch(() => {});
    }, 2500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  if (!updateInfo || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    skipUpdateVersion(updateInfo.latestVersion);
    setDismissed(true);
  };

  const handleDownload = () => {
    openExternalUpdateUrl(updateInfo.downloadUrl);
  };

  const handleViewNotes = () => {
    openExternalUpdateUrl(updateInfo.releaseUrl);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 bg-surface/95 backdrop-blur-md border border-border rounded-xl shadow-xl p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ArrowUpCircle className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-semibold text-foreground truncate">
            {t.settings.updates.availableTitle}
          </span>
        </div>
        <button
          onClick={handleDismiss}
          className="text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors cursor-pointer"
          aria-label={t.settings.updates.later}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        {t.settings.updates.availableDesc
          .replace("{latest}", updateInfo.latestVersion)
          .replace("{current}", updateInfo.currentVersion)}
      </p>

      <div className="flex items-center gap-2 pt-0.5">
        <button
          onClick={handleDownload}
          className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t.settings.updates.downloadButton}</span>
        </button>
        <button
          onClick={handleViewNotes}
          className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-surface-secondary hover:bg-surface border border-border text-foreground rounded-lg text-xs font-medium transition-colors cursor-pointer"
          title={t.settings.updates.releaseNotes}
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
