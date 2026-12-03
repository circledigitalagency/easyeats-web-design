import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  UserPlus,
  Pencil,
  UserX,
  UserCheck,
  X,
  Eye,
  EyeOff,
  Mail,
} from "lucide-react";
import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";

const API_USERS = "/api/users";
const API_FRANCHISES = "/api/franchises";

const ALL_ROLES = ["STOREMANAGER", "STOREOWNER", "ADMINISTRATOR"];

const UsersPage = () => {
  const role = (authStorage.get("role") || "").toUpperCase();
  const isAdmin = role === "ADMINISTRATOR";
  const isOwner = role === "STOREOWNER";
  const isManager = role === "STOREMANAGER";
  // EES-75: the authenticated user's id, used to confirm the logged-in user is
  // the canonical Primary Owner of the target Additional Owner's franchise.
  // authStorage stores this as a string.
  const currentUserId = authStorage.get("userId");

  // EES-75: Additional Owner reactivation is restricted to the relevant Primary
  // Owner. Primary and Additional Owners share the STOREOWNER role, so role
  // alone cannot distinguish them. We rely on the backend-provided canonical
  // franchise Primary Owner relationship (franchisePrimaryOwnerId) and the
  // authenticated user's id. Admins and other owners must NOT see this action.
  // The backend enforces the same rule independently, regardless of frontend
  // visibility.
  const canReactivateAdditionalOwner = (user) => {
    if (!user) return false;
    // Only Additional Owners (STOREOWNER) go through this workflow.
    if ((user.role || "").toUpperCase() !== "STOREOWNER") return false;
    const primaryOwnerId = user.franchisePrimaryOwnerId;
    // Without a canonical Primary Owner relationship we cannot authorise.
    if (primaryOwnerId === null || primaryOwnerId === undefined) return false;
    // The target must not be the Primary Owner themselves.
    if (String(user.id) === String(primaryOwnerId)) return false;
    // Only the relevant Primary Owner may reactivate.
    if (!currentUserId) return false;
    return String(currentUserId) === String(primaryOwnerId);
  };

  const allowedRoles = useMemo(() => {
    if (isOwner) return ["STOREMANAGER", "STOREOWNER"];
    return ALL_ROLES;
  }, [isOwner]);

  const [users, setUsers] = useState([]);
  const [franchises, setFranchises] = useState([]);

  const [form, setForm] = useState({
    name: "",
    surname: "",
    username: "",
    email: "",
    phoneNumber: "+27",
    role: allowedRoles[0] || "STOREMANAGER",
    password: "",
  });

  const [editingId, setEditingId] = useState(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingFranchises, setLoadingFranchises] = useState(false);
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [selectedFranchiseId, setSelectedFranchiseId] = useState("");
  const [selectedManagerId, setSelectedManagerId] = useState("");

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [pageMessage, setPageMessage] = useState({ type: "", text: "" });
  const [modalError, setModalError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [statusModal, setStatusModal] = useState({
    open: false,
    user: null,
    action: null,
  });

  const showMessage = (type, text) => {
    setPageMessage({ type, text });
    window.clearTimeout(showMessage.timeoutId);
    showMessage.timeoutId = window.setTimeout(() => {
      setPageMessage({ type: "", text: "" });
    }, 6000);
  };

  const isValidEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email || "");

  const isValidSAPhone = (phone) => /^\+27[6-8][0-9]{8}$/.test(phone || "");

  const isStrongPassword = (password) =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$%&*!]).{8,}$/.test(
      password || ""
    );

  const generateTemporaryPassword = () => {
    const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const lower = "abcdefghijklmnopqrstuvwxyz";
    const numbers = "0123456789";
    const symbols = "@#$%&*!";
    const all = upper + lower + numbers + symbols;

    let password =
      upper[Math.floor(Math.random() * upper.length)] +
      lower[Math.floor(Math.random() * lower.length)] +
      numbers[Math.floor(Math.random() * numbers.length)] +
      symbols[Math.floor(Math.random() * symbols.length)];

    for (let i = password.length; i < 12; i += 1) {
      password += all[Math.floor(Math.random() * all.length)];
    }

    return password
      .split("")
      .sort(() => Math.random() - 0.5)
      .join("");
  };

  const fetchUsers = async () => {
    if (isManager) return;

    setLoadingUsers(true);

    try {
      const res = await api.get(API_USERS);
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Failed to fetch users:", error);

      const status = error?.response?.status;
      const msg = error?.response?.data?.message;

      if (msg) showMessage("error", msg);
      else if (status === 401) showMessage("error", "Not logged in. Please login again.");
      else if (status === 403)
        showMessage("error", "Forbidden (403). You cannot access users.");
      else showMessage("error", "Failed to fetch users. Check backend logs.");
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchFranchises = async () => {
    if (isManager) return;
    if (!isOwner && !isAdmin) return;

    setLoadingFranchises(true);

    try {
      const res = await api.get(API_FRANCHISES);
      setFranchises(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Failed to fetch franchises:", error);
      setFranchises([]);
      showMessage("error", "Failed to fetch stores/branches.");
    } finally {
      setLoadingFranchises(false);
    }
  };

  useEffect(() => {
    if (isManager) return;

    fetchUsers();
    fetchFranchises();
  }, []);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      role: allowedRoles.includes(prev.role)
        ? prev.role
        : allowedRoles[0] || "STOREMANAGER",
    }));
  }, [allowedRoles]);

  const getUserStatus = (user) => {
    // EES-75: Explicit deactivation overrides stale activation metadata.
    // An INACTIVE account must not appear PENDING or ACTIVATION_EXPIRED.
    if (String(user?.status || "").toUpperCase() === "INACTIVE") {
      return "INACTIVE";
    }

    // TR-091-19: the backend-derived four-state activation indicator takes precedence for
    // store managers (PENDING / VERIFICATION_IN_PROGRESS / ACTIVATION_EXPIRED / ACTIVE).
   const activation = String(user?.activationState || "").toUpperCase();
if (activation === "ACTIVATION_EXPIRED") return "ACTIVATION_EXPIRED";
if (activation === "VERIFICATION_IN_PROGRESS") return "VERIFICATION_IN_PROGRESS";

// EES-2069: Additional Owners use onboardingStatus rather than the
// manager-specific activationState field.
const onboardingStatus = String(user?.onboardingStatus || "").toUpperCase();

if (
  (user?.role || "").toUpperCase() === "STOREOWNER" &&
  onboardingStatus === "EXPIRED"
) {
  return "ACTIVATION_EXPIRED";
}

const value = user?.status ?? user?.active;

    if (value === false) return "INACTIVE";
    if (value === true) return "ACTIVE";

    const normalized = String(value || "").toUpperCase();
    if (normalized === "INACTIVE") return "INACTIVE";
    if (normalized === "PENDING") return "PENDING";
    if (normalized === "ACTIVE") return "ACTIVE";

    return "ACTIVE";
  };

  // TR-091-19: badge styling + label for each manager activation / account state.
  const STATUS_BADGE = {
    ACTIVE: { label: "Active", className: "bg-green-100 text-green-700" },
    PENDING: { label: "Pending", className: "bg-amber-100 text-amber-700" },
    VERIFICATION_IN_PROGRESS: {
      label: "Verification In Progress",
      className: "bg-blue-100 text-blue-700",
    },
    ACTIVATION_EXPIRED: { label: "Activation Expired", className: "bg-red-100 text-red-700" },
    INACTIVE: { label: "Inactive", className: "bg-gray-100 text-gray-600" },
  };

  const statusBadge = (status) => STATUS_BADGE[status] || STATUS_BADGE.INACTIVE;

  const managers = useMemo(() => {
    return (users || []).filter(
      (user) => (user.role || "").toUpperCase() === "STOREMANAGER"
    );
  }, [users]);

  const visibleUsers = useMemo(() => {
  if (isAdmin) return users || [];

  // The backend already scopes STOREOWNER results to:
  // - managers created by this owner; and
  // - additional owners linked to the same franchise(s).
  if (isOwner) return users || [];

  return [];
}, [users, isAdmin, isOwner]);

  const ownerFranchises = useMemo(() => {
    return Array.isArray(franchises) ? franchises : [];
  }, [franchises]);

  const isStoreAlreadyAssigned = (franchiseId) => {
    if (!franchiseId) return false;

    return managers.some((manager) => {
      if (editingId && Number(manager.id) === Number(editingId)) return false;

      const managerFranchiseId =
        manager?.franchiseId || manager?.franchise?.id || manager?.storeId;

      return (
        Number(managerFranchiseId) === Number(franchiseId) &&
        getUserStatus(manager) === "ACTIVE"
      );
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Clear the field-level error as the user edits
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    if (name === "phoneNumber") {
      // Treat "+27" as a fixed, non-deletable prefix. Only the subscriber digits
      // that follow it are editable. This prevents backspacing into the prefix
      // from re-injecting a stray "2" (EES-1158).
      let rest;
      if (value.startsWith("+27")) {
        // Normal case: everything after the fixed prefix is the subscriber number.
        rest = value.slice(3);
      } else if ("+27".startsWith(value)) {
        // User backspaced into the fixed prefix ("+2", "+", ""). Keep the prefix,
        // no subscriber digits - do NOT treat the leftover "2" as input (EES-1158).
        rest = "";
      } else {
        // Pasted/typed a raw number without the prefix. Strip a leading local 0
        // or a pasted 27 country code, then keep the rest.
        rest = value.replace(/\D/g, "");
        if (rest.startsWith("27")) rest = rest.slice(2);
        else if (rest.startsWith("0")) rest = rest.slice(1);
      }

      let digits = rest.replace(/\D/g, "").slice(0, 9);

      // Clear phoneNumber field error on edit
      if (fieldErrors.phoneNumber) {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.phoneNumber;
          return next;
        });
      }

      return setForm((prev) => ({
        ...prev,
        phoneNumber: "+27" + digits,
      }));
    }

    if (name === "email") {
      if (!value.trim()) setEmailError("");
      else if (!isValidEmail(value)) setEmailError("Invalid email format.");
      else setEmailError("");
    }

    if (name === "password") {
      if (!value.trim()) setPasswordError("");
      else if (!isStrongPassword(value)) {
        setPasswordError(
          "Password must be at least 8 characters and include uppercase, lowercase, number, and symbol."
        );
      } else {
        setPasswordError("");
      }
    }

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Protect the fixed "+27" prefix (first 3 chars) from being edited/deleted,
  // including when the caret is placed inside the prefix (EES-1158).
  const handlePhoneKeyDown = (e) => {
    const input = e.target;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    const navKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Tab", "Home", "End"];

    if (navKeys.includes(e.key)) return;

    // Backspace deleting the char just before the caret would hit the prefix.
    if (e.key === "Backspace" && start === end && start <= 3) {
      e.preventDefault();
      return;
    }
    // Delete removing the char at the caret would hit the prefix.
    if (e.key === "Delete" && start === end && start < 3) {
      e.preventDefault();
      return;
    }
    // Any typing/editing that begins inside the prefix is blocked.
    if (start < 3) {
      e.preventDefault();
    }
  };

  const isFormValid = () => {
    setModalError("");
    const errors = {};
    const selectedRole = form.role;

    if (!form.name.trim()) {
      errors.name = "Name is required.";
    }

    if (!form.surname.trim()) {
      errors.surname = "Surname is required.";
    }

    if (!form.email.trim()) {
      errors.email = "Email is required.";
    } else if (!isValidEmail(form.email)) {
      errors.email = "Invalid email format.";
    }

    if (!form.phoneNumber || form.phoneNumber === "+27") {
      errors.phoneNumber = "Phone number is required.";
    } else if (!isValidSAPhone(form.phoneNumber)) {
      errors.phoneNumber = "Invalid South African phone number. Use +27XXXXXXXXX.";
    }

    if (!isOwner && !selectedRole.trim()) {
      errors.role = "Role is required.";
    }

   if (
    (selectedRole === "STOREMANAGER" || selectedRole === "STOREOWNER") &&
    !selectedFranchiseId
  ) {
    errors.store =
      selectedRole === "STOREMANAGER"
      ? "Please select a store/branch for this manager."
      : "Please select a franchise for this Additional Owner.";
    }

    if (selectedRole === "STOREMANAGER" && selectedFranchiseId && isStoreAlreadyAssigned(selectedFranchiseId)) {
      errors.store =
        "This store already has an active manager. Please deactivate the existing manager first.";
    }

    if (editingId && form.password?.trim() && !isStrongPassword(form.password)) {
      errors.password = "Password does not meet complexity requirements.";
    }

    setFieldErrors(errors);
    setEmailError(errors.email || "");
    setPasswordError(errors.password || "");

    if (Object.keys(errors).length > 0) {
      setModalError("Please correct the highlighted fields below.");
      return false;
    }

    return true;
  };

  const resetForm = () => {
    setForm({
      name: "",
      surname: "",
      username: "",
      email: "",
      phoneNumber: "+27",
      role: allowedRoles[0] || "STOREMANAGER",
      password: "",
    });

    setEditingId(null);
    setSelectedFranchiseId("");
    setSelectedManagerId("");
    setShowPassword(false);
    setEmailError("");
    setPasswordError("");
    setModalError("");
    setFieldErrors({});
  };

  const handleAddOrUpdate = async () => {
    if (!isFormValid()) return;

    setSaving(true);

    const temporaryPassword = !editingId ? generateTemporaryPassword() : null;
    const selectedRole = form.role;

    try {
      const payload = {
        name: form.name.trim(),
        surname: form.surname.trim(),
        username: form.username?.trim() || form.email.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber === "+27" ? "" : form.phoneNumber,
        role: selectedRole,
        franchiseId:
         (selectedRole === "STOREMANAGER" || selectedRole === "STOREOWNER") &&
      selectedFranchiseId
         ? Number(selectedFranchiseId)
         : null,
      };

      if (!editingId) {
        payload.password = temporaryPassword;
        payload.active = true;
        payload.status = "ACTIVE";
        payload.firstLogin = true;
        payload.firstLoginRequired = true;
      } else if (form.password?.trim()) {
        payload.password = form.password.trim();
      }

      let savedUserId = editingId;
      let responseData = null;

      if (editingId) {
        const res = await api.put(`${API_USERS}/${editingId}`, payload);
        responseData = res?.data;
        showMessage("success", isAdmin ? "User updated successfully." : "Manager updated successfully.");
      } else {
        const res = await api.post(API_USERS, payload);
        responseData = res?.data;
        savedUserId = responseData?.id;

        const emailSent = responseData?.emailSent;

        if (emailSent === false) {
          showMessage(
            "warning",
            "Manager added, but welcome email could not be sent. Please resend manually or contact support."
          );
        } else {
          showMessage(
            "success",
            `${isAdmin ? "User" : "Manager"} added successfully. Welcome email sent.`
          );
        }

        if (!responseData?.emailSent && !responseData?.hideTemporaryPassword) {
          console.info("Temporary password:", temporaryPassword);
        }
      }

      if (isOwner && selectedRole === "STOREMANAGER" && selectedFranchiseId && savedUserId) {
        await api.post(`${API_FRANCHISES}/${selectedFranchiseId}/assign-manager`, {
          managerId: Number(savedUserId),
        });
      }

      resetForm();
      setShowModal(false);
      fetchUsers();
      fetchFranchises();
    } catch (error) {
      console.error("Failed to save user:", error);

      const msg = error?.response?.data?.message;
      const status = error?.response?.status;

      if (msg) setModalError(msg);
      else if (status)
        setModalError(`Failed to save user: ${status} - ${error.response.statusText}`);
      else setModalError("Failed to save user. Check backend logs.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async () => {
    const user = statusModal.user;
    if (!user) return;

    const newActive = statusModal.action === "REACTIVATE";
    const assignedStoreId = user?.franchiseId || user?.franchise?.id || user?.storeId || null;

    // EES-75: Store assignment validation applies only to Store Managers.
    if (
      newActive &&
      String(user?.role || "").toUpperCase() === "STOREMANAGER" &&
      assignedStoreId &&
      isStoreAlreadyAssigned(assignedStoreId)
    ) {
      showMessage(
        "error",
        "This store already has an active manager. Please deactivate the existing manager first."
      );
      setStatusModal({ open: false, user: null, action: null });
      return;
    }

    setSaving(true);

    try {
      // EES-75: Additional Owner reactivation is a lifecycle-only request.
      // The backend issues a fresh invitation and keeps the account PENDING.
      const isOwnerReactivation =
        newActive &&
        String(user?.role || "").toUpperCase() === "STOREOWNER";

      // EES-75: Owner status updates must not carry unrelated profile fields.
      const isOwnerLifecycle =
        String(user?.role || "").toUpperCase() === "STOREOWNER";

      const payload = isOwnerLifecycle
        ? { active: newActive }
        : {
            name: user.name,
            surname: user.surname || "",
            username: user.username || user.email,
            email: user.email,
            phoneNumber: user.phoneNumber || "",
            role: user.role,
            active: newActive,
            status: newActive ? "ACTIVE" : "INACTIVE",
            franchiseId: assignedStoreId,
          };

      await api.put(`${API_USERS}/${user.id}`, payload);

      setStatusModal({ open: false, user: null, action: null });

      showMessage(
        "success",
        isOwnerReactivation
          ? "A new 72-hour activation invitation has been issued. The Additional Owner remains Pending until verification is completed."
          : isOwnerLifecycle && !newActive
            ? "Store Owner deactivated successfully. Their portal access has been revoked."
            : newActive
              ? "User reactivated successfully."
              : "User deactivated successfully."
      );

      fetchUsers();
      fetchFranchises();
    } catch (error) {
      console.error("Failed to update user status:", error);

      const msg = error?.response?.data?.message;
      showMessage("error", msg || "Failed to update user status.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (user) => {
    setForm({
      name: user?.name || "",
      surname: user?.surname || "",
      username: user?.username || "",
      email: user?.email || "",
      phoneNumber: user?.phoneNumber || "+27",
      role: user?.role || allowedRoles[0] || "STOREMANAGER",
      password: "",
    });

    setEditingId(user.id);
    setSelectedFranchiseId(user?.franchiseId || user?.franchise?.id || user?.storeId || "");
    setShowPassword(false);
    setEmailError("");
    setPasswordError("");
    setShowModal(true);
  };

  const handleAssignManager = async () => {
    if (!isOwner) return;

    if (!selectedFranchiseId) {
      showMessage("error", "Select a franchise first.");
      return;
    }

    if (!selectedManagerId) {
      showMessage("error", "Select a store manager first.");
      return;
    }

    if (isStoreAlreadyAssigned(selectedFranchiseId)) {
      showMessage(
        "error",
        "This store already has an active manager. Please deactivate the existing manager first."
      );
      return;
    }

    setAssigning(true);

    try {
      await api.post(`${API_FRANCHISES}/${selectedFranchiseId}/assign-manager`, {
        managerId: Number(selectedManagerId),
      });

      showMessage("success", "Manager assigned successfully.");
      setSelectedManagerId("");
      fetchFranchises();
      fetchUsers();
    } catch (error) {
      console.error("Assign failed:", error);

      const msg = error?.response?.data?.message;
      const status = error?.response?.status;

      if (msg) showMessage("error", msg);
      else if (status)
        showMessage("error", `Assign failed: ${status} - ${error.response.statusText}`);
      else showMessage("error", "Assign failed. Check backend logs.");
    } finally {
      setAssigning(false);
    }
  };

  const handleResendActivation = async (user) => {
    if (!user?.id) return;

    setSaving(true);

    try {
      await api.post(`${API_USERS}/${user.id}/resend-activation`);

      showMessage(
        "success",
        `Activation email resent to ${user.name || "the manager"}.`
      );

      fetchUsers();
    } catch (error) {
      console.error("Failed to resend activation email:", error);

      const msg = error?.response?.data?.message;
      showMessage("error", msg || "Failed to resend activation email.");
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = (search || "").toLowerCase();

    return visibleUsers.filter((user) => {
      const status = getUserStatus(user);

      const fullName = `${user.name || ""} ${user.surname || ""}`.toLowerCase();
      const email = (user.email || "").toLowerCase();
      const userRole = (user.role || "").toLowerCase();
      const store = (
        user.franchiseName ||
        user.assignedStore ||
        user.storeName ||
        user.franchise?.name ||
        ""
      ).toLowerCase();

      const matchesSearch =
        fullName.includes(q) ||
        email.includes(q) ||
        userRole.includes(q) ||
        store.includes(q);

      const matchesStatus = statusFilter === "ALL" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [visibleUsers, search, statusFilter]);

  const activeUsers = useMemo(() => {
    return visibleUsers.filter((user) => getUserStatus(user) === "ACTIVE").length;
  }, [visibleUsers]);

  const inactiveUsers = useMemo(() => {
    return visibleUsers.filter((user) => getUserStatus(user) === "INACTIVE").length;
  }, [visibleUsers]);

 // Aggregate all users whose activation or invitation has expired.
// This covers both Store Managers and Additional Owners.
const expiredUsers = useMemo(() => {
  return visibleUsers.filter(
    (user) => getUserStatus(user) === "ACTIVATION_EXPIRED"
  );
}, [visibleUsers]);

  // FR-098 / clause 2.5: a manager's protected details become uneditable once initial
  // activation is completed (backend sets `editable=false`). Treat a missing/undefined
  // flag as editable so non-manager rows and older API responses are unaffected — only
  // an explicit `false` locks editing.
  const canEditUser = (user) => user?.editable !== false;

  const getStoreName = (user) => {
    return (
      user?.franchiseName ||
      user?.assignedStore ||
      user?.storeName ||
      user?.franchise?.name ||
      user?.assignedFranchise?.name ||
      user?.ownerStoreName ||
      user?.branchName ||
      user?.store?.name ||
      "Unassigned"
    );
  };

  const getDateAdded = (user) => {
    if (!user?.createdAt) return "—";

    try {
      return new Date(user.createdAt).toLocaleDateString("en-ZA", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (error) {
      console.error("Invalid createdAt date:", error);
      return "—";
    }
  };

  const getRoleBadgeClasses = (userRole) => {
    const normalizedRole = (userRole || "").toUpperCase();

    if (normalizedRole === "ADMINISTRATOR") return "bg-purple-50 text-purple-700";
    if (normalizedRole === "STOREOWNER") return "bg-orange-50 text-orange-700";
    return "bg-blue-50 text-blue-700";
  };

  const pageDescription = isAdmin
    ? "Manage administrators, store owners, and store managers"
    : "Manage Store Managers and Additional Owners across your franchise locations";

  const totalLabel = "Total Users";
  const nameColumnLabel = "Full Names";
  const searchPlaceholder = "Search users...";
  const addButtonLabel = "Add User";

  const modalTitle = editingId
    ? "Edit User"
    : "Add New User";

  if (isManager) {
    return (
      <div className="min-h-screen bg-white p-6">
        <div className="mx-auto max-w-7xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="mt-2 text-gray-600">
            You do not have permission to view this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-7">
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="mt-1 text-sm text-gray-600">{pageDescription}</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {pageMessage.text && (
          <div
            className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
              pageMessage.type === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : pageMessage.type === "warning"
                  ? "border-yellow-200 bg-yellow-50 text-yellow-800"
                  : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {pageMessage.text}
          </div>
        )}

        {expiredUsers.length > 0 && (
          <div
            data-testid="manager-activation-expiry-alert"
            role="alert"
            className={`mb-6 flex flex-col gap-3 rounded-lg border border-red-200 px-4 py-3 text-sm ${STATUS_BADGE.ACTIVATION_EXPIRED.className} sm:flex-row sm:items-center sm:justify-between`}
          >
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
              {expiredUsers.length === 1 ? (
                <>
                  <strong>1</strong> user's activation or invitation link has expired. A
                  new link must be sent so they can complete setup.
                </>
              ) : (
                <>
                  <strong>{expiredUsers.length}</strong> users' activation or invitation
                  links have expired. New links must be sent so they can complete setup.
                </>
              )}
            </p>
            </div>

            <button
              onClick={() => {
                if (expiredUsers.length === 1) {
                  // Single expired manager: resend directly via the existing flow.
                  handleResendActivation(expiredUsers[0]);
                } else {
                  // Multiple: route through the existing per-row flow by focusing
                  // the managers list so the owner can resend per manager.
                  setStatusFilter("ACTIVATION_EXPIRED");
                  const list = document.getElementById("users-list");
                  if (list && typeof list.scrollIntoView === "function") {
                    list.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }
              }}
              className="flex items-center justify-center gap-2 self-start rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50 sm:self-auto"
              disabled={saving}
            >
              <Mail className="h-4 w-4" />
              {expiredUsers.length === 1
                ? "Resend Invitation"
                : "Generate New Activation Link"}
            </button>
          </div>
        )}

        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-600">{totalLabel}</p>
            <h2 className="mt-3 text-3xl font-bold text-gray-900">{visibleUsers.length}</h2>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-600">Active</p>
            <h2 className="mt-3 text-3xl font-bold text-green-600">{activeUsers}</h2>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-600">Inactive</p>
            <h2 className="mt-3 text-3xl font-bold text-gray-500">{inactiveUsers}</h2>
          </div>
        </div>

        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

            <input
              type="text"
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-gray-300 bg-white px-11 py-3 outline-none focus:border-blue-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="VERIFICATION_IN_PROGRESS">Verification In Progress</option>
            <option value="ACTIVATION_EXPIRED">Activation Expired</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="ml-auto flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white shadow hover:bg-blue-700"
          >
            <UserPlus className="h-5 w-5" />
            {addButtonLabel}
          </button>
        </div>

        {loadingUsers && users.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-600 shadow-sm">
            Loading users...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-600 shadow-sm">
            No users match your search.
          </div>
        ) : (
          <div
            id="users-list"
            className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full bg-white">
                <thead className="bg-white text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="border-b border-gray-200 px-6 py-4 text-left">
                      {nameColumnLabel}
                    </th>
                    <th className="border-b border-gray-200 px-6 py-4 text-left">Email</th>
                    <th className="border-b border-gray-200 px-6 py-4 text-left">Role</th>

                    <th className="border-b border-gray-200 px-6 py-4 text-left">
                      Assigned Store
                    </th>

                    <th className="border-b border-gray-200 px-6 py-4 text-left">Status</th>
                    <th className="border-b border-gray-200 px-6 py-4 text-left">Date Added</th>
                    <th className="border-b border-gray-200 px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="bg-white">
                  {filteredUsers.map((user) => {
                    const status = getUserStatus(user);
                    const isActive = status === "ACTIVE";
                    const isAdditionalOwner =
                      (user.role || "").toUpperCase() === "STOREOWNER";
                // EES-75: Deactivation (ACTIVE) is unchanged. Reactivation
                // (INACTIVE) of an Additional Owner is restricted to the
                // relevant Primary Owner; Store Managers are unaffected.
                const canChangeStatus =
                  status === "ACTIVE" ||
                  (status === "INACTIVE" &&
                    (!isAdditionalOwner || canReactivateAdditionalOwner(user)));
                    const canResendActivation =
                      status === "PENDING" || status === "ACTIVATION_EXPIRED";
                    const badge = statusBadge(status);

                    return (
                      <tr key={user.id} className="border-b border-gray-100 bg-white hover:bg-gray-50">
                        <td className="px-6 py-5 font-medium text-gray-900">
                          {user.name} {user.surname || ""}
                        </td>

                        <td className="px-6 py-5 text-gray-600">{user.email}</td>

                        <td className="px-6 py-5 text-gray-900">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${getRoleBadgeClasses(
                              user.role
                            )}`}
                          >
                            {user.role}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-gray-900">
                          {getStoreName(user)}
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-gray-600">{getDateAdded(user)}</td>

                        <td className="px-6 py-5">
                          <div className="flex items-center justify-end gap-4">
                            {canResendActivation && (
                              <button
                                onClick={() => handleResendActivation(user)}
                                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                                  status === "ACTIVATION_EXPIRED"
                                    ? "border-red-200 text-red-600 hover:bg-red-50"
                                    : "border-amber-200 text-amber-600 hover:bg-amber-50"
                                }`}
                                disabled={saving}
                                title="Resend activation link"
                              >
                                <Mail className="h-4 w-4" />
                                Resend Activation Link
                              </button>
                            )}

                            <button
                              onClick={() => handleEdit(user)}
                              className="text-blue-600 transition hover:text-blue-800 disabled:opacity-50"
                              disabled={saving || !canEditUser(user)}
                              title={
                                canEditUser(user)
                                  ? "Edit user"
                                  : "Manager details can't be edited after activation"
                              }
                            >
                              <Pencil className="h-5 w-5" />
                            </button>

                            {canChangeStatus && (
<button
                              onClick={() =>
                                setStatusModal({
                                  open: true,
                                  user,
                                  action: isActive ? "DEACTIVATE" : "REACTIVATE",
                                })
                              }
                              className={
                                isActive
                                  ? "text-red-600 transition hover:text-red-800 disabled:opacity-50"
                                  : "text-green-600 transition hover:text-green-800 disabled:opacity-50"
                              }
                              disabled={saving}
                              title={isActive ? "Deactivate user" : "Reactivate user"}
                            >
                              {isActive ? <UserX className="h-5 w-5" /> : <UserCheck className="h-5 w-5" />}
                            </button>
)}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 bg-white p-3 md:hidden">
              {filteredUsers.map((user) => {
                const status = getUserStatus(user);
                const isActive = status === "ACTIVE";
                const isAdditionalOwner =
                  (user.role || "").toUpperCase() === "STOREOWNER";
                // EES-75: Deactivation (ACTIVE) is unchanged. Reactivation
                // (INACTIVE) of an Additional Owner is restricted to the
                // relevant Primary Owner; Store Managers are unaffected.
                const canChangeStatus =
                  status === "ACTIVE" ||
                  (status === "INACTIVE" &&
                    (!isAdditionalOwner || canReactivateAdditionalOwner(user)));
                const canResendActivation =
                  status === "PENDING" || status === "ACTIVATION_EXPIRED";
                const badge = statusBadge(status);

                return (
                  <div key={user.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900">
                          {user.name} {user.surname || ""}
                        </h3>

                        <p className="break-all text-sm text-gray-500">{user.email}</p>

                        <p className="mt-1 text-sm text-gray-600">Role: {user.role}</p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {getStoreName(user) !== "Unassigned" && (
                      <p className="mt-3 text-sm text-gray-600">Store: {getStoreName(user)}</p>
                    )}

                    <p className="mt-1 text-sm text-gray-600">Date Added: {getDateAdded(user)}</p>

                    <div className="mt-4 flex flex-wrap gap-3">
                      {canResendActivation && (
                        <button
                          onClick={() => handleResendActivation(user)}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 disabled:opacity-50 ${
                            status === "ACTIVATION_EXPIRED"
                              ? "border-red-200 text-red-600"
                              : "border-amber-200 text-amber-600"
                          }`}
                          disabled={saving}
                        >
                          <Mail className="h-4 w-4" />
                          Resend Activation Link
                        </button>
                      )}

                      <button
                        onClick={() => handleEdit(user)}
                        className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-blue-600 disabled:opacity-50"
                        disabled={saving || !canEditUser(user)}
                        title={
                          canEditUser(user)
                            ? "Edit user"
                            : "Manager details can't be edited after activation"
                        }
                      >
                        <Pencil className="h-4 w-4" />
                        Edit
                      </button>

                      {canChangeStatus && (
<button
                        onClick={() =>
                          setStatusModal({
                            open: true,
                            user,
                            action: isActive ? "DEACTIVATE" : "REACTIVATE",
                          })
                        }
                        className={`flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 disabled:opacity-50 ${
                          isActive ? "text-red-600" : "text-green-600"
                        }`}
                        disabled={saving}
                      >
                        {isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                        {isActive ? "Deactivate" : "Reactivate"}
                      </button>
)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">{modalTitle}</h2>

              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {modalError}
              </div>
            )}

            {!editingId && (
              <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                A temporary password will be generated automatically. The manager must reset it on first login.
              </div>
            )}

            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Name</span>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 outline-none focus:border-blue-500 ${
                    fieldErrors.name ? "border-red-400" : "border-gray-300"
                  }`}
                />
                {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Surname</span>
                <input
                  type="text"
                  name="surname"
                  value={form.surname}
                  onChange={handleChange}
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 outline-none focus:border-blue-500 ${
                    fieldErrors.surname ? "border-red-400" : "border-gray-300"
                  }`}
                />
                {fieldErrors.surname && <p className="mt-1 text-xs text-red-600">{fieldErrors.surname}</p>}
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Email</span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  disabled={Boolean(editingId)}
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100 ${
                    emailError ? "border-red-400" : "border-gray-300"
                  }`}
                />
                {editingId && (
                  <p className="mt-1 text-xs text-gray-500">Email cannot be changed after account creation.</p>
                )}
                {emailError && <p className="mt-1 text-xs text-red-600">{emailError}</p>}
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Phone Number</span>
                <input
                  type="tel"
                  name="phoneNumber"
                  value={form.phoneNumber}
                  onChange={handleChange}
                  onKeyDown={handlePhoneKeyDown}
                  placeholder="+27XXXXXXXXX"
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 outline-none focus:border-blue-500 ${
                    fieldErrors.phoneNumber ? "border-red-400" : "border-gray-300"
                  }`}
                />
                {fieldErrors.phoneNumber && <p className="mt-1 text-xs text-red-600">{fieldErrors.phoneNumber}</p>}
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Role</span>
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  /* DEF-12 (Role Integrity): a user's role may be set only at creation. When
                     editing an existing user the control is disabled; the backend also rejects
                     any role change on the edit endpoint (defense in depth). */
                  disabled={!!editingId}
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 outline-none focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
                    fieldErrors.role ? "border-red-400" : "border-gray-300"
                  }`}
                >
                  {allowedRoles.map((allowedRole) => (
                    <option key={allowedRole} value={allowedRole}>
                      {allowedRole === "STOREMANAGER"
                        ? "Store Manager"
                        : allowedRole === "STOREOWNER"
                          ? "Additional Owner"
                          : "Administrator"}
                    </option>
                  ))}
                </select>
                {editingId && (
                  <p className="mt-1 text-xs text-gray-500">
                    A user's role cannot be changed after creation.
                  </p>
                )}
                {fieldErrors.role && <p className="mt-1 text-xs text-red-600">{fieldErrors.role}</p>}
              </label>

             {["STOREMANAGER", "STOREOWNER"].includes((form.role || "").toUpperCase() ) && (
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">{(form.role || "").toUpperCase() === "STOREOWNER" ? "Franchise" : "Store/Branch"} </span>
                  <select
                    value={selectedFranchiseId}
                    onChange={(e) => {
                      setSelectedFranchiseId(e.target.value);
                      if (fieldErrors.store) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.store;
                          return next;
                        });
                      }
                    }}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 outline-none focus:border-blue-500 ${
                      fieldErrors.store ? "border-red-400" : "border-gray-300"
                    }`}
                  >
                   <option value="">
                      {loadingFranchises
                        ? "Loading..."
                        : (form.role || "").toUpperCase() === "STOREOWNER"
                          ? "Select a franchise"
                          : "Select a store"}
                    </option>

                    {ownerFranchises.map((franchise) => {
                      const isManagerRole =
                        (form.role || "").toUpperCase() === "STOREMANAGER";

                      const alreadyAssigned =
                        isManagerRole && isStoreAlreadyAssigned(franchise.id);

                      return (
                        <option
                          key={franchise.id}
                          value={franchise.id}
                          disabled={alreadyAssigned}
                        >
                          {franchise.name}
                          {alreadyAssigned ? " — active manager assigned" : ""}
                        </option>
                      );
                    })}
                  </select>
                  {fieldErrors.store && <p className="mt-1 text-xs text-red-600">{fieldErrors.store}</p>}
                </label>
              )}

              {/* DEF-11: the Owner Edit User form no longer exposes a password field. There is no
                  authorized operation to set another user's password here — the backend edit
                  endpoint (PUT /api/users/{id}) ignores any password, and a Manager's credentials
                  are only ever set by the Manager through Model B activation (OTP-gated). Password
                  resets go through the dedicated, separately-authorized reset flow. */}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 font-medium hover:bg-gray-50"
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleAddOrUpdate}
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update User"
                    : "Add User"}
              </button>
            </div>
          </div>
        </div>
      )}

      {statusModal.open && statusModal.user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-gray-900">
              {statusModal.action === "DEACTIVATE"
                ? `Deactivate ${statusModal.user.name}?`
                : `Reactivate ${statusModal.user.name}?`}
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              {statusModal.action === "DEACTIVATE"
                ? "This will revoke their portal access. Active sessions should be terminated by the backend."
                : String(statusModal.user?.role || "").toUpperCase() === "STOREOWNER"
                  ? "A new activation invitation valid for 72 hours will be emailed to this Additional Owner. Their account will remain Pending until they complete verification and create a new password."
                  : "This will restore their portal access. The assigned store must not have another active manager."}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setStatusModal({
                    open: false,
                    user: null,
                    action: null,
                  })
                }
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 font-medium hover:bg-gray-50"
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleStatusChange}
                disabled={saving}
                className={
                  statusModal.action === "DEACTIVATE"
                    ? "rounded-lg bg-red-600 px-4 py-2.5 font-medium text-white hover:bg-red-700 disabled:opacity-60"
                    : "rounded-lg bg-green-600 px-4 py-2.5 font-medium text-white hover:bg-green-700 disabled:opacity-60"
                }
              >
                {saving
                  ? "Processing..."
                  : statusModal.action === "DEACTIVATE"
                    ? "Deactivate"
                    : "Reactivate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
