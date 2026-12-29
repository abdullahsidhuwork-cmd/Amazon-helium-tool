(function () {
  'use strict';

  const STORAGE_KEY = 'helium_profit_pulse_inputs_v1';

  const DEFAULTS = {
    sellingPrice: 29.99,
    cogs: 6.5,
    shipping: 2.0,
    referralFeePct: 15,
    fbaFee: 5.4,
    ppc: 3.0,
    returnsPct: 0,
  };

  const FIELD_IDS = Object.keys(DEFAULTS);

  const els = {
    heroCard: document.getElementById('hero-card'),
    outProfit: document.getElementById('out-profit'),
    outMargin: document.getElementById('out-margin'),
    outRoi: document.getElementById('out-roi'),
    outBreakeven: document.getElementById('out-breakeven'),
    outTotalCost: document.getElementById('out-total-cost'),
    segProduct: document.getElementById('seg-product'),
    segFees: document.getElementById('seg-fees'),
    segPpc: document.getElementById('seg-ppc'),
    segReturns: document.getElementById('seg-returns'),
    legProduct: document.getElementById('leg-product'),
    legFees: document.getElementById('leg-fees'),
    legPpc: document.getElementById('leg-ppc'),
    legReturns: document.getElementById('leg-returns'),
    copyBtn: document.getElementById('copy-btn'),
    copyLabel: document.getElementById('copy-label'),
    resetBtn: document.getElementById('reset-btn'),
  };

  const inputs = {};
  FIELD_IDS.forEach((id) => {
    inputs[id] = document.getElementById(id);
  });

  function safeNum(val, min = 0, max = Infinity) {
    const n = parseFloat(val);
    if (!Number.isFinite(n)) return 0;
    return Math.min(Math.max(n, min), max);
  }

  function formatMoney(n) {
    if (!Number.isFinite(n)) return '—';
    const sign = n < 0 ? '-' : '';
    return `${sign}$${Math.abs(n).toFixed(2)}`;
  }

  function formatPct(n) {
    if (!Number.isFinite(n)) return '—';
    return `${n.toFixed(1)}%`;
  }

  function getValues() {
    return {
      sellingPrice: safeNum(inputs.sellingPrice.value, 0, 1000000),
      cogs: safeNum(inputs.cogs.value, 0, 1000000),
      shipping: safeNum(inputs.shipping.value, 0, 1000000),
      referralFeePct: safeNum(inputs.referralFeePct.value, 0, 99.9),
      fbaFee: safeNum(inputs.fbaFee.value, 0, 1000000),
      ppc: safeNum(inputs.ppc.value, 0, 1000000),
      returnsPct: safeNum(inputs.returnsPct.value, 0, 99.9),
    };
  }

  function applyValues(values) {
    FIELD_IDS.forEach((id) => {
      const val = values[id];
      inputs[id].value = Number.isFinite(val) ? val : DEFAULTS[id];
    });
  }

  function compute(v) {
    const productCost = v.cogs + v.shipping;
    const referralFee = v.sellingPrice * (v.referralFeePct / 100);
    const returnsCost = v.sellingPrice * (v.returnsPct / 100);
    const totalFees = referralFee + v.fbaFee;
    const totalCost = productCost + totalFees + v.ppc + returnsCost;
    const netProfit = v.sellingPrice - totalCost;
    const margin = v.sellingPrice > 0 ? (netProfit / v.sellingPrice) * 100 : 0;
    const roi = productCost > 0 ? (netProfit / productCost) * 100 : null;

    const pctFeeTotal = (v.referralFeePct + v.returnsPct) / 100;
    const fixedCosts = productCost + v.fbaFee + v.ppc;
    const denom = 1 - pctFeeTotal;
    const breakEven = denom > 0.001 ? fixedCosts / denom : null;

    return {
      productCost,
      referralFee,
      returnsCost,
      totalFees,
      totalCost,
      netProfit,
      margin,
      roi,
      breakEven,
    };
  }

  let latestSummary = '';

  function render() {
    const v = getValues();
    const r = compute(v);

    els.outProfit.textContent = formatMoney(r.netProfit);
    els.outMargin.textContent = formatPct(r.margin);
    els.outRoi.textContent = r.roi === null ? '—' : formatPct(r.roi);
    els.outBreakeven.textContent = r.breakEven === null ? '—' : formatMoney(r.breakEven);
    els.outTotalCost.textContent = `Total: ${formatMoney(r.totalCost)}`;

    // Status color: emerald >= 20%, amber 10-19.9%, rose < 10% or negative
    els.heroCard.classList.remove('status-good', 'status-warn', 'status-bad');
    if (r.netProfit < 0 || r.margin < 10) {
      els.heroCard.classList.add('status-bad');
    } else if (r.margin < 20) {
      els.heroCard.classList.add('status-warn');
    } else {
      els.heroCard.classList.add('status-good');
    }

    // Mini Cost Breakdown Bar
    const denom = r.totalCost > 0 ? r.totalCost : 0;
    const pProduct = denom > 0 ? (r.productCost / denom) * 100 : 0;
    const pFees = denom > 0 ? (r.totalFees / denom) * 100 : 0;
    const pPpc = denom > 0 ? (v.ppc / denom) * 100 : 0;
    const pReturns = denom > 0 ? (r.returnsCost / denom) * 100 : 0;

    els.segProduct.style.width = `${pProduct.toFixed(2)}%`;
    els.segFees.style.width = `${pFees.toFixed(2)}%`;
    els.segPpc.style.width = `${pPpc.toFixed(2)}%`;
    els.segReturns.style.width = `${pReturns.toFixed(2)}%`;

    els.legProduct.textContent = formatMoney(r.productCost);
    els.legFees.textContent = formatMoney(r.totalFees);
    els.legPpc.textContent = formatMoney(v.ppc);
    els.legReturns.textContent = formatMoney(r.returnsCost);

    latestSummary = [
      'Helium Profit Pulse — FBA Estimate',
      `Selling Price: ${formatMoney(v.sellingPrice)}`,
      `COGS + Shipping: ${formatMoney(r.productCost)} (${formatMoney(v.cogs)} + ${formatMoney(v.shipping)})`,
      `Referral (${v.referralFeePct}%) + FBA: ${formatMoney(r.totalFees)}`,
      `PPC / Ads: ${formatMoney(v.ppc)}`,
      `Returns Buffer (${v.returnsPct}%): ${formatMoney(r.returnsCost)}`,
      `Net Profit: ${formatMoney(r.netProfit)}`,
      `Profit Margin: ${formatPct(r.margin)}`,
      `ROI: ${r.roi === null ? '—' : formatPct(r.roi)}`,
      `Break-Even Price: ${r.breakEven === null ? '—' : formatMoney(r.breakEven)}`,
      'Part of Amazon Helium Tool • https://amazon-helium-tool.vercel.app/',
    ].join('\n');
  }

  function saveState() {
    const data = getValues();
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ [STORAGE_KEY]: data });
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (_) {
        // Ignore storage restrictions
      }
    }
  }

  function detectAmazonPrice() {
    if (
      typeof chrome === 'undefined' ||
      !chrome.tabs ||
      !chrome.tabs.query ||
      !chrome.scripting ||
      !chrome.scripting.executeScript
    ) {
      return;
    }

    try {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (chrome.runtime && chrome.runtime.lastError) return;
        const tab = tabs && tabs[0];
        if (!tab || !tab.id || !tab.url) return;

        // Only run on Amazon domains
        let host = '';
        try {
          host = new URL(tab.url).hostname.toLowerCase();
        } catch (_) {
          return;
        }
        if (!/(^|\.)amazon\./.test(host)) return;

        chrome.scripting.executeScript(
          {
            target: { tabId: tab.id },
            func: () => {
              const selectors = [
                '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
                '#corePrice_feature_div .a-price .a-offscreen',
                '.apexPriceToPay .a-offscreen',
                '#corePrice_desktop .a-price .a-offscreen',
                '#priceblock_ourprice',
                '#priceblock_dealprice',
                '#priceblock_saleprice',
                '#price_inside_buybox',
                '#tp_price_block_total_price_ww .a-offscreen',
                '#dp-container .a-price .a-offscreen',
                '.a-price .a-offscreen',
              ];

              function parsePriceText(raw) {
                if (!raw) return null;
                const cleaned = String(raw).replace(/\s+/g, ' ').trim();
                const match = cleaned.match(/[\d,]+(?:\.\d{1,2})?/);
                if (!match) return null;
                const num = parseFloat(match[0].replace(/,/g, ''));
                if (!Number.isFinite(num) || num <= 0 || num > 1000000) return null;
                return Number(num.toFixed(2));
              }

              for (const sel of selectors) {
                const nodes = document.querySelectorAll(sel);
                for (const el of nodes) {
                  const val = parsePriceText(el.textContent);
                  if (val !== null) return val;
                }
              }

              // Fallback: split whole + fraction
              const wholeEl = document.querySelector(
                '#corePriceDisplay_desktop_feature_div .a-price-whole, #corePrice_feature_div .a-price-whole'
              );
              if (wholeEl) {
                const fracEl = wholeEl.parentElement
                  ? wholeEl.parentElement.querySelector('.a-price-fraction')
                  : null;
                const whole = (wholeEl.textContent || '').replace(/[^\d]/g, '');
                const frac = (fracEl ? fracEl.textContent : '00').replace(/[^\d]/g, '').slice(0, 2);
                if (whole) {
                  const combined = parseFloat(`${whole}.${frac || '00'}`);
                  if (Number.isFinite(combined) && combined > 0 && combined <= 1000000) {
                    return Number(combined.toFixed(2));
                  }
                }
              }

              return null;
            },
          },
          (results) => {
            if (chrome.runtime && chrome.runtime.lastError) return;
            const detected = results && results[0] && results[0].result;
            if (Number.isFinite(detected) && detected > 0) {
              inputs.sellingPrice.value = detected.toFixed(2);
              render();
              saveState();
            }
          }
        );
      });
    } catch (_) {
      // Silently ignore on restricted pages or non-Amazon tabs
    }
  }

  function loadState() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get([STORAGE_KEY], (result) => {
        const saved = result && result[STORAGE_KEY];
        if (saved && typeof saved === 'object') {
          applyValues({ ...DEFAULTS, ...saved });
        } else {
          applyValues(DEFAULTS);
        }
        render();
        detectAmazonPrice();
      });
    } else {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          applyValues({ ...DEFAULTS, ...JSON.parse(raw) });
        } else {
          applyValues(DEFAULTS);
        }
      } catch (_) {
        applyValues(DEFAULTS);
      }
      render();
    }
  }

  FIELD_IDS.forEach((id) => {
    inputs[id].addEventListener('input', () => {
      render();
      saveState();
    });
  });

  els.resetBtn.addEventListener('click', () => {
    applyValues(DEFAULTS);
    render();
    saveState();
  });

  let copyTimer = null;
  els.copyBtn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(latestSummary);
      } else {
        const ta = document.createElement('textarea');
        ta.value = latestSummary;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      els.copyLabel.textContent = 'Copied!';
    } catch (_) {
      els.copyLabel.textContent = 'Copy Failed';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      els.copyLabel.textContent = 'Copy Summary';
    }, 1600);
  });

  loadState();
})();
