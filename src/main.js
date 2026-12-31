#!/usr/bin/env node
// A no-argument launch always speaks MCP over stdio. No installation on import.
if (process.argv.length===2) await import('./server.js');
else await import('./cli.js');
