import type { User } from "../lib/types";

const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";

export default function Avatar({ user, size = 36 }: { user: Pick<User, "name" | "avatar">; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  return user.avatar ? (
    <img src={user.avatar} alt="" style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span style={style} className="flex shrink-0 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white" aria-hidden="true">
      {initials(user.name)}
    </span>
  );
}
