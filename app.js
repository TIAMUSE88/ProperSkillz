// Keep interactions small and usable without a server.
document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector(".menu-toggle");
  const menu = document.getElementById("main-links");

  if (menuButton && menu) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menu.classList.toggle("is-open", !isOpen);
      menuButton.textContent = isOpen ? "Menu" : "Close";
    });
  }

  const skillSearch = document.getElementById("skill-search");
  const skillCards = [...document.querySelectorAll(".skill-card")];
  const skillEmpty = document.getElementById("skills-empty");
  const skillFilterButtons = [...document.querySelectorAll("[data-skill-filter]")];
  let selectedSkillCategory = "all";

  function filterSkills() {
    if (!skillCards.length) return;
    const query = (skillSearch?.value || "").trim().toLowerCase();
    let visibleCount = 0;
    skillCards.forEach((card) => {
      const matchesText = (card.dataset.search || card.textContent).toLowerCase().includes(query);
      const matchesCategory = selectedSkillCategory === "all" || card.dataset.category === selectedSkillCategory;
      card.hidden = !(matchesText && matchesCategory);
      if (!card.hidden) visibleCount += 1;
    });
    if (skillEmpty) skillEmpty.hidden = visibleCount !== 0;
  }

  if (skillSearch) skillSearch.addEventListener("input", filterSkills);
  skillFilterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      selectedSkillCategory = button.dataset.skillFilter || "all";
      skillFilterButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      filterSkills();
    });
  });

  const profileSearch = document.getElementById("profile-search");
  const profileCards = [...document.querySelectorAll(".person-card")];
  const profileEmpty = document.getElementById("profiles-empty");

  if (profileSearch && profileCards.length) {
    profileSearch.addEventListener("input", () => {
      const query = profileSearch.value.trim().toLowerCase();
      let visibleCount = 0;
      profileCards.forEach((card) => {
        card.hidden = !(card.dataset.search || card.textContent).toLowerCase().includes(query);
        if (!card.hidden) visibleCount += 1;
      });
      if (profileEmpty) profileEmpty.hidden = visibleCount !== 0;
    });
  }

  const profileForm = document.getElementById("profile-form");
  const profilePreview = document.getElementById("profile-preview");
  const profileStatus = document.getElementById("profile-status");
  const clearProfileButton = document.getElementById("clear-profile");
  const previewProfileButton = document.getElementById("preview-profile");
  const evidenceItems = document.getElementById("evidence-items");
  const evidenceTemplate = document.getElementById("evidence-template");
  const addEvidenceButton = document.getElementById("add-evidence");
  const skillBuilderSearch = document.getElementById("skill-search-builder");
  const skillCategory = document.getElementById("skill-category");
  const skillSearchEmpty = document.getElementById("skill-search-empty");
  const progress = document.getElementById("profile-progress");
  const progressValue = document.getElementById("completion-value");
  const profileStorageKey = "proper-skills-profile-draft";

  function readProfileDraft() {
    try {
      return JSON.parse(localStorage.getItem(profileStorageKey) || "null");
    } catch {
      return null;
    }
  }

  function addSkillLevelControl(label) {
    const checkbox = label.querySelector('input[name="skills"]');
    if (!checkbox || label.querySelector(".skill-level")) return;
    const select = document.createElement("select");
    select.className = "select-input skill-level";
    select.setAttribute("aria-label", `${checkbox.value} proficiency (optional)`);
    select.innerHTML = '<option value="">Level (optional)</option><option>Beginner</option><option>Developing</option><option>Confident</option><option>Experienced</option>';
    select.addEventListener("change", updateFromForm);
    label.append(select);
    select.hidden = !checkbox.checked;
    checkbox.addEventListener("change", () => {
      select.hidden = !checkbox.checked;
      if (!checkbox.checked) select.value = "";
      updateFromForm();
    });
  }

  document.querySelectorAll("#builder-skills .check-option").forEach(addSkillLevelControl);

  function filterBuilderSkills() {
    const labels = [...document.querySelectorAll("#builder-skills .check-option")];
    const query = (skillBuilderSearch?.value || "").trim().toLowerCase();
    const category = skillCategory?.value || "all";
    let visible = 0;
    labels.forEach((label) => {
      const matchesText = label.textContent.toLowerCase().includes(query);
      const matchesCategory = category === "all" || label.dataset.skillCategory === category;
      label.hidden = !(matchesText && matchesCategory);
      if (!label.hidden) visible += 1;
    });
    if (skillSearchEmpty) skillSearchEmpty.hidden = visible !== 0;
  }

  skillBuilderSearch?.addEventListener("input", filterBuilderSkills);
  skillCategory?.addEventListener("change", filterBuilderSkills);

  function addEvidenceItem(item = {}) {
    if (!evidenceTemplate || !evidenceItems) return;
    const fragment = evidenceTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".evidence-item");
    const field = (selector) => card.querySelector(selector);
    const id = item.id || `evidence-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    field(".evidence-item-legend").textContent = item.title || "Evidence item";

    [
      [".evidence-title", "title"],
      [".evidence-kind", "kind"],
      [".evidence-description", "description"],
      [".evidence-link", "link"],
      [".evidence-related", "related"],
      [".evidence-date", "completionDate"]
    ].forEach(([selector, key]) => {
      const input = field(selector);
      const label = card.querySelector(`.${selector.slice(1)}-label`);
      input.id = `${id}-${key}`;
      if (label) label.htmlFor = input.id;
      input.value = item[key] || "";
    });

    const fileInput = field(".evidence-file");
    fileInput.id = `${id}-file`;
    card.querySelector(".evidence-file-label").htmlFor = fileInput.id;
    fileInput.dataset.fileName = item.fileName || "";
    fileInput.dataset.fileType = item.fileType || "";
    fileInput.dataset.fileData = item.fileData || "";
    field(".evidence-public").checked = item.isPublic === true;
    card.dataset.evidenceId = id;
    card.querySelector(".evidence-public-option input").id = `${id}-public`;
    card.querySelector(".evidence-public-option span").textContent = "Allow this evidence to be public when secure profile publishing is available";
    card.querySelector(".evidence-public-option").setAttribute("for", `${id}-public`);
    if (item.fileName) card.querySelector(".evidence-file-status").textContent = `Attached in this browser draft: ${item.fileName}`;
    evidenceItems.append(fragment);
  }

  function collectProfile() {
    if (!profileForm) return {};
    const formData = new FormData(profileForm);
    const skills = [...profileForm.querySelectorAll('input[name="skills"]:checked')].map((checkbox) => {
      const level = checkbox.closest(".check-option")?.querySelector(".skill-level")?.value || "";
      return { name: checkbox.value, level };
    });

    const evidence = [...(evidenceItems?.querySelectorAll(".evidence-item") || [])].map((card) => ({
      title: card.querySelector(".evidence-title").value.trim(),
      kind: card.querySelector(".evidence-kind").value,
      description: card.querySelector(".evidence-description").value.trim(),
      link: card.querySelector(".evidence-link").value.trim(),
      related: card.querySelector(".evidence-related").value.trim(),
      completionDate: card.querySelector(".evidence-date")?.value || "",
      id: card.querySelector(".evidence-title").closest(".evidence-item").dataset.evidenceId || "",
      isPublic: card.querySelector(".evidence-public").checked,
      fileName: card.querySelector(".evidence-file").dataset.fileName || "",
      fileType: card.querySelector(".evidence-file").dataset.fileType || "",
      fileData: card.querySelector(".evidence-file").dataset.fileData || ""
    })).filter((item) => item.title || item.description || item.link || item.fileName);

    return {
      name: String(formData.get("name") || "").trim(),
      location: String(formData.get("location") || "").trim(),
      headline: String(formData.get("headline") || "").trim(),
      skills,
      customSkills: String(formData.get("customSkills") || "").trim(),
      about: String(formData.get("about") || "").trim(),
      projects: String(formData.get("projects") || "").trim(),
      training: String(formData.get("training") || "").trim(),
      workSamples: String(formData.get("workSamples") || "").trim(),
      goals: String(formData.get("goals") || "").trim(),
      industries: formData.getAll("industries"),
      interests: String(formData.get("interests") || "").trim(),
      roles: String(formData.get("roles") || "").trim(),
      opportunities: formData.getAll("opportunities"),
      evidence
    };
  }

  function appendTextSection(parent, title, text) {
    if (!text) return;
    const section = document.createElement("section");
    section.className = "profile-preview-section";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    section.append(heading, paragraph);
    parent.append(section);
  }

  function appendTagSection(parent, title, values) {
    if (!values?.length) return;
    const section = document.createElement("section");
    section.className = "profile-preview-section";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const tags = document.createElement("div");
    tags.className = "tag-list";
    values.forEach((value) => {
      const tag = document.createElement("span");
      tag.className = "tag tag--purple";
      tag.textContent = value;
      tags.append(tag);
    });
    section.append(heading, tags);
    parent.append(section);
  }

  function updateCompletion(profile) {
    if (!progress || !progressValue) return;
    const skillNames = (profile.skills || []).map((skill) => typeof skill === "string" ? skill : skill.name);
    const checks = [
      Boolean(profile.name),
      Boolean(profile.headline),
      skillNames.length > 0 || Boolean(profile.customSkills),
      Boolean(profile.about || profile.projects || profile.training || profile.workSamples || profile.evidence?.length),
      Boolean(profile.goals || profile.interests || profile.roles || profile.industries?.length || profile.opportunities?.length)
    ];
    const percent = Math.round((checks.filter(Boolean).length / checks.length) * 100);
    progress.value = percent;
    progress.textContent = `${percent}%`;
    progressValue.textContent = `${percent}%`;
  }

  function updateProfilePreview(profile) {
    if (!profilePreview) return;
    profilePreview.replaceChildren();

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.style.marginTop = "20px";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = profile.name
      ? profile.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
      : "PS";

    const name = document.createElement("p");
    name.className = "preview-name";
    name.textContent = profile.name || "Your name will appear here";
    const headline = document.createElement("p");
    headline.textContent = profile.headline || "Add a headline and a few strengths to start shaping your profile.";
    profilePreview.append(avatar, name, headline);

    if (profile.location) {
      const location = document.createElement("p");
      location.className = "help-text";
      location.textContent = profile.location;
      profilePreview.append(location);
    }

    const selectedSkills = (profile.skills || []).map((skill) => {
      if (typeof skill === "string") return skill;
      return skill.level ? `${skill.name} · ${skill.level}` : skill.name;
    });
    const customSkills = (profile.customSkills || "").split(",").map((skill) => skill.trim()).filter(Boolean);
    appendTagSection(profilePreview, "Skills", [...new Set([...selectedSkills, ...customSkills])]);
    appendTextSection(profilePreview, "Experience", profile.about);
    appendTextSection(profilePreview, "Projects", profile.projects);
    appendTextSection(profilePreview, "Certificates and training", profile.training);
    appendTextSection(profilePreview, "Work samples", profile.workSamples);

    (profile.evidence || []).forEach((item) => {
      if (!item.title && !item.description && !item.fileName) return;
      const section = document.createElement("section");
      section.className = "profile-preview-section preview-evidence-card";
      const heading = document.createElement("h3");
      heading.textContent = item.title || item.kind || "Evidence";
      const type = document.createElement("span");
      type.className = "tag";
      type.textContent = item.kind || "Evidence";
      section.append(heading, type);
      if (item.completionDate) {
        const date = document.createElement("p");
        date.className = "help-text";
        date.textContent = `Completed ${item.completionDate}`;
        section.append(date);
      }
      if (item.description) {
        const description = document.createElement("p");
        description.textContent = item.description;
        section.append(description);
      }
      if (item.related) {
        const related = document.createElement("p");
        related.className = "help-text";
        related.textContent = `Related skills: ${item.related}`;
        section.append(related);
      }
      if (item.fileName) {
        const file = document.createElement("p");
        file.className = "help-text";
        file.textContent = `Attached in this browser draft: ${item.fileName}`;
        section.append(file);
      }
      if (item.link) {
        try {
          const url = new URL(item.link);
          if (url.protocol === "http:" || url.protocol === "https:") {
            const link = document.createElement("a");
            link.href = url.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Open evidence link";
            section.append(link);
          }
        } catch {
          // Invalid or incomplete links remain visible in the form for correction.
        }
      }
      const privacy = document.createElement("p");
      privacy.className = "help-text";
      privacy.textContent = item.isPublic ? "Marked for public sharing when publishing is available" : "Private evidence";
      section.append(privacy);
      profilePreview.append(section);
    });

    appendTagSection(profilePreview, "Industries", profile.industries || []);
    appendTagSection(profilePreview, "Career interests", (profile.interests || "").split(",").map((item) => item.trim()).filter(Boolean));
    appendTagSection(profilePreview, "Roles you are working towards", (profile.roles || "").split(",").map((item) => item.trim()).filter(Boolean));
    appendTagSection(profilePreview, "Opportunity types", profile.opportunities || []);
    appendTextSection(profilePreview, "Career goals", profile.goals);

    if (!selectedSkills.length && !customSkills.length && !profile.about && !profile.projects && !profile.training && !profile.workSamples && !profile.goals && !profile.evidence?.length) {
      const guidance = document.createElement("p");
      guidance.className = "help-text";
      guidance.textContent = "Your skills, evidence and career direction will appear here as you add them.";
      profilePreview.append(guidance);
    }
    updateCompletion(profile);
  }

  function updateFromForm() {
    updateProfilePreview(collectProfile());
  }

  function fillProfileForm(profile) {
    if (!profileForm || !profile) return;
      ["name", "location", "headline", "about", "projects", "training", "workSamples", "references", "goals", "customSkills", "interests", "roles"].forEach((fieldName) => {
      const field = profileForm.elements.namedItem(fieldName);
      if (field) field.value = profile[fieldName] || "";
    });

    const savedSkills = new Map((profile.skills || []).map((skill) => typeof skill === "string" ? [skill, ""] : [skill.name, skill.level || ""]));
    profileForm.querySelectorAll('input[name="skills"]').forEach((checkbox) => {
      checkbox.checked = savedSkills.has(checkbox.value);
      const level = checkbox.closest(".check-option")?.querySelector(".skill-level");
      if (level) {
        level.value = savedSkills.get(checkbox.value) || "";
        level.hidden = !checkbox.checked;
      }
    });

    ["industries", "opportunities"].forEach((fieldName) => {
      const selected = new Set(profile[fieldName] || []);
      profileForm.querySelectorAll(`[name="${fieldName}"]`).forEach((input) => {
        input.selected = selected.has(input.value);
        input.checked = selected.has(input.value);
      });
    });

    (profile.evidence || []).forEach(addEvidenceItem);
    updateProfilePreview(collectProfile());
  }

  if (profileForm) {
    const savedProfile = readProfileDraft();
    if (savedProfile) fillProfileForm(savedProfile);
    else updateProfilePreview({});

    profileForm.addEventListener("input", updateFromForm);
    profileForm.addEventListener("change", updateFromForm);

    addEvidenceButton?.addEventListener("click", () => {
      addEvidenceItem();
      const newest = evidenceItems?.lastElementChild;
      newest?.querySelector(".evidence-title")?.focus();
      updateFromForm();
    });

    evidenceItems?.addEventListener("click", (event) => {
      const removeButton = event.target.closest(".remove-evidence");
      if (!removeButton) return;
      removeButton.closest(".evidence-item")?.remove();
      updateFromForm();
    });

    evidenceItems?.addEventListener("change", (event) => {
      const fileInput = event.target.closest(".evidence-file");
      if (!fileInput || !fileInput.files?.[0]) return;
      const file = fileInput.files[0];
      const status = fileInput.closest(".evidence-item").querySelector(".evidence-file-status");
      if (file.size > 1.5 * 1024 * 1024) {
        fileInput.value = "";
        status.textContent = "That file is over 1.5 MB. Choose a smaller file or add a link instead.";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        fileInput.dataset.fileName = file.name;
        fileInput.dataset.fileType = file.type || "application/octet-stream";
        fileInput.dataset.fileData = String(reader.result || "");
        status.textContent = `Attached in this browser draft: ${file.name}`;
        updateFromForm();
      };
      reader.onerror = () => {
        status.textContent = "This file could not be read. Try another file or add a link instead.";
      };
      reader.readAsDataURL(file);
    });

    profileForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const profile = collectProfile();
      try {
        localStorage.setItem(profileStorageKey, JSON.stringify(profile));
        updateProfilePreview(profile);
        if (profileStatus) profileStatus.textContent = "Draft saved on this device. Your profile is still private.";
      } catch {
        if (profileStatus) profileStatus.textContent = "This browser could not save the draft. Large files may exceed its storage limit. You can still use the preview.";
      }
    });
  }

  previewProfileButton?.addEventListener("click", () => {
    updateProfilePreview(collectProfile());
    profilePreview?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    profilePreview?.setAttribute("tabindex", "-1");
    profilePreview?.focus({ preventScroll: true });
    if (profileStatus) profileStatus.textContent = "Preview updated. Your profile remains private and has not been published.";
  });

  if (clearProfileButton && profileForm) {
    clearProfileButton.addEventListener("click", () => {
      profileForm.reset();
      evidenceItems?.replaceChildren();
      document.querySelectorAll(".skill-level").forEach((select) => {
        select.value = "";
        select.hidden = true;
      });
      try {
        localStorage.removeItem(profileStorageKey);
      } catch {
        // The form can still be cleared if browser storage is unavailable.
      }
      updateProfilePreview({});
      if (profileStatus) profileStatus.textContent = "Your profile draft has been cleared.";
    });
  }

  // Workspace tools share the existing private browser draft.
  const workspace = document.getElementById("workspace-dashboard");
  if (workspace) {
    const evidenceForm = document.getElementById("workspace-evidence-form");
    const evidenceList = document.getElementById("workspace-evidence-list");
    const evidenceFilter = document.getElementById("workspace-evidence-filter");
    const evidenceFormStatus = document.getElementById("workspace-evidence-form-status");
    const externalForm = document.getElementById("external-profile-form");
    const externalList = document.getElementById("workspace-external-list");
    const externalStatus = document.getElementById("workspace-external-status");
    const externalStorageKey = "proper-skills-external-profiles";
    const maximumFileSize = 1.5 * 1024 * 1024;
    let workspaceProfile = readProfileDraft() || { evidence: [] };
    let evidenceEditingId = "";

    function safeReadExternalProfiles() {
      try {
        const saved = JSON.parse(localStorage.getItem(externalStorageKey) || "[]");
        return Array.isArray(saved) ? saved : [];
      } catch {
        return [];
      }
    }

    function saveWorkspaceProfile(nextProfile) {
      try {
        localStorage.setItem(profileStorageKey, JSON.stringify(nextProfile));
        workspaceProfile = nextProfile;
        return true;
      } catch {
        return false;
      }
    }

    function makeTag(text, tone = "purple") {
      const tag = document.createElement("span");
      tag.className = tone === "green" ? "tag tag--green" : "tag tag--purple";
      tag.textContent = text;
      return tag;
    }

    function splitValues(text) {
      return String(text || "").split(",").map((item) => item.trim()).filter(Boolean);
    }

    function addTags(container, values) {
      if (!container) return;
      container.replaceChildren();
      const cleanValues = [...new Set((values || []).filter(Boolean))];
      if (!cleanValues.length) {
        const empty = document.createElement("span");
        empty.className = "workspace-empty-copy";
        empty.textContent = "Nothing added yet.";
        container.append(empty);
        return;
      }
      cleanValues.forEach((value, index) => container.append(makeTag(value, index % 2 ? "green" : "purple")));
    }

    function addText(container, value, fallback) {
      if (!container) return;
      container.replaceChildren();
      const paragraph = document.createElement("p");
      paragraph.textContent = value || fallback;
      if (!value) paragraph.className = "workspace-empty-copy";
      container.append(paragraph);
    }

    function profileSkillEntries(profile) {
      const selected = (profile.skills || []).map((item) => {
        if (typeof item === "string") return item;
        return item.level ? `${item.name} · ${item.level}` : item.name;
      });
      return [...new Set([...selected, ...splitValues(profile.customSkills)])];
    }

    function profileEvidence(profile) {
      return Array.isArray(profile.evidence) ? profile.evidence : [];
    }

    function renderWorkspaceProfile() {
      const skills = profileSkillEntries(workspaceProfile);
      const evidence = profileEvidence(workspaceProfile);
      const goals = [
        ...(workspaceProfile.industries || []),
        ...splitValues(workspaceProfile.interests),
        ...splitValues(workspaceProfile.roles),
        ...(workspaceProfile.opportunities || [])
      ];

      document.getElementById("workspace-skill-count").textContent = String(skills.length);
      document.getElementById("workspace-evidence-count").textContent = String(evidence.length);
      document.getElementById("workspace-goal-count").textContent = String(goals.length);

      const name = workspaceProfile.name || "";
      document.getElementById("workspace-welcome-title").textContent = name ? `Good to see you, ${name}.` : "Start with what you can do.";
      document.getElementById("workspace-name").textContent = name || "Your name";
      document.getElementById("workspace-headline").textContent = workspaceProfile.headline || "Add a headline in your profile builder.";
      document.getElementById("workspace-location").textContent = workspaceProfile.location || "";
      document.getElementById("workspace-avatar").textContent = name
        ? name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
        : "PS";

      addTags(document.getElementById("workspace-passport-skills"), skills);
      addTags(document.getElementById("workspace-skills-list"), skills);
      addTags(document.getElementById("workspace-passport-goals"), goals);
      addText(document.getElementById("workspace-passport-experience"), workspaceProfile.about, "Add experience from work, study, volunteering or life.");
      addText(document.getElementById("workspace-passport-qualifications"), workspaceProfile.training, "Courses and certificates you add will appear here.");
      addText(document.getElementById("workspace-passport-projects"), [workspaceProfile.projects, workspaceProfile.workSamples].filter(Boolean).join("\n\n"), "Your projects and work samples will appear here.");
      addText(document.getElementById("workspace-passport-references"), workspaceProfile.references, "References can be included in your profile draft.");

      addTags(document.getElementById("workspace-industries"), workspaceProfile.industries || []);
      addTags(document.getElementById("workspace-interests"), splitValues(workspaceProfile.interests));
      addTags(document.getElementById("workspace-roles"), splitValues(workspaceProfile.roles));
      addTags(document.getElementById("workspace-opportunities"), workspaceProfile.opportunities || []);

      const miniEvidence = document.getElementById("workspace-passport-evidence");
      miniEvidence.replaceChildren();
      const visibleEvidence = evidence.filter((item) => item.title || item.fileName || item.link).slice(0, 4);
      if (!visibleEvidence.length) {
        const empty = document.createElement("p");
        empty.className = "workspace-empty-copy";
        empty.textContent = "Add a project, certificate or work sample to support your skills.";
        miniEvidence.append(empty);
      } else {
        visibleEvidence.forEach((item) => {
          const row = document.createElement("div");
          row.className = "workspace-mini-evidence-item";
          const icon = document.createElement("span");
          icon.textContent = item.kind === "Certificate" ? "✓" : "↗";
          const title = document.createElement("span");
          title.textContent = item.title || item.fileName || item.kind || "Evidence";
          row.append(icon, title);
          miniEvidence.append(row);
        });
      }
    }

    function validWebUrl(value) {
      try {
        const url = new URL(value);
        return (url.protocol === "https:" || url.protocol === "http:") ? url.href : "";
      } catch {
        return "";
      }
    }

    function evidenceIcon(item) {
      if (item.kind === "Certificate") return "✓";
      if (item.kind === "PDF") return "PDF";
      if (item.kind === "Image") return "IMG";
      if (item.kind === "GitHub repository") return "GH";
      return "↗";
    }

    function createWorkspaceEmpty(message, detail) {
      const empty = document.createElement("div");
      empty.className = "workspace-empty-state";
      const icon = document.createElement("span");
      icon.className = "workspace-empty-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "↗";
      const title = document.createElement("h4");
      title.textContent = message;
      const copy = document.createElement("p");
      copy.textContent = detail;
      empty.append(icon, title, copy);
      return empty;
    }

    function renderEvidenceLibrary() {
      if (!evidenceList) return;
      const allEvidence = profileEvidence(workspaceProfile);
      const currentFilter = evidenceFilter?.value || "all";
      const filtered = allEvidence.filter((item) => currentFilter === "all" || item.kind === currentFilter);
      evidenceList.replaceChildren();

      const count = document.getElementById("workspace-evidence-list-count");
      if (count) count.textContent = `${allEvidence.length} ${allEvidence.length === 1 ? "item" : "items"}`;

      if (!filtered.length) {
        evidenceList.append(createWorkspaceEmpty(
          allEvidence.length ? "No evidence in this group." : "Your evidence goes here.",
          allEvidence.length ? "Choose another type to see your saved items." : "Add a link or attach a file to start building a useful library."
        ));
        return;
      }

      filtered.forEach((item) => {
        const card = document.createElement("article");
        card.className = "workspace-evidence-card";
        const header = document.createElement("div");
        header.className = "workspace-evidence-card-head";
        const icon = document.createElement("span");
        icon.className = "workspace-evidence-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = evidenceIcon(item);
        const main = document.createElement("div");
        main.className = "workspace-evidence-card-main";
        const title = document.createElement("h4");
        title.textContent = item.title || item.fileName || "Untitled evidence";
        const meta = document.createElement("div");
        meta.className = "workspace-evidence-meta";
        const type = document.createElement("span");
        type.textContent = item.kind || "Evidence";
        meta.append(type);
        if (item.completionDate) {
          const date = document.createElement("span");
          date.textContent = `· Completed ${item.completionDate}`;
          meta.append(date);
        }
        main.append(title, meta);
        header.append(icon, main);
        card.append(header);

        if (item.description) {
          const description = document.createElement("p");
          description.textContent = item.description;
          card.append(description);
        }
        if (item.related) {
          const related = document.createElement("p");
          related.className = "workspace-evidence-status";
          related.textContent = `Related skills: ${item.related}`;
          card.append(related);
        }

        const visibility = document.createElement("p");
        visibility.className = "workspace-evidence-status";
        visibility.textContent = item.isPublic ? "Marked for public sharing later, not public now." : "Private evidence";
        card.append(visibility);

        const actions = document.createElement("div");
        actions.className = "workspace-evidence-actions";
        const previewUrl = item.link ? validWebUrl(item.link) : "";
        const fileData = typeof item.fileData === "string" && item.fileData.startsWith("data:") ? item.fileData : "";
        if (previewUrl || fileData) {
          const preview = document.createElement("a");
          preview.href = previewUrl || fileData;
          preview.target = "_blank";
          preview.rel = "noopener noreferrer";
          preview.textContent = item.link ? "Open link" : "Preview file";
          actions.append(preview);
        }
        const edit = document.createElement("button");
        edit.type = "button";
        edit.dataset.evidenceAction = "edit";
        edit.dataset.evidenceId = item.id || "";
        edit.textContent = "Edit";
        const remove = document.createElement("button");
        remove.type = "button";
        remove.dataset.evidenceAction = "remove";
        remove.dataset.evidenceId = item.id || "";
        remove.textContent = "Remove";
        actions.append(edit, remove);
        card.append(actions);
        evidenceList.append(card);
      });
    }

    function resetEvidenceEditor() {
      evidenceForm?.reset();
      document.getElementById("workspace-evidence-id").value = "";
      document.getElementById("workspace-evidence-save").textContent = "Add evidence";
      document.getElementById("workspace-evidence-editor-title").textContent = "Add evidence";
      document.getElementById("workspace-evidence-cancel").hidden = true;
      evidenceEditingId = "";
    }

    function startEditingEvidence(id) {
      const item = profileEvidence(workspaceProfile).find((entry) => entry.id === id);
      if (!item) return;
      evidenceEditingId = id;
      document.getElementById("workspace-evidence-id").value = id;
      document.getElementById("workspace-evidence-title").value = item.title || "";
      document.getElementById("workspace-evidence-description").value = item.description || "";
      document.getElementById("workspace-evidence-kind").value = item.kind || "Project";
      document.getElementById("workspace-evidence-date").value = item.completionDate || "";
      document.getElementById("workspace-evidence-skills").value = item.related || "";
      document.getElementById("workspace-evidence-link").value = item.link || "";
      document.getElementById("workspace-evidence-public").checked = item.isPublic === true;
      document.getElementById("workspace-evidence-save").textContent = "Save changes";
      document.getElementById("workspace-evidence-editor-title").textContent = "Edit evidence";
      document.getElementById("workspace-evidence-cancel").hidden = false;
      evidenceForm.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("workspace-evidence-title").focus({ preventScroll: true });
    }

    function saveEvidenceItem(item) {
      const current = profileEvidence(workspaceProfile);
      const index = current.findIndex((entry) => entry.id === item.id);
      const nextEvidence = index >= 0
        ? current.map((entry, entryIndex) => entryIndex === index ? item : entry)
        : [...current, item];
      const nextProfile = { ...workspaceProfile, evidence: nextEvidence };
      if (!saveWorkspaceProfile(nextProfile)) {
        evidenceFormStatus.textContent = "This browser could not save that item. Try a smaller file or use a link instead.";
        return false;
      }
      evidenceFormStatus.textContent = "Saved in this browser draft.";
      renderWorkspaceProfile();
      renderEvidenceLibrary();
      return true;
    }

    evidenceForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const title = document.getElementById("workspace-evidence-title").value.trim();
      const linkField = document.getElementById("workspace-evidence-link");
      const linkText = linkField.value.trim();
      const safeLink = linkText ? validWebUrl(linkText) : "";
      const fileInput = document.getElementById("workspace-evidence-file");
      const file = fileInput.files?.[0];
      const oldItem = evidenceEditingId ? profileEvidence(workspaceProfile).find((item) => item.id === evidenceEditingId) : null;

      if (!title) {
        evidenceFormStatus.textContent = "Add a title for this evidence.";
        document.getElementById("workspace-evidence-title").focus();
        return;
      }
      if (linkText && !safeLink) {
        evidenceFormStatus.textContent = "Enter a complete http:// or https:// link.";
        linkField.focus();
        return;
      }
      if (file && file.size > maximumFileSize) {
        evidenceFormStatus.textContent = "That file is over 1.5 MB. Choose a smaller file or add a link instead.";
        fileInput.value = "";
        return;
      }
      if (file && !/^(image\/|application\/pdf|text\/plain|application\/msword|application\/vnd\.|application\/rtf)/i.test(file.type) && !/\.(pdf|doc|docx|txt|ppt|pptx|png|jpe?g|gif|webp)$/i.test(file.name)) {
        evidenceFormStatus.textContent = "Choose an image, PDF, document or work sample file.";
        fileInput.value = "";
        return;
      }

      const item = {
        id: evidenceEditingId || `workspace-evidence-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        description: document.getElementById("workspace-evidence-description").value.trim(),
        kind: document.getElementById("workspace-evidence-kind").value,
        completionDate: document.getElementById("workspace-evidence-date").value,
        related: document.getElementById("workspace-evidence-skills").value.trim(),
        link: safeLink,
        isPublic: document.getElementById("workspace-evidence-public").checked,
        fileName: oldItem?.fileName || "",
        fileType: oldItem?.fileType || "",
        fileData: oldItem?.fileData || ""
      };

      const completeSave = () => {
        if (saveEvidenceItem(item)) {
          resetEvidenceEditor();
          evidenceFormStatus.textContent = "Saved in this browser draft. This item is still private unless marked otherwise.";
        }
      };

      if (file) {
        const reader = new FileReader();
        reader.onload = () => {
          item.fileName = file.name;
          item.fileType = file.type || "application/octet-stream";
          item.fileData = String(reader.result || "");
          completeSave();
        };
        reader.onerror = () => {
          evidenceFormStatus.textContent = "This file could not be read. Try another file or add a link instead.";
        };
        reader.readAsDataURL(file);
      } else {
        completeSave();
      }
    });

    document.getElementById("workspace-evidence-cancel")?.addEventListener("click", () => {
      resetEvidenceEditor();
      evidenceFormStatus.textContent = "";
    });

    evidenceList?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-evidence-action]");
      if (!button) return;
      const id = button.dataset.evidenceId;
      if (button.dataset.evidenceAction === "edit") {
        startEditingEvidence(id);
        return;
      }
      const nextEvidence = profileEvidence(workspaceProfile).filter((item) => item.id !== id);
      if (saveWorkspaceProfile({ ...workspaceProfile, evidence: nextEvidence })) {
        renderWorkspaceProfile();
        renderEvidenceLibrary();
        evidenceFormStatus.textContent = "Evidence removed from this browser draft.";
      } else {
        evidenceFormStatus.textContent = "This browser could not update the draft.";
      }
    });

    evidenceFilter?.addEventListener("change", renderEvidenceLibrary);

    function readExternalProfiles() {
      return safeReadExternalProfiles();
    }

    function platformDetails(platform) {
      const known = {
        "GitHub": { mark: "GH", className: "github" },
        "LinkedIn": { mark: "in", className: "linkedin" },
        "Behance": { mark: "Be", className: "behance" },
        "Figma": { mark: "Fi", className: "figma" },
        "YouTube": { mark: "▶", className: "youtube" }
      };
      return known[platform] || { mark: platform.slice(0, 2).toUpperCase(), className: "custom" };
    }

    function renderExternalProfiles() {
      if (!externalList) return;
      const profiles = readExternalProfiles();
      externalList.replaceChildren();
      if (!profiles.length) {
        externalList.append(createWorkspaceEmpty("No profile links yet.", "Add a public profile, portfolio or project link when you are ready."));
        return;
      }
      profiles.forEach((profile) => {
        const card = document.createElement("article");
        card.className = "external-profile-card";
        const header = document.createElement("div");
        header.className = "external-profile-card-head";
        const details = platformDetails(profile.platform);
        const mark = document.createElement("span");
        mark.className = `platform-mark platform-mark--${details.className}`;
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = details.mark;
        const main = document.createElement("div");
        main.className = "external-profile-card-main";
        const title = document.createElement("h4");
        title.textContent = profile.platform;
        const urlText = document.createElement("p");
        urlText.textContent = profile.url;
        main.append(title, urlText);
        header.append(mark, main);
        card.append(header);

        const actions = document.createElement("div");
        actions.className = "external-profile-card-actions";
        const visit = document.createElement("a");
        visit.href = profile.url;
        visit.target = "_blank";
        visit.rel = "noopener noreferrer";
        visit.textContent = "Visit profile";
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "workspace-evidence-actions";
        remove.dataset-external-remove = profile.id;
        remove.textContent = "Remove";
        actions.append(visit, remove);
        card.append(actions);
        externalList.append(card);
      });
    }

    document.getElementById("external-platform")?.addEventListener("change", (event) => {
      const customField = document.getElementById("custom-platform-field");
      customField.hidden = event.target.value !== "Other";
      if (customField.hidden) document.getElementById("external-custom-platform").value = "";
    });

    externalForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const platformChoice = document.getElementById("external-platform").value;
      const platform = platformChoice === "Other"
        ? document.getElementById("external-custom-platform").value.trim()
        : platformChoice;
      const urlField = document.getElementById("external-profile-url");
      const safeUrl = validWebUrl(urlField.value.trim());
      if (!platform) {
        externalStatus.textContent = "Add a name for this platform.";
        document.getElementById("external-custom-platform").focus();
        return;
      }
      if (!safeUrl) {
        externalStatus.textContent = "Enter a complete http:// or https:// link.";
        urlField.focus();
        return;
      }

      const profiles = readExternalProfiles();
      const next = [...profiles, {
        id: `external-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        platform,
        url: safeUrl
      }];
      try {
        localStorage.setItem(externalStorageKey, JSON.stringify(next));
        externalForm.reset();
        document.getElementById("custom-platform-field").hidden = true;
        externalStatus.textContent = "Link saved in this browser.";
        renderExternalProfiles();
      } catch {
        externalStatus.textContent = "This browser could not save the link.";
      }
    });

    externalList?.addEventListener("click", (event) => {
      const remove = event.target.closest("[data-external-remove]");
      if (!remove) return;
      const next = readExternalProfiles().filter((item) => item.id !== remove.dataset.externalRemove);
      try {
        localStorage.setItem(externalStorageKey, JSON.stringify(next));
        renderExternalProfiles();
        externalStatus.textContent = "Profile link removed.";
      } catch {
        externalStatus.textContent = "This browser could not update the links.";
      }
    });

    // Keep the selected workspace section clear as people navigate by keyboard or touch.
    const sidebarLinks = [...workspace.querySelectorAll(".workspace-side-nav a")];
    if ("IntersectionObserver" in window) {
      const sections = sidebarLinks.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          sidebarLinks.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`));
        });
      }, { rootMargin: "-20% 0px -65% 0px" });
      sections.forEach((section) => observer.observe(section));
    }

    // Add a stable heading id after the workspace nodes have loaded.
    const evidenceEditorHeading = document.getElementById("evidence-editor-title");
    if (evidenceEditorHeading) evidenceEditorHeading.id = "workspace-evidence-editor-title";

    renderWorkspaceProfile();
    renderEvidenceLibrary();
    renderExternalProfiles();
  }
});