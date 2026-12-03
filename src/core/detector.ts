export type UiSignal =
  | { kind: 'Foreground'; pkg: string; cls: string | null; t: number }
  | {
      kind: 'Scrolled';
      fromIndex: number;
      toIndex: number;
      itemCount: number;
      deltaY: number;
      scrollY: number;
      sourceId: string | null;
      sourceClass: string | null;
      t: number;
    }
  | { kind: 'WindowState'; cls: string | null; rootDescHash: number; t: number }
  | { kind: 'Selected'; sourceId: string | null; t: number };

export type Decision =
  | { kind: 'Ignore' }
  | { kind: 'EnterReels' }
  | { kind: 'ExitReels' }
  | { kind: 'ReelConfirmed'; key: number; strategyId: string };

export const ReelsContext = {
  PACKAGE: 'com.instagram.android',
  YOUTUBE_PACKAGE: 'com.google.android.youtube',
  PAGER_ID: 'com.instagram.android:id/clips_viewer_view_pager',
  REELS_TAB_ID: 'com.instagram.android:id/clips_tab',
  YOUTUBE_PAGER_ID: 'com.google.android.youtube:id/reel_recycler',
  YOUTUBE_STRATEGY_ID: 'index-v1@com.google.android.youtube',
  INSTAGRAM_STRATEGY_ID: 'index-v1@com.instagram.android',

  isTrackedPackage(pkg: string | null): boolean {
    return pkg === this.PACKAGE || pkg === this.YOUTUBE_PACKAGE;
  },

  packageFromSource(sourceId: string | null): string | null {
    if (!sourceId) return null;
    if (sourceId.startsWith(`${this.PACKAGE}:id/`)) return this.PACKAGE;
    if (sourceId.startsWith(`${this.YOUTUBE_PACKAGE}:id/`)) return this.YOUTUBE_PACKAGE;
    return null;
  },

  isYouTubeSource(sourceId: string | null): boolean {
    return sourceId?.startsWith(`${this.YOUTUBE_PACKAGE}:id/`) ?? false;
  },

  isPager(sourceId: string | null, sourceClass: string | null = null, deltaY = 0): boolean {
    if (
      sourceId === this.PAGER_ID ||
      sourceId === this.YOUTUBE_PAGER_ID ||
      sourceId === `${this.YOUTUBE_PACKAGE}:id/reel_watch_fragment_root`
    ) {
      return true;
    }
    if (!this.isYouTubeSource(sourceId)) return false;
    const id = (sourceId ?? '').toLowerCase();
    const cls = (sourceClass ?? '').toLowerCase();
    const shortView = id.includes('reel') || id.includes('short');
    const scrollContainer =
      cls.includes('recyclerview') || cls.includes('viewpager') || cls.includes('scrollview');
    return shortView && (scrollContainer || deltaY !== 0);
  },

  isReelsTab(sourceId: string | null): boolean {
    return sourceId === this.REELS_TAB_ID;
  },

  isOtherTab(sourceId: string | null): boolean {
    if (!sourceId || sourceId === this.REELS_TAB_ID) return false;
    return /^com\.instagram\.android:id\/\w+_tab$/.test(sourceId);
  },

  isHostWindow(cls: string | null): boolean {
    return cls === 'com.instagram.mainactivity.InstagramMainActivity';
  },

  isOverlay(pkg: string, cls: string | null): boolean {
    return (
      (pkg === 'com.android.systemui' || pkg === 'com.reeltracker') &&
      cls !== 'com.reeltracker.ui.MainActivity'
    );
  },
};

interface FeedState {
  seen: Set<number>;
  epoch: number;
  lastIndex: number;
  lastItemCount: number;
  lastYouTubeSwipeAt: number | null;
  youtubeSequence: number;
}

const EPOCH_STRIDE = 100_000;
const YOUTUBE_SWIPE_DEBOUNCE_MS = 700;

export class IndexStrategy {
  readonly id = 'index-v1';
  private feeds = new Map<string, FeedState>();

  supports(recent: UiSignal[]): boolean {
    for (let i = recent.length - 1; i >= 0; i--) {
      const sig = recent[i];
      if (sig.kind === 'Scrolled' && ReelsContext.isPager(sig.sourceId, sig.sourceClass, sig.deltaY)) {
        const youtube = ReelsContext.packageFromSource(sig.sourceId) === ReelsContext.YOUTUBE_PACKAGE;
        return youtube ? sig.deltaY !== 0 : sig.toIndex >= 0 && sig.itemCount >= 0;
      }
    }
    return false;
  }

  accept(signal: Extract<UiSignal, { kind: 'Scrolled' }>): Decision {
    const app = ReelsContext.packageFromSource(signal.sourceId);
    if (!app) return { kind: 'ExitReels' };

    let state = this.feeds.get(app);
    if (!state) {
      state = {
        seen: new Set<number>(),
        epoch: 0,
        lastIndex: -1,
        lastItemCount: -1,
        lastYouTubeSwipeAt: null,
        youtubeSequence: 0,
      };
      this.feeds.set(app, state);
    }

    if (app === ReelsContext.YOUTUBE_PACKAGE) {
      if (signal.deltaY === 0) return { kind: 'Ignore' };
      if (
        state.lastYouTubeSwipeAt !== null &&
        signal.t - state.lastYouTubeSwipeAt < YOUTUBE_SWIPE_DEBOUNCE_MS
      ) {
        return { kind: 'Ignore' };
      }
      state.lastYouTubeSwipeAt = signal.t;
      state.youtubeSequence += 1;
      return {
        kind: 'ReelConfirmed',
        key: state.epoch * EPOCH_STRIDE + state.youtubeSequence,
        strategyId: `${this.id}@${app}`,
      };
    }

    if (signal.toIndex < 0 || signal.itemCount < 0) return { kind: 'ExitReels' };
    if (signal.fromIndex >= 0 && signal.fromIndex !== signal.toIndex) return { kind: 'Ignore' };

    if (signal.itemCount < state.lastItemCount && signal.toIndex < state.lastIndex) {
      state.epoch += 1;
      state.seen.clear();
    }
    state.lastItemCount = signal.itemCount;
    state.lastIndex = signal.toIndex;

    if (state.seen.has(signal.toIndex)) return { kind: 'Ignore' };
    state.seen.add(signal.toIndex);
    return {
      kind: 'ReelConfirmed',
      key: state.epoch * EPOCH_STRIDE + signal.toIndex,
      strategyId: `${this.id}@${app}`,
    };
  }

