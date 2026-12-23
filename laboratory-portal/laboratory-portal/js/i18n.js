/**
 * I18N.JS — Active Multi-Language UI Translation Engine (LAB-P1-023)
 * Translates UI chrome (sidebar labels, headings, tabs, buttons, labels, table headers, statuses, modals)
 * while preserving patient names, MRNs, order/sample IDs, LOINC/CPT codes, measured values, and clinical records.
 */
const I18n = {
  DICT: {
    "Spanish (ES)": {
      "Dashboard": "Panel Principal",
      "Orders & Queue": "Órdenes y Cola",
      "Samples": "Muestras",
      "Testing & Results": "Pruebas y Resultados",
      "Reports & Catalogue": "Informes y Catálogo",
      "Patients & Care": "Pacientes y Atención",
      "Messages & Alerts": "Mensajes y Alertas",
      "Inventory & Billing": "Inventario y Facturación",
      "Consent Management": "Gestión de Consentimiento",
      "Settings": "Configuración",
      "Help & Support": "Ayuda y Soporte",
      "Laboratory Overview": "Resumen del Laboratorio",
      "New Lab Order": "Nueva Orden de Lab",
      "Laboratory Workflow": "Flujo del Laboratorio",
      "Today's Work Queue": "Cola de Trabajo de Hoy",
      "Attention Required": "Atención Requerida",
      "Save Draft": "Guardar Borrador",
      "Submit Results for Verification": "Enviar Resultados para Verificación",
      "Download PDF": "Descargar PDF",
      "Print Report": "Imprimir Informe",
      "Pending Verification": "Verificación Pendiente",
      "Verified & Published": "Verificado y Publicado",
      "In Progress": "En Progreso",
      "Sample Pending": "Muestra Pendiente",
      "Recollection Required": "Recolección Requerida",
      "Notification Preferences": "Preferencias de Notificación",
      "Save Preferences": "Guardar Preferencias"
    },
    "French (FR)": {
      "Dashboard": "Tableau de Bord",
      "Orders & Queue": "Ordres et File",
      "Samples": "Échantillons",
      "Testing & Results": "Analyses et Résultats",
      "Reports & Catalogue": "Rapports et Catalogue",
      "Patients & Care": "Patients et Soins",
      "Messages & Alerts": "Messages et Alertes",
      "Inventory & Billing": "Inventaire et Facturation",
      "Consent Management": "Gestion du Consentement",
      "Settings": "Paramètres",
      "Help & Support": "Aide et Support",
      "Laboratory Overview": "Aperçu du Laboratoire",
      "New Lab Order": "Nouvelle Demande",
      "Laboratory Workflow": "Flux du Laboratoire",
      "Today's Work Queue": "File d'Attente du Jour",
      "Attention Required": "Attention Requise",
      "Save Draft": "Enregistrer Brouillon",
      "Download PDF": "Télécharger PDF",
      "Print Report": "Imprimer Rapport",
      "Notification Preferences": "Préférences de Notification",
      "Save Preferences": "Enregistrer les Préférences"
    },
    "German (DE)": {
      "Dashboard": "Übersicht",
      "Orders & Queue": "Aufträge & Warteschlange",
      "Samples": "Proben",
      "Testing & Results": "Analytik & Ergebnisse",
      "Reports & Catalogue": "Berichte & Katalog",
      "Patients & Care": "Patienten & Pflege",
      "Messages & Alerts": "Nachrichten & Alarme",
      "Inventory & Billing": "Inventar & Abrechnung",
      "Consent Management": "Einwilligungsverwaltung",
      "Settings": "Einstellungen",
      "Help & Support": "Hilfe & Support",
      "Laboratory Overview": "Laborübersicht",
      "New Lab Order": "Neuer Laborauftrag",
      "Laboratory Workflow": "Labor-Workflow",
      "Today's Work Queue": "Heutige Arbeitsliste",
      "Attention Required": "Aufmerksamkeit Erforderlich",
      "Save Draft": "Entwurf Speichern",
      "Download PDF": "PDF Herunterladen",
      "Print Report": "Bericht Drucken",
      "Notification Preferences": "Benachrichtigungen",
      "Save Preferences": "Einstellungen Speichern"
    },
    "Hindi (HI)": {
      "Dashboard": "डैशबोर्ड",
      "Orders & Queue": "ऑर्डर और कतार",
      "Samples": "सैंपल",
      "Testing & Results": "जांच और परिणाम",
      "Reports & Catalogue": "रिपोर्ट और कैटलॉग",
      "Patients & Care": "रोगी और देखभाल",
      "Messages & Alerts": "संदेश और अलर्ट",
      "Inventory & Billing": "इन्वेंटरी और बिलिंग",
      "Consent Management": "सहमति प्रबंधन",
      "Settings": "सेटिंग्स",
      "Help & Support": "सहायता और समर्थन",
      "Laboratory Overview": "प्रयोगशाला अवलोकन",
      "New Lab Order": "नया लैब ऑर्डर",
      "Laboratory Workflow": "प्रयोगशाला कार्यप्रवाह",
      "Today's Work Queue": "आज की कार्य कतार",
      "Attention Required": "ध्यान आवश्यक",
      "Save Draft": "ड्राफ्ट सहेजें",
      "Download PDF": "PDF डाउनलोड करें",
      "Print Report": "रिपोर्ट प्रिंट करें",
      "Notification Preferences": "सूचना प्राथमिकताएं",
      "Save Preferences": "प्राथमिकताएं सहेजें"
    }
  },

  getLang() {
    try {
      return (window.DataStore && DataStore.get().settings && DataStore.get().settings.language) || "English (US)";
    } catch (e) {
      return "English (US)";
    }
  },

  t(text, lang = this.getLang()) {
    if (!text || lang === "English (US)") return text;
    const map = this.DICT[lang];
    return (map && map[text]) ? map[text] : text;
  },

  applyToDom(root = document) {
    const lang = this.getLang();
    const map = this.DICT[lang] || null;

    // Preserve original English labels in data-i18n-orig so switching back to English or another language always works cleanly
    const selectors = [
      ".nav-item span:not(.nav-badge)",
      ".content-title-group h1",
      ".dash-v2-header-left h1",
      ".dash-v2-workflow-title span",
      ".dash-v2-card-title span",
      ".dash-v2-new-order-btn span",
      ".settings-v2-panel-title",
      ".portal-tab span:not(.portal-tab-badge)",
      "button span",
      "th"
    ];

    selectors.forEach((sel) => {
      root.querySelectorAll(sel).forEach((el) => {
        if (el.closest(".patient-meta-name, .mono-code, [data-no-i18n]")) return;
        if (!el.dataset.i18nOrig) {
          el.dataset.i18nOrig = el.textContent.trim();
        }
        const orig = el.dataset.i18nOrig;
        if (!orig) return;
        el.textContent = (map && map[orig]) ? map[orig] : orig;
      });
    });
  }
};

window.I18n = I18n;
