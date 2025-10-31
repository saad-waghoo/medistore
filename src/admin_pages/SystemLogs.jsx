import { useState } from "react";
import { useSystemLogs } from "@/admin_context/SystemLogsContext";
import { Button } from "@/admin_components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/admin_components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/admin_components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/admin_components/ui/table";
import { Badge } from "@/admin_components/ui/badge";
import * as XLSX from "xlsx";
import { Filter, Download, Activity } from "lucide-react";

export default function SystemLogs() {
  const [roleFilter, setRoleFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  const { logs } = useSystemLogs();

  const filteredLogs = logs.filter((log) => {
    const matchesRole =
      roleFilter === "all" ||
      log.role.toLowerCase() === roleFilter.toLowerCase();
    const matchesAction =
      actionFilter === "all" ||
      log.action.toLowerCase().includes(actionFilter.toLowerCase());
    const matchesDate = dateFilter === "all" || true;
    return matchesRole && matchesAction && matchesDate;
  });

  const exportToExcel = () => {
    const rows = filteredLogs.map((log) => ({
      Action: log.action,
      User: log.user,
      Role: log.role,
      Timestamp: log.timestamp,
      Details: log.details,
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const headers = Object.keys(
      rows[0] || { Action: "", User: "", Role: "", Timestamp: "", Details: "" }
    );
    const colWidths = headers.map((h) => {
      const maxLen = Math.max(
        h.length,
        ...rows.map((r) => (r[h] ? String(r[h]).length : 0))
      );
      return { wch: Math.min(Math.max(maxLen + 2, 12), 60) };
    });
    worksheet["!cols"] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "System Logs");
    XLSX.writeFile(
      workbook,
      `system-logs-${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  const getActionBadgeColor = (color) => {
    const colors = {
      blue: "bg-blue-100 text-blue-800 border-blue-200",
      green: "bg-green-100 text-green-800 border-green-200",
      purple: "bg-purple-100 text-purple-800 border-purple-200",
      red: "bg-red-100 text-red-800 border-red-200",
      orange: "bg-orange-100 text-orange-800 border-orange-200",
      yellow: "bg-yellow-100 text-yellow-800 border-yellow-200",
    };
    return colors[color] || colors.blue;
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      admin: "bg-orange-100 text-orange-800 border-orange-200",
      doctor: "bg-blue-100 text-blue-800 border-blue-200",
      patient: "bg-gray-100 text-gray-800 border-gray-200",
    };
    return colors[role.toLowerCase()] || colors.admin;
  };

  const clearFilters = () => {
    setRoleFilter("all");
    setActionFilter("all");
    setDateFilter("all");
  };

  const hasActiveFilters =
    roleFilter !== "all" || actionFilter !== "all" || dateFilter !== "all";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center lg:text-left">
        <h1 className="text-4xl font-bold text-foreground mb-2 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          System Logs
        </h1>
        <p className="text-lg text-muted-foreground">
          Track all system activities, user actions, and security events
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 bg-muted/30 rounded-lg">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Filter className="h-4 w-4" />
            Filters:
          </div>

          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[140px] h-9">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="doctor">Doctor</SelectItem>
              <SelectItem value="patient">Patient</SelectItem>
            </SelectContent>
          </Select>

          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-[140px] h-9">
              <SelectValue placeholder="All Actions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="record">Record Updated</SelectItem>
              <SelectItem value="prescription">Prescription</SelectItem>
              <SelectItem value="user">User Created/Deleted</SelectItem>
              <SelectItem value="settings">Settings</SelectItem>
              <SelectItem value="medication">Medication</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-8 text-xs"
            >
              Clear
            </Button>
          )}
        </div>

        <Button
          onClick={exportToExcel}
          className="bg-primary hover:bg-primary/90 text-primary-foreground h-9 px-4"
        >
          <Download className="h-4 w-4 mr-2" />
          Export Logs
        </Button>
      </div>

      {/* Logs Table */}
      <Card className="shadow-xl border-0 overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 border-b">
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Activity Log
            </span>
            <Badge variant="secondary" className="text-sm px-3 py-1">
              {filteredLogs.length} activities found
            </Badge>
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="font-semibold text-base py-4">Action</TableHead>
                  <TableHead className="font-semibold text-base py-4">User</TableHead>
                  <TableHead className="font-semibold text-base py-4">Role</TableHead>
                  <TableHead className="font-semibold text-base py-4">Timestamp</TableHead>
                  <TableHead className="font-semibold text-base py-4">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow
                    key={log.id}
                    className="hover:bg-muted/30 transition-colors group"
                  >
                    <TableCell className="py-4">
                      <Badge
                        className={`${getActionBadgeColor(
                          log.actionColor
                        )} border font-medium px-3 py-1`}
                      >
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-4 font-semibold">
                      {log.user}
                    </TableCell>
                    <TableCell className="py-4">
                      <Badge
                        className={`${getRoleBadgeColor(
                          log.role
                        )} border font-medium px-3 py-1`}
                      >
                        {log.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-4 text-muted-foreground">
                      {log.timestamp}
                    </TableCell>
                    <TableCell className="py-4">{log.details}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredLogs.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Filter className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="text-muted-foreground text-lg">
                No activities found matching your criteria
              </div>
              <Button variant="outline" className="mt-4" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
