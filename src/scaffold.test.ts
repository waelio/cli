import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { scaffoldFromBlueprint } from "./scaffold.js";

test("scaffoldFromBlueprint generates Next.js + NestJS files with blueprint config", async () => {
    const outRoot = await mkdtemp(path.join(os.tmpdir(), "waelio-scaffold-next-"));

    try {
        const result = await scaffoldFromBlueprint({
            outRoot,
            initGit: false,
            blueprint: {
                projectName: 'Acme "Dental" & Care',
                slug: "acme-dental",
                selections: {
                    selectedPages: ["Home", "About", "Terms & Conditions"],
                    selectedFeatures: ["SEO", "Booking"],
                    selectedLocales: ["en", "ar"],
                },
            },
        });

        assert.equal(result.slug, "acme-dental");
        assert.equal(result.pageCount, 3);

        const layout = await readFile(path.join(result.outDir, "frontend/app/layout.tsx"), "utf8");
        assert.match(layout, /title: "Acme \\"Dental\\" & Care"/);
        assert.match(layout, /Terms &amp; Conditions/);

        const frontendConfig = await readFile(path.join(result.outDir, "frontend/blueprint.config.ts"), "utf8");
        assert.match(frontendConfig, /"ar"/);

        const backendMain = await readFile(path.join(result.outDir, "backend/src/main.ts"), "utf8");
        assert.match(backendMain, /from "\.\/app\.module";/);
        assert.doesNotMatch(backendMain, /app\.module\.js/);
    } finally {
        await rm(outRoot, { recursive: true, force: true });
    }
});

test("scaffoldFromBlueprint scaffolds multi-framework Vue frontend from templates", async () => {
    const outRoot = await mkdtemp(path.join(os.tmpdir(), "waelio-scaffold-vue-"));

    try {
        const result = await scaffoldFromBlueprint({
            outRoot,
            initGit: false,
            blueprint: {
                projectName: "Vue Studio",
                slug: "vue-studio",
                selections: {
                    selectedPages: ["Home"],
                    selectedFeatures: ["Auth"],
                    selectedIntegrations: ["Vue"],
                },
            },
        });

        const pkg = JSON.parse(
            await readFile(path.join(result.outDir, "frontend/package.json"), "utf8"),
        ) as { name: string };
        assert.equal(pkg.name, "vue-studio-frontend");

        const appVue = await readFile(path.join(result.outDir, "frontend/src/App.vue"), "utf8");
        assert.match(appVue, /Vue Studio/);
        assert.match(appVue, /vue-studio@example\.com/);
    } finally {
        await rm(outRoot, { recursive: true, force: true });
    }
});
