/** ADR0014 §11.2 oracle DATA, independent of helper imports, execution and archives. */
import { createHash } from 'node:crypto';

export const postgresJsTypesMember = 'compat/drizzle-rc5-postgres-js-types.mjs';
export const postgresJsTypesRecipeSha256 = 'de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa';
export const postgresJsTypesRecipe = {
  format: 1, id: 'drizzle-rc5-postgres-js-session-v1', packageName: 'drizzle-orm', version: '1.0.0-rc.5',
  resolved: 'https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz',
  integrity: 'sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==',
  files: [
    { path: 'postgres-js/session.d.ts', beforeBytes: 2528, beforeSha256: 'a6d59ed5446d25f2e71ad7c8be0210e44bb2f55be115415ee39ffabce99fad1b', afterBytes: 2545, afterSha256: '985821e23d012e672f22f7bebf3fef67a7dd7968ecc3d35d055fac12eb6a0cb1' },
    { path: 'postgres-js/session.d.cts', beforeBytes: 2539, beforeSha256: '33a572309cc708439ac3544ac424c2331545feec53a6d3096079b325bf10989f', afterBytes: 2556, afterSha256: 'a5a67a2724df58b010fffa4c8c5e0c7c5abb27c95ca35b5c9951f474c5a13164' },
  ],
  runtimeWitnesses: [
    { path: 'postgres-js/session.js', bytes: 2371, sha256: '2ffe55bf21e4facaa2b791455794bbbd7bc0aefc9eb70cbe0ccd8e748954103a' },
    { path: 'postgres-js/session.cjs', bytes: 2617, sha256: 'fcc1c2ad2f0e6aa49662af49d30bcb463a45332813ce67c75ff07e2f6a64ca8f' },
    { path: 'postgres-js/session.js.map', bytes: 6113, sha256: 'be531f5e2f6a40fc4cec1f40ecc7e2f8c6af2420e94239fdf84dc8acbfe005f2' },
    { path: 'postgres-js/session.cjs.map', bytes: 6266, sha256: '54e9d186223093545dfb7e5d09de2173d4bba8b205cd0ff996e668f24d8f681c' },
    { path: 'postgres-js/driver.js', bytes: 2268, sha256: 'f5748cd94ff0ca50400cb7abacb2eff71d2392e47b16fc825865c2a48289fffc' },
    { path: 'postgres-js/driver.cjs', bytes: 2793, sha256: '389de1b32d755da4215fd7b5d43c82d6e3fb3c1249ca7d2679307791f1dbca5c' },
    { path: 'postgres-js/driver.js.map', bytes: 5503, sha256: '25248cced6f8bae56ccb3cf14220b47cbf1317412bfe7442427aac53adab5a0d' },
    { path: 'postgres-js/driver.cjs.map', bytes: 5751, sha256: '59bbf9a2e2c0d7fb88cf1697cb861b685d1a3d4702269c5610ffcf10d74434d9' },
  ],
  transform: { from: 'TSQL extends Sql,', line: 18, occurrencesPerFile: 1, to: 'TSQL extends Sql | TransactionSql,' },
} as const;

function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const result = JSON.stringify(value); if (result === undefined) throw new Error('RECIPE022_INVALID'); return result;
  }
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([key, item]) => JSON.stringify(key) + ':' + canonical(item)).join(',') + '}';
}

/** Read JSON only; never evaluate/import a candidate helper. Exact keys follow from canonical equality. */
export function inspectPostgresJsTypesRecipe(source: string): typeof postgresJsTypesRecipe {
  const reject = (): never => { throw new Error('RECIPE022_INVALID'); };
  if (/\bimport\s*\(|\brequire\s*\(|\bcreateRequire\b|\beval\s*\(|\bFunction\s*\(/.test(source)) return reject();
  // A quoted JSON key "from" is data, not the module-clause keyword.
  // Keep zero-space from'...' clauses visible to the closed import check.
  const imports = [...source.matchAll(/(?<!['"])\bfrom\s*['"]([^'"]+)['"]/g)].map(match => match[1]).sort();
  if (JSON.stringify(imports) !== JSON.stringify(['node:crypto', 'node:fs', 'node:path', 'node:url'])
    || /\bimport\s*['"]/.test(source)) return reject();
  const matches = [...source.matchAll(/\/\* RECIPE-BEGIN \*\/ ([\s\S]*?) \/\* RECIPE-END \*\//g)];
  const payload = matches[0]?.[1]; if (matches.length !== 1 || !payload) return reject();
  const candidate: unknown = JSON.parse(payload), encoded = canonical(candidate);
  if (encoded !== canonical(postgresJsTypesRecipe)
    || createHash('sha256').update(encoded).digest('hex') !== postgresJsTypesRecipeSha256) return reject();
  return postgresJsTypesRecipe;
}
