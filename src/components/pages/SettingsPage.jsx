import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Shield,
  Mail,
  KeyRound,
  Clock,
  Lock,
  Monitor,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ArrowRight,
  Smartphone,
} from "lucide-react";

import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import { useAuth } from "../context/AuthContext";

/* ============================================================
   SETTINGS PAGE
   ============================================================ */

const SettingsPage = () => {
  const { user, authReady } = useAuth();

  const effectiveRole = (
    user?.role ||
    authStorage.get("role") ||
    ""
  ).toUpperCase();

  const isAdmin =
    effectiveRole === "ADMINISTRATOR";

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  /*
   * All sections collapsed on page load.
   */
  const [openSection, setOpenSection] =
    useState("");

  const [profile, setProfile] =
    useState(null);

  /* ============================================================
     EMAIL CHANGE
     ============================================================ */

  const [
    emailVerified,
    setEmailVerified,
  ] = useState(false);

  const [
    emailToken,
    setEmailToken,
  ] = useState("");

  const [
    tokenInput,
    setTokenInput,
  ] = useState("");

  /* ============================================================
     PASSWORD CHANGE
     ============================================================ */

  /*
   * verify -> token -> newPassword
   */
  const [
    passwordStep,
    setPasswordStep,
  ] = useState("verify");

  const [
    passwordTokenInput,
    setPasswordTokenInput,
  ] = useState("");

  /* ============================================================
     CELLPHONE CHANGE

     initiate -> verify
     ============================================================ */

  const [
    cellphoneStep,
    setCellphoneStep,
  ] = useState("initiate");

  /* ============================================================
     ACCOUNT RECOVERY
     ============================================================ */

  const [
    phoneRecoveryVerified,
    setPhoneRecoveryVerified,
  ] = useState(false);

  const [
    highlightEmail,
    setHighlightEmail,
  ] = useState(false);

  const emailSectionRef =
    useRef(null);

  /* ============================================================
     FORM
     ============================================================ */

  const [form, setForm] = useState({
    name: "",
    surname: "",
    email: "",
    phoneNumber: "",
    franchiseName: "",

    emailCurrentPassword: "",
    newEmail: "",
    confirmNewEmail: "",

    passwordCurrentPassword: "",
    newPassword: "",
    confirmPassword: "",

    newPhoneNumber: "",
    cellphoneCurrentPassword: "",
    cellphoneOtpInput: "",
  });

  /* ============================================================
     PAGE TITLE
     ============================================================ */

  useEffect(() => {
    document.title = "Settings";
  }, []);

  /* ============================================================
     ACCORDION
     ============================================================ */

  const toggleSection = (section) => {
    setOpenSection((current) =>
      current === section ? "" : section
    );
  };

  /* ============================================================
     VALIDATION
     ============================================================ */

  const isValidEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(
      email || ""
    );

  const isValidSAPhone = (phone) =>
    !phone ||
    /^\+27[6-8][0-9]{8}$/.test(phone);

  /* ============================================================
     FRANCHISE NAME
     ============================================================ */

  const getFranchiseName = (me) =>
    me?.franchise?.name ||
    me?.franchise?.franchiseName ||
    me?.franchiseName ||
    me?.linkedFranchise?.name ||
    me?.linkedFranchise?.franchiseName ||
    me?.store?.franchise?.name ||
    me?.store?.franchiseName ||
    "No franchise linked";

  /* ============================================================
     POPULATE PROFILE
     ============================================================ */

  const populateProfile = (me) => {
    setProfile(me);

    setForm((previous) => ({
      ...previous,

      name: me?.name || "",
      surname: me?.surname || "",
      email: me?.email || "",
      phoneNumber: me?.phoneNumber || "",

      franchiseName:
        getFranchiseName(me),
    }));
  };

  /* ============================================================
     LOAD PROFILE
     ============================================================ */

  useEffect(() => {
    if (!authReady) {
      return;
    }

    const token =
      user?.token ||
      authStorage.get("token");

    if (!token) {
      console.warn(
        "[SETTINGS] No authentication token available."
      );

      setLoading(false);
      return;
    }

    const controller =
      new AbortController();

    let cancelled = false;

    const loadProfile = async () => {
      setLoading(true);

      const requestProfile =
        async () => {
          const response =
            await api.get(
              "/api/users/me",
              {
                signal:
                  controller.signal,
              }
            );

          return response.data;
        };

      try {
        const me =
          await requestProfile();

        if (cancelled) {
          return;
        }

        populateProfile(me);
      } catch (error) {
        if (
          error?.name ===
            "CanceledError" ||
          error?.code ===
            "ERR_CANCELED"
        ) {
          return;
        }

        const status =
          error?.response?.status || 0;

        console.error(
          "[SETTINGS] Initial profile request failed:",
          {
            status,
            message:
              error?.message,
            response:
              error?.response?.data,
          }
        );

        /*
         * Retry transient failures only.
         */
        const shouldRetry =
          !error.response ||
          status === 0 ||
          status === 500 ||
          status === 502 ||
          status === 503 ||
          status === 504;

        if (shouldRetry) {
          try {
            await new Promise(
              (resolve) =>
                setTimeout(
                  resolve,
                  700
                )
            );

            if (cancelled) {
              return;
            }

            const me =
              await requestProfile();

            if (cancelled) {
              return;
            }

            populateProfile(me);

            return;
          } catch (retryError) {
            if (
              retryError?.name ===
                "CanceledError" ||
              retryError?.code ===
                "ERR_CANCELED"
            ) {
              return;
            }

            console.error(
              "[SETTINGS] Profile retry failed:",
              {
                status:
                  retryError?.response
                    ?.status,

                message:
                  retryError?.message,

                response:
                  retryError?.response
                    ?.data,
              }
            );
          }
        }

        if (
          !cancelled &&
          status !== 401 &&
          status !== 403
        ) {
          alert(
            "Failed to load profile."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    authReady,
    user?.token,
  ]);

  /* ============================================================
     FORM CHANGE
     ============================================================ */

  const handleChange = (event) => {
    const {
      name,
      value,
    } = event.target;

    /*
     * Existing +27 cellphone logic.
     * Shared between the (read-only) profile "phoneNumber"
     * field and the new "newPhoneNumber" change field.
     */
    if (
      name === "phoneNumber" ||
      name === "newPhoneNumber"
    ) {
      if (value === "") {
        setForm(
          (previous) => ({
            ...previous,
            [name]: "",
          })
        );

        return;
      }

      if (
        value === "+27" ||
        value === "+2" ||
        value === "+"
      ) {
        setForm(
          (previous) => ({
            ...previous,
            [name]: "+27",
          })
        );

        return;
      }

      let digits =
        value.replace(
          /\D/g,
          ""
        );

      if (
        digits.startsWith("27")
      ) {
        digits =
          digits.substring(2);
      }

      if (
        digits.startsWith("0")
      ) {
        digits =
          digits.substring(1);
      }

      digits =
        digits.substring(0, 9);

      setForm(
        (previous) => ({
          ...previous,

          [name]:
            `+27${digits}`,
        })
      );

      return;
    }

    setForm(
      (previous) => ({
        ...previous,
        [name]: value,
      })
    );
  };

  /* ============================================================
     SAVE PROFILE
     ============================================================ */

  const canSaveProfile =
    useMemo(() => {
      if (
        !form.name.trim()
      ) {
        return false;
      }

      if (
        !form.surname.trim()
      ) {
        return false;
      }

      if (
        !form.email.trim() ||
        !isValidEmail(
          form.email
        )
      ) {
        return false;
      }

      if (
        form.phoneNumber &&
        !isValidSAPhone(
          form.phoneNumber
        )
      ) {
        return false;
      }

      return true;
    }, [form]);

  const handleSaveProfile =
    async () => {
      if (!canSaveProfile) {
        alert(
          "Please fix your details before saving."
        );

        return;
      }

      setSaving(true);

      try {
        /*
         * NOTE: phoneNumber is intentionally NOT sent here.
         * Cellphone changes now go through the verified
         * "Change Cellphone Number" flow (OTP-based) so an
         * unverified number is never written directly.
         */
        const payload = {
          name:
            form.name.trim(),

          surname:
            form.surname.trim(),

          email:
            form.email
              .trim()
              .toLowerCase(),
        };

        const response =
          await api.put(
            "/api/users/me",
            payload
          );

        alert(
          "Profile updated successfully."
        );

        setProfile(
          response.data
        );

        setForm(
          (previous) => ({
            ...previous,

            name:
              response.data
                ?.name ||
              previous.name,

            surname:
              response.data
                ?.surname ||
              previous.surname,

            email:
              response.data
                ?.email ||
              previous.email,

            phoneNumber:
              response.data
                ?.phoneNumber ||
              previous.phoneNumber,

            franchiseName:
              getFranchiseName(
                response.data
              ),
          })
        );

        if (
          response.data?.name
        ) {
          localStorage.setItem(
            "name",
            response.data.name
          );
        }

        if (
          response.data?.email
        ) {
          localStorage.setItem(
            "email",
            response.data.email
          );
        }
      } catch (error) {
        console.error(
          "Update failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Update failed."
        );
      } finally {
        setSaving(false);
      }
    };

  /* ============================================================
     VERIFY PASSWORD BEFORE NORMAL EMAIL CHANGE
     ============================================================ */

  const handleVerifyEmailPassword =
    async () => {
      if (
        !form
          .emailCurrentPassword
          .trim()
      ) {
        alert(
          "Please enter your current password."
        );

        return;
      }

      setSaving(true);

      try {
        const response =
          await api.post(
            "/api/users/verify-password",
            {
              password:
                form
                  .emailCurrentPassword,
            }
          );

        if (
          response.data === true
        ) {
          setEmailVerified(
            true
          );
        } else {
          alert(
            "Current password is incorrect."
          );
        }
      } catch (error) {
        console.error(
          "Password verification failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Current password is incorrect."
        );
      } finally {
        setSaving(false);
      }
    };

  /* ============================================================
  /* ============================================================
     REQUEST EMAIL CHANGE
     ============================================================ */

  const handleChangeEmail =
    async () => {
      const newEmail =
        form.newEmail
          .trim()
          .toLowerCase();

      const confirmEmail =
        form.confirmNewEmail
          .trim()
          .toLowerCase();

      if (
        !newEmail ||
        !confirmEmail
      ) {
        alert(
          "Please fill in both email fields."
        );

        return;
      }

      if (
        !phoneRecoveryVerified &&
        !form.emailCurrentPassword
      ) {
        alert(
          "Please enter your current password."
        );

        return;
      }

      if (
        !isValidEmail(newEmail)
      ) {
        alert(
          "Please enter a valid email address."
        );

        return;
      }

      if (
        newEmail !==
        confirmEmail
      ) {
        alert(
          "Email addresses do not match."
        );

        return;
      }

      setSaving(true);

      try {
        await api.post(
          "/api/auth/request-email-change",
          {
            currentPassword:
              phoneRecoveryVerified
                ? ""
                : form
                    .emailCurrentPassword,

            newEmail,

            confirmEmail,

            /*
             * Keep this if your current
             * backend DTO already accepts it.
             */
            phoneRecoveryVerified:
              phoneRecoveryVerified,
          }
        );

        alert(
          "A verification token has been sent to your new email address."
        );

        /*
         * Keep emailVerified true so
         * the verification-token screen
         * remains visible.
         */
        setEmailVerified(true);

        setEmailToken(
          "PENDING"
        );

        /*
         * Recovery has now been used
         * for this email-change request.
         */
        setPhoneRecoveryVerified(
          false
        );
      } catch (error) {
        console.error(
          "Request failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Failed to request email change."
        );
      } finally {
        setSaving(false);
      }
    };

  /* ============================================================
     CONFIRM EMAIL
     ============================================================ */

  const handleConfirmEmail =
    async (token) => {
      if (
        !token ||
        !token.trim()
      ) {
        alert(
          "Please enter the verification token."
        );

        return;
      }

      setSaving(true);

      try {
        await api.post(
          `/api/auth/confirm-email-change?token=${encodeURIComponent(
            token.trim()
          )}`
        );

        alert(
          "Email updated successfully. You will now be redirected to log in with your new email."
        );

        localStorage.clear();

        window.location.href =
          "/?action=login";
      } catch (error) {
        alert(
          error?.response?.data
            ?.message ||
            "Confirmation failed."
        );
      } finally {
        setSaving(false);
      }
    };

  /* ============================================================
     PASSWORD CHANGE - STEP 1
     ============================================================ */

  const handleVerifyCurrentPassword =
    async () => {
      if (
        !form
          .passwordCurrentPassword
      ) {
        alert(
          "Enter your current password."
        );

        return;
      }

      setSaving(true);

      try {
        await api.post(
          "/api/auth/request-password-change",
          {
            currentPassword:
              form
                .passwordCurrentPassword,
          }
        );

        alert(
          "A verification token has been sent to your email address. Enter it below to continue."
        );

        setPasswordStep(
          "token"
        );
      } catch (error) {
        console.error(
          "Password verification request failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Current password is incorrect."
        );
      } finally {
        setSaving(false);
      }
    };

  /* ============================================================
     PASSWORD CHANGE - STEP 2
     ============================================================ */

  const handleConfirmPasswordToken =
  async () => {
    if (
      !passwordTokenInput ||
      !passwordTokenInput.trim()
    ) {
      alert(
        "Enter the verification token from your email."
      );

      return;
    }

    setSaving(true);

    try {
      await api.post(
        `/api/auth/confirm-password-change-token?token=${encodeURIComponent(
          passwordTokenInput.trim()
        )}`
      );

      /*
       * Verification succeeded.
       * Allow user to enter the new password.
       */
      setPasswordStep(
        "newPassword"
      );

    } catch (error) {
      console.error(
        "Token confirmation failed:",
        error
      );

      const message =
        error?.response?.data
          ?.message ||
        "Invalid or expired verification code.";

      alert(message);

      /*
       * The backend is authoritative.
       *
       * Once PASSWORD_CHANGE reaches its failed-attempt
       * limit, exit the OTP verification screen and force
       * the user to restart the password-change flow.
       *
       * Restarting immediately still cannot bypass the
       * backend lock.
       */
      if (
        message.includes(
          "Too many failed attempts"
        )
      ) {
        resetPasswordFlow();
      }

    } finally {
      setSaving(false);
    }
  };

  /* ============================================================
     PASSWORD CHANGE - STEP 3
     ============================================================ */

  const handleSetNewPassword =
    async () => {
      if (!form.newPassword) {
        alert(
          "Enter your new password."
        );

        return;
      }

      if (
        !form.confirmPassword
      ) {
        alert(
          "Confirm your new password."
        );

        return;
      }

      if (
        form.newPassword !==
        form.confirmPassword
      ) {
        alert(
          "Passwords do not match."
        );

        return;
      }

      setSaving(true);

      try {
        await api.post(
          "/api/auth/set-new-password",
          {
            token:
              passwordTokenInput.trim(),

            newPassword:
              form.newPassword,

            confirmPassword:
              form.confirmPassword,
          }
        );

        alert(
          "Password updated successfully. You will now be redirected to log in with your new password."
        );

        localStorage.clear();

        window.location.href =
          "/?action=login";
      } catch (error) {
        console.error(
          "Set new password failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Failed to update password."
        );
      } finally {
        setSaving(false);
      }
    };

  const resetPasswordFlow =
    () => {
      setPasswordStep(
        "verify"
      );

      setPasswordTokenInput(
        ""
      );

      setForm(
        (previous) => ({
          ...previous,

          passwordCurrentPassword:
            "",

          newPassword: "",

          confirmPassword: "",
        })
      );
    };

  /* ============================================================
     CELLPHONE CHANGE - RESET
     ============================================================ */

  const resetCellphoneFlow =
    () => {
      setCellphoneStep(
        "initiate"
      );

      setForm(
        (previous) => ({
          ...previous,

          newPhoneNumber: "",

          cellphoneCurrentPassword:
            "",

          cellphoneOtpInput: "",
        })
      );
    };

  /* ============================================================
     CELLPHONE CHANGE - STEP 1 (INITIATE)
     ============================================================ */

  const handleInitiateCellphoneChange =
    async () => {
      const newPhoneNumber =
        form.newPhoneNumber.trim();

      if (!newPhoneNumber) {
        alert(
          "Please enter your new cellphone number."
        );

        return;
      }

      if (
        !isValidSAPhone(
          newPhoneNumber
        )
      ) {
        alert(
          "Please enter a valid South African cellphone number, e.g. +27821234567."
        );

        return;
      }

      if (
        !form
          .cellphoneCurrentPassword
      ) {
        alert(
          "Please enter your current password."
        );

        return;
      }

      setSaving(true);

      try {
        await api.post(
          "/api/users/cellphone/initiate",
          {
            currentPassword:
              form
                .cellphoneCurrentPassword,

            newPhoneNumber,
          }
        );

        alert(
          "A verification code has been sent to your new cellphone number. Enter it below to confirm the change."
        );

        setCellphoneStep(
          "verify"
        );
      } catch (error) {
        console.error(
          "Cellphone change initiation failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Failed to start cellphone change."
        );
      } finally {
        setSaving(false);
      }
    };

  /* ============================================================
     CELLPHONE CHANGE - STEP 2 (VERIFY)
     ============================================================ */

  const handleVerifyCellphoneChange =
    async () => {
      const code =
        form.cellphoneOtpInput.trim();

      if (!code) {
        alert(
          "Please enter the verification code sent to your new number."
        );

        return;
      }

      setSaving(true);

      try {
        await api.post(
          "/api/users/cellphone/verify",
          {
            code,
          }
        );

        alert(
          "Cellphone number updated successfully. You will now be redirected to log in again."
        );

        localStorage.clear();

        window.location.href =
          "/?action=login";
      } catch (error) {
        console.error(
          "Cellphone verification failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Invalid or expired verification code."
        );
      } finally {
        setSaving(false);
      }
    };

  /* ============================================================
     CELLPHONE CHANGE - RESEND
     ============================================================ */

  const handleResendCellphoneOtp =
    async () => {
      setSaving(true);

      try {
        await api.post(
          "/api/users/cellphone/resend"
        );

        alert(
          "A new verification code has been sent to your new cellphone number."
        );
      } catch (error) {
        console.error(
          "Cellphone OTP resend failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Unable to resend the verification code right now."
        );
      } finally {
        setSaving(false);
      }
    };

  /* ============================================================
     CELLPHONE CHANGE - CANCEL
     ============================================================ */

  const handleCancelCellphoneChange =
    async () => {
      setSaving(true);

      try {
        await api.post(
          "/api/users/cellphone/cancel"
        );
      } catch (error) {
        console.error(
          "Cellphone change cancel failed:",
          error
        );

        alert(
          error?.response?.data
            ?.message ||
            "Failed to cancel the cellphone change."
        );
      } finally {
        setSaving(false);

        resetCellphoneFlow();
      }
    };

  /* ============================================================
     LOADING
     ============================================================ */

  if (loading) {
    return (
      <div
        className="
          min-h-screen
          bg-[#f4f5f7]
          px-8
          py-6
        "
      >
        <div
          className="
            rounded-lg
            bg-white
            p-6
            shadow-sm
          "
        >
          Loading profile...
        </div>
      </div>
    );
  }

  /* ============================================================
     PAGE
     ============================================================ */

  return (
    <div
      className="
        min-h-screen
        bg-[#f4f5f7]
        px-8
        py-6
        text-[#0f2344]
      "
    >
      <div className="max-w-[770px]">

        <h1
          className="
            mb-6
            text-[24px]
            font-bold
          "
        >
          Settings
        </h1>

        {/* ====================================================
            1. PROFILE INFORMATION
            ==================================================== */}

        <DropdownCard
          id="profile"
          openSection={
            openSection
          }
          toggleSection={
            toggleSection
          }
          icon={
            <Shield size={20} />
          }
          title="Profile Information"
          subtitle={
            isAdmin
              ? "Your personal details."
              : "Your personal details and linked franchise."
          }
        >

          <div className="space-y-5">

            <Input
              label="Name"
              name="name"
              value={form.name}
              onChange={
                handleChange
              }
              helper="Your first name."
            />

            <Input
              label="Surname"
              name="surname"
              value={
                form.surname
              }
              onChange={
                handleChange
              }
              helper="Your last name."
            />

            <Input
              label="Email Address"
              name="email"
              value={form.email}
              disabled
              helper="This is your login username. To change it, use the Change Email Address section."
            />

            <Input
              label="Cellphone"
              name="phoneNumber"
              value={
                form.phoneNumber
              }
              disabled
              placeholder="+27821234567"
              helper="To change your cellphone number, use the Change Cellphone Number section below. Changes require SMS verification."
            />

            {!isAdmin && (
              <Input
                label="Your Franchise"
                value={
                  form.franchiseName
                }
                disabled
                helper="Franchise details are managed in the Franchise Management module."
              />
            )}

          </div>

          <div
            className="
              mt-6
              flex
              justify-end
              border-t
              pt-4
            "
          >

            <button
              type="button"
              onClick={
                handleSaveProfile
              }
              disabled={
                saving ||
                !canSaveProfile
              }
              className="
                rounded-md
                bg-slate-400
                px-5
                py-2
                text-sm
                font-medium
                text-white
                transition

                hover:bg-slate-500

                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {saving
                ? "Saving..."
                : "Update Profile"}
            </button>

          </div>

        </DropdownCard>

        {/* ====================================================
            2. SECURITY INFORMATION
            ==================================================== */}

        <DropdownCard
          id="security"
          openSection={
            openSection
          }
          toggleSection={
            toggleSection
          }
          icon={
            <Clock size={20} />
          }
          title="Security Information"
        >

          <div className="mt-2">

            <Info
              label="Last Login"
              value={
                profile?.lastLogin ||
                "April 21, 2025 at 14:30"
              }
            />

            <Info
              label="Last Password Change"
              value={
                profile?.lastPasswordChange ||
                "March 15, 2025"
              }
            />

            <div className="pt-4">

              <p
                className="
                  text-sm
                  font-medium
                "
              >
                Active Sessions
              </p>

              <p
                className="
                  mt-1
                  flex
                  items-center
                  gap-2
                  text-sm
                  text-slate-500
                "
              >
                <Monitor size={14} />

                1 active session
                (this device)
              </p>

            </div>

          </div>

        </DropdownCard>

        {/* ====================================================
            3. CHANGE EMAIL ADDRESS
            ==================================================== */}

        <div
          ref={emailSectionRef}
          className={`
            rounded-lg
            transition-all
            duration-500

            ${
              highlightEmail
                ? "ring-2 ring-emerald-300 ring-offset-2"
                : ""
            }
          `}
        >

          <DropdownCard
            id="email"
            openSection={
              openSection
            }
            toggleSection={
              toggleSection
            }
            icon={
              <Mail size={20} />
            }
            title="Change Email Address"
            subtitle="Update the email address you use to log in."
          >

            <div className="max-w-sm">

              {/* RECOVERY SUCCESS BANNER */}

              {phoneRecoveryVerified && (
                <div
                  className="
                    mb-5
                    flex
                    items-start
                    gap-3
                    rounded-md
                    border
                    border-green-200
                    bg-green-50
                    px-4
                    py-3
                  "
                >

                  <CheckCircle2
                    size={19}
                    className="
                      mt-0.5
                      shrink-0
                      text-green-600
                    "
                  />

                  <div>

                    <strong
                      className="
                        block
                        text-sm
                        text-green-800
                      "
                    >
                      Verified via phone recovery
                    </strong>

                    <div
                      className="
                        mt-1
                        text-xs
                        leading-5
                        text-green-700
                      "
                    >
                      Password gate bypassed
                      for this session.
                    </div>

                  </div>

                </div>
              )}

              {/* EMAIL STEP 1 */}

              {!emailVerified &&
              !phoneRecoveryVerified ? (
                <>

                  <div
                    className="
                      mb-5
                      flex
                      items-center
                      gap-2
                      text-xs
                      font-semibold
                      uppercase
                    "
                  >
                    <Lock size={14} />

                    Security Verification
                  </div>

                  <p
                    className="
                      mb-4
                      text-sm
                      text-slate-500
                    "
                  >
                    Please enter your
                    current password to
                    continue.
                  </p>

                  <PasswordInput
                    label="Current Password"
                    name="emailCurrentPassword"
                    value={
                      form
                        .emailCurrentPassword
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <button
                    type="button"
                    onClick={
                      handleVerifyEmailPassword
                    }
                    disabled={saving}
                    className="
                      mt-4
                      rounded-md
                      bg-[#17254a]
                      px-5
                      py-2
                      text-sm
                      font-medium
                      text-white

                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    {saving
                      ? "Verifying..."
                      : "Verify Password"}
                  </button>

                </>
              ) : emailToken ===
                "PENDING" ? (

                /* EMAIL STEP 3 */

                <>

                  <p
                    className="
                      mb-4
                      text-sm
                      text-slate-500
                    "
                  >
                    Verification token
                    sent. Enter it below:
                  </p>

                  <Input
                    label="Verification Token"
                    value={
                      tokenInput
                    }
                    onChange={(
                      event
                    ) =>
                      setTokenInput(
                        event.target
                          .value
                      )
                    }
                  />

                  <button
                    type="button"
                    onClick={() =>
                      handleConfirmEmail(
                        tokenInput
                      )
                    }
                    disabled={saving}
                    className="
                      mt-4
                      rounded-md
                      bg-[#17254a]
                      px-5
                      py-2
                      text-sm
                      font-medium
                      text-white
                    "
                  >
                    {saving
                      ? "Confirming..."
                      : "Confirm Email"}
                  </button>

                </>
              ) : (

                /* EMAIL STEP 2 */

                <>

                  <Input
                    label="New Email Address"
                    name="newEmail"
                    type="email"
                    value={
                      form.newEmail
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <div className="mt-4">

                    <Input
                      label="Confirm New Email Address"
                      name="confirmNewEmail"
                      type="email"
                      value={
                        form
                          .confirmNewEmail
                      }
                      onChange={
                        handleChange
                      }
                    />

                  </div>

                  <button
                    type="button"
                    onClick={
                      handleChangeEmail
                    }
                    disabled={saving}
                    className="
                      mt-4
                      inline-flex
                      items-center
                      gap-2
                      rounded-md
                      bg-[#17254a]
                      px-5
                      py-2
                      text-sm
                      font-medium
                      text-white
                    "
                  >
                    {saving
                      ? "Requesting..."
                      : "Change Email"}

                    {!saving && (
                      <ArrowRight size={15} />
                    )}
                  </button>

                </>
              )}

            </div>

          </DropdownCard>

        </div>

        {/* ====================================================
            3b. CHANGE CELLPHONE NUMBER
            ==================================================== */}

        <DropdownCard
          id="cellphone"
          openSection={
            openSection
          }
          toggleSection={
            toggleSection
          }
          icon={
            <Smartphone size={20} />
          }
          title="Change Cellphone Number"
          subtitle="Update your registered cellphone number. Changes require verification via a code sent to the new number."
        >

          <div className="max-w-sm">

            {cellphoneStep ===
            "initiate" ? (

              /* CELLPHONE STEP 1 - INITIATE */

              <>

                <div
                  className="
                    mb-5
                    flex
                    items-center
                    gap-2
                    text-xs
                    font-semibold
                    uppercase
                  "
                >
                  <Lock size={14} />

                  Security Verification
                </div>

                <p
                  className="
                    mb-4
                    text-sm
                    text-slate-500
                  "
                >
                  Enter your new cellphone
                  number and your current
                  password. We'll send a
                  verification code to the
                  new number.
                </p>

                <div className="space-y-5">

                  <Input
                    label="New Cellphone Number"
                    name="newPhoneNumber"
                    value={
                      form
                        .newPhoneNumber
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="+27821234567"
                    helper="International format (E.164) e.g. +27821234567"
                  />

                  <PasswordInput
                    label="Current Password"
                    name="cellphoneCurrentPassword"
                    value={
                      form
                        .cellphoneCurrentPassword
                    }
                    onChange={
                      handleChange
                    }
                  />

                </div>

                <button
                  type="button"
                  onClick={
                    handleInitiateCellphoneChange
                  }
                  disabled={saving}
                  className="
                    mt-4
                    inline-flex
                    items-center
                    gap-2
                    rounded-md
                    bg-[#17254a]
                    px-5
                    py-2
                    text-sm
                    font-medium
                    text-white

                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  {saving
                    ? "Sending..."
                    : "Send verification code"}

                  {!saving && (
                    <ArrowRight size={15} />
                  )}
                </button>

              </>
            ) : (

              /* CELLPHONE STEP 2 - VERIFY */

              <>

                <p
                  className="
                    mb-4
                    text-sm
                    text-slate-500
                  "
                >
                  A 6-digit verification
                  code was sent to your new
                  cellphone number. Enter it
                  below to confirm the
                  change.
                </p>

                <Input
                  label="Verification Code"
                  name="cellphoneOtpInput"
                  value={
                    form
                      .cellphoneOtpInput
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="123456"
                  helper="Enter the 6-digit code sent via SMS."
                />

                <div
                  className="
                    mt-4
                    flex
                    flex-wrap
                    gap-3
                  "
                >

                  <button
                    type="button"
                    onClick={
                      handleVerifyCellphoneChange
                    }
                    disabled={saving}
                    className="
                      rounded-md
                      bg-[#17254a]
                      px-5
                      py-2
                      text-sm
                      font-medium
                      text-white

                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    {saving
                      ? "Verifying..."
                      : "Verify"}
                  </button>

                  <button
                    type="button"
                    onClick={
                      handleResendCellphoneOtp
                    }
                    disabled={saving}
                    className="
                      rounded-md
                      border
                      border-slate-300
                      px-5
                      py-2
                      text-sm
                      font-medium
                      text-slate-600

                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    Resend code
                  </button>

                  <button
                    type="button"
                    onClick={
                      handleCancelCellphoneChange
                    }
                    disabled={saving}
                    className="
                      rounded-md
                      border
                      border-slate-300
                      px-5
                      py-2
                      text-sm
                      font-medium
                      text-slate-600

                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    Cancel
                  </button>

                </div>

              </>
            )}

          </div>

        </DropdownCard>

        {/* ====================================================
            4. CHANGE PASSWORD
            ==================================================== */}

        <DropdownCard
          id="password"
          openSection={
            openSection
          }
          toggleSection={
            toggleSection
          }
          icon={
            <KeyRound size={20} />
          }
          title="Change Password"
          subtitle="Update your password. You'll need to confirm via email before the change takes effect."
        >

          {passwordStep ===
          "verify" ? (

            <div className="max-w-sm">

              <p
                className="
                  mb-4
                  text-sm
                  text-slate-500
                "
              >
                Enter your current password
                to begin. You'll verify a
                token sent to your email
                before setting a new password.
              </p>

              <PasswordInput
                label="Current Password"
                name="passwordCurrentPassword"
                value={
                  form
                    .passwordCurrentPassword
                }
                onChange={
                  handleChange
                }
              />

              <button
                type="button"
                onClick={
                  handleVerifyCurrentPassword
                }
                disabled={saving}
                className="
                  mt-4
                  rounded-md
                  bg-[#17254a]
                  px-5
                  py-2
                  text-sm
                  font-medium
                  text-white
                "
              >
                {saving
                  ? "Verifying..."
                  : "Verify Password"}
              </button>

            </div>

          ) : passwordStep ===
            "token" ? (

            <div className="max-w-sm">

              <p
                className="
                  mb-4
                  text-sm
                  text-slate-500
                "
              >
                A verification token was
                sent to your email. Enter
                it below to continue.
                The token expires in
                10 minutes.
              </p>

              <Input
                label="Verification Token"
                value={
                  passwordTokenInput
                }
                onChange={(
                  event
                ) =>
                  setPasswordTokenInput(
                    event.target.value
                  )
                }
              />

              <div
                className="
                  mt-4
                  flex
                  gap-3
                "
              >

                <button
                  type="button"
                  onClick={
                    handleConfirmPasswordToken
                  }
                  disabled={saving}
                  className="
                    rounded-md
                    bg-[#17254a]
                    px-5
                    py-2
                    text-sm
                    font-medium
                    text-white
                  "
                >
                  {saving
                    ? "Confirming..."
                    : "Confirm Token"}
                </button>

                <button
                  type="button"
                  onClick={
                    resetPasswordFlow
                  }
                  disabled={saving}
                  className="
                    rounded-md
                    border
                    border-slate-300
                    px-5
                    py-2
                    text-sm
                    font-medium
                    text-slate-600
                  "
                >
                  Cancel
                </button>

              </div>

            </div>

          ) : (

            <div className="max-w-sm">

              <p
                className="
                  mb-4
                  text-sm
                  text-slate-500
                "
              >
                Identity verified.
                Enter your new password below.
              </p>

              <div className="space-y-5">

                <PasswordInput
                  label="New Password"
                  name="newPassword"
                  value={
                    form.newPassword
                  }
                  onChange={
                    handleChange
                  }
                />

                <PasswordInput
                  label="Confirm New Password"
                  name="confirmPassword"
                  value={
                    form
                      .confirmPassword
                  }
                  onChange={
                    handleChange
                  }
                />

              </div>

              <div
                className="
                  mt-5
                  flex
                  gap-3
                "
              >

                <button
                  type="button"
                  onClick={
                    handleSetNewPassword
                  }
                  disabled={saving}
                  className="
                    rounded-md
                    bg-[#17254a]
                    px-5
                    py-2
                    text-sm
                    font-medium
                    text-white
                  "
                >
                  {saving
                    ? "Saving..."
                    : "Update Password"}
                </button>

                <button
                  type="button"
                  onClick={
                    resetPasswordFlow
                  }
                  disabled={saving}
                  className="
                    rounded-md
                    border
                    border-slate-300
                    px-5
                    py-2
                    text-sm
                    font-medium
                    text-slate-600
                  "
                >
                  Cancel
                </button>

              </div>

            </div>

          )}

        </DropdownCard>

      </div>

    </div>
  );
};

/* ============================================================
   ACCORDION CARD
   ============================================================ */

const DropdownCard = ({
  id,
  openSection,
  toggleSection,
  icon,
  title,
  subtitle,
  children,
}) => {
  const isOpen =
    openSection === id;

  return (
    <section
      className="
        mb-6
        overflow-hidden
        rounded-lg
        bg-white
        shadow-sm
      "
    >

      <button
        type="button"
        onClick={() =>
          toggleSection(id)
        }
        className="
          flex
          w-full
          items-start
          justify-between
          gap-4
          p-6
          text-left
        "
        aria-expanded={isOpen}
      >

        <div>

          <div
            className="
              mb-2
              flex
              items-center
              gap-3
            "
          >

            {icon}

            <h2
              className="
                text-[20px]
                font-bold
              "
            >
              {title}
            </h2>

          </div>

          {subtitle && (
            <p
              className="
                text-sm
                text-slate-500
              "
            >
              {subtitle}
            </p>
          )}

        </div>

        <span
          className="
            mt-1
            text-slate-500
          "
        >
          {isOpen ? (
            <ChevronUp
              size={20}
            />
          ) : (
            <ChevronDown
              size={20}
            />
          )}
        </span>

      </button>

      {isOpen && (
        <div
          className="
            px-6
            pb-6
          "
        >
          {children}
        </div>
      )}

    </section>
  );
};

/* ============================================================
   INPUT
   ============================================================ */

const Input = ({
  label,
  helper,
  disabled,
  ...props
}) => (
  <div>

    <label
      className="
        mb-2
        block
        text-sm
        font-medium
      "
    >
      {label}
    </label>

    <input
      {...props}
      disabled={disabled}
      className="
        h-10
        w-full

        rounded-md

        border
        border-gray-300

        px-3

        text-sm

        outline-none

        focus:border-[#17254a]
        focus:ring-1
        focus:ring-[#17254a]/20

        disabled:bg-gray-50
      "
    />

    {helper && (
      <p
        className="
          mt-2
          text-xs
          text-slate-500
        "
      >
        {helper}
      </p>
    )}

  </div>
);

/* ============================================================
   PASSWORD INPUT
   ============================================================ */

const PasswordInput = ({
  label,
  helper,
  ...props
}) => {
  const [show, setShow] =
    useState(false);

  return (
    <div>

      <label
        className="
          mb-2
          block
          text-sm
          font-medium
        "
      >
        {label}
      </label>

      <div className="relative">

        <input
          {...props}
          type={
            show
              ? "text"
              : "password"
          }
          className="
            h-10
            w-full

            rounded-md

            border
            border-gray-300

            px-3
            pr-10

            text-sm

            outline-none

            focus:border-[#17254a]
            focus:ring-1
            focus:ring-[#17254a]/20
          "
        />

        <button
          type="button"
          className="
            absolute
            right-3
            top-1/2

            -translate-y-1/2

            text-slate-400
          "
          onClick={() =>
            setShow(
              (previous) =>
                !previous
            )
          }
          aria-label={
            show
              ? "Hide password"
              : "Show password"
          }
        >
          {show ? (
            <EyeOff
              size={15}
            />
          ) : (
            <Eye
              size={15}
            />
          )}
        </button>

      </div>

      {helper && (
        <p
          className="
            mt-2
            text-xs
            text-slate-500
          "
        >
          {helper}
        </p>
      )}

    </div>
  );
};

/* ============================================================
   INFORMATION ROW
   ============================================================ */

const Info = ({
  label,
  value,
}) => (
  <div
    className="
      border-b
      py-4
    "
  >

    <p
      className="
        text-sm
        font-medium
      "
    >
      {label}
    </p>

    <p
      className="
        mt-1
        text-sm
      "
    >
      {value}
    </p>

  </div>
);

export default SettingsPage;