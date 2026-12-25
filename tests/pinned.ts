//
//  iamngoni.dev
//  pinned.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Property tests with the same cases on every run. A test that fails prints the seed and path of its case.
 * `fc.assert` gives a promise: without `await` a test would pass whatever happens.
 */
import * as fc from "fast-check";

fc.configureGlobal({ seed: 20261225, numRuns: 300 });

export { fc };
