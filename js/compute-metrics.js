/* =====================================================
   0G Compute - Live Metrics from the Compute Router
   Reads the public model catalog at router-api.0g.ai and
   derives the numbers shown in the Metrics section.
   ===================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initComputeMetrics();
});

/* ==================== Configuration ==================== */
const METRICS_CONFIG = {
    catalogUrl: 'https://router-api.0g.ai/v1/models',
    refreshInterval: 5 * 60 * 1000,   // re-read the catalog every 5 minutes
    animationDuration: 800,
    fetchTimeout: 10000
};

/* ==================== Initialize ==================== */
function initComputeMetrics() {
    if (!document.getElementById('modelsCount')) return;

    refreshMetrics();
    setInterval(refreshMetrics, METRICS_CONFIG.refreshInterval);
}

/* ==================== Fetch + derive ==================== */
async function refreshMetrics() {
    try {
        const models = await fetchCatalog();
        const stats = deriveStats(models);
        renderStats(stats);
    } catch (err) {
        console.warn('[0G Compute] Could not load live metrics:', err);
        renderUnavailable();
    }
}

async function fetchCatalog() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), METRICS_CONFIG.fetchTimeout);

    try {
        const response = await fetch(METRICS_CONFIG.catalogUrl, {
            signal: controller.signal,
            headers: { 'Accept': 'application/json' }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const body = await response.json();
        const list = Array.isArray(body) ? body : body.data;
        if (!Array.isArray(list)) throw new Error('Unexpected catalog shape');
        return list;
    } finally {
        clearTimeout(timer);
    }
}

function deriveStats(models) {
    const types = new Set();
    let verifiable = 0;
    let providerSlots = 0;
    let teeml = 0;
    let teetls = 0;

    models.forEach(m => {
        if (m.type) types.add(m.type);
        if (m.tee_attested) verifiable++;
        if (m.verifiability === 'TeeML') teeml++;
        if (m.verifiability === 'TeeTLS') teetls++;
        providerSlots += Number(m.provider_count) || 0;
    });

    return {
        models: models.length,
        modelTypes: types.size,
        verifiable,
        teeml,
        teetls,
        providerSlots
    };
}

/* ==================== Render ==================== */
function renderStats(stats) {
    animateNumber('modelsCount', stats.models);
    animateNumber('verifiableCount', stats.verifiable);
    animateNumber('providersCount', stats.providerSlots);

    setText('modelsDetail', `${stats.modelTypes} service types, one API`);
    setText('verifiableDetail', `${stats.teeml} in TeeML enclaves, ${stats.teetls} via TeeTLS official channels`);
    setText('providersDetail', 'model-provider pairs serving requests right now');

    document.querySelectorAll('.metric-card.loading').forEach(card => card.classList.remove('loading'));
}

function renderUnavailable() {
    ['modelsCount', 'verifiableCount', 'providersCount'].forEach(id => setText(id, '—'));
    setText('modelsDetail', 'live catalog unavailable, see pc.0g.ai/stats');
    document.querySelectorAll('.metric-card.loading').forEach(card => card.classList.remove('loading'));
    document.querySelectorAll('.metric-status.live').forEach(el => el.classList.remove('live'));
}

function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

/* ==================== Count-up animation ==================== */
function animateNumber(id, target) {
    const element = document.getElementById(id);
    if (!element) return;

    const start = parseFloat(element.textContent.replace(/[^0-9.]/g, '')) || 0;
    if (start === target) {
        element.textContent = target.toLocaleString();
        return;
    }

    const duration = METRICS_CONFIG.animationDuration;
    const startTime = performance.now();
    let finished = false;
    element.classList.add('updating');

    function finish() {
        if (finished) return;
        finished = true;
        element.textContent = target.toLocaleString();
        element.classList.remove('updating');
    }

    function step(now) {
        if (finished) return;
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = Math.round(start + (target - start) * eased);
        element.textContent = value.toLocaleString();

        if (progress < 1) {
            requestAnimationFrame(step);
        } else {
            finish();
        }
    }

    requestAnimationFrame(step);
    // requestAnimationFrame pauses in background tabs; guarantee the final value lands.
    setTimeout(finish, duration + 100);
}
