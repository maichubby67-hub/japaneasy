# Database tests

Run the migrations and permission checks on a throwaway local Postgres, never on a Supabase project:

1. `local_stubs.sql` on an empty database (stand-ins for the `auth` and `storage` schemas and the API roles)
2. the migrations dated before `20261225000000`
3. `portal_seed_before.sql` (data that must survive the migration)
4. `20261225000000_portal_and_live_classroom.sql`
5. `portal_rls.sql` (stops at the first failed check)
6. `20261228000000_student_pins_and_avatars.sql`
7. `20261229000000_streak_and_coins.sql`
8. `rewards_rls.sql` (streak, coins and leaderboard permissions; adds a student the next file counts)
9. `pins_rls.sql` (private codes: who reads them, limit on wrong guesses, avatars)
10. `20261230000000_live_classroom_realtime.sql`
11. `live_rls.sql` (live class: who runs it, listens and answers; repeated and late requests)
12. `20261231000000_private_workbooks.sql`
13. `workbooks_rls.sql` (lesson homework and its pictures: class members read, only the admin changes)
14. `20270101000000_flashcard_progress.sql`
15. `flashcards_rls.sql` (flashcard progress: students keep their own, the class teacher reads it)
16. `20270102000000_class_reviews.sql`
17. `20270103000000_live_self_paced.sql`
18. `live_self_paced_rls.sql` (live class at each student's own pace: who sees and shows the answers)
