import { AuthScreen, type AuthPageProps } from "@/components/auth/auth-screen";
export const metadata = { title: "Sign up" };
export default function SignUp({ searchParams }: AuthPageProps) {
  return <AuthScreen mode="sign-up" searchParams={searchParams} />;
}
