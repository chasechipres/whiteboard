// Turns docs/.video/replay.webm (from `npm run screenshots`) into docs/replay.gif with ffmpeg:
// skips the first seconds while Python loads, plays 2x fast, 800px wide, 10 fps, one shared palette.
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const docs = join(process.cwd(), "docs");
const video = join(docs, ".video", "replay.webm");
if (!existsSync(video)) {
  console.error("No docs/.video/replay.webm. Run `npm run screenshots` first.");
  process.exit(1);
}
const skip = process.env.GIF_SKIP ?? "1.5";
const filters = "setpts=PTS/2,fps=10,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle";
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", skip, "-i", video, "-filter_complex", filters, join(docs, "replay.gif")], { stdio: "inherit" });
rmSync(join(docs, ".video"), { recursive: true, force: true });
console.log("Wrote docs/replay.gif");
