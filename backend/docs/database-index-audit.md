# Database Index Audit Procedure

This procedure is a manual, operator-run check for existing databases. The application does not connect to, normalize, or migrate existing user records, and the presence of an index in a schema does not prove that it is operational in any database.

Run these commands only against the intended, approved database using your normal secure `mongosh` connection method. Do not put connection strings or credentials in this repository. The collection names below assume Mongoose's default pluralization (`users` and `departments`); verify the actual names in the target database.

## 1. Intended User email unique index

`backend/models/UserSchema.js` declares:

- `email` with `trim`, `lowercase`, `required`, max length, and email validation.
- A unique index on `{ email: 1 }` via `unique: true`.
- No custom index collation, so MongoDB's default case-sensitive collation applies to the index.

Mongoose's default `autoIndex` behavior can attempt to create this index when the application connects. If existing records contain duplicate emails, index creation can fail and uniqueness will not be enforced. Existing mixed-case or whitespace-padded emails are not automatically normalized.

## 2. Read-only duplicate audit

In `mongosh`:

```javascript
use <database-name>
```

Find emails that collide after trimming and lowercasing:

```javascript
db.users
  .aggregate(
    [
      {
        $project: {
          email: 1,
          normalizedEmail: {
            $toLower: { $trim: { input: "$email" } },
          },
        },
      },
      {
        $group: {
          _id: "$normalizedEmail",
          count: { $sum: 1 },
          ids: { $push: "$_id" },
          emails: { $push: "$email" },
        },
      },
      { $match: { count: { $gt: 1 } } },
      { $sort: { count: -1 } },
    ],
    { allowDiskUse: true }
  )
  .toArray();
```

Find existing records that are not already trimmed/lowercased:

```javascript
db.users
  .find(
    {
      $expr: {
        $ne: ["$email", { $toLower: { $trim: { input: "$email" } } }],
      },
    },
    { _id: 1, email: 1 }
  )
  .toArray();
```

Inspect the indexes currently present:

```javascript
db.users.getIndexes();
```

Verify that the target database has an index with key `{ email: 1 }` and `unique: true`. Do not treat the schema declaration as proof that the index exists.

## 3. Safe rollout after audit

1. Take and verify a backup before changing data or indexes.
2. Have an authorized operator review every duplicate or mixed-case result.
3. Resolve exact duplicates and normalize mixed-case/whitespace records manually with business approval. Do not bulk-delete accounts or automatically merge identities.
4. After cleanup is verified, create the unique index explicitly if it is not already present:

   ```javascript
   db.users.createIndex(
     { email: 1 },
     { unique: true, name: "email_1" }
   );
   ```

5. Re-run `db.users.getIndexes()` and confirm `{ email: 1 }` has `unique: true`.
6. Test registration, duplicate-email handling, and sign-in against a staging copy before production rollout.

If duplicate data prevents index creation, keep the application from relying on database-enforced uniqueness until the data is cleaned up and the index is verified. Registration still performs an application-level check and maps duplicate-key race errors safely, but without the index, concurrent writes can still create duplicates.

## 4. Department case-insensitive uniqueness rollout

`backend/models/DepartmentSchema.js` declares a unique index on `{ name: 1 }` with collation `{ locale: "en", strength: 2 }` to enforce case-insensitive uniqueness, and names are trimmed/collapsed before storage. Existing case-insensitive duplicates can prevent this index from building, so audit them read-only before deployment:

```javascript
db.departments
  .aggregate(
    [
      {
        $project: {
          name: 1,
          normalizedName: {
            $toLower: {
              $replaceAll: {
                input: { $trim: { input: "$name" } },
                find: "  ",
                replacement: " ",
              },
            },
          },
        },
      },
      {
        $group: {
          _id: "$normalizedName",
          count: { $sum: 1 },
          ids: { $push: "$_id" },
          names: { $push: "$name" },
        },
      },
      { $match: { count: { $gt: 1 } } },
    ],
    { allowDiskUse: true }
  )
  .toArray();
```

The query above handles simple repeated-space cases; review results manually because whitespace normalization and collation can differ for unusual Unicode input. Resolve conflicts with an authorized manual process before relying on the department unique index.
