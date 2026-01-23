const axios = require('axios');
const HttpsProxyAgent = require('https-proxy-agent').HttpsProxyAgent;
const qs = require('qs');
const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');

require('dotenv').config();

const TOKEN_PATH = `https://${process.env.LEANIX_SUBDOMAIN}.leanix.net/services/mtm/v1/oauth2/token`;
const GRAPHQL_PATH = `https://${process.env.LEANIX_SUBDOMAIN}.leanix.net/services/pathfinder/v1/graphql`;


const proxyUrl = process.env.HTTPS_PROXY;

// Load custom CA if provided (apply regardless of proxy presence)
const customCaPath = process.env.CUSTOM_CA_PATH;
let caBundle;
if (customCaPath) {
  console.log(`Loading custom CA bundle from ${customCaPath}...`);
  try {
    const resolvedPath = path.resolve(customCaPath);
    caBundle = fsSync.readFileSync(resolvedPath);
    console.log(`Using custom CA bundle: ${resolvedPath}`);
  } catch (err) {
    console.warn(`WARNING: Failed to load certificate at ${customCaPath}. Error: ${err.message}`);
    caBundle = undefined;
  }
} else {
  console.log('No custom CA bundle configured.');
}

// Create a direct https.Agent that will be used for direct TLS connections to target servers.
// If caBundle is present we enable strict verification using that CA.
const https = require('https');
const directAgent = new https.Agent(
  caBundle ? { ca: caBundle, rejectUnauthorized: true } : { rejectUnauthorized: true }
);

// If a proxy URL is configured create an HttpsProxyAgent. Pass the CA bundle so the proxy
// connection (and potentially tunneled TLS) can use the same CA. If no CA was provided we
// currently fall back to rejectUnauthorized: false for compatibility with your earlier behavior.
let httpsAgent;
if (proxyUrl) {
  console.log(`Configuring proxy agent`);
  const proxyAgentOptions = caBundle
    ? { ca: caBundle, rejectUnauthorized: true }
    : { rejectUnauthorized: false };
  httpsAgent = new HttpsProxyAgent(proxyUrl, proxyAgentOptions);
  console.log(`Using proxy (rejectUnauthorized=${!!caBundle})`);
} else {
  console.log('No proxy configured, using direct connection.');
  // No proxy -> use direct https agent so the server TLS will be validated with custom CA if present
  httpsAgent = directAgent;
}

const apiAccess = axios.create({
  httpsAgent,
  proxy: false,
});

const apiClient = axios.create({
  httpsAgent,
  proxy: false,
});


/**
 * Fetch an OAuth2 access token from the LeanIX token endpoint.
 *
 * Uses basic auth with username "apitoken" and the LEANIX_API_TOKEN value as password.
 * Sends grant_type=client_credentials in application/x-www-form-urlencoded format.
 *
 * Throws an Error when LEANIX_API_TOKEN is not set or when the response does not
 * contain an access_token.
 *
 * @returns {Promise<string>} access token string
 */
async function getAccessToken() {
  const apiToken = process.env.LEANIX_API_TOKEN;
  if (!apiToken) throw new Error('LEANIX_API_TOKEN environment variable is required');

  let resp
  try {
    resp = await apiAccess.post(
      TOKEN_PATH,
      qs.stringify({ grant_type: 'client_credentials' }),
      {
        auth: { username: 'apitoken', password: apiToken },
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      },
    );
  } catch (err) {
    throw new Error(`Failed to obtain access token: ${err.message}`);
  }

  if (!resp.data?.access_token) throw new Error('Failed to obtain access token');
  return resp.data.access_token;
}


/**
 * Load a GraphQL query from the queries directory and execute it against LeanIX.
 *
 * The function expects a file at ../queries/<endpointKey>.graphql relative to this file.
 * It obtains an access token with getAccessToken(), then posts the { query, variables }
 * payload to the configured GRAPHQL_PATH using a Bearer token.
 *
 * Errors from the GraphQL response are propagated by throwing an Error with a `graphql`
 * property containing the returned errors.
 *
 * @param {string} endpointKey - base filename (without extension) of the .graphql file to load
 * @param {Object} [variables={}] - optional GraphQL variables object
 * @returns {Promise<Object>} - data field from the GraphQL response
 */
async function callGraphQLEndpoint(endpointKey, variables = {}) {
    console.log(`Calling GraphQL endpoint for key: ${endpointKey}`);
    // load query from queries/<key>.graphql
    const queryFile = path.join(__dirname, '..', 'queries', `${endpointKey}.graphql`);
    let query;
    try {
      query = await fs.readFile(queryFile, 'utf8');
    } catch (err) {
      throw new Error(`Unknown endpoint key or missing query file: ${endpointKey} (${queryFile})`);
    }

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

module.exports = { callGraphQLEndpoint, getAccessToken };