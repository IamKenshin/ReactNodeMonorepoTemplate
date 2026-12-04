# Backend side of a search page (NestJS + TypeORM + Postgres)

Read this when the search page needs an endpoint or a field that the backend doesn't have yet.
The patterns come from a working food-search API in the React/Node monorepo template stack
(NestJS 12, TypeORM, Postgres 17, global `ValidationPipe({ whitelist, forbidNonWhitelisted,
transform })`).

## Endpoint shape

- `GET /<things>?q=…&limit=20&offset=0` returns `{ items: Summary[], total: number }`.
  `total` lets the page show "Top match of N".
- `GET /<things>/:id` returns everything the card shows.
- Put the fields the card needs most often (the primary figure) in the summary too. Then a
  later list view needs no extra requests.

## Validation DTO

```ts
export class SearchThingsDto {
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(2)
  @MaxLength(100)
  q!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;
}
```

Mirror `MinLength` and `MaxLength` in the frontend (`MIN_QUERY_LENGTH`, `maxLength`).

## Typo-tolerant search with pg_trgm

A migration enables `CREATE EXTENSION IF NOT EXISTS pg_trgm` and adds
`CREATE INDEX … USING gin (description gin_trgm_ops)`.

- **Match each word** with word similarity (`word <% description`), so the words of
  "yogurt greek" can be in any order and "yogrt" still matches.
- **Set the threshold per transaction**:
  `SELECT set_config('pg_trgm.word_similarity_threshold', $1, true)`. 0.5 is a good start.
  0.4 let "salmon" match "almond".
- **Drop one-character words.** They match almost everything.
- **Rank** by:
  1. the average word similarity;
  2. whether the title starts with the first word (`ILIKE`, with `%` and `_` escaped);
  3. the overall `similarity()`;
  4. the shorter title.
- **Keep one `<%` condition on a bare column with a constant**, e.g. the first word, so the
  planner can use the GIN index. Confirm with `EXPLAIN`: the plan should show a
  `Bitmap Index Scan`, not a `Seq Scan`.
- **Count the total** with the same `WHERE` clause.

## Derived values belong in one backend function

If the card's primary figure has rules (fallback sources, unit conversion, "null when
missing"), put them in a pure, unit-tested function, e.g. `resolveEnergyKcal(nutrients)`. The
detail mapper, the search query and any later feature then all use it. Return `null` for
missing data, never 0.

## Tests

- Unit-test the pure functions and the search-query builder (the SQL text and parameters).
- E2E-test the controller with supertest against the feature module, with the service mocked.
  Include a test that `q=a` returns 400 and an unknown query parameter returns 400.
