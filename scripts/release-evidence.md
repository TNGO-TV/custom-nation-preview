# Offline release review

Run `node /path/to/checkout/scripts/release-evidence.mjs review` in an isolated evidence directory. The command reads files only. Run `rollback` in place of `review` to check the prior file set without a registry or candidate build. Neither command invokes a deployment, a browser or a rollback.

Supply **expected.json** from an independent, trusted source. It contains the shipping ref, worker name, candidate commit SHA in `sha`, prior commit SHA in `previous`, and `pins` with two complete maps named `candidate` and `rollback`. Each maps relative paths to lowercase SHA-256 hashes covering every regular file including media and tools. Place the two corresponding directories alongside the JSON. Missing, altered, extra and symbolic-link files fail verification.

Supply **evidence.json** with those four identity fields from observed run metadata. Review mode also requires boolean results for tests, types, lint, build, schema and registry, plus complete before and after arrays of {route, viewport, ok} from the smoke inventory. The test fixture shows the format. Exit 1 blocks incomplete evidence or a new failure in either viewport. Existing failures stay visible separately.

This is an offline comparison. It cannot establish who issued a manifest, whether the supplied checks actually ran, whether a prior build is data-compatible, or which Worker version is active. Keep protected ref, independent provenance, schema recovery, release authorization and actual workflow enforcement separate. Never derive expected hashes from the files under review.
