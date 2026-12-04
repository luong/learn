'use strict';

(() => {
  const dialog = document.getElementById('calculator');
  const input = document.getElementById('calculator-input');
  const result = document.getElementById('calculator-result');
  const angle = document.getElementById('calculator-angle');
  const shift = document.getElementById('calculator-shift');
  const calc = document.getElementById('calculator-calc');
  const variable = document.getElementById('calculator-variable');
  const xInput = document.getElementById('calculator-x');
  const xLabel = document.getElementById('calculator-x-label');
  const variableNote = document.getElementById('calculator-variable-note');
  const runVariable = document.getElementById('calculator-run-variable');
  let variableMode = null;
  let solutionShown = false;

  function setVariableMode(mode) {
    variableMode = mode;
    variable.hidden = !mode;
    calc.setAttribute('aria-expanded', String(!!mode));
    const solving = mode === 'solve';
    xLabel.textContent = solving ? 'Giá trị x bắt đầu' : 'Giá trị x';
    runVariable.textContent = solving ? 'Tìm nghiệm' : 'Thay x và tính';
    variableNote.hidden = !solving;
  }
  const secondaryKeys = [...dialog.querySelectorAll('[data-shift]')];
  const originalLabels = secondaryKeys.map(key => key.textContent);
  let shifted = false;
  let alpha = false;
  let memory = {value:0,fraction:[0n,1n]};
  const alphaKey = document.getElementById('calculator-alpha');
  const menuKey = document.getElementById('calculator-menu');
  const modePicker = document.getElementById('calculator-modes');
  const tool = document.getElementById('calculator-tool');
  const settings = document.getElementById('calculator-settings');

  function setAlpha(active) {
    alpha = active;
    alphaKey.setAttribute('aria-pressed', String(active));
    document.getElementById('calculator-lcd-alpha').hidden = !active;
  }
  alphaKey.addEventListener('click', () => setAlpha(!alpha));
  menuKey.addEventListener('click', () => {
    modePicker.hidden = !modePicker.hidden;
    menuKey.setAttribute('aria-expanded', String(!modePicker.hidden));
    if (!modePicker.hidden) tool.focus();
  });
  document.getElementById('calculator-on').addEventListener('click', () => {
    tool.value = 'calculate';
    tool.dispatchEvent(new Event('change'));
    document.querySelector('[data-command="clear"]').click();
  });
  angle.addEventListener('change', () => {
    document.getElementById('calculator-lcd-mode').textContent = angle.value.toUpperCase();
  });
  function setShift(active) {
    shifted = active;
    document.getElementById('calculator-lcd-shift').hidden = !active;
    shift.setAttribute('aria-pressed', String(active));
    calc.textContent = active ? 'SOLVE' : 'CALC';
    secondaryKeys.forEach((key, index) => {
      key.textContent = active ? key.dataset.shiftLabel : originalLabels[index];
    });
  }
  shift.addEventListener('click', () => {setAlpha(false);setShift(!shifted);});
  document.getElementById('calculator-navigation').addEventListener('click', event => {
    const move = event.target.closest('[data-move], [data-edge]');
    if (!move) return;
    const position = move.dataset.edge === 'start' ? 0 : move.dataset.edge === 'end' ? input.value.length
      : Math.max(0,Math.min(input.value.length,input.selectionStart + Number(move.dataset.move)));
    input.focus({preventScroll:true});
    input.setSelectionRange(position,position);
  });
  calc.addEventListener('click', () => {
    const mode = shifted ? 'solve' : 'calc';
    setShift(false);
    setVariableMode(mode);
    xInput.focus();
    xInput.select();
  });
  dialog.addEventListener('close', () => {
    setShift(false);
    setAlpha(false);
    setVariableMode(null);
  });
  let answer = {value:0,fraction:[0n,1n]};
  const plain = value => ({value,fraction:null});

  function reduced(n, d) {
    if (d < 0n) { n = -n; d = -d; }
    let a = n < 0n ? -n : n;
    let b = d;
    while (b !== 0n) [a,b] = [b,a % b];
    return [n / a,d / a];
  }

  function literal(token) {
    const [mantissa, exponent = '0'] = token.split('e');
    const [whole, decimals = ''] = mantissa.split('.');
    const places = decimals.length - Number(exponent);
    const value = Number(token);
    if (!Number.isFinite(value) || Math.abs(places) > 160) return plain(value);
    const digits = BigInt((whole || '0') + decimals);
    const numerator = places < 0 ? digits * 10n ** BigInt(-places) : digits;
    const denominator = places > 0 ? 10n ** BigInt(places) : 1n;
    return {value,fraction:reduced(numerator,denominator)};
  }

  function combine(left, operator, right) {
    const a = left.value, b = right.value;
    if (operator === '/' && b === 0) throw new Error('Không thể chia cho 0.');
    const value = operator === '+' ? a + b : operator === '-' ? a - b
      : operator === '*' ? a * b : operator === '/' ? a / b : a ** b;
    if (!left.fraction || !right.fraction || !Number.isFinite(value)) return plain(value);
    const [n,d] = left.fraction;
    const [p,q] = right.fraction;
    let fraction;
    if (operator === '+') fraction = reduced(n*q+p*d,d*q);
    else if (operator === '-') fraction = reduced(n*q-p*d,d*q);
    else if (operator === '*') fraction = reduced(n*p,d*q);
    else if (operator === '/') fraction = reduced(n*q,d*p);
    else if (q === 1n && p >= -32n && p <= 32n && (p >= 0n || n !== 0n)) {
      fraction = p < 0n ? reduced(d ** -p,n ** -p) : reduced(n ** p,d ** p);
    }
    if (!fraction || fraction.some(term => String(term).length > 320)) return plain(value);
    const exactValue = Number(fraction[0]) / Number(fraction[1]);
    return {value:Number.isFinite(exactValue)?exactValue:value,fraction};
  }

  function evaluate(expression, degrees, x) {
    const source = expression.toLowerCase().replace(/\s+/g, '')
      .replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').replaceAll(',', '.');
    const tokens = source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[π√()+*/^!%−-]/g) || [];
    if (!tokens.length || tokens.join('') !== source) throw new Error('Biểu thức không hợp lệ.');
    let i = 0;
    const convertAngle = x => degrees ? (x % 360) * Math.PI / 180 : x;
    const fromRadians = x => degrees ? x * 180 / Math.PI : x;
    const functions = {
      asin: x => fromRadians(Math.asin(x)),
      acos: x => fromRadians(Math.acos(x)),
      atan: x => fromRadians(Math.atan(x)),
      sin: x => Math.sin(convertAngle(x)),
      cos: x => Math.cos(convertAngle(x)),
      tan: x => {
        const radians = convertAngle(x);
        if (Math.abs(Math.cos(radians)) < 1e-14) throw new Error('Tan không xác định tại góc này.');
        return Math.tan(radians);
      },
      '√': Math.sqrt, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, log: Math.log10, ln: Math.log
    };
    const constants = {π: plain(Math.PI), e: plain(Math.E), ans: answer, m: memory};
    if (x !== undefined) constants.x = typeof x === 'number' ? plain(x) : x;

    function grouped() {
      const value = sum();
      if (tokens[i++] !== ')') throw new Error('Thiếu dấu ngoặc đóng.');
      return value;
    }
    function atom() {
      const token = tokens[i++];
      if (token === '(') return grouped();
      if (Object.hasOwn(constants, token)) return constants[token];
      if (token && /^[\d.]/.test(token)) return literal(token);
      if (Object.hasOwn(functions, token) && tokens[i++] === '(') return plain(functions[token](grouped().value));
      throw new Error('Biểu thức không hợp lệ.');
    }
    function power() {
      let base = atom();
      while (tokens[i] === '!' || tokens[i] === '%') {
        if (tokens[i++] === '%') {
          base = combine(base,'/',literal('100'));
        } else {
          if (!Number.isInteger(base.value) || base.value < 0 || base.value > 170) throw new Error('Giai thừa cần số nguyên từ 0 đến 170.');
          let factorial = 1n;
          for(let j=2n;j<=BigInt(base.value);j++)factorial*=j;
          base = {value:Number(factorial),fraction:[factorial,1n]};
        }
      }
      if (tokens[i] !== '^') return base;
      i++;
      return combine(base,'^',unary());
    }
    function unary() {
      if (tokens[i] === '+') { i++; return unary(); }
      if (tokens[i] === '-') { i++; return combine(literal('0'),'-',unary()); }
      return power();
    }
    function product() {
      let value = unary();
      while (tokens[i] === '*' || tokens[i] === '/') {
        const operator = tokens[i++];
        const right = unary();
        value = combine(value,operator,right);
      }
      return value;
    }
    function sum() {
      let value = product();
      while (tokens[i] === '+' || tokens[i] === '-') {
        const operator = tokens[i++];
        const right = product();
        value = combine(value,operator,right);
      }
      return value;
    }
    const value = sum();
    if (i !== tokens.length) throw new Error('Kiểm tra lại biểu thức. Dùng × để viết phép nhân.');
    if (!Number.isFinite(value.value)) throw new Error('Kết quả không xác định hoặc quá lớn.');
    return value;
  }

  function solve(expression, start, degrees) {
    const parts = expression.split('=');
    if (parts.length > 2 || parts.some(part => !part.trim())) {
      throw new Error('Nhập phương trình có một dấu = hoặc biểu thức cần cho bằng 0.');
    }
    if (!/(^|[^a-z])x([^a-z]|$)/i.test(expression)) throw new Error('Nhập biểu thức có biến x.');
    const [left, right = '0'] = parts;
    function residual(x) {
      const a = evaluate(left,degrees,x).value, b = evaluate(right,degrees,x).value;
      return {difference:a-b, scale:Math.max(1,Math.abs(a),Math.abs(b))};
    }
    let x = start;
    for (let step = 0; step < 60; step++) {
      const {difference,scale} = residual(x);
      if (difference === 0) return x;
      const h = 1e-5 * Math.max(1,Math.abs(x));
      let slope;
      try { slope = (residual(x+h).difference-residual(x-h).difference)/(2*h); }
      catch { slope = (residual(x+h).difference-difference)/h; }
      if (!Number.isFinite(slope) || slope === 0) break;
      const delta = difference/slope;
      if (Math.abs(delta) <= 1e-10*Math.max(1,Math.abs(x)) && Math.abs(difference) <= 1e-10*scale) {
        const refined = x-delta;
        try { if (Math.abs(residual(refined).difference) < Math.abs(difference)) return refined; } catch {}
        return x;
      }
      let accepted = false;
      for (let rate = 1; rate >= 1/256; rate /= 2) {
        const next = x-delta*rate;
        if (!Number.isFinite(next) || next === x) continue;
        try {
          if (Math.abs(residual(next).difference) < Math.abs(difference)) {
            x = next;
            accepted = true;
            break;
          }
        } catch {}
      }
      if (!accepted) break;
    }
    throw new Error('Không tìm được nghiệm từ giá trị này. Thử giá trị x bắt đầu khác.');
  }

  const format = document.getElementById('calculator-format');
  function renderAnswer() {
    if (solutionShown) {result.value = 'x ≈ ' + String(Number(answer.value.toPrecision(12)));return;}
    const fraction = answer.fraction;
    result.value = format.value === 'fraction' && fraction && fraction[1] !== 1n
      ? fraction.join('/')
      : String(Number(answer.value.toPrecision(12)));
  }
  format.addEventListener('change', () => {
    if (input.value && !result.classList.contains('calculator-error')) renderAnswer();
  });

  window.mountCalculatorTools((expression, x) => evaluate(expression, angle.value === 'deg', x).value);
  document.getElementById('calculator-open').addEventListener('click', () => dialog.showModal());
  document.getElementById('calculator-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      const degrees = angle.value === 'deg';
      solutionShown = false;
      if (variableMode) {
        const x = evaluate(xInput.value,degrees);
        if (variableMode === 'solve') {
          answer = plain(solve(input.value,x.value,degrees));
          solutionShown = true;
        } else {
          answer = evaluate(input.value,degrees,x);
        }
      } else {
        if (/(^|[^a-z])x([^a-z]|$)/i.test(input.value)) {
          throw new Error('Dùng CALC để gán giá trị x hoặc SHIFT → SOLVE để tìm nghiệm.');
        }
        answer = evaluate(input.value,degrees);
      }
      renderAnswer();
      result.classList.remove('calculator-error');
    } catch (error) {
      result.value = error.message;
      result.classList.add('calculator-error');
    }
  });
  document.getElementById('calculator-keys').addEventListener('click', event => {
    const key = event.target.closest('button');
    if (!key || key.type === 'submit') return;
    const {selectionStart: start, selectionEnd: end} = input;
    const command = key.dataset.command;
    if (command === 'settings') {
      settings.hidden = !settings.hidden;
      setShift(false);
      return;
    }
    if (command === 'calculus') {
      tool.value = 'calculus';
      tool.dispatchEvent(new Event('change'));
      modePicker.hidden = false;
      menuKey.setAttribute('aria-expanded','true');
      setShift(false);
      return;
    }
    if (command === 'format') {
      format.value = format.value === 'fraction' ? 'decimal' : 'fraction';
      format.dispatchEvent(new Event('change'));
      setShift(false);
      return;
    }
    if ((command === 'store' || command === 'memory-add') && !shifted && !alpha) {
      memory = command === 'store' ? answer : combine(memory,'+',answer);
      document.getElementById('calculator-lcd-memory').hidden = memory.value === 0;
      return;
    }
    if (key.dataset.command === 'clear') {
      input.value = '';
      solutionShown = false;
      setVariableMode(null);
      result.value = '0';
      result.classList.remove('calculator-error');
    } else if (key.dataset.command === 'delete') {
      input.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end');
    } else {
      const text = alpha ? (key.dataset.insert === 'x' ? 'x' : command === 'store' || command === 'memory-add' ? 'M' : key.dataset.insert)
        : shifted ? key.dataset.shift || key.dataset.insert : key.dataset.insert;
      if (text && input.value.length - (end - start) + text.length <= input.maxLength) {
        input.setRangeText(text, start, end, 'end');
      }
    }
    setShift(false);
    setAlpha(false);
    input.focus({preventScroll:true});
  });
})();
