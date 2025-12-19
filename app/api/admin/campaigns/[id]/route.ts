import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  handleApiError,
} from "@/lib/errors";
import { updateCampaignSchema } from "@/lib/validators";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/date-utils";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { id } = await params;
    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: {
        donors: {
          select: {
            id: true,
            name: true,
            emailAddress: true,
          },
        },
        _count: {
          select: { donors: true, pendingDonations: true },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    // Calculate amount raised
    const donations = await prisma.donation.findMany({
      where: {
        donor: {
          campaigns: {
            some: { id: campaign.id },
          },
        },
      },
      select: { amount: true },
    });

    const amountRaised = donations.reduce(
      (sum, d) => sum + Number(d.amount),
      0
    );

    return Response.json({
      ...campaign,
      amountRaised,
      progressPercentage: campaign.targetGoal
        ? (amountRaised / Number(campaign.targetGoal)) * 100
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { id } = await params;
    const body = await req.json();
    const validated = updateCampaignSchema.parse(body);

    const existing = await prisma.campaign.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundError("Campaign not found");
    }

    // Generate new slug if title is being updated
    let slug = existing.slug;
    if (validated.title && validated.title !== existing.title) {
      slug = generateSlug(validated.title);
      // Ensure slug is unique
      const slugExists = await prisma.campaign.findUnique({
        where: { slug },
      });
      if (slugExists && slugExists.id !== id) {
        let counter = 1;
        let uniqueSlug = `${slug}-${counter}`;
        while (
          await prisma.campaign.findFirst({
            where: { slug: uniqueSlug, id: { not: id } },
          })
        ) {
          counter++;
          uniqueSlug = `${slug}-${counter}`;
        }
        slug = uniqueSlug;
      }
    }

    const campaign = await prisma.campaign.update({
      where: { id },
      data: {
        ...(validated.title && { title: validated.title }),
        ...(validated.description && { description: validated.description }),
        ...(validated.targetGoal !== undefined && {
          targetGoal: validated.targetGoal,
        }),
        ...(slug && { slug }),
        ...(validated.isActive !== undefined && {
          isActive: validated.isActive,
        }),
      },
    });

    return Response.json(campaign);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { id } = await params;
    const body = await req.json();
    const { donorIds } = body;

    if (!Array.isArray(donorIds)) {
      throw new ValidationError("donorIds must be an array");
    }

    // Verify all donors exist
    const donors = await prisma.donor.findMany({
      where: { id: { in: donorIds } },
    });

    if (donors.length !== donorIds.length) {
      throw new ValidationError("One or more donor IDs are invalid");
    }

    const campaign = await prisma.campaign.update({
      where: { id },
      data: {
        donors: {
          set: donorIds.map((id: string) => ({ id })),
        },
      },
      include: {
        donors: {
          select: {
            id: true,
            name: true,
            emailAddress: true,
          },
        },
      },
    });

    return Response.json(campaign);
  } catch (error) {
    return handleApiError(error);
  }
}
