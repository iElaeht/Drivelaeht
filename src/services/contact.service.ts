import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/services/auth.service";

export type ContactSortOption = "name_asc" | "name_desc" | "recent" | "company";

export interface ListContactsOptions {
  q?: string;
  favoriteOnly?: boolean;
  sort?: ContactSortOption;
}

export interface CreateContactServiceInput {
  name: string;
  phone?: string | null;
  email?: string | null;
  company?: string | null;
  companyPhone?: string | null;
  companyEmail?: string | null;
  notes?: string | null;
  isFavorite?: boolean;
}

export interface UpdateContactServiceInput {
  id: string;
  name?: string;
  phone?: string | null;
  email?: string | null;
  company?: string | null;
  companyPhone?: string | null;
  companyEmail?: string | null;
  notes?: string | null;
  isFavorite?: boolean;
}

interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

function normalizeNullableText(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function normalizeNullableEmail(value?: string | null): string | null {
  const trimmed = value?.trim().toLowerCase();
  return trimmed ? trimmed : null;
}

function serializeContact(contact: {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  companyPhone: string | null;
  companyEmail: string | null;
  notes: string | null;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: contact.id,
    name: contact.name,
    phone: contact.phone,
    email: contact.email,
    company: contact.company,
    companyPhone: contact.companyPhone,
    companyEmail: contact.companyEmail,
    notes: contact.notes,
    isFavorite: contact.isFavorite,
    createdAt: contact.createdAt.toISOString(),
    updatedAt: contact.updatedAt.toISOString(),
  };
}

function buildOrderBy(
  sort: ContactSortOption = "name_asc"
): Prisma.ContactOrderByWithRelationInput[] {
  if (sort === "name_desc") {
    return [{ isFavorite: "desc" }, { name: "desc" }];
  }
  if (sort === "recent") {
    return [{ isFavorite: "desc" }, { createdAt: "desc" }];
  }
  if (sort === "company") {
    return [
      { isFavorite: "desc" },
      { company: { sort: "asc", nulls: "last" } },
      { name: "asc" },
    ];
  }
  return [{ isFavorite: "desc" }, { name: "asc" }];
}

export async function listUserContacts(
  userId: string,
  options: ListContactsOptions | string = {}
) {
  const normalizedOptions: ListContactsOptions =
    typeof options === "string" ? { q: options } : options;

  const query = normalizedOptions.q?.trim();
  const favoriteOnly = Boolean(normalizedOptions.favoriteOnly);
  const sort = normalizedOptions.sort ?? "name_asc";

  const contacts = await prisma.contact.findMany({
    where: {
      userId,
      ...(favoriteOnly ? { isFavorite: true } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { phone: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
              { company: { contains: query, mode: "insensitive" } },
              { companyPhone: { contains: query, mode: "insensitive" } },
              { companyEmail: { contains: query, mode: "insensitive" } },
              { notes: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: buildOrderBy(sort),
  });

  return contacts.map(serializeContact);
}

export async function createUserContact(
  userId: string,
  input: CreateContactServiceInput,
  meta: RequestMeta = {}
) {
  const created = await prisma.contact.create({
    data: {
      userId,
      name: input.name.trim(),
      phone: normalizeNullableText(input.phone),
      email: normalizeNullableEmail(input.email),
      company: normalizeNullableText(input.company),
      companyPhone: normalizeNullableText(input.companyPhone),
      companyEmail: normalizeNullableEmail(input.companyEmail),
      notes: normalizeNullableText(input.notes),
      isFavorite: Boolean(input.isFavorite),
    },
  });

  await logActivity(userId, "CONTACT_CREATE", meta);
  return serializeContact(created);
}

export async function updateUserContact(
  userId: string,
  input: UpdateContactServiceInput,
  meta: RequestMeta = {}
) {
  const existing = await prisma.contact.findFirst({
    where: { id: input.id, userId },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  const data: Prisma.ContactUpdateInput = {};

  if (input.name !== undefined) {
    data.name = input.name.trim();
  }
  if (input.phone !== undefined) {
    data.phone = normalizeNullableText(input.phone);
  }
  if (input.email !== undefined) {
    data.email = normalizeNullableEmail(input.email);
  }
  if (input.company !== undefined) {
    data.company = normalizeNullableText(input.company);
  }
  if (input.companyPhone !== undefined) {
    data.companyPhone = normalizeNullableText(input.companyPhone);
  }
  if (input.companyEmail !== undefined) {
    data.companyEmail = normalizeNullableEmail(input.companyEmail);
  }
  if (input.notes !== undefined) {
    data.notes = normalizeNullableText(input.notes);
  }
  if (input.isFavorite !== undefined) {
    data.isFavorite = input.isFavorite;
  }

  const updated = await prisma.contact.update({
    where: { id: input.id },
    data,
  });

  await logActivity(userId, "CONTACT_UPDATE", meta);
  return serializeContact(updated);
}

export async function deleteUserContact(
  userId: string,
  contactId: string,
  meta: RequestMeta = {}
): Promise<boolean> {
  const result = await prisma.contact.deleteMany({
    where: {
      id: contactId,
      userId,
    },
  });

  if (result.count > 0) {
    await logActivity(userId, "CONTACT_DELETE", meta);
    return true;
  }

  return false;
}