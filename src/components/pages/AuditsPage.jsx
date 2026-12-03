import React, { Component } from "react";
import api from "../../lib/api";
import LiveLogConsole from "../LiveLogConsole";

export class AuditsPage extends Component {
  state = {
    logs: [],
    loading: true,
    error: null,
    status: null,

    page: 0,
    pageSize: 10,

    clearing: false,
    confirmClear: false,
  };

  componentDidMount() {
    this.fetchLogs();
  }

  fetchLogs = async () => {
    this.setState({ loading: true, error: null, status: null });

    try {
      const res = await api.get("/api/reports/audit-logs");
      const data = Array.isArray(res.data) ? res.data : [];
      this.setState({ logs: data, loading: false, page: 0 });
    } catch (err) {
      const status = err?.response?.status ?? null;
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to load logs";

      this.setState({
        loading: false,
        status,
        error: msg,
      });
    }
  };

  clearLogs = async () => {
    if (this.state.clearing) return;

    this.setState({ clearing: true, error: null, status: null });

    try {
      await api.delete("/api/reports/audit-logs");
      this.setState({
        clearing: false,
        confirmClear: false,
        logs: [],
        page: 0,
      });
    } catch (err) {
      const status = err?.response?.status ?? null;
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to clear logs";

      this.setState({
        clearing: false,
        status,
        error: msg,
      });
    }
  };

  nextPage = () => {
    const { page, pageSize, logs } = this.state;
    const totalPages = Math.max(1, Math.ceil(logs.length / pageSize));
    if (page < totalPages - 1) this.setState({ page: page + 1 });
  };

  prevPage = () => {
    const { page } = this.state;
    if (page > 0) this.setState({ page: page - 1 });
  };

  render() {
    const {
      logs,
      loading,
      error,
      status,
      page,
      pageSize,
      clearing,
      confirmClear,
    } = this.state;

    if (loading) return <div className="p-6">Loading logs...</div>;

    if (status === 403) {
      return (
        <div className="p-6">
          <h1 className="text-2xl font-bold mb-2">System Audit Logs</h1>
          <div className="rounded-md border p-4 text-red-600">
            Access denied (403). Only ADMINISTRATOR can view logs.
          </div>
        </div>
      );
    }

    const totalPages = Math.max(1, Math.ceil(logs.length / pageSize));
    const start = page * pageSize;
    const end = start + pageSize;
    const pageLogs = logs.slice(start, end);

    return (
      <div className="p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold">System Audit Logs</h1>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              className="px-4 py-2 rounded bg-black text-white"
              onClick={this.fetchLogs}
            >
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-md border p-4 text-red-600">
            {error}
            <div className="mt-3">
              <button
                className="px-4 py-2 rounded bg-black text-white"
                onClick={this.fetchLogs}
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto rounded-lg border shadow">
          <table className="min-w-[900px] w-full bg-white text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 text-left">Action</th>
                <th className="p-3 text-left">Actor</th>
                <th className="p-3 text-left">Role</th>
                <th className="p-3 text-left">Target User</th>
                <th className="p-3 text-left">Franchise</th>
                <th className="p-3 text-left">Menu</th>
                <th className="p-3 text-left">Time</th>
              </tr>
            </thead>
            <tbody>
              {pageLogs.map((log) => (
                <tr key={log.id} className="border-t hover:bg-gray-50">
                  {/* 1. Action: Now mapped to eventType */}
                  <td className="p-3 font-medium">
                    <span className="px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">
                      {log.eventType || "-"}
                    </span>
                  </td>

                  {/* 2. Actor: Now mapped to actorId (usually the email/username) */}
                  <td className="p-3">
                    {log.actorId || "System"}
                    <div className="text-xs text-gray-500">
                      {log.actorType || ""}
                    </div>
                  </td>

                  {/* 3. Category: Helping distinguish what part of the system this is */}
                  <td className="p-3">
                    {log.eventCategory || "-"}
                  </td>

                  {/* 4. Target Info: Mapped to the 'message' field */}
                  {/* Our backend puts 'Menu: Name' or 'Franchise: Name' here now */}
                  <td colSpan="3" className="p-3">
                    {log.message || "-"}
                  </td>

                  {/* 5. Time: Remains the same */}
                  <td className="p-3 text-gray-600">
                    {log.createdAt
                      ? new Date(log.createdAt).toLocaleString()
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {logs.length === 0 && (
            <div className="p-4 text-center text-gray-500">
              No audit logs found
            </div>
          )}
        </div>

        {logs.length > 0 && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-gray-600">
              Showing <span className="font-medium">{start + 1}</span>–
              <span className="font-medium">
                {Math.min(end, logs.length)}
              </span>{" "}
              of <span className="font-medium">{logs.length}</span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                className={`px-3 py-2 rounded border ${
                  page === 0
                    ? "text-gray-400 bg-gray-50 cursor-not-allowed"
                    : "hover:bg-gray-100"
                }`}
                onClick={this.prevPage}
                disabled={page === 0}
              >
                Prev
              </button>

              <div className="text-sm text-gray-700">
                Page <span className="font-medium">{page + 1}</span> of{" "}
                <span className="font-medium">{totalPages}</span>
              </div>

              <button
                className={`px-3 py-2 rounded border ${
                  page >= totalPages - 1
                    ? "text-gray-400 bg-gray-50 cursor-not-allowed"
                    : "hover:bg-gray-100"
                }`}
                onClick={this.nextPage}
                disabled={page >= totalPages - 1}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Admin-only live server-log console. Renders nothing unless the
            feature is enabled for this environment and the user is an admin. */}
        <LiveLogConsole />
      </div>
    );
  }
}

export default AuditsPage;