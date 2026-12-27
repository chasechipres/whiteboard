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
import { problem as recentCache } from "./recent-cache.ts";
import { problem as configStore } from "./config-store.ts";
import { problem as workQueue } from "./work-queue.ts";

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
  recentCache,
  configStore,
  workQueue,
].map(withSources);

export function getProblem(id: string): Problem | undefined {
  return PROBLEMS.find((p) => p.id === id);
}
