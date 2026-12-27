import type { Problem } from "../types.ts";
import { withSources } from "./sources.ts";
import { problem as matchingOrders } from "./matching-orders.ts";
import { problem as calmStretch } from "./calm-stretch.ts";
import { problem as busyRackGroups } from "./busy-rack-groups.ts";
import { problem as mergeWindows } from "./merge-windows.ts";
import { problem as unclosedBlocks } from "./unclosed-blocks.ts";
import { problem as samePartKits } from "./same-part-kits.ts";
import { problem as smudgedBadge } from "./smudged-badge.ts";
import { problem as longestCableRun } from "./longest-cable-run.ts";
import { problem as noisiestServices } from "./noisiest-services.ts";
import { problem as bypassGains } from "./bypass-gains.ts";
import { problem as wrappedLog } from "./wrapped-log.ts";
import { problem as nightlyLimit } from "./nightly-limit.ts";
import { problem as startupOrder } from "./startup-order.ts";
import { problem as testedSettings } from "./tested-settings.ts";
import { problem as firmwareSpread } from "./firmware-spread.ts";
import { problem as dockingBays } from "./docking-bays.ts";
import { problem as nextBusierHour } from "./next-busier-hour.ts";
import { problem as sharedLead } from "./shared-lead.ts";
import { problem as menuToText } from "./menu-to-text.ts";
import { problem as convoyFlip } from "./convoy-flip.ts";
import { problem as mergeShardFeeds } from "./merge-shard-feeds.ts";
import { problem as liveMedian } from "./live-median.ts";
import { problem as splitHashtag } from "./split-hashtag.ts";
import { problem as bestPaidBookings } from "./best-paid-bookings.ts";
import { problem as peakWindow } from "./peak-window.ts";
import { problem as keypadTrace } from "./keypad-trace.ts";
import { problem as bestExchange } from "./best-exchange.ts";
import { problem as rafflePool } from "./raffle-pool.ts";
import { problem as commandBar } from "./command-bar.ts";
import { problem as recentCache } from "./recent-cache.ts";
import { problem as configStore } from "./config-store.ts";
import { problem as workQueue } from "./work-queue.ts";
import { problem as lineUpBoard } from "./line-up-board.ts";
import { problem as creditLedger } from "./credit-ledger.ts";
import { problem as tinyTables } from "./tiny-tables.ts";
import { problem as linkedCells } from "./linked-cells.ts";
import { problem as durableNotes } from "./durable-notes.ts";
import { problem as siteCrawler } from "./site-crawler.ts";
import { problem as requestLimiter } from "./request-limiter.ts";
import { problem as usageBill } from "./usage-bill.ts";
import { problem as paymentMatcher } from "./payment-matcher.ts";
import { problem as undoStore } from "./undo-store.ts";
import { problem as pathWalker } from "./path-walker.ts";
import { problem as resumableReader } from "./resumable-reader.ts";

export const PROBLEMS: Problem[] = [
  matchingOrders,
  calmStretch,
  busyRackGroups,
  mergeWindows,
  unclosedBlocks,
  samePartKits,
  smudgedBadge,
  longestCableRun,
  noisiestServices,
  bypassGains,
  wrappedLog,
  nightlyLimit,
  startupOrder,
  testedSettings,
  firmwareSpread,
  dockingBays,
  nextBusierHour,
  sharedLead,
  menuToText,
  convoyFlip,
  mergeShardFeeds,
  liveMedian,
  splitHashtag,
  bestPaidBookings,
  peakWindow,
  keypadTrace,
  bestExchange,
  rafflePool,
  commandBar,
  recentCache,
  configStore,
  workQueue,
  lineUpBoard,
  creditLedger,
  tinyTables,
  linkedCells,
  durableNotes,
  siteCrawler,
  requestLimiter,
  usageBill,
  paymentMatcher,
  undoStore,
  pathWalker,
  resumableReader,
].map(withSources);

export function getProblem(id: string): Problem | undefined {
  return PROBLEMS.find((p) => p.id === id);
}
