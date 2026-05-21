/**
 * volunteer-modal.js
 * Handles the volunteer registration modal:
 *   - Open/close
 *   - Skill tag selection
 *   - Photo preview
 *   - Client-side validation
 *   - AJAX submission with loading state
 *
 * Place this file in: public/js/volunteer-modal.js
 */

document.addEventListener('DOMContentLoaded', () => {

  // ─── Element references ───────────────────────────────────
  const modal       = document.getElementById('volunteerModal');
  const openBtns    = document.querySelectorAll('[data-volunteer-open]');
  const closeBtn    = document.getElementById('vmClose');
  const form        = document.getElementById('volunteerForm');
  const submitBtn   = document.getElementById('vmSubmit');
  const spinner     = document.getElementById('vmSpinner');
  const submitText  = document.getElementById('vmSubmitText');
  const successAlert = document.getElementById('vmSuccess');
  const errorAlert   = document.getElementById('vmError');

  // ─── Open modal ───────────────────────────────────────────
  function openModal() {
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  openBtns.forEach(btn => {
    btn.addEventListener('click', openModal);
  });

  if (new URLSearchParams(window.location.search).get('volunteer') === '1') {
    openModal();
    history.replaceState({}, '', window.location.pathname);
  }

  // ─── Close modal ─────────────────────────────────────────
  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  closeBtn.addEventListener('click', closeModal);

  // Close on backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  // ─── Skill chip selection ─────────────────────────────────
  const skillChips = document.querySelectorAll('.skill-chip');
  const skillsHiddenInput = document.getElementById('selectedSkills');

  function updateSkillsInput() {
    const selected = [...skillChips]
      .filter(c => c.classList.contains('selected'))
      .map(c => c.dataset.skill);
    skillsHiddenInput.value = selected.join(',');
    // Clear error if at least one skill selected
    if (selected.length > 0) clearError(skillsHiddenInput);
  }

  skillChips.forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('selected');
      updateSkillsInput();
    });
  });

  // ─── Photo preview ────────────────────────────────────────
  const photoInput   = document.getElementById('profilePhoto');
  const photoPreview = document.getElementById('photoPreview');
  const photoLabel   = document.getElementById('photoLabel');

  photoLabel.addEventListener('click', () => photoInput.click());

  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if (!file) return;

    // Max 3 MB client-side check
    if (file.size > 3 * 1024 * 1024) {
      showAlert(errorAlert, 'Photo must be under 3 MB.');
      photoInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      photoPreview.src = e.target.result;
      photoPreview.style.display = 'block';
      photoLabel.querySelector('.photo-icon').style.display = 'none';
      photoLabel.querySelector('.photo-text').textContent  = file.name;
    };
    reader.readAsDataURL(file);
  });

  // ─── Character counter for motivation textarea ────────────
  const motivationArea = document.getElementById('motivation');
  const charCount      = document.getElementById('charCount');

  motivationArea.addEventListener('input', () => {
    const len = motivationArea.value.length;
    charCount.textContent = `${len} / 1000`;
    charCount.style.color = len > 900 ? '#C94F3A' : '#aaa';
  });

  // ─── Validation helpers ───────────────────────────────────
  function showFieldError(input, msg) {
    input.classList.add('error');
    const errEl = input.parentElement.querySelector('.vm-error-msg');
    if (errEl) { errEl.textContent = msg; errEl.classList.add('show'); }
  }

  function clearError(input) {
    input.classList.remove('error');
    const errEl = input.parentElement.querySelector('.vm-error-msg');
    if (errEl) errEl.classList.remove('show');
  }

  // Clear error on user input
  form.querySelectorAll('input, select, textarea').forEach(el => {
    el.addEventListener('input', () => clearError(el));
    el.addEventListener('change', () => clearError(el));
  });

  function showAlert(el, msg) {
    el.querySelector('span').textContent = msg;
    el.classList.add('show');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function hideAlerts() {
    [successAlert, errorAlert].forEach(a => a.classList.remove('show'));
  }

  // ─── Client-side validation ───────────────────────────────
  function validateForm() {
    let valid = true;
    hideAlerts();

    const fullName    = form.fullName;
    const email       = form.email;
    const phone       = form.phone;
    const age         = form.age;
    const city        = form.city;
    const availability = form.availability;
    const motivation  = form.motivation;

    if (fullName.value.trim().length < 2) {
      showFieldError(fullName, 'Please enter your full name (min. 2 characters).');
      valid = false;
    }

    const emailRe = /^\S+@\S+\.\S+$/;
    if (!emailRe.test(email.value.trim())) {
      showFieldError(email, 'Please enter a valid email address.');
      valid = false;
    }

    const phoneRe = /^[6-9]\d{9}$/;
    if (!phoneRe.test(phone.value.trim())) {
      showFieldError(phone, 'Enter a valid 10-digit Indian mobile number (starts with 6–9).');
      valid = false;
    }

    const ageVal = parseInt(age.value);
    if (isNaN(ageVal) || ageVal < 16 || ageVal > 80) {
      showFieldError(age, 'Age must be between 16 and 80.');
      valid = false;
    }

    if (city.value.trim().length < 2) {
      showFieldError(city, 'Please enter your city.');
      valid = false;
    }

    // Skills: at least one selected
    const selected = [...skillChips].filter(c => c.classList.contains('selected'));
    const skillsWrap = document.getElementById('skillsWrapper');
    if (selected.length === 0) {
      skillsWrap.classList.add('error');
      document.getElementById('skillsError').classList.add('show');
      valid = false;
    } else {
      skillsWrap.classList.remove('error');
      document.getElementById('skillsError').classList.remove('show');
    }

    if (!availability.value) {
      showFieldError(availability, 'Please select your availability.');
      valid = false;
    }

    if (motivation.value.trim().length < 20) {
      showFieldError(motivation, 'Please write at least 20 characters about your motivation.');
      valid = false;
    }

    return valid;
  }

  // ─── Form submission ──────────────────────────────────────
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Show loading state
    submitBtn.disabled = true;
    submitText.style.display = 'none';
    spinner.style.display = 'block';
    hideAlerts();

    try {
      const formData = new FormData(form);

      const res  = await fetch('/volunteer/register', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();

      if (data.success) {
        // Show success
        showAlert(successAlert, data.message);
        // Reset form
        form.reset();
        skillChips.forEach(c => c.classList.remove('selected'));
        skillsHiddenInput.value = '';
        photoPreview.style.display = 'none';
        photoLabel.querySelector('.photo-icon').style.display = '';
        photoLabel.querySelector('.photo-text').textContent = 'Click to upload your photo';
        charCount.textContent = '0 / 1000';
        // Scroll to top of modal
        modal.querySelector('.vm-box').scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        showAlert(errorAlert, data.message || 'Something went wrong. Please try again.');
      }

    } catch (err) {
      showAlert(errorAlert, 'Network error. Please check your connection and try again.');
    } finally {
      submitBtn.disabled = false;
      submitText.style.display = 'block';
      spinner.style.display = 'none';
    }
  });

});
