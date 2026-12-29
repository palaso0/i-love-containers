import React, { useState, useEffect } from "react";
import {
  Server,
  Keyboard,
  Sparkles,
  Check,
  Box,
  Globe,
  Zap,
  Compass,
  Layers,
  RefreshCw,
  Sun,
  Moon,
  Laptop,
  Terminal,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Download,
} from "lucide-react";
import { useAppStore } from "@/stores/useAppStore";
import { AppTheme, AccentColor, Language } from "@/types";
import { modKeySymbol } from "@/lib/platform";
import {
  APP_FALLBACK_VERSION,
  checkForAppUpdate,
  getCurrentAppVersion,
  openExternalUpdateUrl,
  UpdateInfo,
} from "@/lib/updater";

function getEngineIcon(type: string, className = "w-4 h-4") {
  switch (type) {
    case "docker-desktop":
      return <Box className={`${className} text-sky-400`} />;
    case "orbstack":
      return <Zap className={`${className} text-amber-400`} />;
    case "rancher":
      return <Compass className={`${className} text-emerald-400`} />;
    case "colima":
      return <Layers className={`${className} text-purple-400`} />;
    case "podman":
      return <Box className={`${className} text-purple-400`} />;
    default:
      return <Server className={`${className} text-primary`} />;
  }
}

