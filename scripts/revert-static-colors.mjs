/**
 * Revert dynamic theme: ThemeContext / palettes / buildStyles → static Theme/colors.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) {
      if (name === "node_modules" || name === "Pods") continue;
      walk(p, out);
    } else if (/\.(tsx|ts)$/.test(name)) out.push(p);
  }
  return out;
}

function relToColors(fromFile) {
  let rel = path.relative(path.dirname(fromFile), path.join(SRC, "Theme", "colors.ts"));
  if (!rel.startsWith(".")) rel = "./" + rel;
  return rel.replace(/\\/g, "/").replace(/\.ts$/, "");
}

function processFile(absPath) {
  let s = fs.readFileSync(absPath, "utf8");
  const orig = s;

  if (
    !s.includes("ThemeContext") &&
    !s.includes("useThemeColors") &&
    !s.includes("AppColorPalette")
  ) {
    return false;
  }

  const imp = relToColors(absPath);

  s = s.replace(/\r\n/g, "\n");
  s = s.replace(/\nimport type \{ AppColorPalette \} from "[^"]+";\n/g, "\n");
  s = s.replace(/^import type \{ AppColorPalette \} from "[^"]+";\n/gm, "");

  s = s.replace(
    /import \{ useThemeColors \} from "[^"]*Theme\/ThemeContext";\n/g,
    `import { Colors } from "${imp}";\n`,
  );

  s = s.replace(/^\s*const Colors = useThemeColors\(\);\n/gm, "");

  s = s.replace(
    /^\s*const styles = useMemo\(\(\) => buildStyles\(Colors\), \[[^\]]*\]\);\n/gm,
    "",
  );
  s = s.replace(
    /^\s*const chartStyles = useMemo\(\(\) => buildChartStyles\(Colors\), \[[^\]]*\]\);\n/gm,
    "",
  );
  s = s.replace(
    /^\s*const styles = useMemo\(\(\) => buildStatsStyles\(Colors\), \[[^\]]*\]\);\n/gm,
    "",
  );

  s = s.replace(
    /const buildChartStyles = \(Colors: AppColorPalette\) =>\n\s*StyleSheet\.create\(\{/g,
    "const chartStyles = StyleSheet.create({",
  );
  s = s.replace(
    /const buildChartStyles = \(Colors: AppColorPalette\) => StyleSheet\.create\(\{/g,
    "const chartStyles = StyleSheet.create({",
  );
  s = s.replace(
    /const buildStatsStyles = \(Colors: AppColorPalette\) =>\n\s*StyleSheet\.create\(\{/g,
    "const styles = StyleSheet.create({",
  );
  s = s.replace(
    /const buildStatsStyles = \(Colors: AppColorPalette\) => StyleSheet\.create\(\{/g,
    "const styles = StyleSheet.create({",
  );

  s = s.replace(
    /const buildStyles = \(Colors: AppColorPalette\) =>\n\s*StyleSheet\.create\(\{/g,
    "const styles = StyleSheet.create({",
  );
  s = s.replace(
    /const buildStyles = \(Colors: AppColorPalette\) => StyleSheet\.create\(\{/g,
    "const styles = StyleSheet.create({",
  );

  s = s.replace(/const getTagMeta = \(Colors: AppColorPalette\)/g, "const getTagMeta = ()");
  s = s.replace(/getTagMeta\(Colors\)/g, "getTagMeta()");

  if (s !== orig) {
    fs.writeFileSync(absPath, s);
    return true;
  }
  return false;
}

// Also Route folder
let n = 0;
for (const f of walk(SRC)) {
  if (processFile(f)) {
    n++;
    console.log(path.relative(ROOT, f));
  }
}
const routeFile = path.join(ROOT, "src", "Route", "StackScreen.tsx");
if (fs.existsSync(routeFile) && processFile(routeFile)) {
  n++;
  console.log("src/Route/StackScreen.tsx");
}
console.log("patched", n);
