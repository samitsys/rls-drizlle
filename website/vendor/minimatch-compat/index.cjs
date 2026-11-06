// serve-handler expects a callable CommonJS export, not minimatch 11's namespace.
module.exports = require('minimatch-modern').minimatch;
