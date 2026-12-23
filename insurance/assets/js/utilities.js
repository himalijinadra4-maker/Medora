/**
 * UTILITIES.JS — Shared helpers for Medora Insurance Claims Portal
 */
const Utils = {
  escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  formatINR(amount) {
    const num = Number(amount) || 0;
    return "₹" + num.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  },

  getRelativeDateISO(offsetDays = 0) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  },

  formatDate(isoDate) {
    if (!isoDate) return "—";
    const d = new Date(isoDate + (isoDate.length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  },

  formatDateTime(dateObj = new Date()) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  },

  maskEmail(email) {
    if (!email || !email.includes("@")) return "***@medora.org";
    const [local, domain] = email.split("@");
    const visible = local.slice(0, 2);
    return `${visible}${"*".repeat(Math.max(3, local.length - 2))}@${domain}`;
  },

  maskMobile(mobile) {
    if (!mobile) return "+91 ******0000";
    const digits = String(mobile);
    return digits.slice(0, 4) + "*****" + digits.slice(-4);
  },

  showToast(message, type = "info", duration = 3500) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const iconMap = {
      success: "check-circle-2",
      error: "alert-circle",
      warning: "alert-triangle",
      info: "info"
    };
    const toast = document.createElement("div");
    toast.className = `ins-toast ins-toast-${type}`;
    toast.innerHTML = `
      <i data-lucide="${iconMap[type] || "info"}"></i>
      <span>${this.escapeHtml(message)}</span>
    `;
    container.appendChild(toast);
    if (window.lucide) lucide.createIcons();
    setTimeout(() => {
      toast.remove();
    }, duration);
  }
};
