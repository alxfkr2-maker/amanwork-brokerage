import { getAuthenticatedUser } from "@/lib/auth";
import AuthGate from "@/components/AuthGate";
import LoggedInHome from "@/components/LoggedInHome";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return <AuthGate />;
  }

  return (
    <LoggedInHome
      user={{
        fullName: user.fullName,
        role: user.role,
        isVerified: user.isVerified,
      }}
    />
  );
}
