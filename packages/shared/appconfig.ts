import type { Role } from "./store";

export const singleRole = (import.meta.env.VITE_APP_ROLE as Role | undefined) || null;

export function appPath(role: Role, sub = "") {
  const clean = sub.replace(/^\/+/, "");
  const prefix = singleRole ? "" : `/${role}`;
  return clean ? `${prefix}/${clean}` : prefix || "/";
}
