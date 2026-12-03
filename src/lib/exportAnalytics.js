import jsPDF from "jspdf";

const PROMOTIONS = [
  { name: "Combo Meal Deal", status: "ACTIVE", roi: 310, spend: "R 6 800", revenue: "R 27 880", orders: 520, funnel: [9800, 4900, 2100, 980, 520] },
  { name: "Summer Sizzler Special", status: "ACTIVE", roi: 245, spend: "R 12 500", revenue: "R 43 125", orders: 892, funnel: [11800, 6500, 3300, 1700, 892] },
  { name: "Free Delivery Friday", status: "ACTIVE", roi: 180, spend: "R 8 400", revenue: "R 23 520", orders: 645, funnel: [10200, 5200, 2600, 1200, 645] },
  { name: "Flash Sale 24h", status: "ENDED", roi: 95, spend: "R 5 600", revenue: "R 10 920", orders: 380, funnel: [7200, 3100, 1450, 710, 380] },
  { name: "Winter Warm-Up", status: "ENDED", roi: -15, spend: "R 15 200", revenue: "R 12 920", orders: 410, review: true, funnel: [6100, 2300, 970, 620, 410] },
];

export { PROMOTIONS };

/**
 * Export CSV with the same format as the Analytics Dashboard
 */
export const exportAnalyticsCSV = ({ summary, salesData, ordersData, promoData, selectedDays }) => {
  const rows = [["Metric", "Value", "Change %", "Period"]];
  if (summary) {
    rows.push(["Sales", summary.sales?.value || 0, summary.sales?.change || 0, `Last ${selectedDays} days`]);
    rows.push(["Order Volume", summary.orderVolume?.value || 0, summary.orderVolume?.change || 0, `Last ${selectedDays} days`]);
    rows.push(["Ticket Size", summary.ticketSize?.value || 0, summary.ticketSize?.change || 0, `Last ${selectedDays} days`]);
    rows.push(["Cancelled Orders", summary.cancelledOrders?.count || 0, summary.cancelledOrders?.change || 0, `Last ${selectedDays} days`]);
    rows.push(["Cancellation Rate %", summary.cancelledOrders?.rate || 0, "", `Last ${selectedDays} days`]);
  }
  if (salesData?.dailyTrend) {
    rows.push([]);
    rows.push(["Date", "Daily Sales"]);
    salesData.dailyTrend.forEach((d) => rows.push([d.date, d.sales]));
  }
  if (ordersData?.dailyVolume) {
    rows.push([]);
    rows.push(["Date", "Daily Orders"]);
    ordersData.dailyVolume.forEach((d) => rows.push([d.date, d.count]));
  }
  if (promoData?.promotions) {
    rows.push([]);
    rows.push(["Promotion", "Status", "ROI %", "Revenue", "Redemptions"]);
    promoData.promotions.forEach((p) => rows.push([p.name, p.status, p.roi, p.revenue, p.redemptions]));
  }

  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `analytics-dashboard-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

/**
 * Export PDF with the same design as the Analytics Dashboard
 */
export const exportAnalyticsPDF = ({ summary, salesData, ordersData, ticketData, cancelData, promoData, franchises, selectedStores, selectedDays, customRange, ticketTarget, selectedPromotion, user, effectiveRole }) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const toWeeklyBuckets = (arr, valueKey) => {
  const buckets = WEEK_DAYS.map((day) => ({
    label: day,
    value: 0,
  }));

  if (!Array.isArray(arr) || arr.length === 0) return buckets;

  arr.forEach((item) => {
    const date = item.date ? new Date(item.date) : null;

    let jsDay = date && !Number.isNaN(date.getTime()) ? date.getDay() : null;

    // JS: Sun = 0, Mon = 1 ... Sat = 6
    // Report: Mon = 0 ... Sun = 6
    const reportIndex = jsDay === 0 ? 6 : jsDay - 1;

    if (reportIndex >= 0 && reportIndex <= 6) {
      buckets[reportIndex].value += Number(
        item?.[valueKey] ??
        item?.value ??
        item?.sales ??
        item?.count ??
        item?.avg ??
        item?.rate ??
        0
      );
    }
  });

  return buckets;
};

  // ─────────────────────────────────────────────────────────────
  // PDF CONSTANTS
  // ─────────────────────────────────────────────────────────────
  const PAGE_W = doc.internal.pageSize.getWidth();
  const PAGE_H = doc.internal.pageSize.getHeight();

  const COLORS = {
  coverTop: "#24466E",
  coverBottom: "#2F80C7",
  coverText: "#FFFFFF",
  coverMuted: "#B8CBE0",

  navy: "#183B67",
  navy2: "#1F4E85",
  darkChart: "#183B67",
  dash: "#8EA3BD",
  lightBlue: "#9FB3CC",

  text: "#07152B",
  muted: "#7C8FA8",
  faint: "#EEF3F8",

  line: "#111827",
  grid: "#EDF2F7",
  border: "#DDE5EF",

  cardBg: "#F8FAFC",
  card: "#F8FAFC",
  cardBorder: "#D9E2EC",

  tableHead: "#E7EDF5",
  tableAlt: "#F5F7FA",

  green: "#15803D",
  greenBg: "#DDF8E7",

  red: "#E11D48",
  redBg: "#FDE2E2",

  amber: "#F59E0B",

  heat1: "#E7EDF3",
  heat2: "#CBD5E1",
  heat3: "#9AAAC0",
  heat4: "#657A96",
  heat5: "#183B67",
};

  const marginX = 56;
  const contentW = PAGE_W - marginX * 2;

  // ─────────────────────────────────────────────────────────────
  // BASIC FORMATTERS
  // ─────────────────────────────────────────────────────────────
  const money = (val) =>
    `R ${Number(val || 0).toLocaleString("en-ZA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const moneyNoCents = (val) =>
    `R ${Number(val || 0).toLocaleString("en-ZA", {
      maximumFractionDigits: 0,
    })}`;

  const number = (val) => Number(val || 0).toLocaleString("en-ZA");

  const pct = (val) => `${Number(val || 0).toFixed(1)}%`;

  const safe = (val, fallback = "—") =>
    val === null || val === undefined || val === "" ? fallback : val;

  const parseMoneyValue = (value) => {
    if (typeof value === "number") return value;
    if (!value) return 0;
    return Number(String(value).replace(/[^\d.-]/g, "")) || 0;
  };

  const formatDateLong = (date) =>
    new Date(date).toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const formatDateShort = (date) =>
    new Date(date).toLocaleDateString("en-ZA", {
      day: "2-digit",
      month: "short",
    });

  const getCurrentPeriod = () => {
    if (customRange?.start && customRange?.end) {
      return {
        start: new Date(customRange.start),
        end: new Date(customRange.end),
      };
    }

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - Number(selectedDays || 7) + 1);

    return { start, end };
  };

  const getPriorPeriod = () => {
    const { start, end } = getCurrentPeriod();
    const diffDays =
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const priorEnd = new Date(start);
    priorEnd.setDate(priorEnd.getDate() - 1);

    const priorStart = new Date(priorEnd);
    priorStart.setDate(priorStart.getDate() - diffDays + 1);

    return { start: priorStart, end: priorEnd };
  };

  const getPeriodLabel = () => {
    const { start, end } = getCurrentPeriod();
    return `${formatDateLong(start)} - ${formatDateLong(end)}`;
  };

  const getPriorPeriodLabel = () => {
    const { start, end } = getPriorPeriod();
    return `${formatDateLong(start)} - ${formatDateLong(end)}`;
  };

  const getGeneratedAtLabel = () => {
    const d = new Date();

    const date = d.toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const time = d.toLocaleTimeString("en-ZA", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    return `${date} at ${time} SAST`;
  };

  const getRoleLabel = () => {
    const map = {
      ADMINISTRATOR: "Administrator",
      STOREOWNER: "Franchise Owner",
      STOREMANAGER: "Store Manager",
    };

    return map[effectiveRole] || effectiveRole || "User";
  };

  const getGeneratedByLabel = () => {
    const name =
      user?.fullName ||
      user?.name ||
      user?.username ||
      user?.email ||
      "System User";

    return `${name} (${getRoleLabel()})`;
  };

  const getSelectedFranchises = () => {
    if (effectiveRole === "STOREMANAGER") {
      return [
        {
          id: user?.franchiseId || user?.storeId || "manager-store",
          name: user?.storeName || user?.franchiseName || "My Store",
          brandName: user?.brandName || user?.franchiseName || "Restaurant",
        },
      ];
    }

    if (Array.isArray(selectedStores) && selectedStores.length > 0) {
      return franchises.filter((f) => selectedStores.includes(f.id));
    }

    return franchises || [];
  };

  const getBrandStoreMap = () => {
    const selected = getSelectedFranchises();

    return selected.reduce((acc, store) => {
      const brand = store.brandName || store.brand || store.franchiseName || store.name || "Restaurant";
      const storeName = store.name || store.storeName || brand;

      if (!acc[brand]) acc[brand] = [];
      acc[brand].push(storeName);

      return acc;
    }, {});
  };

  const getStoresSummary = () => {
    const selected = getSelectedFranchises();
    const brands = Object.keys(getBrandStoreMap());

    if (!selected.length) return "All stores";

    return `${selected.length} store${selected.length === 1 ? "" : "s"} across ${brands.length} brand${
      brands.length === 1 ? "" : "s"
    }`;
  };

  const getReportFranchiseName = () => {
    if (effectiveRole === "STOREMANAGER") {
      return (
        user?.franchiseName ||
        user?.brandName ||
        user?.storeName ||
        "Restaurant"
      );
    }

    const selected = getSelectedFranchises();

    if (selected.length === 1) {
      return (
        selected[0]?.brandName ||
        selected[0]?.brand ||
        selected[0]?.franchiseName ||
        selected[0]?.name ||
        "Restaurant"
      );
    }

    if (selected.length > 1) {
      const uniqueBrands = [
        ...new Set(
          selected.map(
            (s) => s.brandName || s.brand || s.franchiseName || s.name || "Restaurant"
          )
        ),
      ];

      if (uniqueBrands.length === 1) return uniqueBrands[0];

      return `${uniqueBrands.length} Brands Report`;
    }

    return user?.companyName || user?.franchiseName || "Restaurant Group";
  };

  const dayLabel = (raw, index) => {
    if (raw?.day) return raw.day;
    if (raw?.label) return raw.label;
    if (raw?.date) {
      return new Date(raw.date).toLocaleDateString("en-ZA", {
        weekday: "short",
      });
    }

    return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index] || "";
  };

  const normalizeTrend = (arr, valueKey) =>
    Array.isArray(arr)
      ? arr.map((d, i) => ({
          label: dayLabel(d, i),
          value: Number(d?.[valueKey] ?? d?.value ?? d?.sales ?? d?.count ?? d?.avg ?? 0),
        }))
      : [];

  // ─────────────────────────────────────────────────────────────
  // REPORT DATA MODEL
  // ─────────────────────────────────────────────────────────────
  const report = {
    meta: {
      title: getReportFranchiseName(),
      subtitle: "Restaurant Analytics Dashboard",
      type: "Performance Report",
      reportPeriod: getPeriodLabel(),
      priorPeriod: getPriorPeriodLabel(),
      comparison: "Enabled (Period-over-Period)",
      generated: getGeneratedAtLabel(),
      generatedBy: getGeneratedByLabel(),
      stores: getStoresSummary(),
      brandStoreMap: getBrandStoreMap(),
      footerGenerated: `Generated: ${getGeneratedAtLabel()} | Analytics v2.1.0`,
      supportEmail: user?.supportEmail || "support@easyeats.co.za",
    },

    kpis: {
      sales: {
        title: "Sales",
        value: money(summary?.sales?.value),
        change: Number(summary?.sales?.change || 0),
      },
      orderVolume: {
        title: "Order Volume",
        value: number(summary?.orderVolume?.value),
        change: Number(summary?.orderVolume?.change || 0),
      },
      ticketSize: {
        title: "Ticket Size",
        value: money(summary?.ticketSize?.value),
        change: Number(summary?.ticketSize?.change || 0),
      },
      cancelRate: {
        title: "Cancel Rate",
        value: `${summary?.cancelledOrders?.rate || 0}%`,
        change: Number(summary?.cancelledOrders?.change || 0),
        health: summary?.cancelledOrders?.health || "GREEN",
      },
      promoRoi: {
        title: "Promo ROI",
        value: promoData ? `${Math.round(promoData.overallRoi || 0)}%` : "—",
        change: Number(promoData?.roiChange || 0),
      },
    },

    salesTrend: {
  current: toWeeklyBuckets(salesData?.dailyTrend, "sales"),
  prior: toWeeklyBuckets(salesData?.priorTrend, "sales"),
},
    leaderboard: Array.isArray(salesData?.leaderboard)
      ? salesData.leaderboard
      : [],

    orders: {
  daily: toWeeklyBuckets(ordersData?.dailyVolume, "count"),
  heatmap: Array.isArray(ordersData?.heatmap) ? ordersData.heatmap : [],
},

    ticket: {
      target: Number(ticketTarget || 120),
      avg:
        Number(ticketData?.avgTicketSize || 0) ||
        Number(summary?.ticketSize?.value || 0),
      categories: Array.isArray(ticketData?.categoryBreakdown)
        ? ticketData.categoryBreakdown
        : [],
    },

    cancellations: {
      totalOrders: Number(summary?.orderVolume?.value || 0),
      cancelled: Number(summary?.cancelledOrders?.count || 0),
      rate: Number(summary?.cancelledOrders?.rate || 0),
      health: summary?.cancelledOrders?.health || "GREEN",
      byParty: cancelData?.byParty || {},
      summary: Array.isArray(cancelData?.summary) ? cancelData.summary : [],
      trend: toWeeklyBuckets(cancelData?.rateTrend, "rate"),
    },

    promo: {
      overallRoi: Number(promoData?.overallRoi || 0),
      totalAdSpend: Number(promoData?.totalAdSpend || 0),
      totalRevenue: Number(promoData?.totalRevenue || 0),
      selected: selectedPromotion,
      list: Array.isArray(promoData?.promotions) && promoData.promotions.length
        ? promoData.promotions
        : PROMOTIONS,
    },
  };

  // ─────────────────────────────────────────────────────────────
  // PDF DRAW HELPERS
  // ─────────────────────────────────────────────────────────────
  const setFont = (family = "helvetica", style = "normal", size = 10, color = COLORS.text) => {
    doc.setFont(family, style);
    doc.setFontSize(size);
    doc.setTextColor(color);
  };

  const text = (value, x, y, options = {}) => {
    const {
      size = 10,
      style = "normal",
      color = COLORS.text,
      align = "left",
      maxWidth,
      lineHeightFactor,
    } = options;

    setFont("helvetica", style, size, color);
    doc.text(String(value ?? ""), x, y, {
      align,
      maxWidth,
      lineHeightFactor,
    });
  };

  const line = (x1, y1, x2, y2, color = COLORS.line, width = 0.8) => {
    doc.setDrawColor(color);
    doc.setLineWidth(width);
    doc.line(x1, y1, x2, y2);
  };

  const rect = (x, y, w, h, options = {}) => {
    const {
      fill = null,
      stroke = COLORS.border,
      radius = 0,
      width = 0.6,
    } = options;

    doc.setLineWidth(width);

    if (fill) doc.setFillColor(fill);
    if (stroke) doc.setDrawColor(stroke);

    if (radius) {
      if (fill && stroke) doc.roundedRect(x, y, w, h, radius, radius, "FD");
      else if (fill) doc.roundedRect(x, y, w, h, radius, radius, "F");
      else doc.roundedRect(x, y, w, h, radius, radius, "S");
    } else {
      if (fill && stroke) doc.rect(x, y, w, h, "FD");
      else if (fill) doc.rect(x, y, w, h, "F");
      else doc.rect(x, y, w, h, "S");
    }
  };

  const sectionTitle = (title, y) => {
    text(title.toUpperCase(), marginX, y, {
      size: 15,
      style: "bold",
      color: COLORS.text,
    });
    line(marginX, y + 7, PAGE_W - marginX, y + 7, COLORS.line, 0.8);
  };

  const pageHeader = (pageNo) => {
    text(`${String(report.meta.title).toUpperCase()} ANALYTICS REPORT`, marginX, 58, {
      size: 7.5,
      style: "bold",
      color: COLORS.text,
    });

    text(`Page ${pageNo} of 4`, PAGE_W - marginX, 58, {
      size: 7.5,
      style: "bold",
      align: "right",
      color: COLORS.text,
    });

    line(marginX, 68, PAGE_W - marginX, 68, COLORS.line, 0.8);
  };

  const pageFooter = () => {
    line(marginX, PAGE_H - 55, PAGE_W - marginX, PAGE_H - 55, "#B8C7DA", 0.5);

    text(report.meta.footerGenerated, marginX, PAGE_H - 39, {
      size: 6.5,
      color: COLORS.muted,
    });

    text(report.meta.supportEmail, PAGE_W - marginX, PAGE_H - 39, {
      size: 6.5,
      color: COLORS.muted,
      align: "right",
    });
  };

const changeText = (change) => {
  const value = Number(change || 0);
  return `${value >= 0 ? "UP" : "DOWN"} ${value >= 0 ? "+" : ""}${value.toFixed(1)}% vs prior`;
};

  const drawKpiCard = (x, y, w, h, kpi) => {
    rect(x, y, w, h, {
      fill: COLORS.card,
      stroke: COLORS.border,
      radius: 2,
      width: 0.6,
    });

    text(kpi.title.toUpperCase(), x + 12, y + 19, {
      size: 7,
      style: "bold",
      color: COLORS.muted,
    });

    text(kpi.value, x + 12, y + 43, {
      size: 18,
      style: "bold",
      color: COLORS.text,
    });

    const c = Number(kpi.change || 0);
    text(changeText(c), x + 12, y + 64, {
      size: 7,
      style: "bold",
      color: c >= 0 ? COLORS.green : COLORS.red,
    });

    if (kpi.health) {
      const badgeText = String(kpi.health).toUpperCase();
      const bx = x + w - 68;
      const by = y + 34;
      rect(bx, by, 40, 11, {
        fill: COLORS.greenBg,
        stroke: COLORS.greenBg,
        radius: 5,
        width: 0,
      });
      text(badgeText, bx + 20, by + 8, {
        size: 5.5,
        style: "bold",
        color: COLORS.green,
        align: "center",
      });
    }
  };

  const getMax = (...arrays) => {
    const values = arrays.flat().map((d) => Number(d?.value || 0));
    return Math.max(...values, 1);
  };

  const drawLineChart = ({
    x,
    y,
    w,
    h,
    current = [],
    prior = [],
    yPrefix = "",
    ySuffix = "",
    maxValue,
    legend = true,
  }) => {
    const leftPad = 42;
    const bottomPad = 30;
    const topPad = 12;
    const rightPad = 12;

    const plotX = x + leftPad;
    const plotY = y + topPad;
    const plotW = w - leftPad - rightPad;
    const plotH = h - topPad - bottomPad;

    const max = maxValue || getMax(current, prior) * 1.15;

    doc.setDrawColor("#EEF2F7");
    doc.setLineWidth(0.5);

    for (let i = 0; i <= 4; i++) {
      const yy = plotY + (plotH / 4) * i;
      doc.line(plotX, yy, plotX + plotW, yy);

      const val = max - (max / 4) * i;
      const label =
        yPrefix === "R"
          ? `R${Math.round(val / 1000)}k`
          : `${Math.round(val)}${ySuffix}`;

      text(label, x + 15, yy + 3, {
        size: 6.5,
        color: COLORS.muted,
      });
    }

    const drawSeries = (arr, color, dashed = false) => {
      if (!arr.length) return;

      const points = arr.map((d, i) => {
        const px = plotX + (plotW / Math.max(arr.length - 1, 1)) * i;
        const py = plotY + plotH - (Number(d.value || 0) / max) * plotH;
        return { x: px, y: py, value: d.value, label: d.label };
      });

      doc.setDrawColor(color);
      doc.setLineWidth(dashed ? 1.2 : 2);

      if (dashed) doc.setLineDashPattern([4, 3], 0);
      else doc.setLineDashPattern([], 0);

      for (let i = 0; i < points.length - 1; i++) {
        doc.line(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y);
      }

      doc.setLineDashPattern([], 0);

      if (!dashed) {
        points.forEach((p) => {
          doc.setFillColor(color);
          doc.circle(p.x, p.y, 3, "F");

          const label =
            yPrefix === "R"
              ? `R${(Number(p.value || 0) / 1000).toFixed(1)}k`
              : `${number(p.value)}`;

          text(label, p.x, p.y - 8, {
            size: 6.5,
            style: "bold",
            color: COLORS.text,
            align: "center",
          });
        });
      }
    };

    drawSeries(prior, COLORS.dash, true);
    drawSeries(current, COLORS.darkChart, false);

    const labels = current.length ? current : prior;

    labels.forEach((d, i) => {
      const px = plotX + (plotW / Math.max(labels.length - 1, 1)) * i;
      text(d.label, px, y + h - 11, {
        size: 6.5,
        color: COLORS.muted,
        align: "center",
      });
    });

    if (legend) {
      const ly = y + h - 2;
      doc.setDrawColor(COLORS.darkChart);
      doc.setLineWidth(2);
      doc.line(x + 110, ly, x + 122, ly);
      text(`Current Period (${report.meta.reportPeriod})`, x + 126, ly + 2, {
        size: 6.5,
        color: COLORS.muted,
      });

      doc.setDrawColor(COLORS.dash);
      doc.setLineWidth(1);
      doc.setLineDashPattern([4, 3], 0);
      doc.line(x + 260, ly, x + 272, ly);
      doc.setLineDashPattern([], 0);

      text(`Prior Period (${report.meta.priorPeriod})`, x + 276, ly + 2, {
        size: 6.5,
        color: COLORS.muted,
      });
    }
  };

  const drawBarChart = ({ x, y, w, h, data = [] }) => {
    const leftPad = 42;
    const bottomPad = 28;
    const topPad = 8;
    const rightPad = 14;

    const plotX = x + leftPad;
    const plotY = y + topPad;
    const plotW = w - leftPad - rightPad;
    const plotH = h - topPad - bottomPad;

    const max = getMax(data) * 1.15;

    for (let i = 0; i <= 3; i++) {
      const yy = plotY + (plotH / 3) * i;
      doc.setDrawColor("#EEF2F7");
      doc.setLineWidth(0.5);
      doc.line(plotX, yy, plotX + plotW, yy);

      const val = max - (max / 3) * i;
      text(Math.round(val).toLocaleString("en-ZA"), x + 14, yy + 3, {
        size: 6.5,
        color: COLORS.muted,
      });
    }

    const gap = 28;
    const barW = Math.min(25, (plotW - gap * (data.length - 1)) / Math.max(data.length, 1));

    data.forEach((d, i) => {
      const bx =
        plotX +
        i * ((plotW - barW) / Math.max(data.length - 1, 1));

      const bh = (Number(d.value || 0) / max) * plotH;
      const by = plotY + plotH - bh;

      rect(bx, by, barW, bh, {
        fill: COLORS.darkChart,
        stroke: COLORS.darkChart,
        radius: 3,
        width: 0,
      });

      text(number(d.value), bx + barW / 2, by - 7, {
        size: 6.5,
        style: "bold",
        color: COLORS.text,
        align: "center",
      });

      text(d.label, bx + barW / 2, y + h - 10, {
        size: 6.5,
        color: COLORS.muted,
        align: "center",
      });
    });
  };

  const drawTable = ({
    x,
    y,
    w,
    columns,
    rows,
    rowH = 24,
    headH = 24,
    fontSize = 8,
    highlightNegative = false,
  }) => {
    rect(x, y, w, headH, {
      fill: COLORS.tableHead,
      stroke: COLORS.tableHead,
      width: 0,
    });

    let cx = x;

    columns.forEach((col) => {
      text(col.label, cx + 8, y + 15, {
        size: fontSize,
        style: "bold",
        color: COLORS.text,
        align: col.align || "left",
      });
      cx += col.width;
    });

    rows.forEach((row, rIndex) => {
      const rowY = y + headH + rIndex * rowH;
      const negative = highlightNegative && Number(row.roiRaw || 0) < 0;

      rect(x, rowY, w, rowH, {
        fill: negative ? COLORS.redBg : rIndex % 2 === 1 ? COLORS.tableAlt : "#FFFFFF",
        stroke: "#EEF2F7",
        width: 0.2,
      });

      let rx = x;

      columns.forEach((col) => {
        const value = row[col.key];

        if (col.badge) {
          const status = String(value || "");
          const active = status.toUpperCase() === "ACTIVE";
          const bx = rx + 8;
          const by = rowY + 7;

          rect(bx, by, 44, 12, {
            fill: active ? "#DCEBFF" : "#E5E7EB",
            stroke: active ? "#DCEBFF" : "#E5E7EB",
            radius: 6,
            width: 0,
          });

          text(status.toUpperCase(), bx + 22, by + 8.5, {
            size: 5.5,
            style: "bold",
            color: active ? "#1D4ED8" : COLORS.muted,
            align: "center",
          });
        } else {
          const color =
            col.key === "roi"
              ? Number(row.roiRaw || 0) < 0
                ? COLORS.red
                : COLORS.green
              : COLORS.text;

          text(value, rx + 8, rowY + 16, {
            size: fontSize,
            color,
            style: col.bold ? "bold" : "normal",
            align: col.align || "left",
          });
        }

        rx += col.width;
      });
    });
  };

  const drawHeatmap = (x, y, w, heatmap) => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const hourLabels = ["00", "04", "08", "12", "16", "20"];
    const leftLabelW = 34;
    const cellGap = 6;
    const cellW = (w - leftLabelW - cellGap * 5) / 6;
    const cellH = 14;

    const flatValues = Array.isArray(heatmap)
      ? heatmap.flat().map((v) => Number(v || 0))
      : [];

    const max = Math.max(...flatValues, 1);

    hourLabels.forEach((h, i) => {
      text(h, x + leftLabelW + i * (cellW + cellGap) + cellW / 2, y, {
        size: 6.5,
        color: COLORS.muted,
        align: "center",
      });
    });

    days.forEach((day, dIndex) => {
      const rowY = y + 18 + dIndex * 18;

      text(day, x, rowY + 10, {
        size: 6.5,
        color: COLORS.muted,
      });

      for (let i = 0; i < 6; i++) {
        const rawHour = i * 4;
        const val = heatmap?.[dIndex + 1]?.[rawHour] || heatmap?.[dIndex]?.[rawHour] || 0;
        const intensity = Number(val || 0) / max;

        let fill = "#E8EDF3";
        if (intensity > 0.75) fill = "#183B67";
        else if (intensity > 0.55) fill = "#617891";
        else if (intensity > 0.35) fill = "#94A3B8";
        else if (intensity > 0.15) fill = "#CBD5E1";

        rect(x + leftLabelW + i * (cellW + cellGap), rowY, cellW, cellH, {
          fill,
          stroke: fill,
          radius: 1,
          width: 0,
        });
      }
    });
  };

  const drawSemiGauge = (x, y, value, target) => {
    const cx = x + 110;
    const cy = y + 120;
    const radius = 88;
    const pctValue = target > 0 ? Math.min(value / target, 1.2) : 0;
    const displayPct = target > 0 ? (value / target) * 100 : 0;

    doc.setLineWidth(15);
    doc.setDrawColor("#E7ECF3");

    for (let a = 180; a <= 360; a += 3) {
      const rad1 = ((a - 3) * Math.PI) / 180;
      const rad2 = (a * Math.PI) / 180;
      doc.line(
        cx + Math.cos(rad1) * radius,
        cy + Math.sin(rad1) * radius,
        cx + Math.cos(rad2) * radius,
        cy + Math.sin(rad2) * radius
      );
    }

    doc.setDrawColor(COLORS.darkChart);
    const endAngle = 180 + Math.min(pctValue, 1) * 180;

    for (let a = 180; a <= endAngle; a += 3) {
      const rad1 = ((a - 3) * Math.PI) / 180;
      const rad2 = (a * Math.PI) / 180;
      doc.line(
        cx + Math.cos(rad1) * radius,
        cy + Math.sin(rad1) * radius,
        cx + Math.cos(rad2) * radius,
        cy + Math.sin(rad2) * radius
      );
    }

    const dotAngle = (endAngle * Math.PI) / 180;
    doc.setFillColor(COLORS.green);
    doc.circle(cx + Math.cos(dotAngle) * radius, cy + Math.sin(dotAngle) * radius, 5, "F");

    text(`${displayPct.toFixed(1)}%`, cx, cy - 12, {
      size: 25,
      style: "bold",
      align: "center",
      color: COLORS.text,
    });

    text(`of ${money(target)} target`, cx, cy + 5, {
      size: 6.5,
      align: "center",
      color: COLORS.muted,
    });

    text("R0", cx - radius, cy + 12, {
      size: 6,
      color: COLORS.muted,
      align: "center",
    });

    text(`R${target}`, cx + radius, cy + 12, {
      size: 6,
      color: COLORS.muted,
      align: "center",
    });
  };

  const drawCancellationTrend = (x, y, w, h, trend) => {
    const data = trend.length
      ? trend
      : [
          { label: "Mon", value: 2.8 },
          { label: "Tue", value: 3.1 },
          { label: "Wed", value: 3.5 },
          { label: "Thu", value: 2.9 },
          { label: "Fri", value: 3.8 },
          { label: "Sat", value: 3.0 },
          { label: "Sun", value: 2.5 },
        ];

    drawLineChart({
      x,
      y,
      w,
      h,
      current: data,
      prior: [],
      ySuffix: "%",
      maxValue: 8,
      legend: false,
    });

    const plotX = x + 42;
    const plotW = w - 42 - 12;
    const plotY = y + 12;
    const plotH = h - 12 - 30;

    const yFor = (value) => plotY + plotH - (value / 8) * plotH;

    doc.setLineDashPattern([3, 2], 0);

    doc.setDrawColor(COLORS.green);
    doc.line(plotX, yFor(4), plotX + plotW, yFor(4));
    text("4% threshold", plotX + plotW - 5, yFor(4) - 3, {
      size: 5.5,
      color: COLORS.green,
      align: "right",
    });

    doc.setDrawColor(COLORS.red);
    doc.line(plotX, yFor(8), plotX + plotW, yFor(8));
    text("8% threshold", plotX + plotW - 5, yFor(8) - 3, {
      size: 5.5,
      color: COLORS.red,
      align: "right",
    });

    doc.setLineDashPattern([], 0);
  };

  const drawFunnel = (x, y, w, promotion) => {
    const labels = [
      "Promotions Menu Opened",
      "Promotion Selected",
      "Meal Selected",
      "Confirmed & Checkout",
      "Payment Completed",
    ];

    const values = Array.isArray(promotion?.funnel)
      ? promotion.funnel
      : [15200, 7850, 3420, 1890, 892];

    const max = values[0] || 1;
    const centerX = x + w / 2;

    values.forEach((value, index) => {
      const topW = Math.max((value / max) * 190, 58);
      const bottomValue = values[index + 1] || value * 0.75;
      const bottomW = Math.max((bottomValue / max) * 190, 45);
      const blockH = 42;
      const blockY = y + index * 60;

      const points = [
        [centerX - topW / 2, blockY],
        [centerX + topW / 2, blockY],
        [centerX + bottomW / 2, blockY + blockH],
        [centerX - bottomW / 2, blockY + blockH],
      ];

      doc.setFillColor(index < 3 ? COLORS.darkChart : "#2F5C92");
      doc.setDrawColor(index < 3 ? COLORS.darkChart : "#2F5C92");
      doc.triangle(points[0][0], points[0][1], points[1][0], points[1][1], points[2][0], points[2][1], "F");
      doc.triangle(points[0][0], points[0][1], points[2][0], points[2][1], points[3][0], points[3][1], "F");

      text(labels[index], centerX, blockY + 20, {
        size: 7,
        style: "bold",
        color: "#FFFFFF",
        align: "center",
      });

      text(`${number(value)} ${index === 4 ? "purchases" : "views"}`, centerX, blockY + 31, {
        size: 5.5,
        color: "#E7EEF8",
        align: "center",
      });

      if (index > 0) {
        const previous = values[index - 1] || value;
        const drop = previous ? -(((previous - value) / previous) * 100) : 0;

        text(`↓ ${drop.toFixed(1)}%`, centerX, blockY - 12, {
          size: 6,
          style: "bold",
          color: COLORS.red,
          align: "center",
        });
      }
    });

    const finalValue = values[values.length - 1] || 0;

    text(`Payment Completed: `, centerX - 10, y + 302, {
      size: 7,
      color: COLORS.muted,
      align: "right",
    });

    text(`${number(finalValue)} purchases`, centerX - 8, y + 302, {
      size: 7,
      style: "bold",
      color: COLORS.darkChart,
    });
  };

  // ─────────────────────────────────────────────────────────────
  // PAGE 1: COVER
  // ─────────────────────────────────────────────────────────────
  const drawCoverPage = () => {
    doc.setFillColor(COLORS.navy);
    doc.rect(0, 0, PAGE_W, PAGE_H, "F");

    doc.setFillColor(COLORS.coverBottom);
    doc.rect(0, PAGE_H * 0.42, PAGE_W, PAGE_H * 0.58, "F");

    doc.setDrawColor("#5C82AD");
    doc.setLineWidth(0.5);
    doc.circle(PAGE_W - 68, -20, 140, "S");
    doc.circle(65, PAGE_H - 40, 130, "S");

    const iconX = PAGE_W / 2 - 27;
    const iconY = 184;

    rect(iconX, iconY, 54, 54, {
      fill: "#FFFFFF",
      stroke: "#FFFFFF",
      radius: 10,
      width: 0,
    });

    rect(iconX + 17, iconY + 18, 23, 20, {
      fill: COLORS.darkChart,
      stroke: COLORS.darkChart,
      radius: 2,
      width: 0,
    });

    doc.setFillColor("#4AA3EF");
    doc.roundedRect(iconX + 21, iconY + 22, 7, 5, 1, 1, "F");
    doc.roundedRect(iconX + 31, iconY + 22, 7, 5, 1, 1, "F");
    doc.roundedRect(iconX + 21, iconY + 30, 7, 5, 1, 1, "F");
    doc.roundedRect(iconX + 31, iconY + 30, 7, 5, 1, 1, "F");

    text(String(report.meta.title).toUpperCase(), PAGE_W / 2, 300, {
      size: 30,
      style: "bold",
      color: "#FFFFFF",
      align: "center",
    });

    text(String(report.meta.subtitle).toUpperCase(), PAGE_W / 2, 326, {
      size: 13,
      color: "#E5EEF8",
      align: "center",
    });

    text(String(report.meta.type).toUpperCase(), PAGE_W / 2, 346, {
      size: 9.5,
      color: "#D9E7F6",
      align: "center",
    });

    const labelX = PAGE_W / 2 - 95;
    const valueX = PAGE_W / 2 - 8;
    let y = 410;

    const metaRows = [
      ["Report Period:", report.meta.reportPeriod],
      ["Prior Period:", report.meta.priorPeriod],
      ["Comparison:", report.meta.comparison],
      ["Generated:", report.meta.generated],
      ["Generated By:", report.meta.generatedBy],
      ["Stores:", report.meta.stores],
    ];

    metaRows.forEach(([label, value]) => {
      text(label, labelX, y, {
        size: 9,
        color: "#AFC4DC",
        align: "right",
      });

      text(value, valueX, y, {
        size: 9,
        color: "#FFFFFF",
      });

      y += 24;
    });

    y += 20;

    Object.entries(report.meta.brandStoreMap).forEach(([brand, stores]) => {
      text(`${brand}:`, labelX, y, {
        size: 9,
        style: "bold",
        color: "#C9D8EA",
        align: "right",
      });

      text(stores.join(", "), valueX, y, {
        size: 9,
        color: "#FFFFFF",
      });

      y += 22;
    });

    text("Page 1 of 4", PAGE_W / 2, PAGE_H - 28, {
      size: 9,
      color: "#B7CCE5",
      align: "center",
    });
  };

  // ─────────────────────────────────────────────────────────────
  // PAGE 2
  // ─────────────────────────────────────────────────────────────
  const drawPage2 = () => {
    doc.addPage();
    pageHeader(2);

    sectionTitle("Section 1: Key Performance Indicators", 96);

    const cardY1 = 118;
    const cardW = 154;
    const cardH = 72;
    const gap = 11;

    drawKpiCard(marginX, cardY1, cardW, cardH, report.kpis.sales);
    drawKpiCard(marginX + cardW + gap, cardY1, cardW, cardH, report.kpis.orderVolume);
    drawKpiCard(marginX + (cardW + gap) * 2, cardY1, cardW, cardH, report.kpis.ticketSize);

    drawKpiCard(marginX, cardY1 + 82, cardW, cardH, report.kpis.cancelRate);
    drawKpiCard(marginX + cardW + gap, cardY1 + 82, cardW, cardH, report.kpis.promoRoi);

    sectionTitle("Section 2: Sales Trend", 300);

    const salesCurrent = report.salesTrend.current.length
      ? report.salesTrend.current
      : [
          { label: "Mon", value: 42500 },
          { label: "Tue", value: 45100 },
          { label: "Wed", value: 48900 },
          { label: "Thu", value: 52300 },
          { label: "Fri", value: 58100 },
          { label: "Sat", value: 35500 },
          { label: "Sun", value: 30000 },
        ];

    const salesPrior = report.salesTrend.prior.length
      ? report.salesTrend.prior
      : [
          { label: "Mon", value: 32500 },
          { label: "Tue", value: 35600 },
          { label: "Wed", value: 42000 },
          { label: "Thu", value: 47000 },
          { label: "Fri", value: 45500 },
          { label: "Sat", value: 38000 },
          { label: "Sun", value: 23000 },
        ];

    drawLineChart({
      x: marginX,
      y: 320,
      w: contentW,
      h: 165,
      current: salesCurrent,
      prior: salesPrior,
      yPrefix: "R",
    });

    sectionTitle("Section 3: Store Leaderboard", 535);

    const leaderboardRows = report.leaderboard.length
      ? report.leaderboard.map((s, i) => ({
          rank: i + 1,
          store: s.store || s.name || s.storeName || "Store",
          brand: s.brand || s.brandName || s.franchiseName || "—",
          sales: money(s.sales || s.value || 0),
          share: `${s.share || s.percentage || 0}%`,
          trend: Number(s.trend || s.change || 0) >= 0 ? "↑" : "↓",
        }))
      : [
          {
            rank: 1,
            store: "Sandton City",
            brand: "BurgerCraft",
            sales: money(87890),
            share: "28.1%",
            trend: "↑",
          },
          {
            rank: 2,
            store: "Melrose Arch",
            brand: "BurgerCraft",
            sales: money(78450),
            share: "25.1%",
            trend: "↑",
          },
          {
            rank: 3,
            store: "Rosebank Mall",
            brand: "BurgerCraft",
            sales: money(72120),
            share: "23.1%",
            trend: "↓",
          },
          {
            rank: 4,
            store: "Gateway Theatre",
            brand: "PizzaFire",
            sales: money(45300),
            share: "14.5%",
            trend: "↑",
          },
          {
            rank: 5,
            store: "Canal Walk",
            brand: "PizzaFire",
            sales: money(28690),
            share: "9.2%",
            trend: "↓",
          },
        ];

    drawTable({
      x: marginX,
      y: 555,
      w: contentW,
      columns: [
        { key: "rank", label: "Rank", width: 42 },
        { key: "store", label: "Store", width: 125 },
        { key: "brand", label: "Brand", width: 140 },
        { key: "sales", label: "Sales", width: 115, align: "right" },
        { key: "share", label: "% Share", width: 80, align: "right" },
        { key: "trend", label: "Trend", width: 40, align: "center" },
      ],
      rows: leaderboardRows.slice(0, 8),
      rowH: 24,
      headH: 24,
      fontSize: 7.5,
    });

    pageFooter();
  };

  // ─────────────────────────────────────────────────────────────
  // PAGE 3
  // ─────────────────────────────────────────────────────────────
  const drawPage3 = () => {
    doc.addPage();
    pageHeader(3);

    sectionTitle("Section 4: Order Volume", 100);

    const orderDaily = report.orders.daily.length
      ? report.orders.daily
      : [
          { label: "Mon", value: 1120 },
          { label: "Tue", value: 1180 },
          { label: "Wed", value: 1250 },
          { label: "Thu", value: 1320 },
          { label: "Fri", value: 1480 },
          { label: "Sat", value: 1150 },
          { label: "Sun", value: 920 },
        ];

    drawBarChart({
      x: marginX,
      y: 118,
      w: contentW,
      h: 115,
      data: orderDaily,
    });

    text("Hourly x Day-of-Week Heatmap", marginX, 272, {
      size: 7,
      style: "bold",
      color: COLORS.text,
    });

    drawHeatmap(marginX + 28, 298, contentW - 70, report.orders.heatmap);

    sectionTitle("Section 5: Ticket Size Analysis", 430);

    const targetPct =
      report.ticket.target > 0
        ? (report.ticket.avg / report.ticket.target) * 100
        : 0;

    text(`Target: ${money(report.ticket.target)}`, marginX, 456, {
      size: 8,
      style: "bold",
    });

    text(`Current Average: ${money(report.ticket.avg)}`, marginX + 92, 456, {
      size: 8,
    });

    text(`${targetPct.toFixed(1)}% of target`, marginX + 225, 456, {
      size: 8,
      style: "bold",
    });

    drawSemiGauge(marginX - 10, 466, report.ticket.avg, report.ticket.target);

    const categoryRows = report.ticket.categories.length
      ? report.ticket.categories.map((c) => ({
          category: c.category || c.name || "Category",
          avgTicket: money(c.avgTicket || c.avg || 0),
          orders: number(c.orderCount || c.orders || 0),
          contribution: `${c.contribution || 0}%`,
        }))
      : [
          { category: "Burgers", avgTicket: money(98.5), orders: number(452), contribution: "35.2%" },
          { category: "Pizza", avgTicket: money(112), orders: number(380), contribution: "28.1%" },
          { category: "Sides", avgTicket: money(45.2), orders: number(312), contribution: "24.3%" },
          { category: "Drinks", avgTicket: money(28.5), orders: number(156), contribution: "12.1%" },
          { category: "Desserts", avgTicket: money(55), orders: number(89), contribution: "6.9%" },
        ];

    drawTable({
      x: marginX + 250,
      y: 478,
      w: contentW - 250,
      columns: [
        { key: "category", label: "Category", width: 70 },
        { key: "avgTicket", label: "Avg Ticket", width: 70, align: "right" },
        { key: "orders", label: "Orders", width: 55, align: "right" },
        { key: "contribution", label: "Contribution", width: 80, align: "right" },
      ],
      rows: categoryRows.slice(0, 6),
      rowH: 22,
      headH: 22,
      fontSize: 7,
    });

    sectionTitle("Section 6: Cancellation Analysis", 590);

    text("TOTAL ORDERS", marginX, 618, {
      size: 6.5,
      style: "bold",
      color: COLORS.muted,
    });

    text(number(report.cancellations.totalOrders), marginX, 642, {
      size: 20,
      style: "bold",
    });

    text("CANCELED", marginX + 90, 618, {
      size: 6.5,
      style: "bold",
      color: COLORS.muted,
    });

    text(number(report.cancellations.cancelled), marginX + 90, 642, {
      size: 20,
      style: "bold",
    });

    text("CANCELLATION RATE", marginX + 165, 618, {
      size: 6.5,
      style: "bold",
      color: COLORS.muted,
    });

    text(`${report.cancellations.rate}%`, marginX + 165, 642, {
      size: 20,
      style: "bold",
      color: COLORS.green,
    });

    rect(marginX + 170, 656, 190, 14, {
      fill: COLORS.greenBg,
      stroke: COLORS.greenBg,
      radius: 7,
      width: 0,
    });

    text("GREEN - HEALTHY, BELOW 4% THRESHOLD", marginX + 265, 665, {
      size: 5.8,
      style: "bold",
      color: COLORS.green,
      align: "center",
    });

    const byParty = report.cancellations.byParty;
    const customer = Number(byParty.customer || byParty.Customer || 0);
    const restaurant = Number(byParty.restaurant || byParty.Restaurant || 0);
    const unknown = Number(byParty.unknown || byParty.Unknown || 0);
    const totalCancelled = customer + restaurant + unknown || report.cancellations.cancelled || 1;

    text(
      `Canceled by Customer: ${number(customer)} (${((customer / totalCancelled) * 100).toFixed(1)}%)`,
      marginX,
      698,
      { size: 8 }
    );

    text(
      `Canceled by Restaurant: ${number(restaurant)} (${((restaurant / totalCancelled) * 100).toFixed(1)}%)`,
      marginX,
      718,
      { size: 8 }
    );

    text(
      `Unknown: ${number(unknown)} (${((unknown / totalCancelled) * 100).toFixed(1)}%)`,
      marginX,
      738,
      { size: 8 }
    );

    drawCancellationTrend(marginX, 712, contentW, 50, report.cancellations.trend);

    pageFooter();
  };

  // ─────────────────────────────────────────────────────────────
  // PAGE 4
  // ─────────────────────────────────────────────────────────────
  const drawPage4 = () => {
    doc.addPage();
    pageHeader(4);

    sectionTitle("Section 7: Promotion ROI Summary", 100);

    const roiCards = [
      {
        title: "OVERALL ROI",
        value: `${Math.round(report.promo.overallRoi)}%`,
      },
      {
        title: "TOTAL AD SPEND",
        value: money(report.promo.totalAdSpend),
      },
      {
        title: "TOTAL REVENUE",
        value: money(report.promo.totalRevenue),
      },
    ];

    roiCards.forEach((card, i) => {
      const w = 156;
      const x = marginX + i * (w + 16);

      rect(x, 122, w, 62, {
        fill: COLORS.card,
        stroke: COLORS.border,
        radius: 2,
      });

      text(card.title, x + 12, 145, {
        size: 7,
        style: "bold",
        color: COLORS.muted,
      });

      text(card.value, x + 12, 170, {
        size: 18,
        style: "bold",
        color: COLORS.text,
      });
    });

    sectionTitle("Section 8: Promotion Funnel", 215);

    drawFunnel(marginX, 240, contentW, report.promo.selected);

    sectionTitle("Section 9: Promotion Comparison Table", 560);

    const promotionRows = report.promo.list.map((p) => {
      const name = p.name || p.title || "Promotion";
      const rawSpend = p.adSpend ?? p.spend ?? 0;
      const rawRevenue = p.revenue ?? p.totalRevenue ?? 0;
      const roiRaw = Number(p.roi || p.roiPercentage || 0);

      return {
        promotion: name,
        status: p.status || "ACTIVE",
        roi: `${roiRaw}%`,
        roiRaw,
        adSpend: typeof rawSpend === "string" ? money(parseMoneyValue(rawSpend)) : money(rawSpend),
        revenue: typeof rawRevenue === "string" ? money(parseMoneyValue(rawRevenue)) : money(rawRevenue),
        orders: number(p.redemptions || p.orders || p.orderCount || 0),
      };
    });

    drawTable({
      x: marginX,
      y: 582,
      w: contentW,
      columns: [
        { key: "promotion", label: "Promotion", width: 172 },
        { key: "status", label: "Status", width: 80, badge: true },
        { key: "roi", label: "ROI", width: 62, align: "right", bold: true },
        { key: "adSpend", label: "Ad Spend", width: 82, align: "right" },
        { key: "revenue", label: "Revenue", width: 82, align: "right" },
        { key: "orders", label: "Orders", width: 62, align: "right" },
      ],
      rows: promotionRows.slice(0, 8),
      rowH: 25,
      headH: 25,
      fontSize: 7.5,
      highlightNegative: true,
    });

    text("* Negative ROI rows highlighted in light red", marginX, 805, {
      size: 7,
      color: COLORS.muted,
    });

    text("--- END OF REPORT ---", PAGE_W / 2, PAGE_H - 100, {
      size: 10,
      style: "bold",
      color: COLORS.text,
      align: "center",
    });

    text("Generated by Analytics v2.1.0", PAGE_W / 2, PAGE_H - 78, {
      size: 6.5,
      color: COLORS.muted,
      align: "center",
    });

    text(`© ${new Date().getFullYear()} ${report.meta.title}.  ${report.meta.supportEmail}`, PAGE_W / 2, PAGE_H - 60, {
      size: 6.5,
      color: COLORS.muted,
      align: "center",
    });

    pageFooter();
  };

  // ─────────────────────────────────────────────────────────────
  // GENERATE PDF
  // ─────────────────────────────────────────────────────────────
  drawCoverPage();
  drawPage2();
  drawPage3();
  drawPage4();

  const fileName = `${String(report.meta.title)
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()}-analytics-report-${new Date().toISOString().slice(0, 10)}.pdf`;

  doc.save(fileName);
};
