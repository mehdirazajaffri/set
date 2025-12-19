import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ForbiddenError, handleApiError } from "@/lib/errors";
import { paginationSchema } from "@/lib/validators";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      throw new ForbiddenError("Admin access required");
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const pagination = paginationSchema.parse(Object.fromEntries(searchParams));

    const where: any = {};
    if (status) {
      where.status = status;
    }

    const [pendingDonations, total] = await Promise.all([
      prisma.pendingDonation.findMany({
        where,
        include: {
          campaign: {
            select: {
              id: true,
              title: true,
              slug: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      prisma.pendingDonation.count({ where }),
    ]);

    return Response.json({
      pendingDonations,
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
