const { callGraphQLEndpoint } = require('./src/leanixClient');

// CLI parsing: usage:
//   node run.js <facts>]
//   node run.js -h|--help
const argv = process.argv.slice(2);

function printHelp() {
  console.log('Usage: node run.js <facts> [--token TOKEN] [--base-url URL]');
  console.log('');
  console.log('Positional:');
  console.log('  facts            Key of the fixed GraphQL query to run (e.g. applications)');
}

if (argv.length === 0 || argv.includes('-h') || argv.includes('--help')) {
  printHelp();
  if (argv.length === 0) process.exit(1);
  process.exit(0);
}

// simple flag parsing
let facts;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--beispiel' && argv[i + 1]) {
    console.log('Dies ist ein Beispielflag mit Wert:', argv[i + 1]);
    i++;
  } else if (!a.startsWith('-') && !facts) {
    facts = a;
  } else {
    console.error(`Error: unknown parameter: ${a}\n`);
    printHelp();
    process.exit(1);
  }
}

if (!facts) {
  console.error('Error: missing facts parameter\n');
  printHelp();
  process.exit(1);
}

(async () => {
  console.log('Running LeanIX GraphQL client for:', facts);
  try {
    const data = await callGraphQLEndpoint(facts);
    console.log('result', JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('error', err.message || err);
    if (err.graphql) console.error(err.graphql);
    process.exit(2);
  }
})();
