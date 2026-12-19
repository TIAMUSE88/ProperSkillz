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

    if (profile.skills && profile.skills.length) {
      const tagList = document.createElement("div");
      tagList.className = "tag-list";
      profile.skills.forEach((skill) => {
        const tag = document.createElement("span");
        tag.className = "tag tag--purple";
        tag.textContent = skill;
        tagList.append(tag);
      });
      profilePreview.append(tagList);
    }

    if (profile.goals) {
      const goals = document.createElement("p");
      goals.textContent = `Next: ${profile.goals}`;
      profilePreview.append(goals);
    }
  }

  function fillProfileForm(profile) {
    if (!profileForm || !profile) return;

    ["name", "location", "headline", "about", "projects", "training", "goals"].forEach((fieldName) => {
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

    profileForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const formData = new FormData(profileForm);
      const profile = {
        name: String(formData.get("name") || "").trim(),
        location: String(formData.get("location") || "").trim(),
        headline: String(formData.get("headline") || "").trim(),
        skills: formData.getAll("skills").map((skill) => String(skill)),
        about: String(formData.get("about") || "").trim(),
        projects: String(formData.get("projects") || "").trim(),
        training: String(formData.get("training") || "").trim(),
        goals: String(formData.get("goals") || "").trim()
      };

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