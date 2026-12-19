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
    const id = `evidence-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    [
      [".evidence-title", "title"],
      [".evidence-kind", "kind"],
      [".evidence-description", "description"],
      [".evidence-link", "link"],
      [".evidence-related", "related"]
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
    ["name", "location", "headline", "about", "projects", "training", "workSamples", "goals", "customSkills", "interests", "roles"].forEach((fieldName) => {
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
});