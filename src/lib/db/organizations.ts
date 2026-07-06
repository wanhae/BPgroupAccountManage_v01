import type { Organization, Prisma } from "@/generated/prisma/client/client"

import { prisma } from "@/lib/db/prisma"

export function listOrganizations(): Promise<readonly Organization[]> {
  return prisma.organization.findMany({
    orderBy: { name: "asc" }
  })
}

export function findOrganizationByName(name: string): Promise<Organization | null> {
  return prisma.organization.findUnique({
    where: { name }
  })
}

export function createOrganization(data: Prisma.OrganizationCreateInput): Promise<Organization> {
  return prisma.organization.create({ data })
}
