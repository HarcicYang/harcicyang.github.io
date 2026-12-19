import { defineConfig, passthroughImageService } from "astro/config";
import { remarkMermaid } from "./src/lib/remark-mermaid.mjs";
import { exportSharedThemeAssets } from "./src/lib/export-shared-assets.mjs";

export default defineConfig({
    site: "https://harcic.is-a.dev",
    output: "static",
    build: {
        format: "preserve"
    },
    integrations: [exportSharedThemeAssets()],
    image: {
        service: passthroughImageService()
    },
    markdown: {
        gfm: true,
        remarkPlugins: [remarkMermaid],
        shikiConfig: {
            theme: "css-variables",
            langAlias: {
                conf: "nginx",
                terminaloutput: "plaintext"
            }
        }
    }
});
