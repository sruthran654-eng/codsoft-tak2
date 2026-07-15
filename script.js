// State Variables
let displayValue = '0';
let storedValue = null;
let activeOperator = null;
let resetDisplay = false;
let history = JSON.parse(localStorage.getItem('calci_history')) || [];

// DOM Elements
const formulaDisplay = document.getElementById('formula-display');
const inputDisplay = document.getElementById('input-display');
const buttonGrid = document.querySelector('.button-grid');
const historyPanel = document.getElementById('history-panel');
const historyList = document.getElementById('history-list');
const historyToggleBtn = document.getElementById('history-toggle-btn');
const clearHistoryBtn = document.getElementById('clear-history-btn');

// Operator display mappings
const operatorSymbols = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷'
};

// Initialize app
function init() {
  updateDisplay();
  renderHistory();
  setupEventListeners();
}

// Setup all event listeners
function setupEventListeners() {
  // Click listener for buttons
  buttonGrid.addEventListener('click', handleButtonClick);

  // Keyboard listeners
  document.addEventListener('keydown', handleKeyboardInput);

  // History panel toggle
  historyToggleBtn.addEventListener('click', toggleHistoryPanel);

  // Clear history action
  clearHistoryBtn.addEventListener('click', clearHistory);

  // Click on history items to recall them
  historyList.addEventListener('click', handleHistoryClick);
}

// Update the display outputs and dynamically adjust font size
function updateDisplay() {
  inputDisplay.textContent = displayValue;
  
  // Build formula display string
  if (storedValue !== null && activeOperator !== null) {
    const symbol = operatorSymbols[activeOperator] || activeOperator;
    formulaDisplay.textContent = `${formatNumberForFormula(storedValue)} ${symbol}`;
  } else {
    // If formula display doesn't end with '=', clear it.
    // (We keep the formula display showing the full equation e.g. "2 + 3 =" after calculate is pressed)
    if (!formulaDisplay.textContent.endsWith('=')) {
      formulaDisplay.textContent = '';
    }
  }

  adjustFontSize();
}

// Format numbers nicely in the formula preview
function formatNumberForFormula(value) {
  const num = parseFloat(value);
  if (isNaN(num)) return value;
  return formatResult(num);
}

// Adjust font size based on input length to prevent layout breakage
function adjustFontSize() {
  const length = displayValue.length;
  if (length > 16) {
    inputDisplay.style.fontSize = '1.3rem';
  } else if (length > 12) {
    inputDisplay.style.fontSize = '1.7rem';
  } else if (length > 8) {
    inputDisplay.style.fontSize = '2.2rem';
  } else {
    inputDisplay.style.fontSize = '2.8rem';
  }
}

// Format mathematical calculation results safely
function formatResult(value) {
  if (isNaN(value) || !isFinite(value)) {
    return 'Error';
  }
  
  // Handle overflow/scientific notation
  const absVal = Math.abs(value);
  if (absVal > 1e12 || (absVal < 1e-6 && value !== 0)) {
    return value.toExponential(6);
  }
  
  // Prevent JS float precision issues (e.g. 0.1 + 0.2 = 0.30000000000000004)
  // Round to 10 decimal places then parseFloat to remove trailing zeros
  const rounded = Number(Math.round(value + 'e10') + 'e-10');
  return rounded.toString();
}

// Perform calculation
function operate(val1, val2, op) {
  const a = parseFloat(val1);
  const b = parseFloat(val2);
  
  if (isNaN(a) || isNaN(b)) return 'Error';

  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      return b === 0 ? 'Error' : a / b;
    default:
      return b;
  }
}

// Handle calculator button clicks
function handleButtonClick(e) {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const numberValue = btn.dataset.value;
  const operatorValue = btn.dataset.operator;
  const actionValue = btn.dataset.action;

  // Add click feedback visual triggers (for touch/non-active click styles)
  triggerButtonActiveState(btn);

  if (numberValue !== undefined) {
    inputNumber(numberValue);
  } else if (operatorValue !== undefined) {
    inputOperator(operatorValue);
  } else if (actionValue !== undefined) {
    handleAction(actionValue);
  }
  
  updateDisplay();
}

// Input digit or decimal point
function inputNumber(digit) {
  if (resetDisplay || displayValue === 'Error') {
    displayValue = digit === '.' ? '0.' : digit;
    resetDisplay = false;
    return;
  }

  if (digit === '.') {
    if (displayValue.includes('.')) return; // Prevent multiple decimal points
    displayValue += '.';
  } else {
    if (displayValue === '0') {
      displayValue = digit;
    } else {
      // Limit digits to avoid overflow issues (max 18 chars)
      if (displayValue.replace(/[^0-9]/g, '').length < 15) {
        displayValue += digit;
      }
    }
  }
}

// Input operator
function inputOperator(op) {
  if (displayValue === 'Error') return;

  if (activeOperator !== null && !resetDisplay) {
    // There is a pending operation, calculate it first
    const result = operate(storedValue, displayValue, activeOperator);
    if (result === 'Error') {
      displayValue = 'Error';
      storedValue = null;
      activeOperator = null;
    } else {
      displayValue = formatResult(result);
      storedValue = displayValue;
      activeOperator = op;
    }
  } else {
    // Store current display
    storedValue = displayValue;
    activeOperator = op;
  }

  resetDisplay = true;
  
  // Clear "=" indicator from formula display if any
  if (formulaDisplay.textContent.endsWith('=')) {
    formulaDisplay.textContent = '';
  }
}