export const SettingsView: React.FC = () => {
  const {
    colorMode,
    setColorMode,
    appTheme,
    setAppTheme,
    accentColor,
    setAccentColor,
    language,
    setLanguage,
    uiZoom,
    zoomInUi,
    zoomOutUi,
    resetZoomUi,
    t,
    selectedHost,
    setSelectedHost,
    detectedEngines,
    activeEngine,
    switchEngine,
    rescanEngines,
    isActionInProgress,
  } = useAppStore();

  const themes: {
    id: AppTheme;
    name: string;
    description: string;
    colorSwatch: string;
    accentSwatch: string;
    badge?: string;
  }[] = [
    {
      id: "liquid-glass",
      name: t.settings.themes.liquidGlass.name,
      description: t.settings.themes.liquidGlass.desc,
      colorSwatch: "bg-white/10 backdrop-blur-md border-white/30",
      accentSwatch: "bg-[#007aff]",
      badge: t.settings.themes.liquidGlass.badge,
    },
    {
      id: "material-flow",
      name: t.settings.themes.materialFlow.name,
      description: t.settings.themes.materialFlow.desc,
      colorSwatch: "bg-[#f0f4f9] border-[#0b57d0]/40",
      accentSwatch: "bg-[#0b57d0]",
      badge: t.settings.themes.materialFlow.badge,
    },
    {
      id: "pixel-arcade",
      name: t.settings.themes.pixelArcade.name,
      description: t.settings.themes.pixelArcade.desc,
      colorSwatch: "bg-[#10121a] border-2 border-[#ffcc00]",
      accentSwatch: "bg-[#ffcc00]",
      badge: t.settings.themes.pixelArcade.badge,
    },
    {
      id: "neo-brutalist",
      name: t.settings.themes.neoBrutalist.name,
      description: t.settings.themes.neoBrutalist.desc,
      colorSwatch: "bg-[#ffd60a] border-2 border-black",
      accentSwatch: "bg-black",
      badge: t.settings.themes.neoBrutalist.badge,
    },
    {
      id: "retro-console",
      name: t.settings.themes.retroConsole.name,
      description: t.settings.themes.retroConsole.desc,
      colorSwatch: "bg-[#050a06] border-[#00ff66]/60",
      accentSwatch: "bg-[#00ff66]",
      badge: t.settings.themes.retroConsole.badge,
    },
  ];

  const accents: {
    id: AccentColor;
    name: string;
    hex: string;
  }[] = [
    { id: "blue", name: t.settings.accents.blue, hex: "#007aff" },
    { id: "sky", name: t.settings.accents.sky, hex: "#38bdf8" },
    { id: "mint", name: t.settings.accents.mint, hex: "#30d158" },
    { id: "orange", name: t.settings.accents.orange, hex: "#ff9f0a" },
    { id: "pink", name: t.settings.accents.pink, hex: "#ff375f" },
    { id: "purple", name: t.settings.accents.purple, hex: "#a855f7" },
    { id: "graphite", name: t.settings.accents.graphite, hex: "#98989d" },
  ];

  const languages: { id: Language; label: string }[] = [
    { id: "en", label: "English" },
    { id: "es", label: "Español" },
  ];

  const [customEndpoint, setCustomEndpoint] = useState(() => {
    return selectedHost === "localhost" ? "" : selectedHost;
  });

  useEffect(() => {
    setCustomEndpoint(selectedHost === "localhost" ? "" : selectedHost);
  }, [selectedHost]);

  const handleApplyEndpoint = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = customEndpoint.trim();
    setSelectedHost(trimmed ? trimmed : "localhost");
  };

  const handleResetToLocal = () => {
    setCustomEndpoint("");
    setSelectedHost("localhost");
  };

  const isEs = language === "es";

  const [appVersion, setAppVersion] = useState(APP_FALLBACK_VERSION);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<
    "idle" | "checking" | "upToDate" | "available" | "error"
  >("idle");
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    getCurrentAppVersion().then(setAppVersion).catch(() => {});
  }, []);

  const handleCheckUpdates = async () => {
    setUpdateCheckStatus("checking");
    try {
      const info = await checkForAppUpdate({ force: true });
      setAppVersion(info.currentVersion);
      setUpdateInfo(info);
      setUpdateCheckStatus(info.hasUpdate ? "available" : "upToDate");
    } catch {
      setUpdateCheckStatus("error");
    }
  };

  const shortcuts = [
    {
      key: `${modKeySymbol}K`,
      action: isEs
        ? "Abrir Paleta de Comandos / Búsqueda"
        : "Open Command Palette / Search",
    },
    {
      key: `${modKeySymbol}B`,
      action: isEs ? "Alternar barra lateral" : "Toggle Sidebar navigation",
    },
    {
      key: "M",
      action: isEs
        ? "Alternar vista Minimalista / Detallada"
        : "Toggle Minimalist / Detailed view mode",
    },
    {
      key: "R",
      action: isEs
        ? "Actualizar recursos y estado"
        : "Refresh all active runtime states",
    },
    { key: "O", action: isEs ? "Ir a Resumen (Overview)" : "Jump to Overview" },
    {
      key: "F",
      action: isEs
        ? "Ir a Archivos de contenedor (Files)"
        : "Jump to container Files",
    },
    {
      key: "L",
      action: isEs
        ? "Ir a Registros de contenedor (Logs)"
        : "Jump to container Logs",
    },
    {
      key: "T",
      action: isEs
        ? "Ir a Terminal / Shell de contenedor"
        : "Jump to container Terminal",
    },
    {
      key: "S",
      action: isEs
        ? "Ir a Estadísticas de contenedor (Stats)"
        : "Jump to container Stats",
    },
    {
      key: `${modKeySymbol}+ / ${modKeySymbol}- / ${modKeySymbol}0`,
      action: isEs
        ? "Acercar / Alejar / Restablecer ventana (Zoom de interfaz)"
        : "Zoom in / Zoom out / Reset window UI",
    },
    {
      key: `Shift+${modKeySymbol}+ / - / 0`,
      action: isEs
        ? "Cambiar tamaño de texto en Terminal / Registros"
        : "Change text font size in Terminal / Logs",
    },
    {
      key: "Esc",
      action: isEs
        ? "Cerrar modales y ventanas emergentes"
        : "Dismiss modals and overlays",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-4 max-w-3xl bg-background">
      <div className="border-b border-border/70 pb-3">
        <h1 className="text-base font-semibold text-foreground tracking-tight">
          {t.settings.title}
        </h1>
      </div>

      <div className="bg-surface/80 backdrop-blur-sm border border-border/70 rounded-xl p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Globe className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-semibold text-foreground">
              {t.settings.languageSection}
            </h2>
          </div>

          <div className="inline-flex items-center bg-surface-secondary/80 border border-border/60 p-0.5 rounded-lg shadow-xs">
            {languages.map((lang) => {
              const isSelected = language === lang.id;
              return (
                <button
                  key={lang.id}
                  onClick={() => setLanguage(lang.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    isSelected
                      ? "bg-surface text-foreground font-semibold shadow-mac-segment"
                      : "text-muted-foreground hover:text-foreground hover:bg-surface-hover"
                  }`}
                >
                  <span>{lang.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-surface/80 backdrop-blur-sm border border-border/70 rounded-xl p-4 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sun className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-semibold text-foreground">
              {t.settings.appearanceModeSection}
            </h2>
          </div>

          <div className="inline-flex items-center bg-surface-secondary/80 border border-border/60 p-0.5 rounded-lg shadow-xs">
            {[
              { id: "light" as const, label: t.settings.lightMode, icon: Sun },
              { id: "dark" as const, label: t.settings.darkMode, icon: Moon },
              {
                id: "system" as const,
                label: t.settings.systemMode,
                icon: Laptop,
              },
            ].map((mode) => {
              const isSelected = colorMode === mode.id;
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setColorMode(mode.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    isSelected
                      ? "bg-surface text-foreground font-semibold shadow-mac-segment"
                      : "text-muted-foreground hover:text-foreground hover:bg-surface-hover"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-border/60">
          <div className="flex items-center space-x-2 mb-3">
            <Sparkles className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider">
              {t.settings.themeSection}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {themes.map((themeItem) => {
              const isSelected = appTheme === themeItem.id;
              return (
                <div
                  key={themeItem.id}
                  onClick={() => setAppTheme(themeItem.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between space-y-2 ${
                    isSelected
                      ? "bg-surface border-primary shadow-mac-segment ring-1 ring-primary/40"
                      : "bg-surface-secondary/40 hover:bg-surface border-border/60 hover:border-border"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-4 h-4 rounded-full border ${themeItem.colorSwatch} flex items-center justify-center`}
                      >
                        <div
                          className={`w-2 h-2 rounded-full ${themeItem.accentSwatch}`}
                        />
                      </div>
                      <span className="text-xs font-semibold text-foreground">
                        {themeItem.name}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {themeItem.badge && (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded-full bg-primary-muted text-primary border border-primary/20">
                          {themeItem.badge}
                        </span>
                      )}
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-primary" />
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {themeItem.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs font-semibold text-foreground">
              {t.settings.accentSection}
            </div>

            <div className="flex items-center space-x-1.5 bg-surface-secondary/80 p-1 rounded-lg border border-border/60">
              {accents.map((acc) => {
                const isActive = accentColor === acc.id;
                return (
                  <button
                    key={acc.id}
                    onClick={() => setAccentColor(acc.id)}
                    className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${
                      isActive
                        ? "scale-110 shadow-mac-segment ring-2 ring-white/30"
                        : "hover:scale-105 opacity-80 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: acc.hex }}
                    title={acc.name}
                  >
                    {isActive && (
                      <Check className="w-3.5 h-3.5 text-white drop-shadow-xs" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-foreground">
                {isEs ? "Escalado de Interfaz (Zoom)" : "Interface Zoom"}
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {isEs
                  ? "Aumenta o reduce el tamaño de toda la app (⌘+ / ⌘-)"
                  : "Scale the whole app interface up or down (⌘+ / ⌘-)"}
              </p>
            </div>

            <div className="flex items-center space-x-1.5 bg-surface-secondary/80 p-1 rounded-lg border border-border/60">
              <button
                type="button"
                onClick={zoomOutUi}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
                title={isEs ? "Alejar interfaz (⌘-)" : "Zoom out UI (⌘-)"}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={resetZoomUi}
                className="px-2 py-0.5 text-xs font-mono rounded-md text-muted-foreground hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
                title={isEs ? "Restablecer interfaz a 100% (⌘0)" : "Reset UI to 100% (⌘0)"}
              >
                {Math.round(uiZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={zoomInUi}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
                title={isEs ? "Acercar interfaz (⌘+)" : "Zoom in UI (⌘+)"}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface/80 backdrop-blur-sm border border-border/70 rounded-xl p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-primary" />
            <div>
              <h2 className="text-xs font-semibold text-foreground">
                {t.settings.enginesSection}
              </h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {t.settings.enginesSectionDesc}
              </p>
            </div>
          </div>

          <button
            onClick={() => rescanEngines()}
            disabled={isActionInProgress}
            className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-xs font-medium text-foreground hover:bg-surface-secondary transition-colors shadow-xs disabled:opacity-50"
            title={t.engines.rescan}
          >
            <RefreshCw
              className={`w-3 h-3 ${isActionInProgress ? "animate-spin text-primary" : ""}`}
            />
            <span>{t.engines.rescan}</span>
          </button>
        </div>

        <div className="space-y-2">
          {detectedEngines.map((engine) => {
            const isSelected = activeEngine?.id === engine.id;
            const isRunning = engine.status === "running";
            const isStopped = engine.status === "stopped";

            return (
              <div
                key={engine.id}
                onClick={() => switchEngine(engine.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                  isSelected
                    ? "bg-surface border-primary shadow-mac-segment ring-1 ring-primary/40"
                    : "bg-surface-secondary/40 hover:bg-surface border-border/60 hover:border-border"
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="p-2 rounded-lg bg-surface-secondary border border-border/60 shrink-0">
                    {getEngineIcon(engine.type, "w-4 h-4")}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-foreground text-xs">
                        {engine.name}
                      </span>
                      {engine.version && (
                        <span className="text-[10px] font-mono text-muted-foreground">
                          v{engine.version}
                        </span>
                      )}
                      {engine.appPath && (
                        <span className="text-[10px] font-mono text-muted-foreground hidden md:inline">
                          ({engine.appPath})
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-muted-foreground mt-0.5 truncate max-w-sm">
                      {engine.socketPath}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span
                    className={`text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-full border ${
                      isRunning
                        ? "border-status-running/30 text-status-running bg-status-running/10"
                        : isStopped
                          ? "border-amber-500/30 text-amber-500 bg-amber-500/10"
                          : "border-border/60 text-muted-foreground"
                    }`}
                  >
                    {isRunning
                      ? t.engines.running
                      : isStopped
                        ? t.engines.stopped
                        : t.engines.notInstalled}
                  </span>

                  {isSelected && (
                    <Check className="w-4 h-4 text-primary shrink-0" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-surface/80 backdrop-blur-sm border border-border/70 rounded-xl p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-semibold text-muted-foreground/80 uppercase tracking-wider">
              {t.settings.hostsSection}
            </h2>
          </div>
          <div className="flex items-center space-x-2 text-2xs font-mono">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                selectedHost === "localhost" ? "bg-status-running" : "bg-sky-400"
              }`}
            />
            <span className="text-foreground font-medium">{selectedHost}</span>
          </div>
        </div>

        <form onSubmit={handleApplyEndpoint} className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Terminal className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-2.5" />
            <input
              type="text"
              value={customEndpoint}
              onChange={(e) => setCustomEndpoint(e.target.value)}
              placeholder={t.settings.hostInputPlaceholder}
              className="w-full bg-surface-secondary/60 border border-border/70 rounded-lg pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-hidden focus:border-primary font-mono transition-colors shadow-2xs"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-medium transition-colors shadow-xs shrink-0"
          >
            {t.settings.connectHost}
          </button>
          {selectedHost !== "localhost" && (
            <button
              type="button"
              onClick={handleResetToLocal}
              className="px-2.5 py-1.5 bg-surface hover:bg-surface-secondary border border-border/70 text-muted-foreground hover:text-foreground rounded-lg text-xs font-medium transition-colors flex items-center space-x-1 shadow-xs shrink-0"
              title={t.settings.resetLocalHost}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.settings.resetLocalHost}</span>
            </button>
          )}
        </form>
      </div>

      <div className="bg-surface/80 backdrop-blur-sm border border-border/70 rounded-xl p-4 space-y-3 shadow-xs">
        <div className="flex items-center space-x-2">
          <Keyboard className="w-4 h-4 text-primary" />
          <h2 className="text-xs font-semibold text-muted-foreground/80 uppercase tracking-wider">
            {t.settings.shortcutsSection}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {shortcuts.map((shortcut) => (
            <div
              key={shortcut.key}
              className="bg-surface-secondary/50 p-2.5 rounded-lg border border-border/60 flex items-center justify-between"
            >
              <span className="text-muted-foreground text-xs">
                {shortcut.action}
              </span>
              <kbd className="px-2 py-0.5 rounded-md bg-surface text-foreground border border-border/70 text-2xs font-mono shadow-2xs">
                {shortcut.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface/80 backdrop-blur-sm border border-border/70 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-surface-secondary border border-border/60 flex items-center justify-center overflow-hidden shadow-xs">
            <img
              src="/ilc-logo.png"
              alt="ILC"
              className="w-5 h-5 rounded object-contain"
            />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-foreground">
                {t.settings.aboutTitle}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-secondary border border-border/60 text-muted-foreground">
                v{appVersion}
              </span>
            </div>
            <div className="text-[10px] text-muted-foreground font-mono">
              {t.settings.aboutSubtitle}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {updateCheckStatus === "upToDate" && (
            <span className="text-2xs text-status-running font-medium">
              {t.settings.updates.upToDate}
            </span>
          )}
          {updateCheckStatus === "error" && (
            <span className="text-2xs text-status-stopped font-medium">
              {t.settings.updates.error}
            </span>
          )}
          {updateCheckStatus === "available" && updateInfo ? (
            <button
              onClick={() => openExternalUpdateUrl(updateInfo.downloadUrl)}
              className="flex items-center space-x-1.5 px-2.5 py-1 bg-primary hover:bg-primary-hover text-white rounded-lg text-2xs font-medium transition-colors cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>
                {t.settings.updates.downloadButton} (v{updateInfo.latestVersion})
              </span>
            </button>
          ) : (
            <button
              onClick={handleCheckUpdates}
              disabled={updateCheckStatus === "checking"}
              className="flex items-center space-x-1.5 px-2.5 py-1 bg-surface-secondary/70 hover:bg-surface-secondary border border-border/60 text-foreground rounded-lg text-2xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3 h-3 ${
                  updateCheckStatus === "checking" ? "animate-spin" : ""
                }`}
              />
              <span>
                {updateCheckStatus === "checking"
                  ? t.settings.updates.checking
                  : t.settings.updates.checkButton}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
