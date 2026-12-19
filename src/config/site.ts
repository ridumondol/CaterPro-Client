function readOptionalEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export const siteConfig = {
  contactEmail: readOptionalEnv(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  contactPhone: readOptionalEnv(process.env.NEXT_PUBLIC_CONTACT_PHONE),
  contactAddress: readOptionalEnv(process.env.NEXT_PUBLIC_CONTACT_ADDRESS),
  socialLinks: {
    facebook: readOptionalEnv(process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK),
    instagram: readOptionalEnv(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM),
    x: readOptionalEnv(process.env.NEXT_PUBLIC_SOCIAL_X),
  },
};
