# Database tests

Run the migrations and permission checks on a throwaway local Postgres, never on a Supabase project:

1. `local_stubs.sql` on an empty database (stand-ins for the `auth` and `storage` schemas and the API roles)
2. the migrations dated before `20261225000000`
3. `portal_seed_before.sql` (data that must survive the migration)
4. `20261225000000_portal_and_live_classroom.sql`
5. `portal_rls.sql` (stops at the first failed check)
6. `20261227000000_streak_and_coins.sql`
7. `rewards_rls.sql` (streak, coins and leaderboard permissions)
8. `20261228000000_student_pins_and_avatars.sql`
9. `pins_rls.sql` (private codes: who reads them, limit on wrong guesses, avatars)
