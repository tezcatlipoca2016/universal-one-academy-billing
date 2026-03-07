import { z } from "zod";
import { eq, and, gt, desc } from "drizzle-orm";
import { nanoid } from "nanoid";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { teamInvites, users } from "../../drizzle/schema";

// Only super_admin and admin can manage team
const managerProcedure = protectedProcedure.use(({ ctx, next }) => {
  const role = ctx.user.role as string;
  if (role !== "admin" && role !== "super_admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can manage team members." });
  }
  return next({ ctx });
});

export const teamRouter = router({
  // List all team members (users with non-user roles + pending invites)
  listMembers: managerProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

    const members = await db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt));

    const invites = await db
      .select()
      .from(teamInvites)
      .orderBy(desc(teamInvites.createdAt));

    return { members, invites };
  }),

  // Create an invite link for a new team member
  createInvite: managerProcedure
    .input(z.object({
      email: z.string().email(),
      role: z.enum(["super_admin", "admin", "staff"]),
      origin: z.string().url(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      // Only super_admin can create admin or super_admin invites
      if ((input.role === "admin" || input.role === "super_admin") && (ctx.user.role as string) !== "super_admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only Super Admins can invite Admins." });
      }

      const token = nanoid(48);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      await db.insert(teamInvites).values({
        email: input.email,
        role: input.role,
        token,
        invitedBy: ctx.user.id,
        inviterName: ctx.user.name ?? "Academy Admin",
        status: "pending",
        expiresAt,
      });

      const inviteUrl = `${input.origin}/join?token=${token}`;
      return { inviteUrl, token, expiresAt };
    }),

  // Accept an invite (called when user visits the invite link)
  acceptInvite: protectedProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const now = new Date();
      const [invite] = await db
        .select()
        .from(teamInvites)
        .where(and(eq(teamInvites.token, input.token), eq(teamInvites.status, "pending")))
        .limit(1);

      if (!invite) throw new TRPCError({ code: "NOT_FOUND", message: "Invite not found or already used." });
      if (invite.expiresAt < now) {
        await db.update(teamInvites).set({ status: "expired" }).where(eq(teamInvites.id, invite.id));
        throw new TRPCError({ code: "BAD_REQUEST", message: "This invite has expired." });
      }

      // Update user role
      await db.update(users).set({ role: invite.role as any }).where(eq(users.id, ctx.user.id));

      // Mark invite as accepted
      await db.update(teamInvites).set({
        status: "accepted",
        acceptedBy: ctx.user.id,
        acceptedAt: now,
      }).where(eq(teamInvites.id, invite.id));

      return { success: true, role: invite.role };
    }),

  // Change a team member's role
  changeRole: managerProcedure
    .input(z.object({
      userId: z.number(),
      role: z.enum(["user", "staff", "admin", "super_admin"]),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      if ((input.role === "admin" || input.role === "super_admin") && (ctx.user.role as string) !== "super_admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only Super Admins can assign Admin roles." });
      }

      await db.update(users).set({ role: input.role as any }).where(eq(users.id, input.userId));
      return { success: true };
    }),

  // Revoke an invite
  revokeInvite: managerProcedure
    .input(z.object({ inviteId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.update(teamInvites).set({ status: "revoked" }).where(eq(teamInvites.id, input.inviteId));
      return { success: true };
    }),

  // Get invite details by token (for the accept page)
  getInviteByToken: protectedProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [invite] = await db
        .select()
        .from(teamInvites)
        .where(eq(teamInvites.token, input.token))
        .limit(1);

      return invite ?? null;
    }),
});
