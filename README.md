# search-desk

_Built with AI assistance._

Product search on Elasticsearch 8, written in TypeScript with the official
`@elastic/elasticsearch` client and a small Fastify API. Custom analyzers,
boosting for in-stock and better selling items, facets that behave when you tick
more than one, cursor paging, and a reindex that swaps an alias so searches keep
working. The part I care about most is the relevance suite: 43 judged queries
that score precision@5 and nDCG@10 on a real cluster and fail when a change
makes either worse.

The catalogue is synthetic: 480 products over 24 types (headphones, kettles,
tents and so on), generated from a fixed seed so every machine builds the same
one.

## The parts

    src/mapping.ts    analyzers and the strict mapping
    src/synonyms.ts   search-time synonym rules
    src/search.ts     query, boosts, facets, sorts, cursors
    src/suggest.ts    autocomplete on the edge n-gram field
    src/reindex.ts    new index, count check, alias swap
    src/app.ts        Fastify routes
    src/catalogue.ts  seeded product generator
    relevance/        judged queries, metrics, baseline.json, record script
    tests/            74 tests against a real Elasticsearch

## Local setup

Node 20 or newer and Docker.

    npm ci
    ES_PORT=9210 npm run es:up        # single node, security off, 512 MB heap
    export ES_URL=http://localhost:9210
    npm test
    npm run relevance:record          # rewrites relevance/baseline.json, on purpose only
    npm run es:down

`ES_PORT` defaults to 9200. To serve the API you need an index first; the tests
seed their own, and `seed()` in `src/indexer.ts` does the same for the `products`
alias.

## What the query does

- **Analysis.** Index time: lowercase, fold accents, drop possessives and stop
  words, English stemmer. Search time adds a `synonym_graph` filter before the
  stemmer, so rules are written in plain words and the list can change with a
  reindex of settings only. `backpacking` is marked so the stemmer leaves it
  alone.
- **Text match.** Three `should` clauses: a `cross_fields` match over title,
  brand, tags and description where up to two words must all appear and from
  three words one may be missing; a title phrase match worth double; and a
  fuzzy match (one edit, first letter fixed) on title and brand at 0.3 weight.
- **Boosts.** `function_score` multiplies by 1.5 for in-stock items and by a
  `log2p` curve over units sold in 30 days. `boost: false` switches both off so
  the suite can measure what they are worth.
- **Facets.** Hits come from `post_filter`. Each facet aggregation is wrapped in
  a filter of every other selection, so ticking "blue" leaves the other colours
  visible with counts that match what ticking them would give.
- **Paging.** `search_after`, with a cursor that is the last hit's sort values.
  Every sort ends on `sku`.
- **Autocomplete.** A `title.autocomplete` subfield with 2 to 15 character edge
  n-grams at index time and a plain analyzer at search time.
- **Reindex.** Creates `products-00000N+1`, runs `_reindex`, compares counts with
  the live index, then removes the old index from the alias and adds the new one
  in a single `_aliases` call, then deletes the old index.

## HTTP endpoints

    GET  /search?q=&category=&brand=&color=&minPrice=&maxPrice=&inStock=&sort=&size=&after=
    GET  /suggest?q=&size=
    GET  /health
    POST /admin/reindex        optional body {"synonyms": ["a, b"]}; Bearer token if ADMIN_TOKEN is set

List filters repeat (`color=black&color=navy`). Unknown parameters, a bad `sort`
or `size` over 100 return 400, and so does a cursor the server cannot read.

## What I ran, with numbers

Everything here ran on a laptop against Elasticsearch 8.17.0 in Docker (single
node, `xpack.security.enabled=false`, 512 MB heap), Node 24.14, Vitest 3.2.7.

- `npm test`: 74 tests in 10 files pass (M), 7 s for the whole run (M). Every
  test that touches search uses the real cluster; none mocks the client.
- Relevance at the recorded baseline, 43 queries (M): **precision@5 0.9488,
  nDCG@10 0.8944**. 13 of the 43 queries score 0.95 or above on nDCG (M).
