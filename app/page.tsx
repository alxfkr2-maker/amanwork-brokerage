import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import AuthGate from "@/components/AuthGate";
import LoggedInHome from "@/components/LoggedInHome";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getCurrentUser();
  if (!session) {
    return <AuthGate />;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      fullName: true,
      role: true,
      isVerified: true,
    },
  });

  if (!user) {
    return <AuthGate />;
  }

  return <LoggedInHome user={user} />;
}