import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SHARED_THEME_ASSETS = [
    ["src/styles/theme.css", "resource/theme.css"],
    ["src/styles/rcitrat/tokens.css", "resource/rcitrat/tokens.css"],
    ["src/styles/rcitrat/surfaces.css", "resource/rcitrat/surfaces.css"],
    ["src/styles/rcitrat/icons.css", "resource/rcitrat/icons.css"],
    ["src/scripts/rcitrat/color.js", "resource/rcitrat/color.js"],
    ["src/scripts/rcitrat/icons.js", "resource/rcitrat/icons.js"],
    ["src/scripts/rcitrat/site.js", "resource/rcitrat/site.js"],
    ["src/scripts/theme.js", "resource/theme.js"]
];

export function exportSharedThemeAssets() {
    let rootDir = process.cwd();
    return {
        name: "export-shared-theme-assets",
        hooks: {
            "astro:config:done": ({ config }) => {
                rootDir = fileURLToPath(config.root);
            },
            "astro:build:done": async ({ dir }) => {
                const outDir = fileURLToPath(dir);
                for (const [srcRel, destRel] of SHARED_THEME_ASSETS) {
                    const srcPath = path.join(rootDir, srcRel);
                    const destPath = path.join(outDir, destRel);
                    await mkdir(path.dirname(destPath), { recursive: true });
                    await copyFile(srcPath, destPath);
                }
            }
        }
    };
}
