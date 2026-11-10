/** One local token per loaded package copy; it does not reify relations/generics.
 * Distinct symbols from `../../nest/tokens.js` — never shared with the pg module. */
export const POSTGRES_JS_TENANT_DATABASE = Symbol('POSTGRES_JS_TENANT_DATABASE');
export const POSTGRES_JS_CONTEXT_DATABASE = Symbol('POSTGRES_JS_CONTEXT_DATABASE');
