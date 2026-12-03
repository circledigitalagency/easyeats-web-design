import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Edit2,
  Eye,
  FileText,
  Plus,
  Save,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import api, { getBaseURL } from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import { trackUserAction } from "../../lib/tracker";
import { getCatalogUrl } from "../../lib/catalogUrl";

const FRANCHISE_API = "/api/franchises";
// Resolve the backend origin the same way the shared API client does, so catalog
// file links work in every environment (local, IP-based HTTP, and HTTPS proxy).
// Previously this was hardcoded to https://m-dev-1-galactic.easyfindtech.co.za:8080, which pointed at the
// user's own machine on deployed portals and produced an "Unable to connect" page.
const BACKEND_ORIGIN = getBaseURL();

const emptyMenuForm = {
  franchiseId: "",
  categoryId: "",
  itemName: "",
  description: "",
  price: "",
  imageUrl: "",
  available: true,
  sizeVariantType: "SINGLE_SIZE",
  sizes: [{ sizeName: "Regular", price: "" }],
  optionGroupIds: [],
};

const emptyOptionGroupForm = {
  question: "",
  required: false,
  allowMultiple: false,
  minSelections: 1,
  maxSelections: 1,
};

const normalizeArray = (value) => (Array.isArray(value) ? value : []);

const getCategoryName = (category) =>
  category?.categoryName || category?.name || "Uncategorized";

const getMenuName = (item) =>
  item?.itemName || item?.name || item?.menuName || "Unnamed item";

const getOptionGroupQuestion = (group) =>
  group?.question || group?.questionText || group?.name || "Untitled question";

const getOptionName = (option) =>
  typeof option === "string"
    ? option
    : option?.name || option?.optionName || option?.label || "Option";

const normalizeSizeVariantType = (value) => {
  if (!value) return "SINGLE_SIZE";

  const clean = String(value).toUpperCase();

  if (clean === "MULTIPLE_SIZES" || clean === "MULTIPLE") {
    return "MULTIPLE_SIZES";
  }

  return "SINGLE_SIZE";
};

