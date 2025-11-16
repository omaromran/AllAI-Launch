import bcrypt from "bcryptjs";
import { db } from "../db";
import { users, organizationMembers, vendors } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { storage } from "../storage";

export async function findUserByEmail(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return user;
}

export async function verifyPassword(password: string, passwordHash: string | null): Promise<boolean> {
  if (!passwordHash) {
    return false;
  }
  return await bcrypt.compare(password, passwordHash);
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

export async function getUserRole(userId: string): Promise<{ role: string; orgId?: string } | null> {
  // Check organization members for role
  const [member] = await db
    .select()
    .from(organizationMembers)
    .where(eq(organizationMembers.userId, userId))
    .limit(1);

  if (member) {
    return { role: member.role, orgId: member.orgId };
  }

  // Check if user is a contractor (vendor)
  const [contractor] = await db
    .select()
    .from(vendors)
    .where(eq(vendors.userId, userId))
    .limit(1);

  if (contractor) {
    return { role: "contractor", orgId: contractor.orgId };
  }

  // Check if user owns an organization (landlord)
  const org = await storage.getUserOrganization(userId);
  if (org) {
    return { role: "landlord", orgId: org.id };
  }

  return null;
}

export function isRoleAllowed(userRole: string | null, requiredRole: string): boolean {
  if (!userRole) return false;
  
  // Map organization member roles to our role system
  const roleMap: Record<string, string> = {
    "admin": "landlord",
    "manager": "landlord",
    "tenant": "tenant",
    "vendor": "contractor",
  };

  const mappedRole = roleMap[userRole] || userRole;
  return mappedRole === requiredRole;
}

