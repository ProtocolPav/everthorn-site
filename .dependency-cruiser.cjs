// Import rules for the feature-folder layout described in AGENTS.md ("Where code goes").
// Run with `bun run check:deps`. Each rule's comment is the message you see when it fails.

const FEATURE = "^src/components/features/";
const SHARED = "^src/(lib|hooks|config|types)/|^src/components/(common|ui|admin|editor)/";

/** Files outside features/rollback that may import it. Keep in step with AGENTS.md "Rollback is temporary". */
const ROLLBACK_ENTRY_POINTS = [
    "^src/components/features/rollback/",
    "^src/routes/\\(no-layout\\)/rollback\\.",
    "^src/routes/admin/rollback\\.tsx$",
    "^src/routes/api/rollback/",
    "^src/routes/__root\\.tsx$",
    "^src/routes/_main/index\\.tsx$",
    "^tests/rollback/",
];

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
    forbidden: [
        {
            name: "shared-imports-feature",
            severity: "error",
            comment:
                "Shared code (src/lib, src/hooks, src/config, components/common, ui, admin, editor) must not import a feature. " +
                "Move the shared file into that feature, or move what it needs out of the feature into shared code.",
            from: { path: SHARED },
            to: { path: FEATURE },
        },
        {
            name: "feature-imports-other-feature-internals",
            severity: "error",
            comment:
                "A feature must not use another feature's lib/, hooks/, config/, schemas/ or types. " +
                "If the code is about that other feature, move it there; if it is generic, move it to src/lib, src/hooks or src/config.",
            from: { path: `${FEATURE}([^/]+)/`, pathNot: `${FEATURE}rollback/` },
            to: {
                path: `${FEATURE}([^/]+)/(lib|hooks|config|schemas)/|${FEATURE}([^/]+)/types\\.d\\.ts$`,
                pathNot: `${FEATURE}$1/`,
            },
        },
        {
            name: "imports-rollback",
            severity: "error",
            comment:
                "Rollback is temporary. Only its routes, the prewarm in __root.tsx and the landing section may import it. " +
                "Move the part you need out to shared code instead (see AGENTS.md, 'Rollback is temporary').",
            from: { pathNot: ROLLBACK_ENTRY_POINTS },
            to: { path: `${FEATURE}rollback/` },
        },
    ],
    options: {
        doNotFollow: { path: "node_modules" },
        exclude: { path: "^src/routeTree\\.gen\\.ts$" },
        tsConfig: { fileName: "tsconfig.json" },
        tsPreCompilationDeps: true,
        enhancedResolveOptions: {
            exportsFields: ["exports"],
            conditionNames: ["import", "require", "node", "default", "types"],
            extensions: [".ts", ".tsx", ".js", ".jsx", ".d.ts"],
        },
    },
};
