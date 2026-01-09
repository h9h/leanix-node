const axios = require('axios');
const HttpsProxyAgent = require('https-proxy-agent').HttpsProxyAgent;
const qs = require('qs');
require('dotenv').config();

const TOKEN_PATH = `https://${process.env.LEANIX_SUBDOMAIN}.leanix.net/services/mtm/v1/oauth2/token`;
const GRAPHQL_PATH = `https://${process.env.LEANIX_SUBDOMAIN}.leanix.net/services/pathfinder/v1/graphql`;

// Fixed GraphQL queries per endpoint key
const QUERIES = {
    applications: `{
        allFactSheets(factSheetType: Application) {
            totalCount
            edges {
                node {
                    id
                    name
                }
            }
        }
    }`,
};

const proxyUrl = process.env.HTTPS_PROXY
const httpsAgent = proxyUrl ? new HttpsProxyAgent(proxyUrl, { rejectUnauthorized: false}) : undefined;

const apiAccess = axios.create({
  httpsAgent,
  proxy: false,
});

const apiClient = axios.create({
  httpsAgent,
  proxy: false,
});


async function getAccessToken() {
  const apiToken = process.env.LEANIX_API_TOKEN;
  if (!apiToken) throw new Error('LEANIX_API_TOKEN environment variable is required');

  const resp = await apiAccess.post(
    TOKEN_PATH,
    qs.stringify({ grant_type: 'client_credentials' }),
    {
      auth: { username: 'apitoken', password: apiToken },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    },
  );

  if (!resp.data?.access_token) throw new Error('Failed to obtain access token');
  return resp.data.access_token;
}

async function callGraphQLEndpoint(endpointKey, variables = {}) {
    console.log(`Calling GraphQL endpoint for key: ${endpointKey}`);
    const query = QUERIES[endpointKey];
    if (!query) throw new Error(`Unknown endpoint key: ${endpointKey}`);

    console.log('Getting access token...');
    const token = await getAccessToken();

    console.log('Making GraphQL request...');
    const resp = await apiClient.post(GRAPHQL_PATH, { query, variables }, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    });

    console.log('Received response from GraphQL endpoint');
    if (resp.data && resp.data.errors) {
        const err = new Error('GraphQL returned errors');
        err.graphql = resp.data.errors;
        throw err;
    }

    console.log('GraphQL query successful');
    return resp.data.data;
}

module.exports = { callGraphQLEndpoint, getAccessToken, QUERIES };