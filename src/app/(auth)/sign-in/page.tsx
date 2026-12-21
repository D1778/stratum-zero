import { AuthScreen, type AuthPageProps } from "@/components/auth/auth-screen";
export const metadata = { title: "Sign in" };
export default function SignIn({ searchParams }: AuthPageProps) {
  return <AuthScreen mode="sign-in" searchParams={searchParams} />;
}
