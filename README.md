## Usage

Needs .env file with **configuration**:

```
LEANIX_SUBDOMAIN
LEANIX_API_TOKEN
HTTPS_PROXY (if you are behind a proxy)
```

See the LeanIX documentation to find your sub-domain and configure an API token.

**To run:**

```
node run <facts>
```

**Definition of graphql-queries:**
- save a graphql-query in folder `queries` as file with extension `.graphql`
- Pass parameter `fact` as filename of query without path and extension.

**Example:** `facts`: 'applications' -> `/queries/applications.graphql`


### Links

Lean GraphQL API Dokumentation: https://help.sap.com/docs/leanix/ea/graphql-api?locale=en-US

Custom reports: [leanix-reporting](https://github.com/leanix/leanix-reporting)

Python LeanIX GraphQL utilities: https://github.com/Leyiztokvan/leanix-graphql-utils
