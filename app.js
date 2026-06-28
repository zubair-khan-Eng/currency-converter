// CURRENCY METADATA
const CURRENCY_DATA = {
  USD: { name: 'US Dollar', flag: '🇺🇸', symbol: '$' },
  EUR: { name: 'Euro', flag: '🇪🇺', symbol: '€' },
  GBP: { name: 'British Pound', flag: '🇬🇧', symbol: '£' },
  PKR: { name: 'Pakistani Rupee', flag: '🇵🇰', symbol: '₨' },
  SAR: { name: 'Saudi Riyal', flag: '🇸🇦', symbol: '﷼' },
  AED: { name: 'UAE Dirham', flag: '🇦🇪', symbol: 'د.إ' },
  INR: { name: 'Indian Rupee', flag: '🇮🇳', symbol: '₹' },
  JPY: { name: 'Japanese Yen', flag: '🇯🇵', symbol: '¥' },
  CAD: { name: 'Canadian Dollar', flag: 'C$', symbol: 'C$' },
  AUD: { name: 'Australian Dollar', flag: 'A$', symbol: 'A$' }
};

// API ENDPOINT
const API_BASE_URL = 'https://api.exchangerate-api.com/v4/latest';

// APP STATE
const state = {
  ratesCache: {}, // Format: { USD: { rates: {...}, lastUpdated: "Date String" } }
  isLoading: false
};

// DOM ELEMENT REFERENCES
const form = document.getElementById('converter-form');
const amountInput = document.getElementById('amount-input');
const currencySymbol = document.getElementById('currency-symbol');
const fromSelect = document.getElementById('from-currency');
const toSelect = document.getElementById('to-currency');
const fromFlag = document.getElementById('from-flag');
const toFlag = document.getElementById('to-flag');
const swapButton = document.getElementById('swap-button');
const statusMessage = document.getElementById('status-message');
const resultCard = document.getElementById('result-card');
const resultValue = document.getElementById('result-value');
const resultCurrencyCode = document.getElementById('result-currency-code');
const rateEquation = document.getElementById('rate-equation');
const updateTime = document.getElementById('update-time');
const quickPairCards = document.querySelectorAll('.quick-pair-card');

// INITIALIZE APP
function init() {
  updateSelectorsUI();
  
  // Event Listeners
  fromSelect.addEventListener('change', () => {
    updateSelectorsUI();
    convertCurrency(false); // auto convert on base change silently
  });
  
  toSelect.addEventListener('change', () => {
    updateSelectorsUI();
    convertCurrency(false);
  });
  
  swapButton.addEventListener('click', handleSwap);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    convertCurrency(true); // User triggered convert
  });
  
  // Quick pair clicks
  quickPairCards.forEach(card => {
    card.addEventListener('click', () => {
      const from = card.getAttribute('data-from');
      const to = card.getAttribute('data-to');
      
      fromSelect.value = from;
      toSelect.value = to;
      
      updateSelectorsUI();
      convertCurrency(true);
    });
  });

  // Perform initial conversion on load
  convertCurrency(false);
}

// UPDATE FLAGS AND SYMBOLS IN UI
function updateSelectorsUI() {
  const fromVal = fromSelect.value;
  const toVal = toSelect.value;
  
  // Set Flag Emojis
  fromFlag.textContent = CURRENCY_DATA[fromVal]?.flag || '❓';
  toFlag.textContent = CURRENCY_DATA[toVal]?.flag || '❓';
  
  // Set Input Symbol Prefix
  currencySymbol.textContent = CURRENCY_DATA[fromVal]?.symbol || '$';
}

// SWAP CURRENCIES WITH ROTATION EFFECT
function handleSwap() {
  const fromVal = fromSelect.value;
  const toVal = toSelect.value;
  
  // Add animation class
  swapButton.classList.add('spin-animation');
  
  // Swap selectors
  fromSelect.value = toVal;
  toSelect.value = fromVal;
  
  updateSelectorsUI();
  
  // Trigger conversion
  convertCurrency(true);
  
  // Remove animation class after animation completes to allow re-triggering
  setTimeout(() => {
    swapButton.classList.remove('spin-animation');
  }, 400);
}

// SHOW/HIDE STATUS MESSAGE
function showStatus(text, type = 'loading') {
  statusMessage.textContent = text;
  statusMessage.className = `status-message ${type}`;
  resultCard.classList.add('hidden');
}

function hideStatus() {
  statusMessage.className = 'status-message hidden';
}

// FORMAT CURRENCY FOR CLEAN PRESENTATION
function formatCurrency(amount, currencyCode) {
  const options = {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
  };
  
  try {
    return new Intl.NumberFormat('en-US', options).format(amount);
  } catch (e) {
    return amount.toFixed(2);
  }
}

// GET LIVE RATES (WITH CACHING)
async function fetchRates(baseCurrency) {
  // Check if cache has valid rates (cache for 1 hour to keep it accurate and performant)
  const cached = state.ratesCache[baseCurrency];
  const now = Date.now();
  
  if (cached && (now - cached.timestamp < 60 * 60 * 1000)) {
    return cached.data;
  }
  
  // Fetch new rates
  const response = await fetch(`${API_BASE_URL}/${baseCurrency}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch exchange rates for ${baseCurrency}`);
  }
  
  const data = await response.json();
  
  // Cache the result
  state.ratesCache[baseCurrency] = {
    data: data,
    timestamp: now
  };
  
  return data;
}

// PERFORM CONVERSION
async function convertCurrency(showLoading = false) {
  const amountVal = parseFloat(amountInput.value);
  const from = fromSelect.value;
  const to = toSelect.value;
  
  // Validation
  if (isNaN(amountVal) || amountVal <= 0) {
    showStatus('Please enter a valid amount greater than 0.', 'error');
    return;
  }
  
  try {
    if (showLoading) {
      showStatus('Fetching live rates...', 'loading');
    }
    
    const data = await fetchRates(from);
    
    // Check if destination currency exists in rates
    if (!data.rates || !data.rates[to]) {
      throw new Error(`Exchange rate to ${to} is not available.`);
    }
    
    const rate = data.rates[to];
    const convertedAmount = amountVal * rate;
    
    // Format Result Card
    resultValue.textContent = formatCurrency(convertedAmount, to);
    resultCurrencyCode.textContent = to;
    
    // Display base rate equation
    rateEquation.textContent = `1 ${from} = ${formatCurrency(rate, to)} ${to}`;
    
    // Last updated timestamp conversion
    let lastUpdatedText = 'Just now';
    if (data.time_last_updated) {
      const date = new Date(data.time_last_updated * 1000);
      lastUpdatedText = date.toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short'
      });
    }
    updateTime.textContent = `Rates updated: ${lastUpdatedText}`;
    
    // Transition views
    hideStatus();
    resultCard.classList.remove('hidden');
  } catch (error) {
    console.error('Conversion error:', error);
    showStatus('Failed to connect to the exchange API. Please check your internet connection.', 'error');
  }
}

// Trigger initialization
document.addEventListener('DOMContentLoaded', init);
