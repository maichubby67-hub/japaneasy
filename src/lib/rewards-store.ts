import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { RewardStore } from "./rewards";

/** Reward tables of one student. Needs the admin client: students cannot write to them. */
export function supabaseRewardStore(admin: SupabaseClient<Database>, studentId: string): RewardStore {
  return {
    async loadDays() {
      const { data } = await admin
        .from("study_days")
        .select("day, restored_on")
        .eq("student_id", studentId)
        .order("day", { ascending: false })
        .throwOnError();
      return data.map((d) => ({ day: d.day, restoredOn: d.restored_on }));
    },
    async addDays(days) {
      await admin
        .from("study_days")
        .upsert(
          days.map((d) => ({ student_id: studentId, day: d.day, restored_on: d.restoredOn })),
          { onConflict: "student_id,day", ignoreDuplicates: true },
        )
        .throwOnError();
    },
    async saveStreak(streak) {
      await admin
        .from("student_streaks")
        .upsert({ student_id: studentId, days: streak.days, started_on: streak.startedOn, last_day: streak.lastDay })
        .throwOnError();
    },
    async pay(entry) {
      const amounts =
        entry.reason === "milestone"
          ? { base_amount: 0, bonus: entry.bonus }
          : { class_id: entry.classId, base_amount: entry.baseAmount, multiplier: entry.multiplier };
      const { data } = await admin
        .from("coin_entries")
        .upsert(
          {
            student_id: studentId,
            reason: entry.reason,
            source_key: entry.sourceKey,
            earned_on: entry.earnedOn,
            ...amounts,
          },
          { onConflict: "student_id,source_key", ignoreDuplicates: true },
        )
        .select("id")
        .throwOnError();
      return data.length > 0;
    },
    async balance() {
      const { data } = await admin.rpc("coin_balance", { p_student: studentId }).throwOnError();
      return data;
    },
  };
}
