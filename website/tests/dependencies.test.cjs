const assert = require('node:assert/strict');
const {mkdtemp, mkdir, rm, writeFile} = require('node:fs/promises');
const {createServer} = require('node:http');
const {createRequire} = require('node:module');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const test = require('node:test');

const coreRequire = createRequire(require.resolve('@docusaurus/core/package.json'));
const serveRequire = createRequire(coreRequire.resolve('serve-handler'));

test('lockfile contains patched dependencies and no unused SVG dependency chain', () => {
  const {packages} = require('../package-lock.json');
  const patched = {
    minimatch: '11.0.4',
    'serialize-javascript': '7.1.4',
    tinypool: '2.2.0',
    uuid: '11.1.1',
  };
  const found = new Set();

  for (const [location, entry] of Object.entries(packages)) {
    const name = entry.name ?? location.split('node_modules/').at(-1);
    assert.notEqual(name, 'deepmerge');
    assert.notEqual(name, '@docusaurus/plugin-svgr');
    if (Object.hasOwn(patched, name)) {
      assert.equal(entry.version, patched[name], location);
      found.add(name);
    }
  }

  assert.deepEqual([...found].sort(), Object.keys(patched).sort());
});

test('serve-handler resolves a callable adapter backed by patched minimatch', () => {
  const minimatch = serveRequire('minimatch');
  const adapterRequire = createRequire(serveRequire.resolve('minimatch'));
  assert.equal(serveRequire('minimatch/package.json').name, '@rls-drizzle/minimatch-compat');
  assert.equal(adapterRequire('minimatch-modern/package.json').version, '11.0.4');
  assert.equal(typeof minimatch, 'function');
  assert.equal(minimatch('/assets/css/main.css', '/assets/**/*.css'), true);
  assert.equal(minimatch('/assets/js/main.js', '/assets/**/*.css'), false);
  assert.equal(minimatch('/docs/intro', '/{docs,api}/**'), true);
  assert.equal(minimatch('/.hidden', '/*'), false);
  assert.equal(minimatch('/.hidden', '/*', {dot: true}), true);
});

test('webpack serializer keeps its CommonJS API and escapes HTML', () => {
  const pluginRequire = createRequire(require.resolve('copy-webpack-plugin'));
  const serialize = pluginRequire('serialize-javascript');
  assert.equal(pluginRequire('serialize-javascript/package.json').version, '7.1.4');
  const output = serialize({text: '</script>', pattern: /docs/gi});
  assert.equal(output.includes('</script>'), false);
  assert.equal(output.includes('\\u003C'), true);
  assert.equal(output.includes('RegExp'), true);
});

test('sockjs resolves a patched UUID with a compatible CommonJS API', () => {
  const sockjsRequire = createRequire(require.resolve('sockjs'));
  const {v4, validate} = sockjsRequire('uuid');
  assert.equal(sockjsRequire('uuid/package.json').version, '11.1.1');
  assert.equal(validate(v4()), true);
});

test('patched Tinypool runs concurrent worker tasks', {timeout: 15000}, async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'rls-docs-workers-'));
  const filename = join(directory, 'worker.cjs');
  let pool;
  t.after(async () => {
    await pool?.destroy();
    await rm(directory, {recursive: true, force: true});
  });
  await writeFile(filename, 'module.exports = ({value}) => value * 2;\n');
  const {default: Tinypool} = await import(pathToFileURL(coreRequire.resolve('tinypool')).href);
  pool = new Tinypool({
    filename,
    minThreads: 2,
    maxThreads: 2,
    concurrentTasksPerWorker: 1,
    runtime: 'worker_threads',
    isolateWorkers: false,
  });
  assert.deepEqual(await Promise.all([pool.run({value: 2}), pool.run({value: 3})]), [4, 6]);
});

test('serve-handler preserves static files, glob headers, clean URLs and 404', {timeout: 15000}, async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'rls-docs-serve-'));
  const handler = coreRequire('serve-handler');
  const server = createServer((request, response) => {
    handler(request, response, {
      public: directory,
      cleanUrls: true,
      directoryListing: false,
      headers: [{source: '/assets/**', headers: [{key: 'X-Glob-Match', value: 'patched'}]}],
    }).catch((error) => {
      response.statusCode = 500;
      response.end(error.message);
    });
  });
  t.after(async () => {
    server.closeAllConnections();
    if (server.listening) {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
    await rm(directory, {recursive: true, force: true});
  });
  await mkdir(join(directory, 'assets'));
  await writeFile(join(directory, 'index.html'), '<h1>RLS Drizzle</h1>');
  await writeFile(join(directory, 'docs.html'), '<h1>Documentação</h1>');
  await writeFile(join(directory, 'assets', 'main.css'), 'body { color: black; }');
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const request = (path) => fetch(`${baseUrl}${path}`, {
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
  });

  const home = await request('/');
  assert.equal(home.status, 200);
  assert.match(await home.text(), /RLS Drizzle/);

  const asset = await request('/assets/main.css');
  assert.equal(asset.status, 200);
  assert.equal(asset.headers.get('X-Glob-Match'), 'patched');
  assert.match(await asset.text(), /color: black/);

  const docs = await request('/docs');
  assert.equal(docs.status, 200);
  assert.match(await docs.text(), /Documentação/);

  const redirect = await request('/docs.html');
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get('location'), '/docs');
  await redirect.text();

  const missing = await request('/missing');
  assert.equal(missing.status, 404);
  await missing.text();
});
