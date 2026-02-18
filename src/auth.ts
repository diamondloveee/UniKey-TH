import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt"
  },
  providers: [
    Credentials({
      name: "Admin Login",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email.trim().toLowerCase() : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        if (!email || !password) return null;

        let admin = await prisma.adminUser.findFirst({
          where: { email, active: true }
        });

        if (!admin) {
          const bootstrapEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
          const bootstrapPassword = process.env.ADMIN_PASSWORD?.trim();
          if (bootstrapEmail && bootstrapPassword && email === bootstrapEmail && password === bootstrapPassword) {
            const passwordHash = await bcrypt.hash(password, 12);
            admin = await prisma.adminUser.create({
              data: {
                email,
                name: "Admin",
                passwordHash,
                active: true,
                lastLoginAt: new Date()
              }
            });
          } else {
            return null;
          }
        }

        const isValid = await bcrypt.compare(password, admin.passwordHash);
        if (!isValid) return null;

        await prisma.adminUser.update({
          where: { id: admin.id },
          data: { lastLoginAt: new Date() }
        });

        return {
          id: String(admin.id),
          email: admin.email,
          name: admin.name ?? "Admin"
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.sub = String(user.id);
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        (session.user as { id?: string }).id = token.sub;
      }
      return session;
    }
  }
});
