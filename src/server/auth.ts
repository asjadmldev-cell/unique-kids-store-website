import "server-only";
import { phoneNumber } from "better-auth/plugins";
import {
  localOtpDelivery,
  localOtpEnabled,
  localOtpOrigins,
} from "./local-otp";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { authRateLimitStorage } from "./auth-rate-limit";
import { getDatabase } from "./db";
import { getServerEnvironment } from "./env";
import { requireAuthConfiguration } from "./env-schema";
function createAuth() {
  const config = requireAuthConfiguration(getServerEnvironment());
  return betterAuth({
    appName: "Unique Kids Zone",
    baseURL: config.baseURL,
    trustedOrigins: localOtpOrigins(),
    secret: config.secret,
    database: prismaAdapter(getDatabase(), {
      provider: "postgresql",
      transaction: true,
    }),
    plugins: [
      phoneNumber({
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 5,
        phoneNumberValidator: (phone) => /^\+91[6-9]\d{9}$/.test(phone),
        sendOTP: ({ code }) => {
          const delivery = localOtpDelivery.getStore();
          if (!localOtpEnabled() || !delivery)
            throw new Error("Local OTP delivery is not enabled.");
          delivery.code = code;
        },
        signUpOnVerification: {
          getTempEmail: (phone) =>
            `customer-${phone.replace(/\D/g, "")}@phone.uniquekidszone.invalid`,
          getTempName: () => localOtpDelivery.getStore()?.name ?? "Customer",
        },
        callbackOnVerification: async ({ phoneNumber: phone, user }) => {
          const delivery = localOtpDelivery.getStore();
          if (!localOtpEnabled() || !delivery)
            throw new Error("Local OTP verification is not enabled.");
          await getDatabase().$transaction(async (tx) => {
            await tx.user.update({
              where: { id: user.id },
              data: { name: delivery.name },
            });
            await tx.customer.upsert({
              where: { userId: user.id },
              create: { userId: user.id, name: delivery.name, phone },
              update: { name: delivery.name, phone },
            });
            await tx.loginActivity.create({
              data: { userId: user.id, outcome: "LOCAL_PHONE_SUCCESS" },
            });
          });
        },
      }),
    ],
    account: { modelName: "AuthAccount" },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
    },
    session: {
      expiresIn: 60 * 60 * 8,
      updateAge: 60 * 30,
      cookieCache: { enabled: false },
    },
    rateLimit: {
      customStorage: authRateLimitStorage,
      enabled: true,
      window: 60,
      max: 30,
      customRules: { "/sign-in/email": { window: 60, max: 5 } },
    },
  });
}
let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  return (instance ??= createAuth());
}
export async function getAdmin(headers: Headers) {
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET) return null;
  const session = await getAuth().api.getSession({ headers });
  if (!session) return null;
  const user = await getDatabase().user.findUnique({
    where: { id: session.user.id },
    include: {
      roles: {
        include: {
          role: { include: { permissions: { include: { permission: true } } } },
        },
      },
    },
  });
  if (!user || user.status !== "ACTIVE" || !user.roles.length) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roles: user.roles.map((r) => r.role.name),
    permissions: [
      ...new Set(
        user.roles.flatMap((r) =>
          r.role.permissions.map((p) => p.permission.key),
        ),
      ),
    ],
  };
}
