import { LMS } from "@/constants/labels.vi";

export function Loading() {
  return (
    <p
      role="status"
      className="p-6 text-center font-bold"
    >
      {LMS.loading}
    </p>
  );
}