const MenuPage = () => {
  const role = (authStorage.get("role") || "").toUpperCase();
  const isManager = role === "STOREMANAGER";

  const addItemSectionRef = useRef(null);
  const catalogEditInputRef = useRef(null);

  const [franchises, setFranchises] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menus, setMenus] = useState([]);
  const [optionGroups, setOptionGroups] = useState([]);

  const [selectedFranchiseId, setSelectedFranchiseId] = useState("");
  const [form, setForm] = useState(emptyMenuForm);
  const [editingId, setEditingId] = useState(null);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [showCategoryInput, setShowCategoryInput] = useState(false);

  const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [savingCategoryEdit, setSavingCategoryEdit] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);

  const [showOptionGroupForm, setShowOptionGroupForm] = useState(false);
  const [optionGroupForm, setOptionGroupForm] = useState(emptyOptionGroupForm);
  const [savingOptionGroup, setSavingOptionGroup] = useState(false);
  const [optionGroupTouched, setOptionGroupTouched] = useState(false);
  const [openOptionGroupIds, setOpenOptionGroupIds] = useState({});

  const [addingOptionGroupId, setAddingOptionGroupId] = useState(null);
  const [newOptionForm, setNewOptionForm] = useState({
    name: "",
    additionalPrice: "",
  });
  const [savingOption, setSavingOption] = useState(false);

  const [uploadingCsv, setUploadingCsv] = useState(false);
  const [csvDragActive, setCsvDragActive] = useState(false);
  // { importId, errors: [{ rowNumber, code, description }] } | null
  const [csvReport, setCsvReport] = useState(null);
  const [downloadingCorrectedTemplate, setDownloadingCorrectedTemplate] =
    useState(false);
  const [uploadingOptionGroupsCsv, setUploadingOptionGroupsCsv] = useState(false);
  const [optionGroupsCsvDragActive, setOptionGroupsCsvDragActive] =
    useState(false);
  // { importId, errors: [{ rowNumber, code, description }] } | null
  const [optionGroupsCsvReport, setOptionGroupsCsvReport] = useState(null);
  const [
    downloadingOptionGroupsCorrectedTemplate,
    setDownloadingOptionGroupsCorrectedTemplate,
  ] = useState(false);

  const [uploadingCatalog, setUploadingCatalog] = useState(false);
  const [catalogDragActive, setCatalogDragActive] = useState(false);
  const [pendingCatalogFile, setPendingCatalogFile] = useState(null);
  const [pendingCatalogPreviewUrl, setPendingCatalogPreviewUrl] = useState(null);
  const [activeCatalog, setActiveCatalog] = useState(null);
  const [catalogs, setCatalogs] = useState([]);
  const [editingCatalog, setEditingCatalog] = useState(null);
  const [catalogReplacementFile, setCatalogReplacementFile] = useState(null);
  const [updatingCatalog, setUpdatingCatalog] = useState(false);
  const [deletingCatalogId, setDeletingCatalogId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [savingMenu, setSavingMenu] = useState(false);
  const [message, setMessage] = useState("");

  const [csvOpen, setCsvOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [optionGroupsOpen, setOptionGroupsOpen] = useState(false);
  const [currentMenuOpen, setCurrentMenuOpen] = useState(false);
  const [openCategoryIds, setOpenCategoryIds] = useState({});

  const allowedFranchiseIds = useMemo(() => {
    return normalizeArray(franchises)
      .map((franchise) => Number(franchise.id))
      .filter((id) => Number.isFinite(id));
  }, [franchises]);

  const groupedMenus = useMemo(() => {
    const groups = new Map();

    categories.forEach((category) => {
      const categoryId = Number(category.id);

      groups.set(categoryId, {
        id: categoryId,
        name: getCategoryName(category),
        description: category.description || "",
        items: [],
      });
    });

    menus.forEach((item) => {
      const categoryId = Number(item.categoryId || item?.category?.id);

      if (!groups.has(categoryId)) {
        groups.set(categoryId || 0, {
          id: categoryId || 0,
          name: item.categoryName || "Uncategorized",
          description: "",
          items: [],
        });
      }

      groups.get(categoryId || 0).items.push(item);
    });

    return Array.from(groups.values());
  }, [categories, menus]);

  const showToast = (text) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 3500);
  };

  const resetMenuForm = (franchiseId = selectedFranchiseId) => {
    setForm({
      ...emptyMenuForm,
      franchiseId: franchiseId ? String(franchiseId) : "",
    });

    setEditingId(null);
    setShowCategoryInput(false);
    setNewCategoryName("");
  };

  const mapMenuItem = (item, fallbackFranchiseId = selectedFranchiseId) => {
    const groupIds =
      item.optionGroupIds ||
      item.menuOptionGroupIds ||
      normalizeArray(item.optionGroups).map((group) => group.id);

    const sizeVariantType = normalizeSizeVariantType(item.sizeVariantType);

    const sizesFromBackend = normalizeArray(item.sizes).map((size) => ({
      id: size.id,
      sizeName: size.sizeName || size.name || "Regular",
      price:
        size.price !== null && size.price !== undefined
          ? String(size.price)
          : "",
      displayOrder: size.displayOrder,
    }));

    const sizes =
      sizeVariantType === "MULTIPLE_SIZES"
        ? sizesFromBackend.length > 0
          ? sizesFromBackend
          : [{ sizeName: "", price: "" }]
        : [
            {
              sizeName: "Regular",
              price:
                item.price !== null && item.price !== undefined
                  ? String(item.price)
                  : "",
            },
          ];

    return {
      id: item.id,
      franchiseId: item.franchiseId || fallbackFranchiseId,
      categoryId: item.categoryId || item?.category?.id,
      categoryName: item.categoryName || item?.category?.categoryName,
      itemName: getMenuName(item),
      name: item.name || item.itemName,
      description: item.description || "",
      price: item.price ?? 0,
      imageUrl: item.imageUrl || "",
      available: item.available !== false,
      sizeVariantType,
      sizes,
      optionGroupIds: normalizeArray(groupIds).filter(Boolean),
      optionGroups: normalizeArray(item.optionGroups),
    };
  };

  const fetchFranchises = async () => {
    const response = await api.get(FRANCHISE_API);
    const data = normalizeArray(response.data);

    setFranchises(data);

    if (!selectedFranchiseId && data.length > 0) {
      const defaultFranchiseId = String(data[0].id);

      setSelectedFranchiseId(defaultFranchiseId);

      setForm((prev) => ({
        ...prev,
        franchiseId: defaultFranchiseId,
      }));
    }

    if (isManager && data.length > 0) {
      const assignedFranchiseId = String(data[0].id);

      setSelectedFranchiseId(assignedFranchiseId);

      setForm((prev) => ({
        ...prev,
        franchiseId: assignedFranchiseId,
      }));
    }

    return data;
  };

  const fetchCategories = async (franchiseId) => {
    if (!franchiseId) {
      setCategories([]);
      return [];
    }

    try {
      const response = await api.get(
        `${FRANCHISE_API}/${franchiseId}/categories`
      );

      const data = normalizeArray(response.data);

      setCategories(data);

      setOpenCategoryIds((prev) => {
        const next = { ...prev };

        data.forEach((category, index) => {
          if (next[category.id] === undefined) {
            next[category.id] = index === 0;
          }
        });

        return next;
      });

      return data;
    } catch (error) {
      console.error("Failed to fetch categories:", error?.response || error);
      setCategories([]);

      showToast(
        error?.response?.data?.message ||
          "Failed to load categories. Check backend logs."
      );

      return [];
    }
  };

  const fetchMenus = async (franchiseId) => {
    if (!franchiseId) {
      setMenus([]);
      return [];
    }

    try {
      const response = await api.get(`${FRANCHISE_API}/${franchiseId}/menus`);

      const data = normalizeArray(response.data).map((item) =>
        mapMenuItem(item, franchiseId)
      );

      setMenus(data);
      return data;
    } catch (error) {
      console.error("Failed to fetch menus:", error?.response || error);

      const fallbackFranchise = franchises.find(
        (franchise) => Number(franchise.id) === Number(franchiseId)
      );

      const fallbackMenus = normalizeArray(fallbackFranchise?.menus).map(
        (item) => mapMenuItem(item, franchiseId)
      );

      setMenus(fallbackMenus);
      return fallbackMenus;
    }
  };

  const fetchOptionGroups = async (franchiseId) => {
    if (!franchiseId) {
      setOptionGroups([]);
      return [];
    }

    try {
      const response = await api.get(
        `${FRANCHISE_API}/${franchiseId}/option-groups`
      );

      const data = normalizeArray(response.data).map((group) => ({
        id: group.id,
        question: getOptionGroupQuestion(group),
        required:
          typeof group.required === "boolean"
            ? group.required
            : Boolean(group.isRequired),
        allowMultiple:
          Boolean(group.allowMultiple) ||
          Boolean(group.multipleSelections) ||
          Number(group.maxSelections || 1) > 1,
        minSelections: Number(group.minSelections ?? 0),
        maxSelections: Number(group.maxSelections ?? 1),
        displayOrder: group.displayOrder,
        options: normalizeArray(group.options).map((option) => ({
          id: option.id,
          name: getOptionName(option),
          additionalPrice: Number(option.additionalPrice || 0),
          displayOrder: option.displayOrder,
        })),
        linkedItemIds: group.linkedItemIds || group.menuItemIds || [],
      }));

      setOptionGroups(data);

      setOpenOptionGroupIds((prev) => {
        const next = { ...prev };

        data.forEach((group, index) => {
          if (next[group.id] === undefined) {
            next[group.id] = index === 0;
          }
        });

        return next;
      });

      return data;
    } catch (error) {
      console.error("Failed to fetch option groups:", error?.response || error);
      setOptionGroups([]);
      return [];
    }
  };

  const fetchCatalogs = async (franchiseId) => {
    if (!franchiseId) {
      setCatalogs([]);
      return [];
    }

    try {
      const response = await api.get(`${FRANCHISE_API}/${franchiseId}/catalogs`);
      const data = normalizeArray(response.data);

      setCatalogs(data);

      const active = data.find((catalog) => catalog.active === true);
      setActiveCatalog(active || null);

      return data;
    } catch (error) {
      console.error("Failed to fetch catalogs:", error?.response || error);
      setCatalogs([]);
      setActiveCatalog(null);
      return [];
    }
  };

  const refreshSelectedFranchiseData = async (
    franchiseId = selectedFranchiseId
  ) => {
    if (!franchiseId) return;

    setLoading(true);

    try {
      await Promise.allSettled([
        fetchCategories(franchiseId),
        fetchMenus(franchiseId),
        fetchOptionGroups(franchiseId),
        fetchCatalogs(franchiseId),
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      try {
        await fetchFranchises();
      } catch (error) {
        console.error("Failed to fetch franchises:", error?.response || error);
        showToast("Failed to load franchises.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    if (!selectedFranchiseId) return;

    setForm((prev) => ({
      ...prev,
      franchiseId: String(selectedFranchiseId),
      categoryId: "",
      optionGroupIds: [],
    }));

    refreshSelectedFranchiseData(selectedFranchiseId);
  }, [selectedFranchiseId]);

  // Revoke the staged catalog preview object URL on unmount to avoid leaks.
  useEffect(() => {
    return () => {
      if (pendingCatalogPreviewUrl) {
        URL.revokeObjectURL(pendingCatalogPreviewUrl);
      }
    };
  }, [pendingCatalogPreviewUrl]);

  const handleSelectFranchise = (value) => {
    if (isManager && selectedFranchiseId) return;

    setSelectedFranchiseId(value);
    resetMenuForm(value);
  };

  const startEditCategory = (category) => {
    setEditingCategoryId(category.id);
    setEditingCategoryName(getCategoryName(category));
    setManageCategoriesOpen(true);
  };

  const cancelEditCategory = () => {
    setEditingCategoryId(null);
    setEditingCategoryName("");
  };

  const handleUpdateCategory = async (category) => {
    const categoryName = editingCategoryName.trim();

    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    if (!category?.id) {
      showToast("No category selected.");
      return;
    }

    if (!categoryName) {
      showToast("Category name is required.");
      return;
    }

    setSavingCategoryEdit(true);

    try {
      await api.put(
        `${FRANCHISE_API}/${selectedFranchiseId}/categories/${category.id}`,
        { categoryName }
      );

      await Promise.allSettled([
        fetchCategories(selectedFranchiseId),
        fetchMenus(selectedFranchiseId),
      ]);

      cancelEditCategory();
      showToast("Category updated successfully.");
    } catch (error) {
      console.error("Failed to update category:", error?.response || error);

      showToast(
        error?.response?.data?.message ||
          "Failed to update category. Check backend logs."
      );
    } finally {
      setSavingCategoryEdit(false);
    }
  };

  const handleDeleteCategory = async (category) => {
    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    if (!category?.id) {
      showToast("No category selected.");
      return;
    }

    const confirmed = window.confirm(
      `Delete category "${getCategoryName(category)}" and all menu items inside it?`
    );

    if (!confirmed) return;

    setDeletingCategoryId(category.id);

    try {
      await api.delete(
        `${FRANCHISE_API}/${selectedFranchiseId}/categories/${category.id}`
      );

      if (String(form.categoryId) === String(category.id)) {
        handleMenuFormChange("categoryId", "");
      }

      await Promise.allSettled([
        fetchCategories(selectedFranchiseId),
        fetchMenus(selectedFranchiseId),
      ]);

      showToast("Category and all menu items inside it deleted successfully.");
    } catch (error) {
      console.error("Failed to delete category:", error?.response || error);

      showToast(
        error?.response?.data?.message ||
          "Failed to delete category. Check backend logs."
      );
    } finally {
      setDeletingCategoryId(null);
    }
  };

  const processCsvFile = async (file) => {
    if (!file) return;

    if (uploadingCsv) {
      return;
    }

    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    const isCsv =
      file.type === "text/csv" ||
      file.type === "application/vnd.ms-excel" ||
      file.name?.toLowerCase().endsWith(".csv");

    if (!isCsv) {
      showToast("Only CSV files are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("CSV file must be less than 5MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    // Clear any previous validation report when a new upload begins.
    setCsvReport(null);
    setUploadingCsv(true);

    try {
      const response = await api.post(
        `${FRANCHISE_API}/${selectedFranchiseId}/menus/upload-csv`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      showToast(
        response?.data?.message
          ? `${response.data.message}. Created: ${
              response.data.itemsCreated || 0
            }, Skipped: ${response.data.itemsSkipped || 0}`
          : `CSV uploaded successfully. ${
              response?.data?.itemsCreated || 0
            } items added.`
      );

      await refreshSelectedFranchiseData(selectedFranchiseId);
      await fetchFranchises();
    } catch (error) {
      console.error("CSV upload failed FULL ERROR:", error);
      console.error(
        "CSV upload failed RESPONSE:",
        JSON.stringify(error?.response?.data, null, 2)
      );

      const status = error?.response?.status;
      const data = error?.response?.data;
      const hasReport =
        data && typeof data === "object" && (data.report || data.importId);

      // Treat both 400 and 422 as client-side validation failures.
      // When the body carries a structured report/importId, render it.
      if ((status === 422 || status === 400) && hasReport) {
        setCsvReport({
          importId: data.importId || null,
          errors: Array.isArray(data.report) ? data.report : [],
        });
        setCsvOpen(true); // ensure the collapsible CSV section is expanded so the report panel is visible

        showToast(
          typeof data.message === "string" && data.message
            ? data.message
            : "CSV upload failed. No menu changes were applied. Review the validation report and try again."
        );
      } else {
        // Legacy single-message failure: keep existing behavior.
        const backendMessage =
          data?.message || data?.error || data?.details || data;

        showToast(
          typeof backendMessage === "string"
            ? backendMessage
            : "CSV upload failed. Check backend terminal logs."
        );
      }
    } finally {
      setUploadingCsv(false);
    }
  };

  const handleDownloadCorrectedTemplate = async () => {
    if (!csvReport?.importId || !selectedFranchiseId) {
      showToast("No corrected template is available for this upload.");
      return;
    }

    setDownloadingCorrectedTemplate(true);

    try {
      const response = await api.get(
        `${FRANCHISE_API}/${selectedFranchiseId}/menus/imports/${csvReport.importId}/corrected-template`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `corrected-menu-${csvReport.importId}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Corrected template download failed:", error?.response || error);
      if (error?.response?.status === 404) {
        showToast("No corrected template is available for this upload.");
      } else {
        showToast(
          error?.response?.data?.message ||
            "Failed to download the corrected template. Please try again."
        );
      }
    } finally {
      setDownloadingCorrectedTemplate(false);
    }
  };

  const handleCsvUpload = async (event) => {
    const file = event.target.files?.[0];
    await processCsvFile(file);
    event.target.value = "";
  };

  const handleCsvDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!uploadingCsv) {
      setCsvDragActive(true);
    }
  };

  const handleCsvDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setCsvDragActive(false);
  };

  const handleCsvDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setCsvDragActive(false);

    if (uploadingCsv) return;

    const file = event.dataTransfer?.files?.[0];
    processCsvFile(file);
  };


  const processOptionGroupsCsvFile = async (file) => {
    if (!file) return;

    if (uploadingOptionGroupsCsv) {
      return;
    }

    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    const isCsv =
      file.type === "text/csv" ||
      file.type === "application/vnd.ms-excel" ||
      file.name?.toLowerCase().endsWith(".csv");

    if (!isCsv) {
      showToast("Only CSV files are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("CSV file must be less than 5MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    // Clear any previous validation report when a new upload begins.
    setOptionGroupsCsvReport(null);
    setUploadingOptionGroupsCsv(true);

    try {
      const response = await api.post(
        `${FRANCHISE_API}/${selectedFranchiseId}/option-groups/upload-csv`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      showToast(
        response?.data?.message
          ? `${response.data.message}. Groups created: ${
              response.data.groupsCreated || 0
            }, Groups updated: ${
              response.data.groupsUpdated || 0
            }, Options created: ${
              response.data.optionsCreated || 0
            }, Options updated: ${response.data.optionsUpdated || 0}`
          : "Option groups CSV uploaded successfully."
      );

      await fetchOptionGroups(selectedFranchiseId);
      await refreshSelectedFranchiseData(selectedFranchiseId);
      await fetchFranchises();
    } catch (error) {
      console.error("Option groups CSV upload failed FULL ERROR:", error);
      console.error(
        "Option groups CSV upload failed RESPONSE:",
        JSON.stringify(error?.response?.data, null, 2)
      );

      const status = error?.response?.status;
      const data = error?.response?.data;
      const hasReport =
        data && typeof data === "object" && (data.report || data.importId);

      // Treat both 400 and 422 as client-side validation failures.
      // When the body carries a structured report/importId, render it.
      if ((status === 422 || status === 400) && hasReport) {
        setOptionGroupsCsvReport({
          importId: data.importId || null,
          errors: Array.isArray(data.report) ? data.report : [],
        });
        setOptionGroupsOpen(true); // ensure the collapsible Option Groups section is expanded so the report panel is visible

        showToast(
          typeof data.message === "string" && data.message
            ? data.message
            : "Option groups CSV upload failed. No changes were applied. Review the validation report and try again."
        );
      } else {
        // Legacy single-message failure: keep existing behavior.
        const backendMessage =
          data?.message || data?.error || data?.details || data;

        showToast(
          typeof backendMessage === "string"
            ? backendMessage
            : "Option groups CSV upload failed. Check backend terminal logs."
        );
      }
    } finally {
      setUploadingOptionGroupsCsv(false);
    }
  };

  const handleOptionGroupsCsvUpload = async (event) => {
    const file = event.target.files?.[0];
    await processOptionGroupsCsvFile(file);
    event.target.value = "";
  };

  const handleOptionGroupsCsvDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!uploadingOptionGroupsCsv && selectedFranchiseId) {
      setOptionGroupsCsvDragActive(true);
    }
  };

  const handleOptionGroupsCsvDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setOptionGroupsCsvDragActive(false);
  };

  const handleOptionGroupsCsvDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setOptionGroupsCsvDragActive(false);

    if (uploadingOptionGroupsCsv || !selectedFranchiseId) return;

    const file = event.dataTransfer?.files?.[0];
    processOptionGroupsCsvFile(file);
  };

  const handleDownloadOptionGroupsCorrectedTemplate = async () => {
    if (!optionGroupsCsvReport?.importId || !selectedFranchiseId) {
      showToast("No corrected template is available for this upload.");
      return;
    }

    setDownloadingOptionGroupsCorrectedTemplate(true);

    try {
      const response = await api.get(
        `${FRANCHISE_API}/${selectedFranchiseId}/option-groups/imports/${optionGroupsCsvReport.importId}/corrected-template`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `corrected-option-groups-${optionGroupsCsvReport.importId}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(
        "Option groups corrected template download failed:",
        error?.response || error
      );
      if (error?.response?.status === 404) {
        showToast("No corrected template is available for this upload.");
      } else {
        showToast(
          error?.response?.data?.message ||
            "Failed to download the corrected template. Please try again."
        );
      }
    } finally {
      setDownloadingOptionGroupsCorrectedTemplate(false);
    }
  };

  const validateCatalogPdf = (file) => {
    if (!file) {
      showToast("Please select a catalog image.");
      return false;
    }

    // Per the approved business rule, only JPG and PNG are accepted so catalog
    // images render consistently on WhatsApp. Everything else (WebP, GIF, SVG,
    // PDF, DOC, CSV, ...) is rejected at both the MIME type and extension level.
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
    const hasAllowedType = allowedTypes.includes(
      (file.type || "").toLowerCase()
    );
    const hasAllowedExtension = /\.(jpg|jpeg|png)$/i.test(file.name || "");

    if (!hasAllowedType || !hasAllowedExtension) {
      showToast("Only JPG and PNG images are allowed.");
      return false;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("Catalog image must be less than 10MB.");
      return false;
    }

    return true;
  };

  // Stage a selected/dropped image locally and render an instant in-browser
  // preview (via an object URL) so the user can visually verify the correct
  // catalog image BEFORE it is persisted to cloud storage. The actual upload
  // only happens later, when the user confirms via confirmCatalogUpload.
  const stageCatalogFile = (file) => {
    if (!file) return;

    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    if (!validateCatalogPdf(file)) {
      return;
    }

    // Release any previously staged preview to avoid leaking object URLs.
    setPendingCatalogPreviewUrl((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return URL.createObjectURL(file);
    });
    setPendingCatalogFile(file);
  };

  // Clear the staged file and its preview without persisting anything.
  const clearPendingCatalog = () => {
    setPendingCatalogPreviewUrl((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
    setPendingCatalogFile(null);
  };

  // Persist the staged catalog image to cloud storage.
  const confirmCatalogUpload = async () => {
    const file = pendingCatalogFile;

    if (!file) return;

    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    if (!validateCatalogPdf(file)) {
      return;
    }

    // Each store holds only one active catalog. Uploading a new one replaces the
    // existing active catalog, so require explicit acceptance on a caution prompt
    // before overwriting it (per the approved replacement rule).
    if (activeCatalog?.id) {
      const confirmedReplace = window.confirm(
        `This store already has an active catalog` +
          (activeCatalog.fileName ? ` ("${activeCatalog.fileName}")` : "") +
          ". Uploading a new image will replace it as the live catalog on " +
          "WhatsApp. Continue?"
      );

      if (!confirmedReplace) return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploadingCatalog(true);

    try {
      const response = await api.post(
        `${FRANCHISE_API}/${selectedFranchiseId}/catalog`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setActiveCatalog(response.data);
      await fetchCatalogs(selectedFranchiseId);

      clearPendingCatalog();

      showToast("Menu catalog uploaded successfully.");
    } catch (error) {
      console.error("Failed to upload menu catalog:", error?.response || error);

      showToast(
        error?.response?.data?.message ||
          "Failed to upload menu catalog. Check backend logs."
      );
    } finally {
      setUploadingCatalog(false);
    }
  };

  const handleMenuCatalogUpload = (event) => {
    const file = event.target.files?.[0];

    stageCatalogFile(file);

    event.target.value = "";
  };

  const handleCatalogDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!uploadingCatalog) {
      setCatalogDragActive(true);
    }
  };

  const handleCatalogDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setCatalogDragActive(false);
  };

  const handleCatalogDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setCatalogDragActive(false);

    if (uploadingCatalog) return;

    const file = event.dataTransfer?.files?.[0];

    stageCatalogFile(file);
  };

  const openEditCatalogModal = (catalog) => {
    setEditingCatalog(catalog);
    setCatalogReplacementFile(null);

    window.setTimeout(() => {
      if (catalogEditInputRef.current) {
        catalogEditInputRef.current.value = "";
      }
    }, 0);
  };

  const closeEditCatalogModal = () => {
    if (updatingCatalog) return;

    setEditingCatalog(null);
    setCatalogReplacementFile(null);

    if (catalogEditInputRef.current) {
      catalogEditInputRef.current.value = "";
    }
  };

  const handleCatalogReplacementFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setCatalogReplacementFile(null);
      return;
    }

    if (!validateCatalogPdf(file)) {
      event.target.value = "";
      setCatalogReplacementFile(null);
      return;
    }

    setCatalogReplacementFile(file);
  };

  const handleUpdateCatalog = async () => {
    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    if (!editingCatalog?.id) {
      showToast("No catalog selected.");
      return;
    }

    if (!validateCatalogPdf(catalogReplacementFile)) {
      return;
    }

    const formData = new FormData();
    formData.append("file", catalogReplacementFile);

    setUpdatingCatalog(true);

    try {
      const response = await api.put(
        `${FRANCHISE_API}/${selectedFranchiseId}/catalogs/${editingCatalog.id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setActiveCatalog(response.data);
      await fetchCatalogs(selectedFranchiseId);

      showToast("Catalog updated successfully.");
      closeEditCatalogModal();
    } catch (error) {
      console.error("Failed to update catalog:", error?.response || error);

      showToast(
        error?.response?.data?.message ||
          "Failed to update catalog. Check backend logs."
      );
    } finally {
      setUpdatingCatalog(false);
    }
  };

  const handleDeleteCatalog = async (catalog) => {
    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    if (!catalog?.id) {
      showToast("No catalog selected.");
      return;
    }

    const confirmed = window.confirm(
      `Delete catalog "${catalog.fileName || "Catalog image"}"? ` +
        "This is permanent and cannot be undone."
    );

    if (!confirmed) return;

    setDeletingCatalogId(catalog.id);

    try {
      await api.delete(
        `${FRANCHISE_API}/${selectedFranchiseId}/catalogs/${catalog.id}`
      );

      if (activeCatalog?.id === catalog.id) {
        setActiveCatalog(null);
      }

      await fetchCatalogs(selectedFranchiseId);

      showToast("Catalog deleted successfully.");
    } catch (error) {
      console.error("Failed to delete catalog:", error?.response || error);

      showToast(
        error?.response?.data?.message ||
          "Failed to delete catalog. Check backend logs."
      );
    } finally {
      setDeletingCatalogId(null);
    }
  };

  const formatFileSize = (size) => {
    const value = Number(size || 0);

    if (!Number.isFinite(value) || value <= 0) {
      return "Unknown size";
    }

    const mb = value / 1024 / 1024;

    if (mb >= 1) {
      return `${mb.toFixed(2)} MB`;
    }

    return `${(value / 1024).toFixed(2)} KB`;
  };

  const handleMenuFormChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSizeVariantChange = (value) => {
    setForm((prev) => {
      const existingSizes = normalizeArray(prev.sizes);

      if (value === "MULTIPLE_SIZES") {
        return {
          ...prev,
          sizeVariantType: "MULTIPLE_SIZES",
          sizes:
            existingSizes.length > 0
              ? existingSizes.map((size) => ({
                  sizeName:
                    size.sizeName === "Regular" ? "" : size.sizeName || "",
                  price: size.price || "",
                }))
              : [{ sizeName: "", price: "" }],
        };
      }

      const firstPrice = existingSizes[0]?.price || prev.price || "";

      return {
        ...prev,
        sizeVariantType: "SINGLE_SIZE",
        price: firstPrice,
        sizes: [{ sizeName: "Regular", price: firstPrice }],
      };
    });
  };

  const handleSizeChange = (index, field, value) => {
    setForm((prev) => {
      const sizes = normalizeArray(prev.sizes).map((size, sizeIndex) =>
        sizeIndex === index ? { ...size, [field]: value } : size
      );

      const next = {
        ...prev,
        sizes,
      };

      if (prev.sizeVariantType === "SINGLE_SIZE" && field === "price") {
        next.price = value;
      }

      return next;
    });
  };

  const addSizeRow = () => {
    setForm((prev) => ({
      ...prev,
      sizes: [...normalizeArray(prev.sizes), { sizeName: "", price: "" }],
    }));
  };

  const removeSizeRow = (index) => {
    setForm((prev) => {
      const sizes = normalizeArray(prev.sizes).filter(
        (_, sizeIndex) => sizeIndex !== index
      );

      return {
        ...prev,
        sizes: sizes.length > 0 ? sizes : [{ sizeName: "", price: "" }],
      };
    });
  };

  const handleOptionGroupFormChange = (field, value) => {
    setOptionGroupTouched(true);

    setOptionGroupForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAllowMultipleChange = (checked) => {
    setOptionGroupTouched(true);

    setOptionGroupForm((prev) => ({
      ...prev,
      allowMultiple: checked,
      maxSelections: checked
        ? Math.max(Number(prev.maxSelections || 1), 2)
        : Number(prev.maxSelections || 1),
      minSelections: Number(prev.minSelections || 0),
    }));
  };

  const toggleOptionGroupOnMenu = (groupId) => {
    setForm((prev) => {
      const currentIds = normalizeArray(prev.optionGroupIds).map((id) =>
        Number(id)
      );

      const numericId = Number(groupId);

      const nextIds = currentIds.includes(numericId)
        ? currentIds.filter((id) => id !== numericId)
        : [...currentIds, numericId];

      return {
        ...prev,
        optionGroupIds: nextIds,
      };
    });
  };

  const toggleOptionGroupOpen = (groupId) => {
    setOpenOptionGroupIds((prev) => ({
      ...prev,
      [groupId]: prev[groupId] === false ? true : false,
    }));
  };

  const formatOptionPrice = (price) => {
    const amount = Number(price || 0);

    if (!amount) {
      return "Included";
    }

    return `+R ${amount.toFixed(2)}`;
  };

  const startAddOption = (groupId) => {
    setAddingOptionGroupId(groupId);
    setNewOptionForm({
      name: "",
      additionalPrice: "",
    });
  };

  const cancelAddOption = () => {
    setAddingOptionGroupId(null);
    setNewOptionForm({
      name: "",
      additionalPrice: "",
    });
  };

  const handleNewOptionChange = (field, value) => {
    setNewOptionForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveNewOption = async (group) => {
    const optionName = newOptionForm.name.trim();

    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    if (!optionName) {
      showToast("Option name is required.");
      return;
    }

    const additionalPrice =
      newOptionForm.additionalPrice === "" ||
      newOptionForm.additionalPrice === null ||
      newOptionForm.additionalPrice === undefined
        ? 0
        : Number(newOptionForm.additionalPrice);

    if (!Number.isFinite(additionalPrice) || additionalPrice < 0) {
      showToast("Additional price must be valid.");
      return;
    }

    setSavingOption(true);

    try {
      await api.post(
        `${FRANCHISE_API}/${selectedFranchiseId}/option-groups/${group.id}/options`,
        {
          name: optionName,
          optionName,
          label: optionName,
          additionalPrice,
          displayOrder: normalizeArray(group.options).length + 1,
        }
      );

      cancelAddOption();
      await fetchOptionGroups(selectedFranchiseId);

      showToast("Option added successfully.");
    } catch (error) {
      console.error("Failed to add option:", error?.response || error);

      showToast(
        error?.response?.data?.message ||
          "Failed to add option. Check backend logs."
      );
    } finally {
      setSavingOption(false);
    }
  };

  const createCategoryIfNeeded = async () => {
    if (!showCategoryInput) return form.categoryId;

    const categoryName = newCategoryName.trim();

    if (!categoryName) {
      throw new Error("Category name is required.");
    }

    const response = await api.post(
      `${FRANCHISE_API}/${selectedFranchiseId}/categories`,
      { categoryName }
    );

    const created = response.data;

    await fetchCategories(selectedFranchiseId);

    setShowCategoryInput(false);
    setNewCategoryName("");

    return created.id;
  };

  const buildCleanSizes = () => {
    return normalizeArray(form.sizes)
      .map((size, index) => ({
        sizeName: String(size.sizeName || "").trim(),
        price:
          size.price === "" || size.price === null || size.price === undefined
            ? null
            : Number(size.price),
        displayOrder: index + 1,
      }))
      .filter((size) => size.sizeName.length > 0 || size.price !== null);
  };

  const validateMenuForm = () => {
    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return false;
    }

    if (isManager && !allowedFranchiseIds.includes(Number(selectedFranchiseId))) {
      showToast("You are not allowed to manage this franchise.");
      return false;
    }

    if (!showCategoryInput && !form.categoryId) {
      showToast("Please select a category or add a new category.");
      return false;
    }

    if (showCategoryInput && !newCategoryName.trim()) {
      showToast("Please enter the new category name.");
      return false;
    }

    if (!form.itemName.trim()) {
      showToast("Item name is required.");
      return false;
    }

    const cleanSizes = buildCleanSizes();

    if (form.sizeVariantType === "SINGLE_SIZE") {
      const singlePrice = Number(form.sizes?.[0]?.price || form.price);

      if (!Number.isFinite(singlePrice) || singlePrice < 0) {
        showToast("Valid price is required.");
        return false;
      }
    }

    if (form.sizeVariantType === "MULTIPLE_SIZES") {
      if (cleanSizes.length === 0) {
        showToast("Add at least one size.");
        return false;
      }

      for (const size of cleanSizes) {
        if (!size.sizeName) {
          showToast("Each size must have a name.");
          return false;
        }

        if (!Number.isFinite(size.price) || size.price < 0) {
          showToast(`Valid price is required for ${size.sizeName}.`);
          return false;
        }
      }
    }

    return true;
  };

  const handleSaveMenuItem = async () => {
    if (!validateMenuForm()) return;

    setSavingMenu(true);

    try {
      const categoryIdToUse = await createCategoryIfNeeded();
      const cleanedSizes = buildCleanSizes();

      const singlePrice = Number(form.sizes?.[0]?.price || form.price || 0);

      const multipleLowestPrice =
        cleanedSizes.length > 0
          ? Math.min(...cleanedSizes.map((size) => Number(size.price || 0)))
          : 0;

      const payload = {
        categoryId: Number(categoryIdToUse),
        itemName: form.itemName.trim(),
        name: form.itemName.trim(),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        available: form.available,
        sizeVariantType: form.sizeVariantType,
        price:
          form.sizeVariantType === "SINGLE_SIZE"
            ? singlePrice
            : multipleLowestPrice,
        sizes: form.sizeVariantType === "MULTIPLE_SIZES" ? cleanedSizes : [],
        optionGroupIds: normalizeArray(form.optionGroupIds).map((id) =>
          Number(id)
        ),
      };

      if (editingId) {
        await api.put(`${FRANCHISE_API}/menus/${editingId}`, payload);

        trackUserAction("MENU_UPDATED", {
          menuId: editingId,
          itemName: payload.itemName,
        });

        showToast("Menu item updated successfully.");
      } else {
        await api.post(`${FRANCHISE_API}/${selectedFranchiseId}/menus`, payload);

        trackUserAction("MENU_CREATED", {
          franchiseId: selectedFranchiseId,
          itemName: payload.itemName,
        });

        showToast("Menu item added successfully.");
      }

      resetMenuForm(selectedFranchiseId);
      await refreshSelectedFranchiseData(selectedFranchiseId);
      await fetchFranchises();
    } catch (error) {
      console.error("Save failed:", error?.response || error);

      showToast(
        error?.response?.data?.message ||
          error?.message ||
          "Save failed. Check backend logs."
      );
    } finally {
      setSavingMenu(false);
    }
  };

  const handleEditMenuItem = (item) => {
    setEditingId(item.id);
    setAddItemOpen(true);
    setShowCategoryInput(false);
    setNewCategoryName("");

    const mapped = mapMenuItem(item);

    setForm({
      franchiseId: String(mapped.franchiseId || selectedFranchiseId),
      categoryId: mapped.categoryId ? String(mapped.categoryId) : "",
      itemName: getMenuName(mapped),
      description: mapped.description || "",
      price: mapped.price ? String(mapped.price) : "",
      imageUrl: mapped.imageUrl || "",
      available: mapped.available !== false,
      sizeVariantType: mapped.sizeVariantType,
      sizes: mapped.sizes,
      optionGroupIds: normalizeArray(mapped.optionGroupIds).map((id) =>
        Number(id)
      ),
    });

    addItemSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleDeleteMenuItem = async (item) => {
    const confirmed = window.confirm(
      `Delete "${getMenuName(item)}" from the menu?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`${FRANCHISE_API}/menus/${item.id}`);
      showToast("Menu item deleted.");
      await refreshSelectedFranchiseData(selectedFranchiseId);
      await fetchFranchises();
    } catch (error) {
      console.error("Delete failed:", error?.response || error);
      showToast(error?.response?.data?.message || "Delete failed.");
    }
  };

  const toggleMenuAvailable = async (item) => {
    try {
      const mapped = mapMenuItem(item);

      const cleanedSizes = normalizeArray(mapped.sizes)
        .map((size, index) => ({
          sizeName: String(size.sizeName || "").trim(),
          price: Number(size.price || 0),
          displayOrder: index + 1,
        }))
        .filter((size) => size.sizeName);

      const lowestPrice =
        mapped.sizeVariantType === "MULTIPLE_SIZES" && cleanedSizes.length > 0
          ? Math.min(...cleanedSizes.map((size) => Number(size.price || 0)))
          : Number(mapped.price || 0);

      const payload = {
        categoryId: Number(mapped.categoryId),
        itemName: getMenuName(mapped),
        name: getMenuName(mapped),
        description: mapped.description || "",
        imageUrl: mapped.imageUrl || "",
        available: !mapped.available,
        sizeVariantType: mapped.sizeVariantType,
        price: lowestPrice,
        sizes: mapped.sizeVariantType === "MULTIPLE_SIZES" ? cleanedSizes : [],
        optionGroupIds: normalizeArray(mapped.optionGroupIds).map((id) =>
          Number(id)
        ),
      };

      await api.put(`${FRANCHISE_API}/menus/${item.id}`, payload);
      await refreshSelectedFranchiseData(selectedFranchiseId);
    } catch (error) {
      console.error("Availability update failed:", error?.response || error);
      showToast("Failed to update item availability.");
    }
  };

  const handleAddItemFromCategory = (category) => {
    setAddItemOpen(true);
    setEditingId(null);
    setShowCategoryInput(false);
    setNewCategoryName("");

    setForm({
      ...emptyMenuForm,
      franchiseId: selectedFranchiseId ? String(selectedFranchiseId) : "",
      categoryId: category?.id ? String(category.id) : "",
      sizeVariantType: "SINGLE_SIZE",
      sizes: [{ sizeName: "Regular", price: "" }],
    });

    window.setTimeout(() => {
      addItemSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  const handleCreateOptionGroup = async () => {
    setOptionGroupTouched(true);

    if (!selectedFranchiseId) {
      showToast("Please select a franchise first.");
      return;
    }

    const question = optionGroupForm.question.trim();

    if (!question) {
      return;
    }

    const minSelections = Number(optionGroupForm.minSelections || 0);
    const maxSelections = Number(optionGroupForm.maxSelections || 1);

    if (minSelections < 0) {
      showToast("Min selections cannot be less than 0.");
      return;
    }

    if (maxSelections < 1) {
      showToast("Max selections must be at least 1.");
      return;
    }

    if (minSelections > maxSelections) {
      showToast("Min selections cannot be greater than max selections.");
      return;
    }

    setSavingOptionGroup(true);

    try {
      await api.post(`${FRANCHISE_API}/${selectedFranchiseId}/option-groups`, {
        question,
        questionText: question,
        name: question,
        required: optionGroupForm.required,
        isRequired: optionGroupForm.required,
        allowMultiple: optionGroupForm.allowMultiple,
        multipleSelections: optionGroupForm.allowMultiple,
        minSelections,
        maxSelections,
        displayOrder: optionGroups.length + 1,
        options: [],
      });

      setOptionGroupForm(emptyOptionGroupForm);
      setOptionGroupTouched(false);
      setShowOptionGroupForm(false);

      await fetchOptionGroups(selectedFranchiseId);
      showToast("Option group created successfully.");
    } catch (error) {
      console.error("Failed to create option group:", error?.response || error);

      showToast(
        error?.response?.data?.message || "Failed to create option group."
      );
    } finally {
      setSavingOptionGroup(false);
    }
  };

  const handleDeleteOptionGroup = async (group) => {
    const confirmed = window.confirm(
      `Delete option group "${getOptionGroupQuestion(group)}"?`
    );

    if (!confirmed) return;

    try {
      await api.delete(
        `${FRANCHISE_API}/${selectedFranchiseId}/option-groups/${group.id}`
      );

      await fetchOptionGroups(selectedFranchiseId);
      showToast("Option group deleted.");
    } catch (error) {
      console.error("Failed to delete option group:", error?.response || error);

      showToast(
        error?.response?.data?.message ||
          "Failed to delete option group. It may be linked to menu items."
      );
    }
  };

  const renderQuestionPreview = (item) => {
    const groups = normalizeArray(item.optionGroups).length
      ? normalizeArray(item.optionGroups)
      : optionGroups.filter((group) =>
          normalizeArray(item.optionGroupIds)
            .map((id) => Number(id))
            .includes(Number(group.id))
        );

    if (!groups.length) return null;

    return (
      <div className="mt-1 text-xs text-gray-500">
        Questions:{" "}
        {groups.map((group, index) => (
          <span
            key={`${item.id}-${group.id || index}`}
            className={group.required ? "text-red-500" : "text-gray-500"}
          >
            {getOptionGroupQuestion(group)}
            {index < groups.length - 1 ? ", " : ""}
          </span>
        ))}
      </div>
    );
  };

  const renderPriceDisplay = (item) => {
    if (
      item.sizeVariantType === "MULTIPLE_SIZES" &&
      normalizeArray(item.sizes).length > 0
    ) {
      const prices = normalizeArray(item.sizes)
        .map((size) => Number(size.price || 0))
        .filter((price) => Number.isFinite(price));

      if (prices.length > 0) {
        return `From R ${Math.min(...prices).toFixed(2)}`;
      }
    }

    return `R ${Number(item.price || 0).toFixed(2)}`;
  };

  const optionQuestionHasError =
    optionGroupTouched && !optionGroupForm.question.trim();

  return (
    <div className="min-h-screen bg-[#f1f5f9] px-4 py-8 text-[#181818]">
      <div className="mx-auto max-w-3xl">
        {message && (
          <div className="fixed right-5 top-5 z-[60] rounded-2xl bg-black px-5 py-3 text-sm font-semibold text-white shadow-xl">
            {message}
          </div>
        )}

        <div className="mb-7 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">
            Menu Management
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Upload your menu via CSV or add items manually. All prices must
            include VAT.
          </p>
        </div>

        <div className="mb-6 rounded-2xl bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setCsvOpen((prev) => !prev)}
            className="flex w-full items-center justify-between border-b border-gray-100 p-5 text-left"
          >
            <div>
              <h2 className="font-bold">CSV Menu Upload</h2>
              <p className="mt-1 text-xs text-gray-400">
                Upload menu items in bulk using a CSV file.
              </p>
            </div>

            {csvOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {csvOpen && (
            <div className="p-5">
              <label
                onDragOver={handleCsvDragOver}
                onDragEnter={handleCsvDragOver}
                onDragLeave={handleCsvDragLeave}
                onDrop={handleCsvDrop}
                className={`block cursor-pointer rounded-2xl border border-dashed bg-white/70 p-8 text-center hover:bg-gray-50 ${
                  csvDragActive
                    ? "border-[#c6922e] bg-[#c6922e]/5"
                    : "border-gray-300"
                }`}
              >
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  disabled={uploadingCsv}
                  className="hidden"
                />

                <UploadCloud className="mx-auto mb-3 h-8 w-8 text-[#c6922e]" />

                <p className="font-semibold">
                  {uploadingCsv ? "Uploading CSV..." : "Click to upload CSV"}
                </p>

                <p className="mt-1 text-sm text-gray-400">or drag and drop</p>

                <p className="mt-1 text-xs text-gray-400">
                  Supported format: .csv max 5MB
                </p>

                <p className="mt-2 text-xs font-semibold text-[#c6922e]">
                  Upload Option Groups CSV first if your menu uses questions/options.
                </p>
              </label>

              {csvReport && (
                <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-red-700">
                        Validation report
                      </h3>
                      <p className="mt-1 text-xs text-red-600">
                        No menu changes were applied. Fix the issues below, then
                        re-upload the corrected file using the box above.
                      </p>
                    </div>

                    {csvReport.importId && (
                      <button
                        type="button"
                        onClick={handleDownloadCorrectedTemplate}
                        disabled={downloadingCorrectedTemplate}
                        className="rounded-lg bg-[#c6922e] px-3 py-2 text-xs font-semibold text-white hover:bg-[#b07f24] disabled:opacity-60"
                      >
                        {downloadingCorrectedTemplate
                          ? "Preparing..."
                          : "Download Corrected Template"}
                      </button>
                    )}
                  </div>

                  {csvReport.errors.length > 0 ? (
                    <ul className="mt-4 space-y-2">
                      {csvReport.errors.map((e, idx) => (
                        <li
                          key={`${e.rowNumber}-${e.code}-${idx}`}
                          className="rounded-lg bg-white px-3 py-2 text-xs text-gray-700 shadow-sm"
                        >
                          <span className="mr-2 font-semibold text-red-600">
                            {e.rowNumber && e.rowNumber > 0
                              ? `Row ${e.rowNumber}`
                              : "File/Header"}
                          </span>
                          <span>{e.description}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-xs text-gray-600">
                      The upload was rejected. Please review your file and try
                      again.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mb-6 rounded-2xl bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setCatalogOpen((prev) => !prev)}
            className="flex w-full items-center justify-between border-b border-gray-100 p-5 text-left"
          >
            <div>
              <h2 className="font-bold">Menu Catalog</h2>
              <p className="mt-1 text-xs text-gray-400">
                Upload the franchise menu catalog as an image. The latest
                uploaded image becomes the active catalog for this franchise.
              </p>
            </div>

            {catalogOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {catalogOpen && (
            <div className="p-5">
              <label
                onDragOver={handleCatalogDragOver}
                onDragEnter={handleCatalogDragOver}
                onDragLeave={handleCatalogDragLeave}
                onDrop={handleCatalogDrop}
                className={`block cursor-pointer rounded-2xl border border-dashed p-10 text-center hover:bg-gray-50 ${
                  catalogDragActive
                    ? "border-[#c6922e] bg-[#c6922e]/5"
                    : "border-gray-300"
                }`}
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  onChange={handleMenuCatalogUpload}
                  disabled={uploadingCatalog}
                  className="hidden"
                />

                <FileText className="mx-auto mb-3 h-8 w-8 text-[#c6922e]" />

                <p className="font-semibold">
                  {uploadingCatalog
                    ? "Uploading catalog..."
                    : pendingCatalogFile
                    ? "Click to choose a different image"
                    : "Click to upload catalog image"}
                </p>

                <p className="mt-1 text-sm text-gray-400">
                  JPG or PNG, or drag and drop
                </p>

                <p className="mt-1 text-xs text-gray-400">Max 10MB</p>

                {activeCatalog?.fileUrl && (
                  <a
                    href={getCatalogUrl(activeCatalog.fileUrl, {
                      franchiseId: selectedFranchiseId,
                      catalogId: activeCatalog.id,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#c6922e] hover:text-[#a9781f]"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <FileText size={15} />
                    View current catalog
                  </a>
                )}
              </label>

              {pendingCatalogFile && pendingCatalogPreviewUrl && (
                <div className="mt-4 rounded-2xl border border-gray-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#1f1f1f]">
                      Preview
                    </h3>

                    <span className="truncate pl-3 text-xs text-gray-400">
                      {pendingCatalogFile.name} (
                      {formatFileSize(pendingCatalogFile.size)})
                    </span>
                  </div>

                  <div className="flex justify-center rounded-xl bg-gray-50 p-3">
                    <img
                      src={pendingCatalogPreviewUrl}
                      alt={`Preview of ${pendingCatalogFile.name}`}
                      className="max-h-80 max-w-full rounded-lg object-contain"
                    />
                  </div>

                  <p className="mt-3 text-xs text-gray-400">
                    This is a local preview. The image has not been uploaded
                    yet. Confirm to save it as the catalog.
                  </p>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={clearPendingCatalog}
                      disabled={uploadingCatalog}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <X size={15} />
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={confirmCatalogUpload}
                      disabled={uploadingCatalog}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c6922e] px-4 py-2 text-sm font-bold text-white hover:bg-[#a9781f] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <UploadCloud size={15} />
                      {uploadingCatalog ? "Uploading..." : "Upload catalog"}
                    </button>
                  </div>
                </div>
              )}

              {activeCatalog?.fileName && (
                <div className="mt-3 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
                  Current catalog:{" "}
                  <span className="font-semibold">
                    {activeCatalog.fileName}
                  </span>
                </div>
              )}

              <div className="mt-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#1f1f1f]">
                    Uploaded Catalogs
                  </h3>

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-500">
                    {catalogs.length} catalogs
                  </span>
                </div>

                {catalogs.length === 0 ? (
                  <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                    No uploaded catalogs yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {catalogs.map((catalog) => (
                      <div
                        key={catalog.id}
                        className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-bold text-[#1f1f1f]">
                              {catalog.fileName || `Catalog #${catalog.id}`}
                            </p>

                            {catalog.active && (
                              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-600">
                                Active
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-gray-400">
                            {formatFileSize(catalog.fileSize)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {catalog.fileUrl && (
                            <a
                              href={getCatalogUrl(catalog.fileUrl, {
                                franchiseId: selectedFranchiseId,
                                catalogId: catalog.id,
                              })}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100"
                            >
                              <Eye size={14} />
                              View
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditCatalogModal(catalog)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100"
                          >
                            <Edit2 size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCatalog(catalog)}
                            disabled={deletingCatalogId === catalog.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-100 bg-white px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <Trash2 size={14} />
                            {deletingCatalogId === catalog.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div
          ref={addItemSectionRef}
          className="mb-8 rounded-2xl bg-white shadow-sm"
        >
          <button
            type="button"
            onClick={() => setAddItemOpen((prev) => !prev)}
            className="flex w-full items-center justify-between p-5 text-left"
          >
            <span className="font-bold">
              {editingId ? "Edit Menu Item" : "Add Menu Item"}
            </span>
            {addItemOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {addItemOpen && (
            <div className="border-t border-gray-100 p-5">
              <div className="space-y-5">
                <div className="">
                  <label className="mb-2 block text-sm font-bold">
                    Franchise *
                  </label>

                  <select
                    value={selectedFranchiseId}
                    onChange={(event) =>
                      handleSelectFranchise(event.target.value)
                    }
                    disabled={isManager}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#c6922e]"
                  >
                    <option value="">Select franchise</option>
                    {franchises.map((franchise) => (
                      <option key={franchise.id} value={franchise.id}>
                        {franchise.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Item Name <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    value={form.itemName}
                    onChange={(event) =>
                      handleMenuFormChange("itemName", event.target.value)
                    }
                    placeholder="e.g., Margherita Pizza"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#c6922e]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Description
                  </label>

                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      handleMenuFormChange("description", event.target.value)
                    }
                    placeholder="Brief description of the item"
                    rows={3}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#c6922e]"
                  />
                </div>

                <div className="">
                  <label className="mb-2 block text-sm font-bold">
                    Category <span className="text-red-500">*</span>
                  </label>

                  {!showCategoryInput ? (
                    <select
                      value={form.categoryId}
                      onChange={(event) => {
                        if (event.target.value === "__new__") {
                          setShowCategoryInput(true);
                          handleMenuFormChange("categoryId", "");
                        } else {
                          handleMenuFormChange(
                            "categoryId",
                            event.target.value
                          );
                        }
                      }}
                      disabled={!selectedFranchiseId}
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#c6922e]"
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {getCategoryName(category)}
                        </option>
                      ))}
                      <option value="__new__">+ New Category</option>
                    </select>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(event) =>
                          setNewCategoryName(event.target.value)
                        }
                        placeholder="e.g., Burgers"
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#c6922e]"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setShowCategoryInput(false);
                          setNewCategoryName("");
                        }}
                        className="rounded-xl border border-gray-300 px-4 text-sm font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap gap-2">
                    {categories.slice(0, 5).map((category) => (
                      <button
                        type="button"
                        key={category.id}
                        onClick={() => {
                          setShowCategoryInput(false);
                          setNewCategoryName("");
                          handleMenuFormChange(
                            "categoryId",
                            String(category.id)
                          );
                        }}
                        className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-200"
                      >
                        {getCategoryName(category)}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setShowCategoryInput(true);
                        handleMenuFormChange("categoryId", "");
                      }}
                      className="rounded-full px-3 py-1 text-xs font-semibold text-[#c6922e]"
                    >
                      + New Category
                    </button>
                  </div>

                  <div className="mt-4 rounded-2xl border border-gray-100 bg-gray-50">
                    <button
                      type="button"
                      onClick={() =>
                        setManageCategoriesOpen((prev) => !prev)
                      }
                      className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left"
                    >
                      <div>
                        <h3 className="text-sm font-extrabold text-[#1f1f1f]">
                          Manage Categories
                        </h3>

                        <p className="mt-1 text-xs text-gray-400">
                          Click to view, select, edit, or delete categories.
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-gray-500">
                          {categories.length} categories
                        </span>

                        {manageCategoriesOpen ? (
                          <ChevronUp size={17} />
                        ) : (
                          <ChevronDown size={17} />
                        )}
                      </div>
                    </button>

                    {manageCategoriesOpen && (
                      <div className="border-t border-gray-100 p-4">
                        {categories.length === 0 ? (
                          <p className="text-sm text-gray-400">
                            No categories yet.
                          </p>
                        ) : (
                          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                            {categories.map((category) => {
                              const isEditing =
                                editingCategoryId === category.id;
                              const selected =
                                String(form.categoryId) ===
                                String(category.id);

                              return (
                                <div
                                  key={category.id}
                                  className={`rounded-xl border p-3 ${
                                    selected
                                      ? "border-[#c6922e] bg-[#c6922e]/10"
                                      : "border-gray-200 bg-white"
                                  }`}
                                >
                                  {isEditing ? (
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                      <input
                                        type="text"
                                        value={editingCategoryName}
                                        onChange={(event) =>
                                          setEditingCategoryName(
                                            event.target.value
                                          )
                                        }
                                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#c6922e]"
                                        autoFocus
                                      />

                                      <div className="flex gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleUpdateCategory(category)
                                          }
                                          disabled={savingCategoryEdit}
                                          className="rounded-lg bg-[#171717] px-3 py-2 text-xs font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                          {savingCategoryEdit
                                            ? "Saving..."
                                            : "Save"}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={cancelEditCategory}
                                          disabled={savingCategoryEdit}
                                          className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="flex items-center justify-between gap-3">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setShowCategoryInput(false);
                                          setNewCategoryName("");
                                          handleMenuFormChange(
                                            "categoryId",
                                            String(category.id)
                                          );
                                        }}
                                        className={`min-w-0 flex-1 rounded-lg px-2 py-2 text-left text-sm font-bold ${
                                          selected
                                            ? "text-[#a9781f]"
                                            : "text-[#1f1f1f] hover:bg-gray-50"
                                        }`}
                                      >
                                        {getCategoryName(category)}
                                      </button>

                                      <div className="flex shrink-0 items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            startEditCategory(category)
                                          }
                                          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                                          title="Edit category"
                                        >
                                          <Edit2 size={15} />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleDeleteCategory(category)
                                          }
                                          disabled={
                                            deletingCategoryId === category.id
                                          }
                                          className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                                          title="Delete category"
                                        >
                                          {deletingCategoryId ===
                                          category.id ? (
                                            <span className="text-xs font-bold">
                                              ...
                                            </span>
                                          ) : (
                                            <Trash2 size={15} />
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Size Variant Type <span className="text-red-500">*</span>
                  </label>

                  <div className="flex flex-wrap gap-6">
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                      <input
                        type="radio"
                        checked={form.sizeVariantType === "SINGLE_SIZE"}
                        onChange={() => handleSizeVariantChange("SINGLE_SIZE")}
                        className="h-4 w-4 accent-[#c6922e]"
                      />
                      Single Size
                    </label>

                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                      <input
                        type="radio"
                        checked={form.sizeVariantType === "MULTIPLE_SIZES"}
                        onChange={() =>
                          handleSizeVariantChange("MULTIPLE_SIZES")
                        }
                        className="h-4 w-4 accent-[#c6922e]"
                      />
                      Multiple Sizes
                    </label>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Sizes & Prices <span className="text-red-500">*</span>
                    <span className="ml-2 text-xs font-normal text-gray-400">
                      All prices include 15% VAT
                    </span>
                  </label>

                  {normalizeArray(form.sizes).map((size, index) => (
                    <div key={index} className="mb-2 flex gap-2">
                      <input
                        type="text"
                        value={size.sizeName}
                        onChange={(event) =>
                          handleSizeChange(
                            index,
                            "sizeName",
                            event.target.value
                          )
                        }
                        placeholder={
                          form.sizeVariantType === "SINGLE_SIZE"
                            ? "e.g., Regular"
                            : "e.g., 23cm"
                        }
                        disabled={form.sizeVariantType === "SINGLE_SIZE"}
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#c6922e] disabled:bg-gray-50"
                      />

                      <div className="flex w-40 overflow-hidden rounded-xl border border-gray-300 bg-white">
                        <span className="flex items-center bg-gray-50 px-3 text-sm font-bold text-gray-500">
                          R
                        </span>

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={size.price}
                          onChange={(event) =>
                            handleSizeChange(index, "price", event.target.value)
                          }
                          placeholder="0.00"
                          className="w-full px-3 py-3 text-sm outline-none"
                        />
                      </div>

                      {form.sizeVariantType === "MULTIPLE_SIZES" && (
                        <button
                          type="button"
                          onClick={() => removeSizeRow(index)}
                          className="rounded-xl border border-gray-300 px-3 text-sm font-bold text-red-500 hover:bg-red-50"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}

                  {form.sizeVariantType === "MULTIPLE_SIZES" && (
                    <button
                      type="button"
                      onClick={addSizeRow}
                      className="mt-2 rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50"
                    >
                      + Add Size
                    </button>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Option Groups (Questions)
                  </label>

                  <p className="mb-3 text-xs text-gray-400">
                    Select which questions apply to this item.
                  </p>

                  <div className="space-y-2">
                    {optionGroups.length === 0 ? (
                      <div className="rounded-xl border border-gray-200 p-4 text-sm text-gray-500">
                        No option groups found. Create one below first.
                      </div>
                    ) : (
                      optionGroups.map((group) => {
                        const checked = normalizeArray(form.optionGroupIds)
                          .map((id) => Number(id))
                          .includes(Number(group.id));

                        return (
                          <label
                            key={group.id}
                            className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-3 hover:bg-gray-50"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleOptionGroupOnMenu(group.id)}
                              className="h-4 w-4 accent-[#c6922e]"
                            />

                            <span className="flex-1 text-sm font-bold">
                              {getOptionGroupQuestion(group)}
                            </span>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                group.required
                                  ? "bg-orange-50 text-[#c6922e]"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {group.required ? "Required" : "Optional"}
                            </span>

                            <span className="text-xs text-gray-400">
                              {normalizeArray(group.options).length} options
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-4">
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => resetMenuForm(selectedFranchiseId)}
                      className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveMenuItem}
                      disabled={savingMenu || loading}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Save size={16} />
                      {savingMenu
                        ? "Saving..."
                        : editingId
                        ? "Update Item"
                        : "Add Item"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <section className="mb-8 rounded-2xl bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setOptionGroupsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between border-b border-gray-100 p-5 text-left"
          >
            <div>
              <h2 className="text-lg font-extrabold text-[#1f1f1f]">
                Option Groups (Questions)
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                Create questions that customers answer when ordering. Link them
                to items below.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-[#e5e5e2] px-4 py-1 text-xs font-bold text-gray-600">
                {optionGroups.length} groups
              </span>

              {optionGroupsOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </div>
          </button>

          {optionGroupsOpen && (
            <div className="p-5">
              <div
                className={`mb-5 rounded-2xl border border-dashed p-5 ${
                  optionGroupsCsvDragActive
                    ? "border-[#c6922e] bg-[#c6922e]/5"
                    : "border-gray-300 bg-gray-50"
                }`}
                onDragOver={handleOptionGroupsCsvDragOver}
                onDragEnter={handleOptionGroupsCsvDragOver}
                onDragLeave={handleOptionGroupsCsvDragLeave}
                onDrop={handleOptionGroupsCsvDrop}
              >
                <label className="block cursor-pointer text-center">
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleOptionGroupsCsvUpload}
                    disabled={uploadingOptionGroupsCsv || !selectedFranchiseId}
                    className="hidden"
                  />

                  <UploadCloud className="mx-auto mb-3 h-8 w-8 text-[#c6922e]" />

                  <p className="font-semibold">
                    {uploadingOptionGroupsCsv
                      ? "Uploading Option Groups CSV..."
                      : "Click to upload Option Groups CSV"}
                  </p>

                  <p className="mt-1 text-sm text-gray-400">or drag and drop</p>

                  <p className="mt-1 text-xs text-gray-400">
                    Upload questions with Required, Allow Multiple, Option Name,
                    Additional Price, and Display Order.
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    Format: Question, Required, Allow Multiple, Min Selections,
                    Max Selections, Option Name, Additional Price, Display Order
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    Supported format: .csv max 5MB
                  </p>
                </label>
              </div>

              {optionGroupsCsvReport && (
                <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-red-700">
                        Validation report
                      </h3>
                      <p className="mt-1 text-xs text-red-600">
                        No option group changes were applied. Fix the issues
                        below, then re-upload the corrected file using the box
                        above.
                      </p>
                    </div>

                    {optionGroupsCsvReport.importId && (
                      <button
                        type="button"
                        onClick={handleDownloadOptionGroupsCorrectedTemplate}
                        disabled={downloadingOptionGroupsCorrectedTemplate}
                        className="rounded-lg bg-[#c6922e] px-3 py-2 text-xs font-semibold text-white hover:bg-[#b07f24] disabled:opacity-60"
                      >
                        {downloadingOptionGroupsCorrectedTemplate
                          ? "Preparing..."
                          : "Download Corrected Template"}
                      </button>
                    )}
                  </div>

                  {optionGroupsCsvReport.errors.length > 0 ? (
                    <ul className="mt-4 space-y-2">
                      {optionGroupsCsvReport.errors.map((e, idx) => (
                        <li
                          key={`${e.rowNumber}-${e.code}-${idx}`}
                          className="rounded-lg bg-white px-3 py-2 text-xs text-gray-700 shadow-sm"
                        >
                          <span className="mr-2 font-semibold text-red-600">
                            {e.rowNumber && e.rowNumber > 0
                              ? `Row ${e.rowNumber}`
                              : "File/Header"}
                          </span>
                          <span>{e.description}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-xs text-gray-600">
                      The upload was rejected. Please review your file and try
                      again.
                    </p>
                  )}
                </div>
              )}

              {!showOptionGroupForm && (
                <button
                  type="button"
                  onClick={() => {
                    setOptionGroupTouched(false);
                    setShowOptionGroupForm(true);
                  }}
                  disabled={!selectedFranchiseId}
                  className="mb-5 inline-flex items-center gap-3 rounded-xl bg-[#171717] px-5 py-3 text-sm font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Plus size={17} />
                  Create Option Group
                </button>
              )}

              {showOptionGroupForm && (
                <div className="mb-5 rounded-2xl bg-white p-6 shadow-sm">
                  <h3 className="mb-5 text-base font-extrabold text-[#1f1f1f]">
                    Create New Option Group
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-bold text-[#1f1f1f]">
                        Question / Group Name{" "}
                        <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="text"
                        value={optionGroupForm.question}
                        onChange={(event) =>
                          handleOptionGroupFormChange(
                            "question",
                            event.target.value
                          )
                        }
                        placeholder="e.g., Which patty would you like?"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${
                          optionQuestionHasError
                            ? "border-red-500 focus:border-red-500"
                            : "border-gray-300 focus:border-[#c6922e]"
                        }`}
                      />

                      {optionQuestionHasError && (
                        <p className="mt-2 text-sm text-red-500">
                          Question name is required.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-5">
                      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#1f1f1f]">
                        <input
                          type="checkbox"
                          checked={optionGroupForm.required}
                          onChange={(event) =>
                            handleOptionGroupFormChange(
                              "required",
                              event.target.checked
                            )
                          }
                          className="h-4 w-4 accent-[#c6922e]"
                        />
                        Required (mandatory)
                      </label>

                      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#1f1f1f]">
                        <input
                          type="checkbox"
                          checked={optionGroupForm.allowMultiple}
                          onChange={(event) =>
                            handleAllowMultipleChange(event.target.checked)
                          }
                          className="h-4 w-4 accent-[#c6922e]"
                        />
                        Allow multiple selections
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-5">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-500">
                          Min selections
                        </label>

                        <input
                          type="number"
                          min="0"
                          value={optionGroupForm.minSelections}
                          onChange={(event) =>
                            handleOptionGroupFormChange(
                              "minSelections",
                              event.target.value
                            )
                          }
                          className="h-11 w-20 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-[#c6922e]"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-500">
                          Max selections
                        </label>

                        <input
                          type="number"
                          min="1"
                          value={optionGroupForm.maxSelections}
                          onChange={(event) =>
                            handleOptionGroupFormChange(
                              "maxSelections",
                              event.target.value
                            )
                          }
                          className="h-11 w-20 rounded-xl border border-gray-300 px-3 text-sm outline-none focus:border-[#c6922e]"
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleCreateOptionGroup}
                        disabled={savingOptionGroup}
                        className="rounded-xl bg-[#171717] px-5 py-3 text-sm font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingOptionGroup ? "Saving..." : "Create Group"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowOptionGroupForm(false);
                          setOptionGroupForm(emptyOptionGroupForm);
                          setOptionGroupTouched(false);
                        }}
                        className="rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {optionGroups.length === 0 ? (
                  <div className="rounded-2xl bg-gray-50 p-5 text-sm text-gray-500">
                    No option groups yet.
                  </div>
                ) : (
                  optionGroups.map((group) => {
                    const open = openOptionGroupIds[group.id] !== false;
                    const options = normalizeArray(group.options);
                    const itemCount = options.length;

                    return (
                      <div
                        key={group.id}
                        className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
                      >
                        <div className="flex items-center justify-between px-5 py-5">
                          <div className="flex min-w-0 flex-1 items-center gap-5">
                            <h3 className="truncate text-base font-extrabold text-[#1f1f1f]">
                              {getOptionGroupQuestion(group)}
                            </h3>

                            <span
                              className={`shrink-0 text-sm font-semibold ${
                                group.required
                                  ? "text-[#c6922e]"
                                  : "text-gray-500"
                              }`}
                            >
                              {group.required ? "Required" : "Optional"}
                            </span>

                            <span className="shrink-0 rounded-full bg-[#e5e5e2] px-4 py-1 text-xs font-bold text-gray-600">
                              {itemCount} items
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-5">
                            <button
                              type="button"
                              onClick={() =>
                                showToast("Edit option group coming next.")
                              }
                              className="text-gray-500 hover:text-[#171717]"
                              title="Edit option group"
                            >
                              <Edit2 size={17} strokeWidth={2} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteOptionGroup(group)}
                              className="text-gray-500 hover:text-red-500"
                              title="Delete option group"
                            >
                              <Trash2 size={17} strokeWidth={2} />
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleOptionGroupOpen(group.id)}
                              className="text-gray-600 hover:text-[#171717]"
                              title={open ? "Collapse" : "Expand"}
                            >
                              {open ? (
                                <ChevronUp size={19} strokeWidth={2.2} />
                              ) : (
                                <ChevronDown size={19} strokeWidth={2.2} />
                              )}
                            </button>
                          </div>
                        </div>

                        {open && (
                          <div className="border-t border-gray-100 px-5 py-4">
                            <div className="mb-6 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                              <span>
                                {group.allowMultiple
                                  ? "Multi-select"
                                  : "Single-select"}
                              </span>

                              <span className="text-gray-300">|</span>

                              <span>Min: {group.minSelections ?? 0}</span>

                              <span className="text-gray-300">|</span>

                              <span>Max: {group.maxSelections ?? 1}</span>
                            </div>

                            <div className="space-y-5">
                              {options.length === 0 ? (
                                <p className="text-sm text-gray-400">
                                  No options added yet.
                                </p>
                              ) : (
                                options.map((option) => (
                                  <div
                                    key={option.id || option.name}
                                    className="flex items-center justify-between gap-4"
                                  >
                                    <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                                      <span className="truncate font-medium text-[#1f1f1f]">
                                        {getOptionName(option)}
                                      </span>

                                      <span className="shrink-0 text-gray-500">
                                        {formatOptionPrice(
                                          option.additionalPrice
                                        )}
                                      </span>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-4">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          showToast("Edit option coming next.")
                                        }
                                        className="text-gray-500 hover:text-[#171717]"
                                        title="Edit option"
                                      >
                                        <Edit2 size={16} strokeWidth={2} />
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          showToast(
                                            "Delete option coming next."
                                          )
                                        }
                                        className="text-gray-500 hover:text-red-500"
                                        title="Delete option"
                                      >
                                        <Trash2 size={16} strokeWidth={2} />
                                      </button>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>

                            {addingOptionGroupId === group.id ? (
                              <div className="mt-7 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={newOptionForm.name}
                                  onChange={(event) =>
                                    handleNewOptionChange(
                                      "name",
                                      event.target.value
                                    )
                                  }
                                  placeholder="Option name"
                                  className="h-10 flex-1 rounded-lg border border-[#c6922e] px-3 text-sm outline-none focus:border-[#a9781f]"
                                  autoFocus
                                />

                                <div className="flex h-10 w-32 overflow-hidden rounded-lg border border-gray-300 bg-white">
                                  <span className="flex items-center bg-gray-50 px-3 text-sm font-bold text-gray-400">
                                    R
                                  </span>

                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={newOptionForm.additionalPrice}
                                    onChange={(event) =>
                                      handleNewOptionChange(
                                        "additionalPrice",
                                        event.target.value
                                      )
                                    }
                                    placeholder="0.00"
                                    className="w-full px-2 text-sm outline-none"
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleSaveNewOption(group)}
                                  disabled={savingOption}
                                  className="h-10 rounded-lg bg-gray-400 px-4 text-sm font-bold text-white hover:bg-[#171717] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {savingOption ? "Saving..." : "Add"}
                                </button>

                                <button
                                  type="button"
                                  onClick={cancelAddOption}
                                  className="h-10 rounded-lg px-3 text-sm font-semibold text-gray-500 hover:bg-gray-100"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => startAddOption(group.id)}
                                className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#c6922e] hover:text-[#a9781f]"
                              >
                                <Plus size={15} />
                                Add Option
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setCurrentMenuOpen((prev) => !prev)}
            className="flex w-full items-center justify-between border-b border-gray-100 p-5 text-left"
          >
            <div>
              <h2 className="text-lg font-extrabold">Current Menu</h2>
              <p className="mt-1 text-sm text-gray-400">
                View, edit, delete, and manage availability for existing menu
                items.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-gray-200 px-4 py-1 text-xs font-bold text-gray-600">
                {menus.length} items
              </span>

              {currentMenuOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </div>
          </button>

          {currentMenuOpen && (
            <div className="p-5">
              <div className="space-y-4">
                {groupedMenus.length === 0 ? (
                  <div className="rounded-2xl bg-gray-50 p-6 text-center text-sm text-gray-500">
                    No menu categories yet.
                  </div>
                ) : (
                  groupedMenus.map((category) => {
                    const open = openCategoryIds[category.id] !== false;

                    return (
                      <div
                        key={category.id}
                        className="overflow-hidden rounded-2xl bg-white shadow-sm"
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            setOpenCategoryIds((prev) => ({
                              ...prev,
                              [category.id]: !open,
                            }))
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();

                              setOpenCategoryIds((prev) => ({
                                ...prev,
                                [category.id]: !open,
                              }));
                            }
                          }}
                          className="flex w-full cursor-pointer items-center justify-between border-b border-gray-100 p-5 text-left"
                        >
                          <div className="flex items-center gap-3">
                            <h3 className="font-extrabold">
                              {category.name}
                            </h3>

                            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-500">
                              {category.items.length}
                            </span>

                            {category.description && (
                              <span className="text-sm text-gray-400">
                                {category.description}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-4">
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleAddItemFromCategory(category);
                              }}
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Enter" ||
                                  event.key === " "
                                ) {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  handleAddItemFromCategory(category);
                                }
                              }}
                              className="cursor-pointer text-sm font-bold text-[#c6922e] hover:text-[#a9781f]"
                            >
                              + Add Item
                            </span>

                            {open ? (
                              <ChevronUp size={18} />
                            ) : (
                              <ChevronDown size={18} />
                            )}
                          </div>
                        </div>

                        {open && (
                          <div className="divide-y divide-gray-100">
                            {category.items.length === 0 ? (
                              <div className="p-5 text-sm text-gray-400">
                                No items in this category.
                              </div>
                            ) : (
                              category.items.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex items-start gap-4 px-5 py-4"
                                >
                                  <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h4 className="font-bold">
                                        {getMenuName(item)}
                                      </h4>

                                      <span
                                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                                          item.available
                                            ? "bg-green-50 text-green-600"
                                            : "bg-red-50 text-red-600"
                                        }`}
                                      >
                                        {item.available
                                          ? "Available"
                                          : "Unavailable"}
                                      </span>
                                    </div>

                                    <p className="mt-1 line-clamp-1 text-sm text-gray-400">
                                      {item.description || "No description"}
                                    </p>

                                    {item.sizeVariantType ===
                                      "MULTIPLE_SIZES" &&
                                      normalizeArray(item.sizes).length > 0 && (
                                        <div className="mt-1 text-xs text-gray-500">
                                          Sizes:{" "}
                                          {normalizeArray(item.sizes).map(
                                            (size, index) => (
                                              <span
                                                key={`${item.id}-size-${index}`}
                                              >
                                                {size.sizeName} R
                                                {Number(
                                                  size.price || 0
                                                ).toFixed(2)}
                                                {index <
                                                normalizeArray(item.sizes)
                                                  .length -
                                                  1
                                                  ? ", "
                                                  : ""}
                                              </span>
                                            )
                                          )}
                                        </div>
                                      )}

                                    {renderQuestionPreview(item)}
                                  </div>

                                  <div className="whitespace-nowrap pt-1 text-sm font-extrabold">
                                    {renderPriceDisplay(item)}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => toggleMenuAvailable(item)}
                                    className={`mt-1 h-6 w-11 rounded-full p-1 transition ${
                                      item.available
                                        ? "bg-green-600"
                                        : "bg-gray-300"
                                    }`}
                                  >
                                    <span
                                      className={`block h-4 w-4 rounded-full bg-white transition ${
                                        item.available ? "translate-x-5" : ""
                                      }`}
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleEditMenuItem(item)}
                                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                                  >
                                    <Edit2 size={16} />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMenuItem(item)}
                                    className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {editingCatalog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <div>
                <h3 className="font-extrabold text-[#1f1f1f]">
                  Edit Catalog
                </h3>
                <p className="mt-1 text-xs text-gray-400">
                  Replace the current image for this catalog.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditCatalogModal}
                disabled={updatingCatalog}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                Current catalog:{" "}
                <span className="font-semibold">
                  {editingCatalog.fileName || `Catalog #${editingCatalog.id}`}
                </span>
              </div>

              <label className="block cursor-pointer rounded-2xl border border-dashed border-gray-300 p-8 text-center hover:bg-gray-50">
                <input
                  ref={catalogEditInputRef}
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  onChange={handleCatalogReplacementFileChange}
                  className="hidden"
                />

                <FileText className="mx-auto mb-3 h-8 w-8 text-[#c6922e]" />

                <p className="font-semibold">Select replacement image</p>

                <p className="mt-1 text-sm text-gray-400">
                  JPG or PNG only, max 10MB
                </p>
              </label>

              {catalogReplacementFile && (
                <div className="mt-3 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
                  Selected file:{" "}
                  <span className="font-semibold">
                    {catalogReplacementFile.name}
                  </span>
                </div>
              )}

              <div className="mt-5 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeEditCatalogModal}
                  disabled={updatingCatalog}
                  className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleUpdateCatalog}
                  disabled={updatingCatalog || !catalogReplacementFile}
                  className="rounded-xl bg-[#171717] px-5 py-3 text-sm font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {updatingCatalog ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuPage;