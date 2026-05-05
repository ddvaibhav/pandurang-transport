# Fix Supabase Payments/Companies Fetch Errors

## Current Status
Payments fetch failing across app/Payment.tsx, app/index.tsx, app/payment-records.tsx
Likely: Schema not deployed to live Supabase OR RLS issues

## Steps
- [ ] **Step 1:** Update error handling in Payment.tsx (add Alerts + Test DB button)
- [ ] **Step 2:** Fix app/index.tsx dashboard payments fetch
- [ ] **Step 3:** Fix app/payment-records.tsx fetchPayments
- [ ] **Step 4:** User: Run schema SQL in Supabase Dashboard → SQL Editor
- [ ] **Step 5:** Test: `cd pandurang-transport && npx expo start --clear`
- [ ] **Step 6:** Verify testSupabaseConnection() output
- [ ] **Done:** All fetches work, no console errors

## Schema File
Apply: supabase_schema_latest.sql

## Test Command
In app code or console:
```js
import { testSupabaseConnection } from '../supabaseConfig';
testSupabaseConnection();
```