  reset(): void {
    this.feeds.clear();
  }
}

export class Detector {
  inReels = false;
  activePackage: string | null = null;
  private strategy = new IndexStrategy();
  private pinned = false;
  private recent: UiSignal[] = [];
  private readonly maxRecent = 40;

  reset(): void {
    this.inReels = false;
    this.activePackage = null;
    this.pinned = false;
    this.recent = [];
    this.strategy.reset();
  }

  accept(signal: UiSignal): Decision[] {
    if (this.recent.length >= this.maxRecent) this.recent.shift();
    this.recent.push(signal);

    switch (signal.kind) {
      case 'Foreground': {
        if (ReelsContext.isOverlay(signal.pkg, signal.cls)) return [];
        if (ReelsContext.isTrackedPackage(signal.pkg)) {
          return this.inReels && this.activePackage !== signal.pkg ? this.exit() : [];
        }
        return this.exit();
      }
      case 'WindowState': {
        if (this.activePackage === ReelsContext.PACKAGE && !ReelsContext.isHostWindow(signal.cls)) {
          return this.exit();
        }
        return [];
      }
      case 'Selected': {
        if (ReelsContext.isReelsTab(signal.sourceId)) return this.enter(ReelsContext.PACKAGE);
        if (ReelsContext.isOtherTab(signal.sourceId) && this.activePackage === ReelsContext.PACKAGE) {
          return this.exit();
        }
        return [];
      }
      case 'Scrolled': {
        return this.onScroll(signal);
      }
    }
  }

  private onScroll(s: Extract<UiSignal, { kind: 'Scrolled' }>): Decision[] {
    const sourcePackage = ReelsContext.packageFromSource(s.sourceId);

    if (!ReelsContext.isPager(s.sourceId, s.sourceClass, s.deltaY)) {
      if (
        sourcePackage === ReelsContext.YOUTUBE_PACKAGE &&
        this.activePackage === ReelsContext.YOUTUBE_PACKAGE
      ) {
        return this.exit();
      }
      return [];
    }

    const app = sourcePackage;
    if (!app) return [];

    const out: Decision[] = [];
    if (!this.inReels) {
      out.push(...this.enter(app));
    } else if (this.activePackage !== app) {
      out.push(...this.exit());
      out.push(...this.enter(app));
    }

    if (!this.pinned) {
      if (this.strategy.supports(this.recent)) {
        this.pinned = true;
      } else {
        out.push(...this.exit());
        return out;
      }
    }

    const d = this.strategy.accept(s);
    if (d.kind === 'ExitReels') {
      out.push(...this.exit());
    } else if (d.kind !== 'Ignore') {
      out.push(d);
    }
    return out;
  }

  private enter(pkg: string): Decision[] {
    if (this.inReels) return [];
    this.inReels = true;
    this.activePackage = pkg;
    this.pinned = false;
    return [{ kind: 'EnterReels' }];
  }

  private exit(): Decision[] {
    if (!this.inReels) return [];
    this.inReels = false;
    this.activePackage = null;
    this.pinned = false;
    return [{ kind: 'ExitReels' }];
  }
}

export interface RecorderEntry {
  signal: UiSignal;
  decisions: Decision[];
}

export class SignalRecorder {
  private buffer: RecorderEntry[] = [];
  private readonly capacity: number;

  constructor(capacity = 2000) {
    this.capacity = capacity;
  }

  record(signal: UiSignal, decisions: Decision[]): void {
    if (this.buffer.length >= this.capacity) {
      this.buffer.shift();
    }
    this.buffer.push({ signal, decisions });
  }

  size(): number {
    return this.buffer.length;
  }

  exportJson(meta: Record<string, string | null> = {}): string {
    const entries = this.buffer.map((entry) => {
      const base: Record<string, unknown> = { t: entry.signal.t, sig: entry.signal.kind };
      switch (entry.signal.kind) {
        case 'Foreground':
          base.pkg = entry.signal.pkg;
          base.cls = entry.signal.cls;
          break;
        case 'WindowState':
          base.cls = entry.signal.cls;
          base.rootDescHash = entry.signal.rootDescHash;
          break;
        case 'Selected':
          base.sourceId = entry.signal.sourceId;
          break;
        case 'Scrolled':
          base.from = entry.signal.fromIndex;
          base.to = entry.signal.toIndex;
          base.count = entry.signal.itemCount;
          base.dy = entry.signal.deltaY;
          base.sy = entry.signal.scrollY;
          base.sourceId = entry.signal.sourceId;
          base.sourceClass = entry.signal.sourceClass;
          break;
      }
      base.decisions = entry.decisions.map((d) =>
        d.kind === 'ReelConfirmed' ? `ReelConfirmed:${d.key}:${d.strategyId}` : d.kind
      );
      return base;
    });

    return JSON.stringify(
      {
        format: 'reel-capture-v1',
        ...meta,
        entries,
      },
      null,
      2
    );
  }
}
