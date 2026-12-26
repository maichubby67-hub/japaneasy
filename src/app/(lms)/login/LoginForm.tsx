"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { LMS } from "@/constants/labels.vi";
import { LoginSchema, VerifyCodeSchema, type LoginInput, type VerifyCodeInput } from "@/domain/schemas";
import { sendMagicLink, verifyLoginCode } from "./actions";

function CodeForm({ email }: { email: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<z.input<typeof VerifyCodeSchema>, unknown, VerifyCodeInput>({ resolver: zodResolver(VerifyCodeSchema), defaultValues: { email, code: "" } });

  async function onSubmit(values: VerifyCodeInput) {
    const result = await verifyLoginCode(values);
    if (!result.ok) return setError(result.error);
    await queryClient.resetQueries();
    router.push(result.next);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, () => setError(LMS.authErrors.codeFormat))}
      className="space-y-3 border-t-[3px] border-ink pt-4"
    >
      <label className="block space-y-1">
        <span className="font-bold">{LMS.codeLabel}</span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          className="choice w-full text-center text-2xl tracking-[0.4em]"
          {...register("code")}
        />
      </label>
      <button
        type="submit"
        className="pill bg-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? LMS.verifying : LMS.verifyCode}
      </button>
      {error && (
        <p
          role="alert"
          className="break-words"
        >
          {error}
        </p>
      )}
    </form>
  );
}

export function LoginForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(LoginSchema) });

  async function onSubmit(values: LoginInput) {
    const result = await sendMagicLink(values);
    setError(result.ok ? "" : result.error);
    setSentTo(result.ok ? values.email : null);
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <label className="block space-y-1">
          <span className="font-bold">{LMS.emailLabel}</span>
          <input
            type="email"
            autoComplete="email"
            className="choice w-full"
            {...register("email")}
          />
          {errors.email && <span className="text-sm">{LMS.invalidEmail}</span>}
        </label>
        <label className="block space-y-1">
          <span className="font-bold">{LMS.fullNameLabel}</span>
          <input
            type="text"
            autoComplete="name"
            className="choice w-full"
            {...register("fullName")}
          />
        </label>
        <button
          type="submit"
          className="pill bg-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? LMS.sending : LMS.sendLink}
        </button>
        {sentTo && <p role="status">{LMS.linkSent}</p>}
        {error && (
          <p
            role="alert"
            className="break-words"
          >
            {error}
          </p>
        )}
      </form>
      {sentTo && <CodeForm email={sentTo} />}
    </div>
  );
}
