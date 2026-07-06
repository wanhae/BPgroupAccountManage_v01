# Task 5 Scoped Changed-Files Artifact

Purpose: prove the Todo 5 DoneClaim is scoped to Upload Center files and excludes concurrent Todo 6 transaction work.

Repository state note: the workspace is mostly untracked for this project. `git diff -- <todo5 paths>` produced no output because these Todo 5 files are untracked, so this artifact uses `git status --short -- <paths>` plus file hashes and line counts as the primary scope packet.

## Todo 5-Owned Paths

- `src/app/uploads/page.tsx`
- `src/features/uploads/ui/upload-api.ts`
- `src/features/uploads/ui/upload-batch-history.tsx`
- `src/features/uploads/ui/upload-center.module.css`
- `src/features/uploads/ui/upload-center.tsx`
- `src/features/uploads/ui/upload-preview-table.tsx`
- `tests/e2e/upload-center.spec.ts`

## Scoped Git Status

Invocation:

```powershell
$paths = @(
  'src/app/uploads/page.tsx',
  'src/features/uploads/ui/upload-api.ts',
  'src/features/uploads/ui/upload-batch-history.tsx',
  'src/features/uploads/ui/upload-center.module.css',
  'src/features/uploads/ui/upload-center.tsx',
  'src/features/uploads/ui/upload-preview-table.tsx',
  'tests/e2e/upload-center.spec.ts'
)
git status --short -- $paths
```

Output:

```text
?? src/app/uploads/page.tsx
?? src/features/uploads/ui/upload-api.ts
?? src/features/uploads/ui/upload-batch-history.tsx
?? src/features/uploads/ui/upload-center.module.css
?? src/features/uploads/ui/upload-center.tsx
?? src/features/uploads/ui/upload-preview-table.tsx
?? tests/e2e/upload-center.spec.ts
```

`git diff -- $paths` output: empty, expected for untracked files.

## Hash And Line-Count Packet

Invocation:

```powershell
$paths = @(
  'src/app/uploads/page.tsx',
  'src/features/uploads/ui/upload-api.ts',
  'src/features/uploads/ui/upload-batch-history.tsx',
  'src/features/uploads/ui/upload-center.module.css',
  'src/features/uploads/ui/upload-center.tsx',
  'src/features/uploads/ui/upload-preview-table.tsx',
  'tests/e2e/upload-center.spec.ts'
)
foreach ($path in $paths) {
  Get-FileHash -Algorithm SHA256 -LiteralPath $path
  # plus total line count and nonblank/noncomment pure LOC
}
```

| Path | Bytes | Lines | Pure LOC | SHA256 |
| --- | ---: | ---: | ---: | --- |
| `src/app/uploads/page.tsx` | 413 | 11 | 10 | `4258F3312B621FC848511345E559D0E7B63435D32071EF26DC368982F544BFCC` |
| `src/features/uploads/ui/upload-api.ts` | 6045 | 203 | 177 | `FD887782D69A68F8FD86598F19058363AF455C3A6FDF6BDDB643C7A8A32748FC` |
| `src/features/uploads/ui/upload-batch-history.tsx` | 1202 | 37 | 33 | `EC8A2C7E3B84D1A3E71FF783CA3D168B7A75E0CC780CF2A5BCFD494591D7F198` |
| `src/features/uploads/ui/upload-center.module.css` | 6648 | 351 | 301 | `ADDFB354DD6873217109224604424D7D7AA1ADDFDD6B82058444F7B27681AF14` |
| `src/features/uploads/ui/upload-center.tsx` | 7360 | 200 | 178 | `B4D5C6D6F0041DE6A42D786986A0A1A58BFEE6194494360EEA071971C78C0FCF` |
| `src/features/uploads/ui/upload-preview-table.tsx` | 5405 | 164 | 153 | `9F44005B608A22C493057052973C5AC8A1F21ED349B9FF854FFE278E38B84819` |
| `tests/e2e/upload-center.spec.ts` | 6055 | 123 | 92 | `5FCC912F496EE2639FE47F047C84C63CA2E68FED9AFCB9E6DA83FF4833640078` |

## Concurrent Todo 6 Files Are Out Of Scope

The following status was checked only to document exclusion from the Todo 5 claim.

Invocation:

```powershell
$paths = @(
  'src/app/transactions/page.tsx',
  'src/app/api/transactions/export/route.ts',
  'src/app/api/transactions/route.ts',
  'src/features/transactions',
  'tests/api/transactions.test.ts',
  'tests/e2e/transactions-table.spec.ts',
  'scripts/qa/seed-transactions-e2e.ts'
)
git status --short -- $paths
```

Output:

```text
?? scripts/qa/seed-transactions-e2e.ts
?? src/app/transactions/page.tsx
?? src/features/transactions/
?? tests/api/transactions.test.ts
?? tests/e2e/transactions-table.spec.ts
```

Todo 6 transaction files are not included in the Todo 5 DoneClaim, code review result, manual QA result, or scoped file hash packet. The current lint warning in `src/features/transactions/transactions-table.tsx` is therefore recorded as an out-of-scope concurrent-work warning, not a Todo 5 failure.

## Scope Conclusion

PASS. Todo 5 evidence is limited to the Upload Center page, upload UI modules, and upload-center E2E spec listed above. No Todo 6 transaction files are claimed as Todo 5 work.
