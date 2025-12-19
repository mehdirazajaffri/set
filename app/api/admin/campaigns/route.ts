import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ForbiddenError, ValidationError, handleApiError } from "@/lib/errors";
import {
  createCampaignSchema,
  campaignFilterSchema,
  paginationSchema,
} from "@/lib/validators";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/date-utils";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const body = await req.json();
    const validated = createCampaignSchema.parse(body);

    // Generate slug if not provided
    let slug = validated.slug || generateSlug(validated.title);

    // Ensure slug is unique
    let slugExists = await prisma.campaign.findUnique({
      where: { slug },
    });

    if (slugExists) {
      // Append a number to make it unique
      let counter = 1;
      let uniqueSlug = `${slug}-${counter}`;
      while (
        await prisma.campaign.findUnique({ where: { slug: uniqueSlug } })
      ) {
        counter++;
        uniqueSlug = `${slug}-${counter}`;
      }
      slug = uniqueSlug;
    }

    const campaign = await prisma.campaign.create({
      data: {
        title: validated.title,
        description: validated.description,
        targetGoal: validated.targetGoal ? validated.targetGoal : null,
        slug,
        isActive: validated.isActive ?? true,
      },
    });

    return Response.json(campaign, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { searchParams } = new URL(req.url);
    const filters = campaignFilterSchema.parse(
      Object.fromEntries(searchParams)
    );
    const pagination = paginationSchema.parse(Object.fromEntries(searchParams));

    const where: any = {};

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: "insensitive" } },
        { description: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    const [campaigns, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        include: {
          _count: {
            select: { donors: true, pendingDonations: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      prisma.campaign.count({ where }),
    ]);

    // Calculate amount raised for each campaign
    const campaignsWithProgress = await Promise.all(
      campaigns.map(async (campaign) => {
        // Get all donations from donors linked to this campaign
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

        return {
          ...campaign,
          amountRaised,
          progressPercentage: campaign.targetGoal
            ? (amountRaised / Number(campaign.targetGoal)) * 100
            : null,
        };
      })
    );

    return Response.json({
      campaigns: campaignsWithProgress,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
