import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  FranchiseError,
  type ApplicationInput,
  type WizardContext,
} from "../franchise/types";
import FranchiseWizard from "../franchise/wizard/FranchiseWizard";
import { useThemeState } from "../website/theme";
import { membershipApi } from "./api";

interface Registration {
  /** Opens the restaurant registration over whatever page the visitor is on. */
  open: () => void;
}

const Ctx = createContext<Registration>({ open: () => {} });
export const useRegistration = () => useContext(Ctx);

const DONE = {
  heading: "Thanks, your application is in",
  lines: [
    "We will email you once EasyEats has reviewed it. Your restaurant only starts trading once it is approved.",
    "Keep this reference handy if you contact support.",
  ],
  button: "Done",
};

/** Nobody is signed in, so there are no owner profiles or registered company to fill in from. */
const NO_PROFILE: WizardContext = {
  owners: [],
  company: { name: "", address: "" },
};

/** Holds the registration modal for every public page, so any "Become a member" button can open it. */
export default function RegistrationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  // A new key each time it opens, so a second registration never starts from the first one's answers.
  const [round, setRound] = useState(0);
  const terms = useRef<string | null>(null);
  // Same rule as the rest of the public site: the visitor's device setting decides.
  const [theme] = useThemeState();

  const open = useCallback(() => {
    setRound((n) => n + 1);
    setShown(true);
    // Terms version the visitor is agreeing to. Checked again at submit, in case it changed in between.
    membershipApi.currentTerms().then(
      (t) => (terms.current = t.versionNumber),
      () => (terms.current = null),
    );
  }, []);
  const value = useMemo(() => ({ open }), [open]);

  async function submitWith(input: ApplicationInput) {
    const current = await membershipApi.currentTerms();
    if (terms.current && current.versionNumber !== terms.current) {
      terms.current = current.versionNumber;
      throw new FranchiseError("terms_changed");
    }
    return membershipApi.apply({
      ...input,
      acceptance: { ...input.acceptance, termsVersion: current.versionNumber },
    });
  }

  return (
    <Ctx.Provider value={value}>
      {children}
      {shown && (
        <div className={theme === "dark" ? "ee-dark" : undefined}>
          <FranchiseWizard
            key={round}
            title="Restaurant registration"
            context={NO_PROFILE}
            submitWith={submitWith}
            verifyContact
            welcome
            done={DONE}
            onSubmitted={() => {}}
            onClose={() => setShown(false)}
          />
        </div>
      )}
    </Ctx.Provider>
  );
}
