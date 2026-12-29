// Small page interactions, including local profile drafts and the live preview.
document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector("[data-menu]");
  const menu = document.querySelector("[data-nav]");

  if (menuButton && menu) {
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      menu.classList.toggle("is-open", !open);
      const label = menuButton.querySelector("span");
      if (label) label.textContent = open ? "Menu" : "Close";
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
        menuButton.setAttribute("aria-expanded", "false");
        menu.classList.remove("is-open");
        const label = menuButton.querySelector("span");
        if (label) label.textContent = "Menu";
        menuButton.focus();
      }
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
    let count = 0;
    skillCards.forEach((card) => {
      const matchesText = (card.dataset.search || card.textContent).toLowerCase().includes(query);
      const matchesCategory = selectedSkillCategory === "all" || card.dataset.category === selectedSkillCategory;
      card.hidden = !(matchesText && matchesCategory);
      if (!card.hidden) count += 1;
    });
    if (skillEmpty) skillEmpty.hidden = count !== 0;
  }

  skillSearch?.addEventListener("input", filterSkills);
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
      let count = 0;
      profileCards.forEach((card) => {
        card.hidden = !(card.dataset.search || card.textContent).toLowerCase().includes(query);
        if (!card.hidden) count += 1;
      });
      if (profileEmpty) profileEmpty.hidden = count !== 0;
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
  const storageKey = "proper-skills-profile-draft";

  function readDraft() {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || "null");
    } catch {
      return null;
    }
  }

  function addSkillLevelControl(label) {
    const checkbox = label.querySelector('input[name="skills"]');
    if (!checkbox || label.querySelector(".ps-skill-level")) return;
    const select = document.createElement("select");
    select.className = "ps-select ps-skill-level";
    select.setAttribute("aria-label", `${checkbox.value} proficiency, optional`);
    select.innerHTML = '<option value="">Level (optional)</option><option>Beginner</option><option>Developing</option><option>Confident</option><option>Experienced</option>';
    select.hidden = !checkbox.checked;
    select.addEventListener("change", updateFromForm);
    label.append(select);
    checkbox.addEventListener("change", () => {
      select.hidden = !checkbox.checked;
      if (!checkbox.checked) select.value = "";
      updateFromForm();
    });
  }

  document.querySelectorAll("#builder-skills .ps-check-option").forEach(addSkillLevelControl);

  function filterBuilderSkills() {
    const labels = [...document.querySelectorAll("#builder-skills .ps-check-option")];
    const query = (skillBuilderSearch?.value || "").trim().toLowerCase();
    const category = skillCategory?.value || "all";
    let visible = 0;
    labels.forEach((label) => {
      const checkbox = label.querySelector('input[name="skills"]');
      const matchesText = (checkbox?.value || label.textContent).toLowerCase().includes(query);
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
    const card = fragment.querySelector(".ps-evidence-item");
    const get = (selector) => card.querySelector(selector);
    const id = `evidence-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const controls = [
      [".evidence-title", "title"],
      [".evidence-kind", "kind"],
      [".evidence-description", "description"],
      [".evidence-link", "link"],
      [".evidence-related", "related"]
    ];

    controls.forEach(([selector, key]) => {
      const input = get(selector);
      const label = card.querySelector(`.${selector.slice(1)}-label`);
      input.id = `${id}-${key}`;
      if (label) label.htmlFor = input.id;
      input.value = item[key] || "";
    });

    const fileInput = get(".evidence-file");
    fileInput.id = `${id}-file`;
    card.querySelector(".evidence-file-label").htmlFor = fileInput.id;
    fileInput.dataset.fileName = item.fileName || "";
    fileInput.dataset.fileType = item.fileType || "";
    fileInput.dataset.fileData = item.fileData || "";

    const privacy = get(".evidence-public");
    privacy.checked = item.isPublic === true;
    privacy.id = `${id}-public`;
    card.querySelector(".ps-public span").textContent = "Allow this evidence to be public when secure profile publishing is available";
    card.querySelector(".ps-public").setAttribute("for", privacy.id);

    if (item.fileName) get(".evidence-file-status").textContent = `Attached in this browser draft: ${item.fileName}`;
    evidenceItems.append(fragment);
  }

  function collectProfile() {
    if (!profileForm) return {};
    const data = new FormData(profileForm);
    const skills = [...profileForm.querySelectorAll('input[name="skills"]:checked')].map((checkbox) => ({
      name: checkbox.value,
      level: checkbox.closest(".ps-check-option")?.querySelector(".ps-skill-level")?.value || ""
    }));
    const evidence = [...(evidenceItems?.querySelectorAll(".ps-evidence-item") || [])].map((card) => ({
      title: card.querySelector(".evidence-title").value.trim(),
      kind: card.querySelector(".evidence-kind").value,
      description: card.querySelector(".evidence-description").value.trim(),
      link: card.querySelector(".evidence-link").value.trim(),
      related: card.querySelector(".evidence-related").value.trim(),
      isPublic: card.querySelector(".evidence-public").checked,
      fileName: card.querySelector(".evidence-file").dataset.fileName || "",
      fileType: card.querySelector(".evidence-file").dataset.fileType || "",
      fileData: card.querySelector(".evidence-file").dataset.fileData || ""
    })).filter((item) => item.title || item.description || item.link || item.fileName);

    return {
      name: String(data.get("name") || "").trim(),
      location: String(data.get("location") || "").trim(),
      headline: String(data.get("headline") || "").trim(),
      skills,
      customSkills: String(data.get("customSkills") || "").trim(),
      about: String(data.get("about") || "").trim(),
      projects: String(data.get("projects") || "").trim(),
      training: String(data.get("training") || "").trim(),
      workSamples: String(data.get("workSamples") || "").trim(),
      goals: String(data.get("goals") || "").trim(),
      industries: data.getAll("industries"),
      interests: String(data.get("interests") || "").trim(),
      roles: String(data.get("roles") || "").trim(),
      opportunities: data.getAll("opportunities"),
      evidence
    };
  }

  function makeSection(parent, title, content, className = "") {
    if (!content) return;
    const section = document.createElement("section");
    section.className = `ps-preview-section ${className}`.trim();
    const heading = document.createElement("h3");
    heading.textContent = title;
    const text = document.createElement("p");
    text.textContent = content;
    section.append(heading, text);
    parent.append(section);
  }

  function makeTags(parent, title, values) {
    if (!values?.length) return;
    const section = document.createElement("section");
    section.className = "ps-preview-section";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const tags = document.createElement("div");
    tags.className = "ps-tag-list";
    values.forEach((value) => {
      const tag = document.createElement("span");
      tag.className = "ps-tag";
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

  function updatePreview(profile) {
    if (!profilePreview) return;
    profilePreview.replaceChildren();

    const avatar = document.createElement("div");
    avatar.className = "ps-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = profile.name
      ? profile.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
      : "PS";

    const name = document.createElement("p");
    name.className = "ps-preview-name";
    name.textContent = profile.name || "Your name will appear here";
    const headline = document.createElement("p");
    headline.textContent = profile.headline || "Add a headline and a few strengths to start shaping your profile.";
    profilePreview.append(avatar, name, headline);

    if (profile.location) {
      const location = document.createElement("p");
      location.className = "ps-help";
      location.textContent = profile.location;
      profilePreview.append(location);
    }

    const selectedSkills = (profile.skills || []).map((skill) => {
      if (typeof skill === "string") return skill;
      return skill.level ? `${skill.name} · ${skill.level}` : skill.name;
    });
    const customSkills = (profile.customSkills || "").split(",").map((item) => item.trim()).filter(Boolean);
    makeTags(profilePreview, "Skills", [...new Set([...selectedSkills, ...customSkills])]);
    makeSection(profilePreview, "Experience", profile.about);
    makeSection(profilePreview, "Projects", profile.projects);
    makeSection(profilePreview, "Certificates and training", profile.training);
    makeSection(profilePreview, "Work samples", profile.workSamples);

    (profile.evidence || []).forEach((item) => {
      if (!item.title && !item.description && !item.fileName) return;
      const section = document.createElement("section");
      section.className = "ps-preview-section ps-preview-evidence";
      const heading = document.createElement("h3");
      heading.textContent = item.title || item.kind || "Evidence";
      const kind = document.createElement("span");
      kind.className = "ps-tag";
      kind.textContent = item.kind || "Evidence";
      section.append(heading, kind);
      if (item.description) {
        const description = document.createElement("p");
        description.textContent = item.description;
        section.append(description);
      }
      if (item.related) {
        const related = document.createElement("p");
        related.className = "ps-help";
        related.textContent = `Related skills: ${item.related}`;
        section.append(related);
      }
      if (item.fileName) {
        const file = document.createElement("p");
        file.className = "ps-help";
        file.textContent = `Attached in this browser draft: ${item.fileName}`;
        section.append(file);
      }
      if (item.link) {
        try {
          const url = new URL(item.link);
          if (url.protocol === "https:" || url.protocol === "http:") {
            const link = document.createElement("a");
            link.href = url.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Open evidence link";
            section.append(link);
          }
        } catch {
          // Leave incomplete or invalid URLs in the form so they can be fixed.
        }
      }
      const privacy = document.createElement("p");
      privacy.className = "ps-help";
      privacy.textContent = item.isPublic ? "Marked for public sharing when publishing is available" : "Private evidence";
      section.append(privacy);
      profilePreview.append(section);
    });

    makeTags(profilePreview, "Industries", profile.industries || []);
    makeTags(profilePreview, "Career interests", (profile.interests || "").split(",").map((item) => item.trim()).filter(Boolean));
    makeTags(profilePreview, "Roles you are working towards", (profile.roles || "").split(",").map((item) => item.trim()).filter(Boolean));
    makeTags(profilePreview, "Opportunity types", profile.opportunities || []);
    makeSection(profilePreview, "Career goals", profile.goals);

    if (!selectedSkills.length && !customSkills.length && !profile.about && !profile.projects && !profile.training && !profile.workSamples && !profile.goals && !profile.evidence?.length) {
      const guidance = document.createElement("p");
      guidance.className = "ps-help";
      guidance.textContent = "Your skills, evidence and career direction will appear here as you add them.";
      profilePreview.append(guidance);
    }
    updateCompletion(profile);
  }

  function updateFromForm() {
    updatePreview(collectProfile());
  }

  function fillForm(profile) {
    if (!profileForm || !profile) return;
    ["name", "location", "headline", "about", "projects", "training", "workSamples", "goals", "customSkills", "interests", "roles"].forEach((name) => {
      const field = profileForm.elements.namedItem(name);
      if (field) field.value = profile[name] || "";
    });

    const savedSkills = new Map((profile.skills || []).map((skill) => typeof skill === "string" ? [skill, ""] : [skill.name, skill.level || ""]));
    profileForm.querySelectorAll('input[name="skills"]').forEach((checkbox) => {
      checkbox.checked = savedSkills.has(checkbox.value);
      const level = checkbox.closest(".ps-check-option")?.querySelector(".ps-skill-level");
      if (level) {
        level.value = savedSkills.get(checkbox.value) || "";
        level.hidden = !checkbox.checked;
      }
    });

    ["industries", "opportunities"].forEach((name) => {
      const selected = new Set(profile[name] || []);
      profileForm.querySelectorAll(`[name="${name}"]`).forEach((input) => {
        input.selected = selected.has(input.value);
        input.checked = selected.has(input.value);
      });
    });
    (profile.evidence || []).forEach(addEvidenceItem);
    updatePreview(collectProfile());
  }

  if (profileForm) {
    const saved = readDraft();
    if (saved) fillForm(saved);
    else updatePreview({});

    profileForm.addEventListener("input", updateFromForm);
    profileForm.addEventListener("change", updateFromForm);

    addEvidenceButton?.addEventListener("click", () => {
      addEvidenceItem();
      evidenceItems?.lastElementChild?.querySelector(".evidence-title")?.focus();
      updateFromForm();
    });

    evidenceItems?.addEventListener("click", (event) => {
      const remove = event.target.closest(".ps-remove");
      if (!remove) return;
      remove.closest(".ps-evidence-item")?.remove();
      updateFromForm();
    });

    evidenceItems?.addEventListener("change", (event) => {
      const input = event.target.closest(".evidence-file");
      if (!input || !input.files?.[0]) return;
      const file = input.files[0];
      const status = input.closest(".ps-evidence-item").querySelector(".evidence-file-status");
      const allowed = /^(image\/|application\/pdf|application\/msword|application\/vnd\.|text\/plain)/.test(file.type) ||
        /\.(pdf|doc|docx|txt|ppt|pptx)$/i.test(file.name);
      if (!allowed) {
        input.value = "";
        status.textContent = "Choose an image, PDF or supported document file.";
        return;
      }
      if (file.size > 1.5 * 1024 * 1024) {
        input.value = "";
        status.textContent = "That file is over 1.5 MB. Choose a smaller file or add a link instead.";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        input.dataset.fileName = file.name;
        input.dataset.fileType = file.type || "application/octet-stream";
        input.dataset.fileData = String(reader.result || "");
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
        localStorage.setItem(storageKey, JSON.stringify(profile));
        updatePreview(profile);
        if (profileStatus) profileStatus.textContent = "Draft saved on this device. Your profile is still private.";
      } catch {
        if (profileStatus) profileStatus.textContent = "This browser could not save the draft. Large files may exceed its storage limit. You can still use the preview.";
      }
    });
  }

  previewProfileButton?.addEventListener("click", () => {
    updatePreview(collectProfile());
    profilePreview?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    profilePreview?.setAttribute("tabindex", "-1");
    profilePreview?.focus({ preventScroll: true });
    if (profileStatus) profileStatus.textContent = "Preview updated. Your profile remains private and has not been published.";
  });

  if (clearProfileButton && profileForm) {
    clearProfileButton.addEventListener("click", () => {
      profileForm.reset();
      evidenceItems?.replaceChildren();
      document.querySelectorAll(".ps-skill-level").forEach((select) => {
        select.value = "";
        select.hidden = true;
      });
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // Keep the form usable if browser storage is unavailable.
      }
      updatePreview({});
      if (profileStatus) profileStatus.textContent = "Your profile draft has been cleared.";
    });
  }
});