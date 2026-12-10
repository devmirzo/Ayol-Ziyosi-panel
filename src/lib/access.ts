import type { Me } from "@/lib/auth"

export const isStaff = (me: Me) => me.role === "admin" || me.role === "owner"

// Bot bilan bir xil qoida: adminlar yoki muddati amaldagi faol a'zolar
export const isEntitled = (me: Me) =>
  isStaff(me) ||
  (me.status === "active" &&
    !!me.subscription_until &&
    new Date(me.subscription_until) > new Date())