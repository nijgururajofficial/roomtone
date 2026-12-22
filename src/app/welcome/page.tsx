import { Landing } from "@/components/landing/landing";

/**
 * The front door. Signed-out visitors see this at "/" (see src/proxy.ts);
 * /welcome shows it to anyone.
 */
export default function WelcomePage() {
  return <Landing />;
}
