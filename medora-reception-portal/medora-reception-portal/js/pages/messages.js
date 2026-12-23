/**
 * MEDORA RECEPTION PORTAL — COMMUNICATION / SECURE MESSAGING (REC-P1-020)
 * Secure messaging/chat channels between front-desk reception and other clinical & administrative departments.
 * Features:
 * - Single functional Staff / Department dropdown filter (Doctors, Nurses, Pharmacy, Laboratory, Radiology, Billing, Admissions, etc.)
 * - Search conversation field combined with department filter
 * - Real-time chat messaging with timestamps, unread badges, and auto-scroll
 * - Quick coordination templates bar
 * - Secure new communication channel modal
 */

window.MedoraMessagesPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const conversations = (store && store.getFacilityConversations) ? store.getFacilityConversations() : [];

    let selectedConvId = conversations[0] ? conversations[0].id : null;
    let searchQuery = '';
    let selectedDepartment = 'All Staff & Departments';

    function matchDepartment(c, targetDept) {
      if (!targetDept || targetDept === 'All Staff & Departments' || targetDept === 'All Staff') {
        return true;
      }

      const cat = (c.category || '').toLowerCase();
      const role = (c.role || '').toLowerCase();
      const dept = (c.department || '').toLowerCase();
      const name = (c.contactName || '').toLowerCase();
      const t = targetDept.toLowerCase();

      if (t === 'doctors') {
        return cat === 'doctors' || role.includes('doctor') || role.includes('physician') || role.includes('surgeon') || name.startsWith('dr.') || dept.includes('medicine') || dept.includes('cardio') || dept.includes('ortho') || dept.includes('pediatr') || dept.includes('family');
      }
      if (t === 'nurses' || t === 'nursing') {
        return cat === 'nursing' || cat === 'nurses' || role.includes('nurse') || role.includes('sister') || name.includes('sister') || name.includes('nurse') || dept.includes('triage') || dept.includes('nurs');
      }
      if (t.includes('pharmacy') || t.includes('pharmacist')) {
        return cat === 'pharmacy' || role.includes('pharm') || role.includes('dispens') || name.includes('pharmacy') || name.includes('pharmacist') || dept.includes('pharm') || dept.includes('dispensary');
      }
      if (t === 'laboratory') {
        return cat === 'laboratory' || role.includes('lab') || role.includes('phlebotom') || role.includes('patholog') || name.includes('laboratory') || name.includes('phlebotomy') || dept.includes('lab') || dept.includes('pathology') || dept.includes('diagnostic');
      }
      if (t.includes('radiology') || t.includes('imaging')) {
        return cat === 'radiology' || role.includes('radiolog') || role.includes('imaging') || dept.includes('radiology') || dept.includes('imaging') || dept.includes('x-ray') || dept.includes('ultrasound');
      }
      if (t.includes('billing') || t.includes('cashier')) {
        return cat === 'billing' || role.includes('billing') || role.includes('cashier') || role.includes('finance') || role.includes('revenue') || name.includes('cashier') || name.includes('billing') || dept.includes('finance') || dept.includes('billing') || dept.includes('account');
      }
      if (t === 'admissions') {
        return cat === 'admissions' || role.includes('admission') || name.includes('admission') || dept.includes('admission');
      }
      if (t.includes('bed management') || t.includes('ward control')) {
        return cat === 'admissions' || cat === 'bed management' || name.includes('bed') || name.includes('ward') || dept.includes('admissions office') || dept.includes('bed placement');
      }
      if (t.includes('triage') || t.includes('emergency')) {
        return role.includes('triage') || role.includes('emergency') || role.includes('trauma') || name.includes('triage') || name.includes('emergency') || name.includes('trauma') || dept.includes('triage') || dept.includes('emergency') || dept.includes('trauma');
      }
      if (t.includes('reception')) {
        return cat === 'reception' || role.includes('reception') || role.includes('front desk') || name.includes('reception') || name.includes('front desk') || dept.includes('reception') || dept.includes('patient services');
      }
      if (t.includes('care coordination')) {
        return cat === 'care coordination' || role.includes('coordination') || name.includes('coordinator') || dept.includes('coordination') || dept.includes('care program');
      }
      if (t.includes('administration') || t.includes('hospital administration')) {
        return cat === 'administration' || role.includes('admin') || role.includes('supervisor') || role.includes('lead') || dept.includes('administration') || dept.includes('management');
      }
      if (t.includes('it') || t.includes('technical support')) {
        return cat === 'it' || cat === 'support' || role.includes('technical') || role.includes('support') || role.includes('it') || dept.includes('it') || dept.includes('technical');
      }

      return false;
    }

    function getFilteredConversations() {
      return conversations.filter(c => {
        // Department Dropdown filter
        if (selectedDepartment !== 'All Staff & Departments' && !matchDepartment(c, selectedDepartment)) {
          return false;
        }

        // Search Query
        if (searchQuery) {
          const q = searchQuery.toLowerCase().trim();
          const matchName = (c.contactName || '').toLowerCase().includes(q);
          const matchRole = (c.role || '').toLowerCase().includes(q);
          const matchDept = (c.department || '').toLowerCase().includes(q);
          const matchCat = (c.category || '').toLowerCase().includes(q);
          const matchMsg = (c.lastMessage || '').toLowerCase().includes(q);
          const matchHistory = (c.messages || []).some(m => (m.text || '').toLowerCase().includes(q));

          if (!matchName && !matchRole && !matchDept && !matchCat && !matchMsg && !matchHistory) {
            return false;
          }
        }

        return true;
      });
    }

    function getSelectedConv(filtered) {
      if (selectedConvId && filtered.some(c => c.id === selectedConvId)) {
        return filtered.find(c => c.id === selectedConvId);
      }
      return filtered[0] || null;
    }

    function updateView() {
      const filtered = getFilteredConversations();
      const currentConv = getSelectedConv(filtered);

      container.innerHTML = `
        <div class="page-header" style="margin-bottom:14px;">
          <div class="page-title-group">
            <h1 class="page-title">Internal Communications</h1>
            <p class="page-subtitle">Secure messaging and chat channels between front desk reception and clinical/administrative care teams.</p>
          </div>
          <div class="page-header-actions" style="display:flex; gap:8px;">
            <button class="btn btn-primary" id="btn-new-conversation">
              ${icons.get('plus')} New Secure Channel
            </button>
          </div>
        </div>

        <!-- Security & Compliance Banner -->
        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:14px; font-size:12px; color:#166534; display:flex; align-items:center; gap:10px;">
          ${icons.get('shieldCheck')}
          <span><strong>SECURE CLINICAL COMMUNICATION:</strong> Real-time inter-departmental chat channels are encrypted with full audit logging for patient privacy and healthcare workflow compliance.</span>
        </div>

        <!-- Chat Container -->
        <div class="chat-container">
          <!-- Left: Contacts Sidebar (Staff / Department Dropdown + Search + Filtered Conversation List) -->
          <div class="chat-contacts-list">
            <div style="padding:14px 12px; border-bottom:1px solid var(--border-color); background:#FFFFFF; display:flex; flex-direction:column; gap:10px;">
              <!-- Staff / Department Dropdown -->
              <div>
                <label for="chat-dept-select" class="form-label" style="font-size:12px; font-weight:600; color:var(--text-secondary); margin-bottom:5px; display:block;">
                  Staff / Department
                </label>
                <select class="form-control" id="chat-dept-select" style="width:100%; height:38px; font-size:13px; font-weight:500;">
                  <option value="All Staff & Departments" ${selectedDepartment === 'All Staff & Departments' ? 'selected' : ''}>All Staff & Departments</option>
                  <option value="Doctors" ${selectedDepartment === 'Doctors' ? 'selected' : ''}>Doctors</option>
                  <option value="Nurses" ${selectedDepartment === 'Nurses' ? 'selected' : ''}>Nurses</option>
                  <option value="Pharmacy / Pharmacists" ${selectedDepartment === 'Pharmacy / Pharmacists' ? 'selected' : ''}>Pharmacy / Pharmacists</option>
                  <option value="Laboratory" ${selectedDepartment === 'Laboratory' ? 'selected' : ''}>Laboratory</option>
                  <option value="Radiology & Imaging" ${selectedDepartment === 'Radiology & Imaging' ? 'selected' : ''}>Radiology & Imaging</option>
                  <option value="Billing & Cashier" ${selectedDepartment === 'Billing & Cashier' ? 'selected' : ''}>Billing & Cashier</option>
                  <option value="Admissions" ${selectedDepartment === 'Admissions' ? 'selected' : ''}>Admissions</option>
                  <option value="Bed Management & Ward Control" ${selectedDepartment === 'Bed Management & Ward Control' ? 'selected' : ''}>Bed Management & Ward Control</option>
                  <option value="Triage & Emergency Department" ${selectedDepartment === 'Triage & Emergency Department' ? 'selected' : ''}>Triage & Emergency Department</option>
                  <option value="Reception Staff" ${selectedDepartment === 'Reception Staff' ? 'selected' : ''}>Reception Staff</option>
                  <option value="Care Coordination Team" ${selectedDepartment === 'Care Coordination Team' ? 'selected' : ''}>Care Coordination Team</option>
                  <option value="Hospital Administration" ${selectedDepartment === 'Hospital Administration' ? 'selected' : ''}>Hospital Administration</option>
                  <option value="IT & Technical Support" ${selectedDepartment === 'IT & Technical Support' ? 'selected' : ''}>IT & Technical Support</option>
                </select>
              </div>

              <!-- Search Conversations Field -->
              <div class="search-box" style="width:100%;">
                ${icons.get('search')}
                <input type="text" 
                       class="form-control" 
                       id="chat-search-input" 
                       style="width:100%; height:38px; font-size:13px;"
                       placeholder="Search conversations or staff..." 
                       value="${searchQuery}" />
              </div>
            </div>

            <!-- Filtered Conversation List -->
            <div id="chat-contact-items-wrapper">
              ${filtered.length === 0 ? `
                <div style="padding:32px 16px; text-align:center; color:var(--text-muted); font-size:12.5px;">
                  <div style="margin-bottom:8px; opacity:0.6;">${icons.get('messageSquare')}</div>
                  <div>No conversations found for <strong>${selectedDepartment}</strong>.</div>
                  <div style="font-size:11.5px; color:var(--text-secondary); margin-top:4px;">Try another department or start a new secure channel.</div>
                  <div style="margin-top:14px;">
                    <button class="btn btn-secondary btn-sm" onclick="window.MedoraActions.openNewConversationModal('${selectedDepartment}')">
                      ${icons.get('plus')} Start Secure Channel
                    </button>
                  </div>
                </div>
              ` : filtered.map(c => {
                const isSelected = currentConv && c.id === currentConv.id;
                const catBadge = c.category || 'Department';
                const unreadBadge = c.unread > 0 ? `<span class="badge badge-critical" style="font-size:9.5px; padding:1px 5px; border-radius:10px;">${c.unread}</span>` : '';

                return `
                  <div class="chat-contact-item ${isSelected ? 'active' : ''}" data-conv-id="${c.id}" style="cursor:pointer;">
                    <div class="chat-contact-avatar">
                      ${c.avatarInitials || 'MD'}
                    </div>
                    <div style="flex:1; min-width:0;">
                      <div style="display:flex; justify-content:space-between; align-items:baseline;">
                        <span class="chat-contact-name">${c.contactName}</span>
                        <div style="display:flex; align-items:center; gap:4px;">
                          ${unreadBadge}
                          <span style="font-size:10.5px; color:var(--text-muted);">${c.time}</span>
                        </div>
                      </div>
                      <div style="display:flex; align-items:center; gap:6px; margin:2px 0;">
                        <span class="badge badge-neutral" style="font-size:9.5px; padding:1px 5px;">${catBadge}</span>
                        <span class="chat-contact-role" style="margin:0; font-size:11px; color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${c.role}</span>
                      </div>
                      <div class="chat-contact-preview" style="font-size:11.5px; color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${c.lastMessage}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Right: Active Chat Conversation Area -->
          <div class="chat-conversation-area">
            ${currentConv ? `
              <div class="chat-header">
                <div style="display:flex; align-items:center; gap:12px;">
                  <div class="chat-contact-avatar" style="width:40px; height:40px; font-size:14px;">
                    ${currentConv.avatarInitials || 'MD'}
                  </div>
                  <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <span style="font-size:14.5px; font-weight:700; color:var(--text-primary);">${currentConv.contactName}</span>
                      <span class="badge badge-neutral" style="font-size:10.5px;">${currentConv.category || 'Department'}</span>
                    </div>
                    <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                      ${currentConv.role} • ${currentConv.department || 'Clinical Care Team'}
                    </div>
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:12px;">
                  <span style="font-size:11.5px; color:var(--success-text); display:flex; align-items:center; gap:6px;">
                    <span class="pulse-indicator"></span> Active Station
                  </span>
                  <button class="btn btn-secondary btn-sm" id="btn-quick-templates" title="Insert Quick Coordination Template">
                    ${icons.get('clock')} Quick Templates
                  </button>
                </div>
              </div>

              <!-- Quick Communication Templates Bar (Collapsible / Shortcut) -->
              <div id="quick-templates-bar" style="display:none; background:#F8FAFC; border-bottom:1px solid #E2E8F0; padding:8px 14px; gap:6px; flex-wrap:wrap; align-items:center;">
                <span style="font-size:11px; font-weight:600; color:#64748B;">Quick Send:</span>
                <button class="badge badge-neutral template-pill" style="cursor:pointer; border:1px solid #CBD5E1;" data-text="Patient Marcus Vance is registered and waiting in the main reception lounge.">
                  Patient Arrived & Waiting
                </button>
                <button class="badge badge-neutral template-pill" style="cursor:pointer; border:1px solid #CBD5E1;" data-text="Urgent specimen draw required for walk-in patient at Triage Station.">
                  Urgent Lab Specimen
                </button>
                <button class="badge badge-neutral template-pill" style="cursor:pointer; border:1px solid #CBD5E1;" data-text="Cashier settlement complete. Prescription co-pay has been settled.">
                  Co-pay Settled
                </button>
                <button class="badge badge-neutral template-pill" style="cursor:pointer; border:1px solid #CBD5E1;" data-text="Doctor schedule delayed by 20 mins; waiting queue advised.">
                  Schedule Delay Advisory
                </button>
              </div>

              <div class="chat-messages-history" id="chat-messages-history">
                ${(currentConv.messages || []).map(m => `
                  <div class="chat-bubble ${m.incoming || !m.fromMe ? 'bubble-incoming' : 'bubble-outgoing'}">
                    <div style="font-size:10.5px; font-weight:600; opacity:0.8; margin-bottom:3px;">${m.sender}</div>
                    <div>${m.text}</div>
                    <div class="chat-bubble-time">${m.time}</div>
                  </div>
                `).join('')}
              </div>

              <form class="chat-input-bar" id="chat-send-form">
                <button type="button" class="btn-icon-only" id="chat-attach-btn" title="Attach Patient Reference or Slip">
                  ${icons.get('paperclip')}
                </button>
                <input type="text" 
                       class="form-control" 
                       id="chat-text-input" 
                       placeholder="Type a secure administrative message to ${currentConv.contactName}..." 
                       autocomplete="off" 
                       required />
                <button type="submit" class="btn btn-primary" style="height:36px; padding:0 16px; display:flex; align-items:center; gap:6px;">
                  ${icons.get('send')} Send
                </button>
              </form>
            ` : `
              <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; color:var(--text-muted); padding:36px; text-align:center;">
                <div style="font-size:36px; opacity:0.4; margin-bottom:12px;">${icons.get('messageSquare')}</div>
                <p style="margin-top:4px; font-size:15px; font-weight:600; color:var(--text-primary);">No conversations found in ${selectedDepartment}.</p>
                <p style="font-size:12px; color:var(--text-secondary); margin-top:4px; max-width:320px;">Select another staff department from the dropdown or initiate a new secure communication line.</p>
                <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="window.MedoraActions.openNewConversationModal('${selectedDepartment}')">
                  ${icons.get('plus')} Start Secure Chat
                </button>
              </div>
            `}
          </div>
        </div>
      `;

      attachEvents();
    }

    function attachEvents() {
      // Department Dropdown Filter
      const deptSelect = document.getElementById('chat-dept-select');
      if (deptSelect) {
        deptSelect.onchange = (e) => {
          selectedDepartment = e.target.value;
          updateView();
        };
      }

      // Search input
      const searchInput = document.getElementById('chat-search-input');
      if (searchInput) {
        searchInput.oninput = (e) => {
          searchQuery = e.target.value;
          updateView();
        };
      }

      // Contact item selection
      document.querySelectorAll('.chat-contact-item').forEach(item => {
        item.onclick = (e) => {
          selectedConvId = e.currentTarget.getAttribute('data-conv-id');
          // Clear unread count on selection if present
          const conv = conversations.find(c => c.id === selectedConvId);
          if (conv && conv.unread > 0) {
            conv.unread = 0;
            if (store.save) store.save();
          }
          updateView();
          scrollChatToBottom();
        };
      });

      // Quick templates toggle
      const templateToggleBtn = document.getElementById('btn-quick-templates');
      const templatesBar = document.getElementById('quick-templates-bar');
      if (templateToggleBtn && templatesBar) {
        templateToggleBtn.onclick = () => {
          const isShown = templatesBar.style.display !== 'none';
          templatesBar.style.display = isShown ? 'none' : 'flex';
        };
      }

      // Quick template pills
      document.querySelectorAll('.template-pill').forEach(pill => {
        pill.onclick = (e) => {
          const msg = e.currentTarget.getAttribute('data-text');
          const input = document.getElementById('chat-text-input');
          if (input) {
            input.value = msg;
            input.focus();
          }
        };
      });

      // Send message form
      const sendForm = document.getElementById('chat-send-form');
      if (sendForm) {
        sendForm.onsubmit = (e) => {
          e.preventDefault();
          const textInput = document.getElementById('chat-text-input');
          const text = textInput ? textInput.value.trim() : '';
          if (text && selectedConvId) {
            store.sendMessage(selectedConvId, text);
            textInput.value = '';
            updateView();
            scrollChatToBottom();

            // Refresh view when fictional auto-reply comes in after 1.5s
            setTimeout(() => {
              updateView();
              scrollChatToBottom();
            }, 1600);
          }
        };
      }

      // New conversation button
      const newConvBtn = document.getElementById('btn-new-conversation');
      if (newConvBtn) {
        newConvBtn.onclick = () => window.MedoraActions.openNewConversationModal(selectedDepartment);
      }

      // Attach button
      const attachBtn = document.getElementById('chat-attach-btn');
      if (attachBtn) {
        attachBtn.onclick = () => {
          components.showToast('Attaching current patient verification reference to chat.', 'info');
          const textInput = document.getElementById('chat-text-input');
          if (textInput) {
            textInput.value = `[Patient Intake Reference: Marcus Vance • MRN-10294] Checked in at reception desk.`;
            textInput.focus();
          }
        };
      }

      scrollChatToBottom();
    }

    function scrollChatToBottom() {
      const history = document.getElementById('chat-messages-history');
      if (history) {
        history.scrollTop = history.scrollHeight;
      }
    }

    updateView();
  }

  return { render };
})();
