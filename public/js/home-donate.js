(function () {
  let selectedAmt = 1000;

  const grid = document.getElementById('homeAmountGrid');
  const customInp = document.getElementById('homeCustomAmount');
  const donateBtn = document.getElementById('homeDonateBtn');

  if (!grid || !customInp || !donateBtn) return;

  grid.querySelectorAll('.amount-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      grid.querySelectorAll('.amount-btn').forEach(function (b) {
        b.classList.remove('active');
      });
      this.classList.add('active');
      selectedAmt = parseInt(this.dataset.amount, 10);
      customInp.value = '';
    });
  });

  customInp.addEventListener('input', function () {
    const val = parseInt(this.value, 10);
    if (val > 0) {
      grid.querySelectorAll('.amount-btn').forEach(function (b) {
        b.classList.remove('active');
      });
      selectedAmt = val;
    }
  });

  donateBtn.addEventListener('click', function () {
    const amt = customInp.value ? parseInt(customInp.value, 10) : selectedAmt;
    if (!amt || amt < 1) {
      alert('Please select or enter a valid donation amount.');
      return;
    }
    window.location.href = '/donate?amount=' + amt;
  });
})();
