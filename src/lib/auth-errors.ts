// Turn a Supabase Auth error into a message the teacher can act on, so a
// failed magic link shows its real cause instead of a generic "try again".
import { LMS } from "@/constants/labels.vi";

const HTTP_UNAUTHORIZED = 401;
const HTTP_TOO_MANY_REQUESTS = 429;

const BY_CODE: Record<string, string> = {
  over_email_send_rate_limit: LMS.authErrors.rateLimit,
  over_request_rate_limit: LMS.authErrors.rateLimit,
  email_address_not_authorized: LMS.authErrors.notAuthorized,
  email_provider_disabled: LMS.authErrors.emailDisabled,
  otp_disabled: LMS.authErrors.emailDisabled,
  signup_disabled: LMS.authErrors.signupDisabled,
  email_address_invalid: LMS.invalidEmail,
  validation_failed: LMS.invalidEmail,
  otp_expired: LMS.authErrors.codeInvalid,
};

export interface AuthErrorLike {
  message: string;
  code?: string;
  status?: number;
  name?: string;
}

export function describeAuthError(error: AuthErrorLike): string {
  const known = error.code ? BY_CODE[error.code] : undefined;
  let reason = known;
  if (!reason && error.status === HTTP_TOO_MANY_REQUESTS) reason = LMS.authErrors.rateLimit;
  if (!reason && (error.status === HTTP_UNAUTHORIZED || /invalid api key/i.test(error.message))) {
    reason = LMS.authErrors.badKey;
  }
  if (!reason && error.name === "AuthRetryableFetchError") reason = LMS.authErrors.badUrl;
  if (!reason && /sending .*email/i.test(error.message)) reason = LMS.authErrors.smtp;
  return `${reason ?? LMS.loginFailed} (${error.code ?? error.status ?? "?"}: ${error.message})`;
}

/** Message for /login?error=<code> after a magic link failed to sign in. */
export function describeLinkError(code: string): string {
  if (code === "bad_code_verifier" || code === "flow_state_not_found") return LMS.authErrors.linkOtherBrowser;
  return LMS.authErrors.linkInvalid;
}
