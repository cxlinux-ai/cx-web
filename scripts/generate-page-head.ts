import { writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { buildShellPages, renderShellPagesModule } from "../shared/page-head-build";

/**
 * Writes shared/page-head.generated.ts. Commit the output, as with generate-howto.ts:
 * client/src/lib/page-head.test.ts fails if it drifts from the sources.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pages = buildShellPages(ROOT);
writeFileSync(join(ROOT, "shared", "page-head.generated.ts"), renderShellPagesModule(pages));
console.log(`✓ shared/page-head.generated.ts (${Object.keys(pages).length} pages)`);
