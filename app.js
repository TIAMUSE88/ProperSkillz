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

  // Filter the sample skill cards by typed search and selected topic.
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
      const isVisible = matchesText && matchesCategory;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (skillEmpty) skillEmpty.hidden = visibleCount !== 0;
  }

  if (skillSearch) skillSearch.addEventListener("input", filterSkills);

  skillFilterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      selectedSkillCategory = button.dataset.skillFilter || "all";
      skillFilterButtons.forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      filterSkills();
    });
  });

  // Search the example learner profiles by name, interests or strengths.
  const profileSearch = document.getElementById("profile-search");
  const profileCards = [...document.querySelectorAll(".person-card")];
  const profileEmpty = document.getElementById("profiles-empty");

  if (profileSearch && profileCards.length) {
    profileSearch.addEventListener("input", () => {
      const query = profileSearch.value.trim().toLowerCase();
      let visibleCount = 0;

      profileCards.forEach((card) => {
        const searchableText = (card.dataset.search || card.textContent).toLowerCase();
        const isVisible = searchableText.includes(query);
        card.hidden = !isVisible;
        if (isVisible) visibleCount += 1;
      });

      if (profileEmpty) profileEmpty.hidden = visibleCount !== 0;
    });
  }

  // Profile drafts are stored only in this browser for the static preview.
  const profileForm = document.getElementById("profile-form");
  const profilePreview = document.getElementById("profile-preview");
  const profileStatus = document.getElementById("profile-status");
  const clearProfileButton = document.getElementById("clear-profile");
  const profileStorageKey = "proper-skills-profile-draft";

  function readProfileDraft() {
    try {
      return JSON.parse(localStorage.getItem(profileStorageKey) || "null");
    } catch {
      return null;
    }
  }

  function collectProfile() {
    if (!profileForm) return {};

    const formData = new FormData(profileForm);
    return {
      name: String(formData.get("name") || "").trim(),
      location: String(formData.get("location") || "").trim(),
      headline: String(formData.get("headline") || "").trim(),
      skills: formData.getAll("skills").map((skill) => String(skill)),
      customSkills: String(formData.get("customSkills") || "").trim(),
      about: String(formData.get("about") || "").trim(),
      projects: String(formData.get("projects") || "").trim(),
      training: String(formData.get("training") || "").trim(),
      workSamples: String(formData.get("workSamples") || "").trim(),
      goals: String(formData.get("goals") || "").trim()
    };
  }

  function updateProfilePreview(profile) {
    if (!profilePreview) return;

    profilePreview.replaceChildren();

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.style.marginTop = "20px";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = profile.name
      ? profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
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

    function addPreviewSection(title, content, className = "") {
      if (!content || (Array.isArray(content) && content.length === 0)) return;

      const section = document.createElement("section");
      section.className = `profile-preview-section ${className}`.trim();

      const heading = document.createElement("h3");
      heading.textContent = title;
      section.append(heading);

      if (Array.isArray(content)) {
        const tags = document.createElement("div");
        tags.className = "tag-list";
        content.forEach((skill) => {
          const tag = document.createElement("span");
          tag.className = "tag tag--purple";
          tag.textContent = skill;
          tags.append(tag);
        });
        section.append(tags);
      } else {
        const text = document.createElement("p");
        text.textContent = content;
        section.append(text);
      }

      profilePreview.append(section);
    }

    const customSkills = (profile.customSkills || "")
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
    const allSkills = [...new Set([...(profile.skills || []), ...customSkills])];

    addPreviewSection("Skills", allSkills);
    addPreviewSection("Experience", profile.about);

    const evidence = document.createElement("div");
    evidence.className = "preview-evidence-list";
    profilePreview.append(evidence);

    function addEvidence(title, content) {
      if (!content) return;
      const section = document.createElement("section");
      section.className = "profile-preview-section";
      const heading = document.createElement("h3");
      heading.textContent = title;
      const text = document.createElement("p");
      text.textContent = content;
      section.append(heading, text);
      evidence.append(section);
    }

    addEvidence("Projects", profile.projects);
    addEvidence("Certificates and training", profile.training);
    addEvidence("Work samples", profile.workSamples);

    if (!evidence.children.length) evidence.remove();
    addPreviewSection("Career goals", profile.goals);

    if (!allSkills.length && !profile.about && !profile.projects && !profile.training && !profile.workSamples && !profile.goals) {
      const guidance = document.createElement("p");
      guidance.className = "help-text";
      guidance.textContent = "Your skills, evidence and goals will appear here as you add them.";
      profilePreview.append(guidance);
    }
  }

  function fillProfileForm(profile) {
    if (!profileForm || !profile) return;

    ["name", "location", "headline", "about", "projects", "training", "workSamples", "goals", "customSkills"].forEach((fieldName) => {
      const field = profileForm.elements.namedItem(fieldName);
      if (field) field.value = profile[fieldName] || "";
    });

    const selectedSkills = new Set(profile.skills || []);
    profileForm.querySelectorAll('input[name="skills"]').forEach((checkbox) => {
      checkbox.checked = selectedSkills.has(checkbox.value);
    });

    updateProfilePreview(profile);
  }

  if (profileForm) {
    const savedProfile = readProfileDraft();
    if (savedProfile) fillProfileForm(savedProfile);

    profileForm.addEventListener("input", () => {
      updateProfilePreview(collectProfile());
    });
    profileForm.addEventListener("change", () => {
      updateProfilePreview(collectProfile());
    });

    profileForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const profile = collectProfile();

      try {
        localStorage.setItem(profileStorageKey, JSON.stringify(profile));
        updateProfilePreview(profile);
        if (profileStatus) profileStatus.textContent = "Your profile draft is saved on this device.";
      } catch {
        if (profileStatus) profileStatus.textContent = "This browser could not save the draft. You can still use the preview.";
      }
    });
  }

  if (clearProfileButton && profileForm) {
    clearProfileButton.addEventListener("click", () => {
      profileForm.reset();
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