- With `boost: false` the same set scores precision@5 0.9488 and nDCG@10 0.8702
  (M), so the boosts are worth 0.024 nDCG here. I did not run the stock and
  sales factors apart. The grades penalise out-of-stock items and say nothing
  about sales, so I expect the gain to come from stock.
- Mean query time through the client was about 4.5 ms over 100 repeats of one
  query on 480 documents (M). That says nothing about a real catalogue.
- `tsc --strict` and `npm run build` pass.
- The relevance check was shown to fail: a plain title match with no stemming or
  synonyms scores well under the baseline in `tests/relevance.test.ts`, and CI
  raises the baseline by hand and expects the suite to go red.
- The reindex test runs searches in a loop while two reindexes complete. All
  succeeded and every one saw 480 documents (M).

## What the suites caught

The history has each of these as its own commit.

- **No cursor on relevance order.** A bare `_score` sort returns no sort values,
  so page one had nothing to hand to `search_after`. The page walk test also
  showed one row lost on `price_asc` and 70 lost on `rating`, because equal
  values sat across a page edge. Every sort now ends on `sku`.
- **`display` was a synonym of `tv`.** Some monitors are titled "Display",
  so "ultrawide monitor" found 3 of the 6 ultrawide ones.
- **A three word query needed all three words.** "insulated water bottle"
  returned nothing, since no title has `water` and `insulated` together.
- **`kettel` returned Kestrel products.** Fuzziness AUTO allows two edits on a
  six letter word, and the sales boost then put the brand ahead of the kettles.
  Now one edit.
- **`backpack` returned tents.** The stemmer reduces `backpacking` to `backpack`.
- **Fastify strips unknown query parameters** before `additionalProperties:
  false` can reject them. The server test caught it.

The metric moved from nDCG@10 0.8161 to 0.8944 over the three relevance
commits (M).

## Where the numbers can mislead

- **I wrote the judgments.** There are no users, no click logs and no second
  judge. Each query has a rule that grades products 0 to 3, written by me from
  what I thought the query was asking. Another person would grade "raincoat" or
  "trainers" differently, and the numbers move with that.
- **Grades are rules, not per-document labels.** A rule looks at the product's
  type and modifier. The catalogue is synthetic and clean, so every product has
  an obvious type, which real catalogues do not.
- **I tuned on the judged set.** The fixes above came from reading the worst
  queries, so 0.8944 is a training score. There is no held-out set. A fresh set
  of queries would very likely score lower.
- **Out of stock costs one grade.** That is a choice the grades make, and it is
  the reason the stock boost shows a gain. Rank by sales and the judged set
  would not notice.
- **Strict matching loses on "related" grades.** "leather sneakers" only has two
  matching products in the catalogue, so it returns two and scores 0.63, because
  the grades give credit for other sneakers the query does not return. I left it.
- **Typos only reach the noun a title uses.** `sneekers` finds titles with
  "Sneakers" and not the ones that say "Trainers", since the synonym rule does
  not know the misspelling.
- **Precision@5 counts grade 2 and 3.** It is generous when a query has fifty
  decent answers.
- **One shard, no replicas.** Scoring statistics across shards are not exercised.

## What I did not run

- **The GitHub Actions workflow has not run on GitHub.** The Elasticsearch
  service container and the health options are written from the documentation.
  Versions are pinned (Node 22.12.0, actions/checkout 4.2.2, setup-node 4.1.0,
  Elasticsearch 8.17.0) and CI uses a different Node major than my laptop.
- **Nothing ran against a cluster with security on, more than one node, or
  more than one shard.**
- **No load test.** The reindex test shows searches survive a swap, not how
  they behave at 1,000 queries a second.
- **Concurrent reindexes are not guarded.** Two at once leave an index behind.
- **Paging is not point-in-time.** Documents indexed between two page requests
  can shift the later pages. A PIT would fix that and is not used here.
- **No authentication on the search routes**, and the admin token is a single
  shared string compared directly.
- **No learning to rank, no query rewriting service, no analytics.**
