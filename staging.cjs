process.chdir(__dirname); import('./server/index.js').catch(err=>{console.error(err.code);process.exit(1)})
