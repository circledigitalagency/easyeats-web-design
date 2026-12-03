/**
 * Standalone public support page (BR-P-167 / FR-674, FR-675, FR-676).
 *
 * Served at /support and reachable without signing in. Wraps the support form
 * in the common public page shell (header/footer, FR-757/758) so it is a
 * dedicated page rather than an embedded landing-page anchor.
 */
import PublicPageShell from "../common/PublicPageShell";
import SupportFormSection from "./SupportFormSection";

const SupportPage = () => {
  return (
    <PublicPageShell>
      <SupportFormSection standalone />
    </PublicPageShell>
  );
};

export default SupportPage;
