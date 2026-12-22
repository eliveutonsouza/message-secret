import { ProfileClient } from "./profile-client";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { UserService } from "@/lib/services/user-service";

export default async function ProfilePage() {
  const user = await requireAuth();
  const userData = await UserService.getUserById(user.id!);
  if (!userData) redirect("/login");

  return <ProfileClient user={userData} />;
}
