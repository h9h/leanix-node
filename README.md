## Usage

Needs .env file with configuration:
LEANIX_SUBDOMAIN
LEANIX_API_TOKEN
HTTPS_PROXY (if you are behind a proxy)

see LeanIX documantation.

```
node run <facts>
```

facts: 'applications' -> /queries/applications.graphql

Definitions of graphql-queries. Pass parameter `fact` as filename of query withou path and extension.


### Links

Lean GraphQL API Dokumentation: https://help.sap.com/docs/leanix/ea/graphql-api?locale=en-US

Custom reports: [leanix-reporting](https://github.com/leanix/leanix-reporting)

Python LeanIX GraphQL utilities: https://github.com/Leyiztokvan/leanix-graphql-utils
