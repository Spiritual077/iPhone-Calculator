(function() {
  const displayEl = document.getElementById('display');
  const keysEl = document.querySelector('.keys');

  const state = {
    current: '0',
    previous: null,
    operator: null,
    overwrite: true,
  };

  function formatNumber(valueStr) {
    if (!isFiniteNumberString(valueStr)) return valueStr;
    const [intPart, fracPart = ''] = valueStr.split('.');
    const intNum = Number(intPart);
    const intFormatted = intNum.toLocaleString(undefined, { maximumFractionDigits: 0 });
    return fracPart ? `${intFormatted}.${fracPart}` : intFormatted;
  }

  function isFiniteNumberString(s) {
    if (typeof s !== 'string') return false;
    if (s === '' || s === '.') return false;
    const n = Number(s);
    return Number.isFinite(n);
  }

  function updateDisplay(raw) {
    const text = formatNumber(raw);
    displayEl.textContent = text;
    updateClearButtonLabel();
  }

  function inputDigit(d) {
    if (state.overwrite) {
      state.current = d === '0' ? '0' : d;
      state.overwrite = false;
    } else {
      if (state.current === '0') {
        state.current = d;
      } else {
        state.current += d;
      }
    }
    updateDisplay(state.current);
  }

  function inputDecimal() {
    if (state.overwrite) {
      state.current = '0.';
      state.overwrite = false;
    } else if (!state.current.includes('.')) {
      state.current += '.';
    }
    updateDisplay(state.current);
  }

  function setOperator(op) {
    if (state.operator && !state.overwrite) {
      // Chain operations
      compute();
    }
    state.previous = state.current;
    state.operator = op;
    state.overwrite = true;
    highlightActiveOperator(op);
  }

  function compute() {
    if (state.previous == null || state.operator == null) return;
    const a = Number(state.previous);
    const b = Number(state.current);
    let result;
    switch (state.operator) {
      case '+': result = a + b; break;
      case '-': result = a - b; break;
      case '*': result = a * b; break;
      case '/': result = b === 0 ? 'Error' : a / b; break;
      default: return;
    }

    if (result === 'Error' || !Number.isFinite(result)) {
      state.current = 'Error';
    } else {
      const trimmed = trimResult(result);
      state.current = trimmed;
    }
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
    clearActiveOperator();
    updateDisplay(state.current);
  }

  function trimResult(num) {
    // iOS calculator shows up to ~9-10 digits. We'll cap to 12 significant digits.
    const maxSig = 12;
    let str = String(Number(num));
    if (!Number.isFinite(Number(str))) return 'Error';

    if (Math.abs(Number(str)) >= 1e12 || (Math.abs(Number(str)) > 0 && Math.abs(Number(str)) < 1e-6)) {
      return Number(num).toExponential(6);
    }

    const precise = Number(num.toPrecision(maxSig));
    let out = String(precise);
    if (out.includes('e')) return out; // scientific

    // Remove trailing zeros after decimal
    if (out.includes('.')) {
      out = out.replace(/\.0+$/, '');
      out = out.replace(/(\.[0-9]*?)0+$/, '$1');
    }
    return out;
  }

  function clearAll() {
    state.current = '0';
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
    clearActiveOperator();
    updateDisplay(state.current);
  }

  function clearEntry() {
    state.current = '0';
    state.overwrite = true;
    updateDisplay(state.current);
  }

  function toggleSign() {
    if (state.current === '0' || state.current === 'Error') return;
    if (state.current.startsWith('-')) {
      state.current = state.current.slice(1);
    } else {
      state.current = '-' + state.current;
    }
    updateDisplay(state.current);
  }

  function percent() {
    if (!isFiniteNumberString(state.current)) return;
    const value = Number(state.current) / 100;
    state.current = trimResult(value);
    updateDisplay(state.current);
  }

  function updateClearButtonLabel() {
    const clearBtn = document.querySelector('[data-action="clear"]');
    if (!clearBtn) return;
    clearBtn.textContent = (state.current !== '0' || state.previous !== null) ? 'C' : 'AC';
  }

  function highlightActiveOperator(op) {
    clearActiveOperator();
    const btn = document.querySelector(`.btn.op[data-op="${op}"]`);
    if (btn) btn.classList.add('active');
  }

  function clearActiveOperator() {
    document.querySelectorAll('.btn.op.active').forEach(b => b.classList.remove('active'));
  }

  keysEl.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;

    t.blur();

    if (t.dataset.digit) {
      inputDigit(t.dataset.digit);
      return;
    }

    if (t.dataset.op) {
      setOperator(t.dataset.op);
      return;
    }

    switch (t.dataset.action) {
      case 'decimal':
        inputDecimal();
        break;
      case 'equals':
        compute();
        break;
      case 'clear':
        if (state.current !== '0' || state.previous !== null) {
          clearEntry();
        } else {
          clearAll();
        }
        break;
      case 'toggle-sign':
        toggleSign();
        break;
      case 'percent':
        percent();
        break;
      default:
        break;
    }
  });

  // Basic keyboard support
  window.addEventListener('keydown', (e) => {
    const key = e.key;
    if (/^[0-9]$/.test(key)) {
      inputDigit(key);
      return;
    }
    if (key === '.') { inputDecimal(); return; }
    if (key === '+' || key === '-' || key === '*' || key === '/') { setOperator(key); return; }
    if (key === 'Enter' || key === '=') { e.preventDefault(); compute(); return; }
    if (key === 'Escape') { clearAll(); return; }
    if (key === '%') { percent(); return; }
  });

  // Initialize
  updateDisplay(state.current);
})();

