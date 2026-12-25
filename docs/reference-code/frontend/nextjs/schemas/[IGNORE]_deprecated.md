# Schemas Ignore
<!-- updated: 2026-12-25 -->

Do not trust a TypeScript type for a value that came from outside. It checks nothing at run time.

```ts
const change = (await request.json()) as OrderRename
```

Source: https://nextjs.org/docs/app/guides/data-security