// Handle actions (AC, backspace, percentage, sign toggle, calculate)
function handleAction(action) {
  switch (action) {
    case 'clear':
      displayValue = '0';
      storedValue = null;
      activeOperator = null;
      resetDisplay = false;
      formulaDisplay.textContent = '';
      break;

    case 'backspace':
      if (displayValue === 'Error' || resetDisplay) {
        displayValue = '0';
        resetDisplay = false;
      } else if (displayValue.length > 1) {
        displayValue = displayValue.slice(0, -1);
        // Clean up display if trailing characters result in empty or just a minus
        if (displayValue === '-') displayValue = '0';
      } else {
        displayValue = '0';
      }
      break;

    case 'percent':
      if (displayValue === 'Error') return;
      const pctValue = parseFloat(displayValue) / 100;
      displayValue = formatResult(pctValue);
      resetDisplay = true;
      break;

    case 'toggle-sign':
      if (displayValue === 'Error' || displayValue === '0') return;
      if (displayValue.startsWith('-')) {
        displayValue = displayValue.slice(1);
      } else {
        displayValue = '-' + displayValue;
      }
      break;

    case 'calculate':
      if (activeOperator === null || resetDisplay || displayValue === 'Error') return;

      const result = operate(storedValue, displayValue, activeOperator);
      const formattedResult = formatResult(result);
      
      const symbol = operatorSymbols[activeOperator] || activeOperator;
      formulaDisplay.textContent = `${formatNumberForFormula(storedValue)} ${symbol} ${formatNumberForFormula(displayValue)} =`;
      
      // Save to history list
      if (formattedResult !== 'Error') {
        addToHistory(storedValue, displayValue, activeOperator, formattedResult);
      }

      displayValue = formattedResult;
      storedValue = null;
      activeOperator = null;
      resetDisplay = true;
      break;
  }
}

// Keyboard input mapping
function handleKeyboardInput(e) {
  let key = e.key;

  // Prevent browser scroll behaviors for space/arrow keys when focused on calc
  if (key === ' ' || key === 'ArrowUp' || key === 'ArrowDown') {
    e.preventDefault();
  }

  // Map key characters to calculator inputs
  if (key >= '0' && key <= '9') {
    simulateButtonPress(`button[data-value="${key}"]`);
    inputNumber(key);
  } else if (key === '.') {
    simulateButtonPress('button[data-value="."]');
    inputNumber('.');
  } else if (key === '+' || key === '-' || key === '*' || key === '/') {
    let btnSelector = `button[data-operator="${key}"]`;
    simulateButtonPress(btnSelector);
    inputOperator(key);
  } else if (key === 'Enter' || key === '=') {
    simulateButtonPress('button[data-action="calculate"]');
    handleAction('calculate');
  } else if (key === 'Backspace') {
    simulateButtonPress('button[data-action="backspace"]');
    handleAction('backspace');
  } else if (key === 'Escape' || key === 'Delete') {
    simulateButtonPress('button[data-action="clear"]');
    handleAction('clear');
  } else if (key === '%') {
    simulateButtonPress('button[data-action="percent"]');
    handleAction('percent');
  }

  updateDisplay();
}

// Simulate button click visually on keyboard input
function simulateButtonPress(selector) {
  const btn = document.querySelector(selector);
  if (btn) {
    triggerButtonActiveState(btn);
  }
}

// Add visual pressed effect on keyboard or hover/touch interaction
function triggerButtonActiveState(btn) {
  btn.classList.add('keyboard-active');
  setTimeout(() => {
    btn.classList.remove('keyboard-active');
  }, 120);
}

// Toggle history sidebar display
function toggleHistoryPanel() {
  historyPanel.classList.toggle('open');
}

// Add calculated result to calculation history logs
function addToHistory(val1, val2, op, result) {
  const symbol = operatorSymbols[op] || op;
  const item = {
    id: Date.now(),
    formula: `${formatNumberForFormula(val1)} ${symbol} ${formatNumberForFormula(val2)}`,
    result: result
  };

  // Prepend to history stack
  history.unshift(item);
  
  // Cap history list size at 20 entries
  if (history.length > 20) {
    history.pop();
  }

  localStorage.setItem('calci_history', JSON.stringify(history));
  renderHistory();
}

// Load calculation history items list
function renderHistory() {
  if (history.length === 0) {
    historyList.innerHTML = '<div class="history-empty">No history yet</div>';
    return;
  }

  historyList.innerHTML = history.map(item => `
    <div class="history-item" data-result="${item.result}">
      <div class="history-item-formula">${item.formula}</div>
      <div class="history-item-result">${item.result}</div>
    </div>
  `).join('');
}

// Handle clicking on history items to restore calculations
function handleHistoryClick(e) {
  const item = e.target.closest('.history-item');
  if (!item) return;

  const result = item.dataset.result;
  displayValue = result;
  storedValue = null;
  activeOperator = null;
  resetDisplay = true;
  formulaDisplay.textContent = '';
  
  updateDisplay();

  // Close history panel on mobile views upon selection
  if (window.innerWidth < 720) {
    historyPanel.classList.remove('open');
  }
}

// Clear calculations history
function clearHistory() {
  history = [];
  localStorage.removeItem('calci_history');
  renderHistory();
}

// Run initial loading setup
init();
