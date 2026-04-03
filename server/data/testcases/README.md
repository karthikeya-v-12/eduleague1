# External Test Cases

Use this folder to keep large hidden test suites outside MongoDB documents.

## Why
- Supports thousands of test cases per problem without huge DB payloads.
- Keeps problem documents lightweight.

## Format
Each file must be JSON array:

[
  { "input": "[2,7,11,15], 9", "output": "[0,1]", "isHidden": false },
  { "input": "[3,2,4], 6", "output": "[1,2]", "isHidden": true }
]

Fields:
- `input`: string passed to the executor
- `output`: expected output string
- `isHidden`: boolean (optional, default false)

## Linking To Problem
Set `externalTestCasesPath` in the problem document to a relative path from this folder.

Example:
- `externalTestCasesPath: "two-sum.hidden.json"`

Then `/api/submissions` will evaluate both DB testcases and external testcases together.

## Bulk Provision For All Questions

To provision large hidden suites for every active problem in MongoDB:

```bash
cd server
npm run judge:provision
```

This command:
- generates `2000` hidden testcases per problem (from each problem's existing cases)
- writes JSON files in this folder
- auto-attaches `externalTestCasesPath` to each problem
- raises `judgeConfig.maxSubmitCases` to at least `5000`

You can tune values manually:

```bash
node scripts/bulkProvisionJudgeCases.js --target 3000 --max-submit-cap 8000
```
