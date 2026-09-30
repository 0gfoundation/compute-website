/* =====================================================
   0G Compute - Quick Start copy button
   ===================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('quickstartCopy');
    const code = document.getElementById('quickstartCode');
    if (!button || !code) return;

    const originalLabel = button.innerHTML;

    button.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(code.textContent);
            button.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
            button.classList.add('copied');
        } catch (err) {
            console.warn('[0G Compute] Clipboard unavailable:', err);
            button.innerHTML = '<i class="fa-solid fa-xmark"></i> Select manually';
        }

        setTimeout(() => {
            button.innerHTML = originalLabel;
            button.classList.remove('copied');
        }, 2000);
    });
});
