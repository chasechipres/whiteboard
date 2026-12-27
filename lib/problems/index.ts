import type { Problem } from "../types.ts";
import { problem as matchingOrders } from "./matching-orders.ts";
import { problem as calmStretch } from "./calm-stretch.ts";
import { problem as busyRackGroups } from "./busy-rack-groups.ts";
import { problem as mergeWindows } from "./merge-windows.ts";
import { problem as recentCache } from "./recent-cache.ts";
import { problem as configStore } from "./config-store.ts";
import { problem as workQueue } from "./work-queue.ts";

export const PROBLEMS: Problem[] = [
  matchingOrders,
  calmStretch,
  busyRackGroups,
  mergeWindows,
  recentCache,
  configStore,
  workQueue,
];

export function getProblem(id: string): Problem | undefined {
  return PROBLEMS.find((p) => p.id === id);
}
