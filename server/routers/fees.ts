import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getAllFeeCategories, createFeeCategory, updateFeeCategory, deleteFeeCategory } from "../db";

export const feesRouter = router({
  list: protectedProcedure.query(async () => {
    return getAllFeeCategories();
  }),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1),
      nameEs: z.string().optional().nullable(),
      type: z.enum(["tuition", "books", "digital_inscription", "physical_inscription", "damaged_property", "misc"]),
      defaultAmount: z.string().optional().nullable(),
      description: z.string().optional().nullable(),
      descriptionEs: z.string().optional().nullable(),
    }))
    .mutation(async ({ input }) => {
      await createFeeCategory({ ...input, isActive: true });
      return { success: true };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      data: z.object({
        name: z.string().optional(),
        nameEs: z.string().optional().nullable(),
        type: z.enum(["tuition", "books", "digital_inscription", "physical_inscription", "damaged_property", "misc"]).optional(),
        defaultAmount: z.string().optional().nullable(),
        description: z.string().optional().nullable(),
        descriptionEs: z.string().optional().nullable(),
        isActive: z.boolean().optional(),
      }),
    }))
    .mutation(async ({ input }) => {
      await updateFeeCategory(input.id, input.data as any);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteFeeCategory(input.id);
      return { success: true };
    }),
});
