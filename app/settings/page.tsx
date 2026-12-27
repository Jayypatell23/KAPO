"use client";

import { Maximize2, RotateCcw, Sliders } from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/ui/Footer";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { Navbar } from "@/components/ui/Navbar";
import type { DaylightMode, GraphicsQuality, JoystickPosition } from "@/types/game";

export default function SettingsPage() {
  const { settings, updateSettings, resetSettings } = usePlayerStore();

  const toggleFullscreen = async () => {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Unsupported on iOS Safari outside PWA standalone
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-brand via-navy-deep to-navy-deep text-white">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-marigold-brand">
              Preferences
            </p>
            <h1 className="mt-1 flex items-center gap-2 font-display text-3xl font-black sm:text-4xl">
              <Sliders className="h-7 w-7 text-marigold-brand" /> Settings
            </h1>
          </div>
          <Button variant="secondary" size="sm" onClick={resetSettings}>
            <RotateCcw className="h-4 w-4" /> Reset Defaults
          </Button>
        </div>

        <div className="space-y-5">
          {/* Audio */}
          <GlassPanel className="p-6">
            <h2 className="font-display text-lg font-black">Audio</h2>
            <div className="mt-4 space-y-4">
              <label className="flex items-center justify-between text-sm font-semibold">
                <span>Mute All Audio</span>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => updateSettings({ muted: e.target.checked })}
                  className="h-5 w-5 accent-saffron-brand"
                />
              </label>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-sky-pale">
                  <span>Music &amp; Festival Rhythm</span>
                  <span>{Math.round(settings.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) => updateSettings({ musicVolume: Number(e.target.value) })}
                  className="w-full accent-saffron-brand"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-sky-pale">
                  <span>Sound Effects &amp; Wind</span>
                  <span>{Math.round(settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
                  className="w-full accent-saffron-brand"
                />
              </div>
            </div>
          </GlassPanel>

          {/* Graphics & Sky */}
          <GlassPanel className="p-6">
            <h2 className="font-display text-lg font-black">Graphics &amp; Sky</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sky-pale/80">
                  Quality Tier
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["low", "medium", "high"] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => updateSettings({ graphicsQuality: q })}
                      className={`rounded-xl border py-2 text-xs font-bold uppercase transition ${
                        settings.graphicsQuality === q
                          ? "border-marigold-brand bg-saffron-brand/25 text-white"
                          : "border-white/15 bg-white/5 text-white/75"
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sky-pale/80">
                  Ahmedabad Daylight
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["morning", "noon", "golden"] as DaylightMode[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => updateSettings({ daylightMode: d })}
                      className={`rounded-xl border py-2 text-xs font-bold capitalize transition ${
                        settings.daylightMode === d
                          ? "border-sky-bright bg-sky-brand/25 text-white"
                          : "border-white/15 bg-white/5 text-white/75"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm font-semibold">
                <span>Performance Mode (Low GPU)</span>
                <input
                  type="checkbox"
                  checked={settings.performanceMode}
                  onChange={(e) => updateSettings({ performanceMode: e.target.checked })}
                  className="h-5 w-5 accent-saffron-brand"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm font-semibold">
                <span>Show FPS Counter</span>
                <input
                  type="checkbox"
                  checked={settings.showFps}
                  onChange={(e) => updateSettings({ showFps: e.target.checked })}
                  className="h-5 w-5 accent-saffron-brand"
                />
              </label>
            </div>
          </GlassPanel>

          {/* Controls */}
          <GlassPanel className="p-6">
            <h2 className="font-display text-lg font-black">Controls &amp; Display</h2>
            <div className="mt-4 space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-sky-pale">
                  <span>Control Sensitivity</span>
                  <span>{settings.controlSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.1}
                  value={settings.controlSensitivity}
                  onChange={(e) =>
                    updateSettings({ controlSensitivity: Number(e.target.value) })
                  }
                  className="w-full accent-saffron-brand"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-sky-pale">
                  <span>Camera Sensitivity</span>
                  <span>{settings.cameraSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.1}
                  value={settings.cameraSensitivity}
                  onChange={(e) =>
                    updateSettings({ cameraSensitivity: Number(e.target.value) })
                  }
                  className="w-full accent-saffron-brand"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-semibold">Mobile Joystick Mode</span>
                  <p className="text-xs text-sky-pale/70">
                    Floating spawns under your thumb; Fixed stays in bottom-left.
                  </p>
                </div>
                <div className="flex gap-2">
                  {(["floating", "fixed"] as JoystickPosition[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateSettings({ joystickPosition: m })}
                      className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold capitalize ${
                        settings.joystickPosition === m
                          ? "border-marigold-brand bg-saffron-brand/25 text-white"
                          : "border-white/15 bg-white/5 text-white/75"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <Button variant="secondary" size="sm" onClick={toggleFullscreen}>
                  <Maximize2 className="h-4 w-4" /> Toggle Fullscreen
                </Button>
              </div>
            </div>
          </GlassPanel>
        </div>
      </main>

      <Footer />
    </div>
  );
}
