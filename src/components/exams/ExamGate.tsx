"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { GraduationCap, LogOut } from "lucide-react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from "@/constants/app";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { UsernameSchema } from "@/domain/exams";
import { signIn, signOut, useExamStore, type ExamStoreState } from "@/lib/exam-store";
import { Mascot } from "../Mascot";
import { PaletteButton } from "./PaletteButton";

const LoginFormSchema = z.object({ username: UsernameSchema });
type LoginFormInput = z.input<typeof LoginFormSchema>;
type LoginFormOutput = z.output<typeof LoginFormSchema>;

function UsernameForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormInput, unknown, LoginFormOutput>({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: { username: "" },
  });

  return (
    <section className="sticker relative mx-auto max-w-xl space-y-4 p-6">
      <div className="flex items-center gap-4">
        <Mascot
          pose="wave"
          size={80}
        />
        <div>
          <h1 className="font-head text-fluid-h1 font-bold">{EXAM.loginTitle}</h1>
          <p>{EXAM.loginIntro}</p>
        </div>
      </div>
      <form
        onSubmit={handleSubmit((v) => signIn(v.username))}
        className="space-y-3"
      >
        <label className="block space-y-1">
          <span className="font-bold">{EXAM.usernameLabel}</span>
          <input
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
            placeholder={EXAM.usernamePlaceholder}
            maxLength={USERNAME_MAX_LENGTH}
            aria-invalid={errors.username ? true : undefined}
            className="choice w-full text-xl"
            {...register("username")}
          />
        </label>
        {errors.username && (
          <p
            role="alert"
            className="font-bold"
          >
            {EXAM.usernameLength(USERNAME_MIN_LENGTH, USERNAME_MAX_LENGTH)}
          </p>
        )}
        <button
          type="submit"
          className="pill bg-primary text-lg"
        >
          {EXAM.enter}
        </button>
      </form>
    </section>
  );
}

/**
 * Shows the username screen until this browser remembers a login, then a
 * small top bar (app name · user · sign out) above the page content.
 */
export function ExamGate({
  children,
}: {
  children: (state: ExamStoreState & { username: string }) => React.ReactNode;
}) {
  const state = useExamStore();
  if (!state) {
    return (
      <p
        role="status"
        className="sticker p-6 font-bold"
      >
        {EXAM.loading}
      </p>
    );
  }
  if (!state.username) return <UsernameForm />;

  const { username } = state;
  return (
    <>
      <header className="sticker top-band flex items-center justify-between gap-3 px-4 py-3">
        <Link
          href={ROUTES.exams}
          className="flex items-center gap-2 font-head text-xl font-bold"
        >
          <GraduationCap aria-hidden />
          {EXAM.appName}
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate font-head text-fluid-h2 font-bold">{username}</span>
          <button
            type="button"
            aria-label={EXAM.signOut}
            title={EXAM.signOut}
            className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-surface"
            onClick={signOut}
          >
            <LogOut
              aria-hidden
              size={18}
            />
          </button>
        </div>
      </header>
      {children({ ...state, username })}
      <PaletteButton />
    </>
  );
}
