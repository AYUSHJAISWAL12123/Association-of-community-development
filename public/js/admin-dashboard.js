function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `show ${type}`;
  setTimeout(() => { t.className = ''; }, 3500);
}

async function updateStatus(id, status) {
  try {
    const res = await fetch(`/admin/volunteer/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    if (data.success) {
      showToast(`Status updated to ${status}`, 'success');
      setTimeout(() => location.reload(), 800);
    } else {
      showToast('Update failed.', 'error');
    }
  } catch (e) {
    showToast('Network error.', 'error');
  }
}

async function deleteVolunteer(id, btn) {
  if (!confirm('Are you sure you want to delete this volunteer record? This cannot be undone.')) return;
  try {
    const res = await fetch(`/admin/volunteer/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      showToast('Volunteer deleted.', 'success');
      const row = btn.closest('tr');
      if (row) {
        row.style.transition = 'opacity 0.3s';
        row.style.opacity = '0';
        setTimeout(() => row.remove(), 300);
      }
    } else {
      showToast('Delete failed.', 'error');
    }
  } catch (e) {
    showToast('Network error.', 'error');
  }
}

document.addEventListener('click', function (event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;
  if (!id) return;

  if (action === 'status') {
    const status = button.dataset.status;
    if (status) updateStatus(id, status);
  } else if (action === 'delete') {
    deleteVolunteer(id, button);
  }
});
