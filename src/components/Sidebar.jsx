import React from "react";
import { Link, useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { authStorage } from "../lib/authStorage";

import {
  BsGrid,
  BsShop,
  BsTags,
  BsMegaphone,
  BsPeopleFill,
  BsBarChart,
  BsGear,
  BsReceipt,
  BsGraphUp,
  BsStarFill,
  BsHeadset,
  BsWallet2,
  BsFileEarmarkText,
  BsBank,
  BsInbox,
} from "react-icons/bs";

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const effectiveRole = (
    user?.role ||
    authStorage.get("role") ||
    ""
  ).toUpperCase();

  const links = [
    {
      name: "Dashboard",
      icon: <BsGrid />,
      path: "/dashboard",
    },
    {
      name: "Transactions",
      icon: <BsReceipt />,
      path: "/dashboard/transactions",
    },
    {
      name: "Menu",
      icon: <BsTags />,
      path: "/dashboard/menu",
    },
    {
      name: "Promotions",
      icon: <BsMegaphone />,
      path: "/dashboard/promotions",
    },
    {
      name: "Reports",
      icon: <BsGraphUp />,
      path: "/dashboard/reports",
    },
    {
      name: "Reviews",
      icon: <BsStarFill />,
      path: "/dashboard/reviews",
    },
    {
      name: "Support",
      icon: <BsHeadset />,
      path: "/dashboard/support",
    },
    {
      name: "Enquiries",
      icon: <BsInbox />,
      path: "/dashboard/enquiries",
    },
    {
      name: "Franchise",
      icon: <BsShop />,
      path: "/dashboard/franchise",
    },
    {
      name: "Users",
      icon: <BsPeopleFill />,
      path: "/dashboard/users",
    },
    {
      name: "Audits",
      icon: <BsBarChart />,
      path: "/dashboard/audits",
    },
    {
      name: "Settings",
      icon: <BsGear />,
      path: "/dashboard/settings",
    },
  ];

  const paymentLinks = [
    {
      name: "Payouts by Order",
      icon: <BsWallet2 />,
      path: "/dashboard/payments/payouts-by-order",
    },
    {
      name: "Invoices",
      icon: <BsFileEarmarkText />,
      path: "/dashboard/payments/invoices",
    },
    {
      name: "Banking",
      icon: <BsBank />,
      path: "/dashboard/payments/banking",
    },
  ];

  const filteredLinks = links.filter((link) => {
    if (!effectiveRole) return false;

    if (effectiveRole === "STOREMANAGER") {
      return [
        "Dashboard",
        "Transactions",
        "Menu",
        "Promotions",
        "Reports",
        "Reviews",
        "Support",
        "Settings",
      ].includes(link.name);
    }

    if (effectiveRole === "STOREOWNER") {
      return [
        "Dashboard",
        "Transactions",
        "Menu",
        "Promotions",
        "Reports",
        "Reviews",
        "Support",
        "Franchise",
        "Users",
        "Settings",
      ].includes(link.name);
    }

    if (effectiveRole === "ADMINISTRATOR") {
      return [
        "Dashboard",
        "Transactions",
        "Menu",
        "Promotions",
        "Reports",
        "Reviews",
        "Support",
        "Enquiries",
        "Franchise",
        "Users",
        "Audits",
        "Settings",
      ].includes(link.name);
    }

    return false;
  });

  const isActiveLink = (path) => {
    if (path === "/dashboard") {
      return location.pathname === "/dashboard";
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    );
  };

  const renderLink = (link) => (
    <Link
      key={link.name}
      to={link.path}
      onClick={() => {
        if (window.innerWidth < 768) {
          toggleSidebar();
        }
      }}
      className={`mb-2 flex items-center rounded p-2 transition hover:bg-gray-700 ${
        isActiveLink(link.path) ? "bg-gray-700" : ""
      }`}
      title={!isOpen ? link.name : undefined}
    >
      <span className="text-xl">{link.icon}</span>

      <span className={`ml-3 ${!isOpen ? "md:hidden" : ""}`}>
        {link.name}
      </span>
    </Link>
  );

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-slate-950/40 transition-opacity duration-300 md:hidden ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        onClick={toggleSidebar}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex min-h-screen w-64 flex-col bg-gray-800 p-5 text-white transition-transform duration-300 md:sticky md:top-0 md:z-0 md:min-h-screen ${
          isOpen
            ? "translate-x-0"
            : "-translate-x-full md:w-20 md:translate-x-0"
        }`}
      >
        <div className="mb-6 flex items-start justify-between gap-3 border-b border-gray-700 pb-4">
          <div className="min-w-0 flex-1">
            <h2
              className={`truncate text-lg font-bold ${
                !isOpen ? "md:hidden" : ""
              }`}
            >
              Portal Management
            </h2>

            <p
              className={`text-xs text-gray-400 ${
                !isOpen ? "md:hidden" : ""
              }`}
            >
              {effectiveRole || "USER"}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-md p-1 text-gray-300 hover:bg-gray-700 hover:text-white md:hidden"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto">
          {filteredLinks.map(renderLink)}

          {effectiveRole === "STOREOWNER" && (
            <div className="mt-5 border-t border-gray-700 pt-4">
              <p
                className={`mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-gray-400 ${
                  !isOpen ? "md:hidden" : ""
                }`}
              >
                Payments
              </p>

              {paymentLinks.map(renderLink)}
            </div>
          )}
        </nav>

        <button
          type="button"
          onClick={logout}
          className="mt-auto flex w-full items-center justify-center rounded-lg bg-red-600 p-2 transition hover:bg-red-700"
        >
          <span>{isOpen ? "Logout" : "⏻"}</span>
        </button>
      </aside>
    </>
  );
};

export default Sidebar;