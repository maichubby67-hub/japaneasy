"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { LMS } from "@/constants/labels.vi";
import { LoginSchema, type LoginInput } from "@/domain/schemas";
import { sendMagicLink } from "./actions";

export function LoginForm() {
  const [status, setStatus] = useState<"idle" | "sent" | "failed">("idle");
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(LoginSchema) });

  async function onSubmit(values: LoginInput) {
    const result = await sendMagicLink(values);
    setError(result.ok ? "" : result.error);
    setStatus(result.ok ? "sent" : "failed");
  }

  return (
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
      {status === "sent" && <p role="status">{LMS.linkSent}</p>}
      {status === "failed" && (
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
