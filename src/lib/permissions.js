import { authStorage } from "./authStorage";

export const ROLES = {
  STOREOWNER: "STOREOWNER",
  STOREMANAGER: "STOREMANAGER",
  ADMINISTRATOR: "ADMINISTRATOR",
};

export const getAuth = () => {
  const role = authStorage.get("role") || "";
  const userIdRaw = authStorage.get("userId");
  const userId = userIdRaw ? Number(userIdRaw) : null;
  return { role, userId };
};

export const can = {
  viewStatusControl: (role) => role === ROLES.ADMINISTRATOR,
  editOperatingStatus: (role) => role === ROLES.ADMINISTRATOR,

  createFranchise: (role) =>
    role === ROLES.ADMINISTRATOR || role === ROLES.STOREOWNER,

  editFranchise: (role, franchise, authUserId) => {
    if (role === ROLES.ADMINISTRATOR) return true;
    const ownerId = franchise?.ownerId ?? franchise?.owner?.id ?? null;
    const managerId = franchise?.managerId ?? franchise?.manager?.id ?? null;

    if (role === ROLES.STOREOWNER) return ownerId != null && ownerId === authUserId;
    if (role === ROLES.STOREMANAGER) return managerId != null && managerId === authUserId;
    return false;
  },

  deleteFranchise: (role) => role === ROLES.ADMINISTRATOR,

  viewAllFranchises: (role) => role === ROLES.ADMINISTRATOR,
};
