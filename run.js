const { callGraphQLEndpoint } = require('./src/leanixClient');

(async () => {
  console.log('Running LeanIX GraphQL client');
  try {
    // Ensure env: LEANIX_API_TOKEN (and optional LEANIX_BASE_URL)
    const data = await callGraphQLEndpoint('applications');
    console.log('result', JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('error', err.message || err);
    if (err.graphql) console.error(err.graphql);
  }
})();
