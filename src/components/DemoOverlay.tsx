import { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { DemoScene } from '../data/demoStoryboard.ts';

interface DemoOverlayProps {
  started: boolean;
  isPlaying: boolean;
  hideControls: boolean;
  sceneIndex: number;
  totalScenes: number;
  scene: DemoScene;
  elapsedSec: number;
  totalSec: number;
  onStart: () => void;
  onTogglePlay: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onRestart: () => void;
  onToggleHideControls: () => void;
  onExit: () => void;
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function DemoOverlay({
  started,
  isPlaying,
  hideControls,
  sceneIndex,
  totalScenes,
  scene,
  elapsedSec,
  totalSec,
  onStart,
  onTogglePlay,
  onPrevScene,
  onNextScene,
  onRestart,
  onToggleHideControls,
  onExit,
}: DemoOverlayProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExit();
        return;
      }
      if (!started) return;
      if (e.key === ' ') {
        e.preventDefault();
        onTogglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNextScene();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrevScene();
      } else if (e.key.toLowerCase() === 'h') {
        onToggleHideControls();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    started,
    onExit,
    onTogglePlay,
    onNextScene,
    onPrevScene,
    onToggleHideControls,
  ]);

  if (!started) {
    return (
      <div className="fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[2px] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-surface border border-hairline rounded-lg p-7 space-y-5 shadow-lg">
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-ochre">
              Silent Walkthrough · 2:00 Total
            </div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Ready to Record Lacuna
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              This silent 2-minute tour steps automatically through multi-angle search, side-by-side comparison, the Method × Domain coverage matrix, live verification, cited research gaps, and proposal drafting with clean on-screen captions.
            </p>
          </div>

          <div className="border-y border-hairline py-3.5 text-xs text-ink-muted space-y-1.5">
            <div>
              <span className="font-medium text-ink">1.</span> Start your screen recorder (OBS, Loom, or QuickTime).
            </div>
            <div>
              <span className="font-medium text-ink">2.</span> Press <span className="font-mono text-ink">H</span> during playback to hide player buttons for a spotless capture.
            </div>
            <div>
              <span className="font-medium text-ink">3.</span> Press <span className="font-mono text-ink">Space</span> to pause or <span className="font-mono text-ink">Esc</span> to exit anytime.
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExit}
              className="px-3.5 py-2 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
            >
              Return to App
            </button>
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-forest hover:bg-forest-hover rounded-md transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Start 2:00 Silent Demo</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPct = Math.min(100, Math.max(0, (elapsedSec / totalSec) * 100));

  return (
    <>
      {/* Editorial Silent Caption Card (Bottom Center) */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-2rem)] max-w-2xl pointer-events-none">
        <div className="bg-ink/95 text-paper rounded-lg overflow-hidden shadow-xl border border-white/10">
          <div className="h-1 w-full bg-white/15">
            <div
              className="h-full bg-ochre-wash transition-[width] duration-300 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="px-5 py-4 space-y-1">
            <div className="flex items-center justify-between gap-3 text-[11px] text-stone-300">
              <span className="font-mono tracking-wide">{scene.kicker}</span>
              <span className="font-mono tabular-nums">
                {formatTime(elapsedSec)} / {formatTime(totalSec)}
              </span>
            </div>
            <div className="font-serif text-lg sm:text-xl font-semibold text-white leading-snug">
              {scene.headline}
            </div>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              {scene.subline}
            </p>
          </div>
        </div>
      </div>

      {/* Discreet Playback Controls (Top Right — press H to hide completely while recording) */}
      {!hideControls ? (
        <div className="fixed bottom-5 right-5 z-[75] hidden sm:flex items-center gap-1 bg-surface/95 backdrop-blur-xs border border-hairline rounded-md px-2 py-1.5 shadow-md text-xs text-ink">
          <button
            type="button"
            onClick={onPrevScene}
            disabled={sceneIndex === 0}
            aria-label="Previous scene"
            className="p-1.5 text-ink-muted hover:text-ink disabled:opacity-35 rounded"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause demo' : 'Play demo'}
            className="p-1.5 text-ink hover:text-forest rounded"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={onNextScene}
            disabled={sceneIndex >= totalScenes - 1}
            aria-label="Next scene"
            className="p-1.5 text-ink-muted hover:text-ink disabled:opacity-35 rounded"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] text-ink-subtle px-1 tabular-nums">
            {sceneIndex + 1}/{totalScenes}
          </span>
          <button
            type="button"
            onClick={onRestart}
            title="Restart demo"
            aria-label="Restart demo"
            className="p-1.5 text-ink-muted hover:text-ink rounded"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleHideControls}
            title="Hide controls for clean recording (H)"
            aria-label="Hide controls"
            className="p-1.5 text-ink-muted hover:text-ink rounded"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onExit}
            title="Exit demo mode (Esc)"
            aria-label="Exit demo mode"
            className="p-1.5 text-ink-muted hover:text-red-700 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onToggleHideControls}
          title="Show demo controls (H)"
          aria-label="Show demo controls"
          className="fixed bottom-3 right-3 z-[75] p-1.5 text-ink-subtle/40 hover:text-ink bg-transparent rounded transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      )}
    </>
  );
}
