"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SmilePlus } from "lucide-react";
import { useState } from "react";
import { FRIEND_NAMES, isFriendName } from "@/constants/friends";
import { LMS } from "@/constants/labels.vi";
import { getSupabase } from "@/lib/supabase/client";
import { viewerQuery, type Profile } from "@/lib/viewer";
import { FriendImage } from "./Friends";

/** The student's picture; a tap shows all pictures to pick from. Saved with their profile. */
export function AvatarPicker({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const close = () => setOpen(false);
  const save = useMutation({
    mutationFn: async (avatar: string) => {
      await getSupabase().from("profiles").update({ avatar }).eq("id", profile.id).throwOnError();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: viewerQuery.queryKey }),
  });
  // Shown at once; the stored one comes back if saving fails.
  const picked = save.isPending ? save.variables : profile.avatar;

  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <button
        type="button"
        aria-label={LMS.avatar}
        title={LMS.avatar}
        aria-expanded={open}
        className="grid size-12 place-items-center overflow-hidden rounded-full border-[1.5px] border-[color:var(--line-strong)] bg-surface p-1"
        onClick={() => setOpen(!open)}
      >
        {isFriendName(picked) ? (
          <FriendImage
            name={picked}
            className="size-full object-contain"
          />
        ) : (
          <SmilePlus aria-hidden />
        )}
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label={LMS.closeMenu}
            tabIndex={-1}
            className="fixed inset-0 z-40 cursor-default"
            onClick={close}
          />
          <div
            role="group"
            aria-label={LMS.avatar}
            className="sticker absolute top-full left-0 z-50 mt-3 grid max-h-[70dvh] w-96 max-w-[calc(100vw-2.5rem)] grid-cols-5 gap-2 overflow-y-auto p-3"
          >
            {FRIEND_NAMES.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-label={LMS.avatarNumber(i + 1)}
                aria-pressed={name === picked}
                className="grid aspect-square place-items-center rounded-2xl border-[1.5px] border-transparent p-1 hover:bg-stripe aria-pressed:border-[color:var(--pick-line)] aria-pressed:bg-[color:var(--pick)]"
                onClick={() => {
                  save.mutate(name);
                  close();
                }}
              >
                <FriendImage
                  name={name}
                  className="size-full object-contain"
                />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
