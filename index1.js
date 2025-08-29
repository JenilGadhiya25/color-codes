 class ColorUtils {
      static hsvToHsl(h, s, v) {
        s /= 100;
        v /= 100;

        const l = v * (1 - s / 2);
        const newS = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);

        return {
          h,
          s: newS * 100,
          l: l * 100,
        };
      }

      static hslToHsv(h, s, l) {
        s /= 100;
        l /= 100;

        const v = l + s * Math.min(l, 1 - l);
        const newS = v === 0 ? 0 : 2 * (1 - l / v);

        return {
          h,
          s: newS * 100,
          v: v * 100,
        };
      }

      static hslToRgb(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;

        const hue2rgb = (p, q, t) => {
          if (t < 0) t += 1;
          if (t > 1) t -= 1;
          if (t < 1 / 6) return p + (q - p) * 6 * t;
          if (t < 1 / 2) return q;
          if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
          return p;
        };

        let r, g, b;
        if (s === 0) {
          r = g = b = l;
        } else {
          const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
          const p = 2 * l - q;
          r = hue2rgb(p, q, h + 1 / 3);
          g = hue2rgb(p, q, h);
          b = hue2rgb(p, q, h - 1 / 3);
        }

        return {
          r: Math.round(r * 255),
          g: Math.round(g * 255),
          b: Math.round(b * 255),
        };
      }

      static getLuminance(color) {
        const rgb = this.hslToRgb(color.h, color.s, color.l);

        const sRGBtoLinear = value => {
          const v = value / 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };

        const r = sRGBtoLinear(rgb.r);
        const g = sRGBtoLinear(rgb.g);
        const b = sRGBtoLinear(rgb.b);

        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }

      static getContrastRatio(color1, color2) {
        const lum1 = this.getLuminance(color1);
        const lum2 = this.getLuminance(color2);

        const lighter = Math.max(lum1, lum2);
        const darker = Math.min(lum1, lum2);

        return (lighter + 0.05) / (darker + 0.05);
      }
    }

    class SimpleColorPicker {
      constructor() {
        this.initializeElements();
        this.initializeState();
        this.setupCanvasResizing();
        this.initializeEvents();
        this.drawCanvas();
        this.updateUI();
      }

      initializeElements() {
        this.canvas = document.getElementById('color-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlayCanvas = document.getElementById('overlay-canvas');
        this.cursor = document.getElementById('color-cursor');
        this.hueSlider = document.getElementById('hue-slider');
        this.hueThumb = document.getElementById('hue-thumb');
        this.preview = document.getElementById('color-preview');
        this.previewText = document.getElementById('preview-text');
        this.contrastRatio = document.getElementById('contrast-ratio');
        this.bgInput = document.getElementById('background-color');
        this.textInput = document.getElementById('text-color');
        this.swapBtn = document.getElementById('color-swap-btn');
        this.formatSelect = document.getElementById('color-format');
        this.fontSizeInput = document.getElementById('font-size');
        this.fontWeightSelect = document.getElementById('font-weight');
        this.editBgRadio = document.getElementById('edit-background');
        this.editTextRadio = document.getElementById('edit-text');
      }

      initializeState() {
        this.active = 'background';
        this.colors = {
          background: { h: 338, s: 100, l: 35 },
          text: { h: 0, s: 0, l: 100 },
        };
        this.currentColor = { ...this.colors[this.active] };
        this.cursorPos = { x: 300, y: 87 };
      }

      setupCanvasResizing() {
        const resizeCanvases = () => {
          const rect = this.canvas.parentElement.getBoundingClientRect();
          const width = Math.floor(rect.width);
          const height = Math.floor(rect.height);
          
          this.canvas.width = width;
          this.canvas.height = height;
          this.overlayCanvas.width = width;
          this.overlayCanvas.height = height;
          
          this.drawCanvas();
          this.updateUI();
        };

        // Initial setup
        resizeCanvases();

        // Debounced resize handler
        let resizeTimeout;
        window.addEventListener('resize', () => {
          clearTimeout(resizeTimeout);
          resizeTimeout = setTimeout(resizeCanvases, 100);
        });
      }

      initializeEvents() {
        // Canvas interaction
        this.canvas.addEventListener('mousedown', this.onCanvasMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.onCanvasMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.onCanvasMouseUp.bind(this));

        // Touch events for mobile
        this.canvas.addEventListener('touchstart', this.onCanvasTouchStart.bind(this), { passive: false });
        this.canvas.addEventListener('touchmove', this.onCanvasTouchMove.bind(this), { passive: false });
        this.canvas.addEventListener('touchend', this.onCanvasTouchEnd.bind(this), { passive: false });

        // Slider interactions
        this.hueSlider.addEventListener('mousedown', this.onHueSliderMouseDown.bind(this));
        this.hueSlider.addEventListener('touchstart', this.onHueSliderTouchStart.bind(this), { passive: false });

        // Input events
        this.bgInput.addEventListener('input', this.onBgInputChange.bind(this));
        this.bgInput.addEventListener('blur', this.validateColorInput.bind(this));
        this.textInput.addEventListener('input', this.onTextInputChange.bind(this));
        this.textInput.addEventListener('blur', this.validateColorInput.bind(this));
        this.swapBtn.addEventListener('click', this.swapColors.bind(this));
        this.formatSelect.addEventListener('change', this.updateInputFormat.bind(this));
        this.fontSizeInput.addEventListener('input', this.updatePreview.bind(this));
        this.fontWeightSelect.addEventListener('change', this.updatePreview.bind(this));

        // Edit mode radio buttons
        this.editBgRadio.addEventListener('change', this.onEditModeChange.bind(this));
        this.editTextRadio.addEventListener('change', this.onEditModeChange.bind(this));

        // Keyboard support
        this.hueSlider.addEventListener('keydown', this.onSliderKeyDown.bind(this));

        // Global mouse events
        document.addEventListener('mousemove', this.onDocumentMouseMove.bind(this));
        document.addEventListener('mouseup', this.onDocumentMouseUp.bind(this));
        document.addEventListener('touchmove', this.onDocumentTouchMove.bind(this), { passive: false });
        document.addEventListener('touchend', this.onDocumentTouchEnd.bind(this), { passive: false });

        this.isDragging = false;
        this.dragTarget = null;
      }

      onCanvasMouseDown(e) {
        this.isDragging = true;
        this.dragTarget = 'canvas';
        this.updateCanvasSelection(e);
      }

      onCanvasMouseMove(e) {
        if (this.isDragging && this.dragTarget === 'canvas') {
          this.updateCanvasSelection(e);
        }
      }

      onCanvasMouseUp() {
        if (this.dragTarget === 'canvas') {
          this.isDragging = false;
          this.dragTarget = null;
        }
      }

      onHueSliderMouseDown(e) {
        this.isDragging = true;
        this.dragTarget = 'hue';
        this.updateHueSelection(e);
      }

      onEditModeChange(e) {
        this.active = e.target.value;
        this.currentColor = { ...this.colors[this.active] };

        const hsv = ColorUtils.hslToHsv(this.currentColor.h, this.currentColor.s, this.currentColor.l);
        this.cursorPos = {
          x: (hsv.s / 100) * this.canvas.width,
          y: ((100 - hsv.v) / 100) * this.canvas.height,
        };

        this.updateUI();
        this.updateGuides();
      }

      onDocumentMouseMove(e) {
        if (this.isDragging && this.dragTarget === 'hue') {
          this.updateHueSelection(e);
        }
      }

      onDocumentMouseUp() {
        this.isDragging = false;
        this.dragTarget = null;
      }

      // Touch event handlers
      onCanvasTouchStart(e) {
        e.preventDefault();
        this.isDragging = true;
        this.dragTarget = 'canvas';
        const touch = e.touches[0];
        this.updateCanvasSelection({ clientX: touch.clientX, clientY: touch.clientY });
      }

      onCanvasTouchMove(e) {
        e.preventDefault();
        if (this.isDragging && this.dragTarget === 'canvas') {
          const touch = e.touches[0];
          this.updateCanvasSelection({ clientX: touch.clientX, clientY: touch.clientY });
        }
      }

      onCanvasTouchEnd(e) {
        e.preventDefault();
        if (this.dragTarget === 'canvas') {
          this.isDragging = false;
          this.dragTarget = null;
        }
      }

      onHueSliderTouchStart(e) {
        e.preventDefault();
        this.isDragging = true;
        this.dragTarget = 'hue';
        const touch = e.touches[0];
        this.updateHueSelection({ clientX: touch.clientX, clientY: touch.clientY });
      }

      onDocumentTouchMove(e) {
        if (this.isDragging) {
          e.preventDefault();
          const touch = e.touches[0];
          if (this.dragTarget === 'hue') {
            this.updateHueSelection({ clientX: touch.clientX, clientY: touch.clientY });
          }
        }
      }

      onDocumentTouchEnd(e) {
        if (this.dragTarget === 'hue') {
          this.isDragging = false;
          this.dragTarget = null;
        }
      }

      onSliderKeyDown(e) {
        const step = e.shiftKey ? 10 : 1;
        let handled = true;

        if (e.target === this.hueSlider) {
          switch (e.key) {
            case 'ArrowLeft':
            case 'ArrowDown':
              this.currentColor.h = Math.max(0, this.currentColor.h - step);
              break;
            case 'ArrowRight':
            case 'ArrowUp':
              this.currentColor.h = Math.min(360, this.currentColor.h + step);
              break;
            case 'Home':
              this.currentColor.h = 0;
              break;
            case 'End':
              this.currentColor.h = 360;
              break;
            default:
              handled = false;
          }

          if (handled) {
            this.colors[this.active] = { ...this.currentColor };
          }
        }

        if (handled) {
          e.preventDefault();
          this.updateUI();
        }
      }

      validateColorInput(e) {
        const input = e.target;
        const color = this.parseColor(input.value);

        if (!color && input.value.trim() !== '') {
          input.style.borderColor = '#ef4444';
          input.style.backgroundColor = '#fef2f2';

          setTimeout(() => {
            input.style.borderColor = '';
            input.style.backgroundColor = '';
          }, 2000);
        } else {
          input.style.borderColor = '';
          input.style.backgroundColor = '';
        }
      }

      updateCanvasSelection(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

        this.cursorPos = { x, y };

        const saturation = (x / rect.width) * 100;
        const value = 100 - (y / rect.height) * 100;

        const hsl = ColorUtils.hsvToHsl(this.currentColor.h, saturation, value);
        this.currentColor.s = hsl.s;
        this.currentColor.l = hsl.l;

        this.colors[this.active] = { ...this.currentColor };

        this.updateUI();
      }

      updateHueSelection(e) {
        const rect = this.hueSlider.getBoundingClientRect();
        const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        const hue = (x / rect.width) * 360;

        this.currentColor.h = hue;
        this.colors[this.active] = { ...this.currentColor };

        this.updateUI();
      }

      drawCanvas() {
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        if (width === 0 || height === 0) return;
        
        const imageData = this.ctx.createImageData(width, height);
        const data = imageData.data;

        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const saturation = (x / width) * 100;
            const value = 100 - (y / height) * 100;

            const hsl = ColorUtils.hsvToHsl(this.currentColor.h, saturation, value);
            const rgb = this.hslToRgb(hsl.h, hsl.s, hsl.l);
            const index = (y * width + x) * 4;

            data[index] = rgb.r;
            data[index + 1] = rgb.g;
            data[index + 2] = rgb.b;
            data[index + 3] = 255;
          }
        }

        this.ctx.putImageData(imageData, 0, 0);
      }

      isLargeText() {
        const size = parseFloat(this.fontSizeInput.value) || 16;
        const weight = parseInt(this.fontWeightSelect.value, 10) || 400;
        return size >= 24 || (size >= 18.66 && weight >= 700);
      }

      updateUI() {
        this.drawCanvas();
        this.updateCursorPosition();
        this.updateSliders();
        this.updatePreview();
        this.updateInputValues();
        this.updateContrastRatio();
        this.updateGuides();
      }

      updateCursorPosition() {
        const hsv = ColorUtils.hslToHsv(this.currentColor.h, this.currentColor.s, this.currentColor.l);
        const x = (hsv.s / 100) * this.canvas.width;
        const y = ((100 - hsv.v) / 100) * this.canvas.height;

        this.cursor.style.left = x + 'px';
        this.cursor.style.top = y + 'px';
      }

      updateSliders() {
        const huePercent = (this.currentColor.h / 360) * 100;
        this.hueThumb.style.left = huePercent + '%';
      }

      updatePreview() {
        const bgColor = this.parseColor(this.bgInput.value);
        const textColor = this.parseColor(this.textInput.value);
        const fontSize = this.fontSizeInput.value;
        const fontWeight = this.fontWeightSelect.value;

        if (bgColor && textColor) {
          this.preview.style.background = `rgb(${bgColor.r}, ${bgColor.g}, ${bgColor.b})`;
          this.previewText.style.color = `rgb(${textColor.r}, ${textColor.g}, ${textColor.b})`;
          this.previewText.style.fontSize = fontSize;
          this.previewText.style.fontWeight = fontWeight;
        }
      }

updateInputValues() {
  const format = this.formatSelect.value;
  
  ['background', 'text'].forEach(colorType => {
    const color = this.colors[colorType];
    const rgb = this.hslToRgb(color.h, color.s, color.l);
    let value;

    switch (format) {
      case 'hex':
        value = this.rgbToHex(rgb.r, rgb.g, rgb.b);
        break;
      case 'rgb':
        value = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
        break;
      case 'hsl':
        value = `hsl(${Math.round(color.h)}, ${Math.round(color.s)}%, ${Math.round(color.l)}%)`;
        break;
      default:
        value = this.rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    const targetInput = colorType === 'background' ? this.bgInput : this.textInput;
    if (document.activeElement !== targetInput) {
      targetInput.value = value;
    }
  });
}

      updateContrastRatio() {
        const bgColor = this.parseColor(this.bgInput.value);
        const textColor = this.parseColor(this.textInput.value);

        if (bgColor && textColor) {
          const ratio = this.calculateContrastRatio(bgColor, textColor);
          const fontSize = parseFloat(this.fontSizeInput.value) || 16;
          const fontWeight = parseInt(this.fontWeightSelect.value, 10) || 400;

          const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);

          const aaThreshold = isLargeText ? 3.0 : 4.5;
          const aaaThreshold = isLargeText ? 4.5 : 7.0;

          const aaPass = ratio >= aaThreshold;
          const aaaPass = ratio >= aaaThreshold;

          let statusText = `${ratio.toFixed(1)}:1 `;
          statusText += aaPass ? 'AA✓ ' : 'AA✗ ';
          statusText += aaaPass ? 'AAA✓' : 'AAA✗';

          if (isLargeText) {
            statusText += ' (Large)';
          }

          this.contrastRatio.textContent = statusText;

          const statusClass = aaaPass ? '#059669' : aaPass ? '#d97706' : '#dc2626';
          this.contrastRatio.style.color = statusClass;
        }
      }

      onBgInputChange() {
        const color = this.parseColor(this.bgInput.value);
        if (color) {
          const hsl = this.rgbToHsl(color.r, color.g, color.b);
          this.colors.background = hsl;

          if (this.active === 'background') {
            this.currentColor = { ...hsl };
          }

          const detectedFormat = this.autoDetectFormat(this.bgInput.value);
          if (this.formatSelect.value !== detectedFormat) {
            this.formatSelect.value = detectedFormat;
          }

          this.updateUI();
        }
      }

      onTextInputChange() {
        const color = this.parseColor(this.textInput.value);
        if (color) {
          const hsl = this.rgbToHsl(color.r, color.g, color.b);
          this.colors.text = hsl;

          if (this.active === 'text') {
            this.currentColor = { ...hsl };
          }
        }
        this.updatePreview();
        this.updateContrastRatio();
        this.updateGuides();
      }

      swapColors() {
        const bgValue = this.bgInput.value;
        const textValue = this.textInput.value;

        this.bgInput.value = textValue;
        this.textInput.value = bgValue;

        this.onBgInputChange();
        this.onTextInputChange();
      }

      updateInputFormat() {
  this.updateInputValues();
      }

      autoDetectFormat(colorString) {
        if (colorString.startsWith('#')) {
          return 'hex';
        } else if (colorString.startsWith('rgb(')) {
          return 'rgb';
        } else if (colorString.startsWith('hsl(')) {
          return 'hsl';
        }
        return 'hex';
      }

      hslToRgb(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;

        const hue2rgb = (p, q, t) => {
          if (t < 0) t += 1;
          if (t > 1) t -= 1;
          if (t < 1 / 6) return p + (q - p) * 6 * t;
          if (t < 1 / 2) return q;
          if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
          return p;
        };

        let r, g, b;
        if (s === 0) {
          r = g = b = l;
        } else {
          const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
          const p = 2 * l - q;
          r = hue2rgb(p, q, h + 1 / 3);
          g = hue2rgb(p, q, h);
          b = hue2rgb(p, q, h - 1 / 3);
        }

        return {
          r: Math.round(r * 255),
          g: Math.round(g * 255),
          b: Math.round(b * 255),
        };
      }

      rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h,
          s,
          l = (max + min) / 2;

        if (max === min) {
          h = s = 0;
        } else {
          const d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          switch (max) {
            case r:
              h = (g - b) / d + (g < b ? 6 : 0);
              break;
            case g:
              h = (b - r) / d + 2;
              break;
            case b:
              h = (r - g) / d + 4;
              break;
          }
          h /= 6;
        }

        return {
          h: Math.round(h * 360),
          s: Math.round(s * 100),
          l: Math.round(l * 100),
        };
      }

      rgbToHex(r, g, b) {
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
      }

      parseColor(colorString) {
        if (!colorString || typeof colorString !== 'string') return null;

        const clean = colorString.trim().toLowerCase();

        if (clean.startsWith('#')) {
          const hex = clean.slice(1);
          if (hex.length === 3) {
            return {
              r: parseInt(hex[0] + hex[0], 16),
              g: parseInt(hex[1] + hex[1], 16),
              b: parseInt(hex[2] + hex[2], 16),
            };
          } else if (hex.length === 6) {
            return {
              r: parseInt(hex.slice(0, 2), 16),
              g: parseInt(hex.slice(2, 4), 16),
              b: parseInt(hex.slice(4, 6), 16),
            };
          }
        }

        const rgbMatch = clean.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
        if (rgbMatch) {
          return {
            r: parseInt(rgbMatch[1]),
            g: parseInt(rgbMatch[2]),
            b: parseInt(rgbMatch[3]),
          };
        }

        const hslMatch = clean.match(/hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/);
        if (hslMatch) {
          const h = parseInt(hslMatch[1]);
          const s = parseInt(hslMatch[2]);
          const l = parseInt(hslMatch[3]);
          return this.hslToRgb(h, s, l);
        }

        const namedColors = {
          red: { r: 255, g: 0, b: 0 },
          green: { r: 0, g: 128, b: 0 },
          blue: { r: 0, g: 0, b: 255 },
          white: { r: 255, g: 255, b: 255 },
          black: { r: 0, g: 0, b: 0 },
          yellow: { r: 255, g: 255, b: 0 },
          cyan: { r: 0, g: 255, b: 255 },
          magenta: { r: 255, g: 0, b: 255 },
          orange: { r: 255, g: 165, b: 0 },
          purple: { r: 128, g: 0, b: 128 },
          pink: { r: 255, g: 192, b: 203 },
          gray: { r: 128, g: 128, b: 128 },
          grey: { r: 128, g: 128, b: 128 },
        };

        if (namedColors[clean]) {
          return namedColors[clean];
        }

        return null;
      }

      calculateContrastRatio(color1, color2) {
        const luminance = (r, g, b) => {
          const [rs, gs, bs] = [r, g, b].map(c => {
            c = c / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
        };

        const lum1 = luminance(color1.r, color1.g, color1.b);
        const lum2 = luminance(color2.r, color2.g, color2.b);

        const lighter = Math.max(lum1, lum2);
        const darker = Math.min(lum1, lum2);

        return (lighter + 0.05) / (darker + 0.05);
      }

      updateGuides() {
        if (!this.overlayCanvas) return;
        const ctx = this.overlayCanvas.getContext('2d', { willReadFrequently: true });
        const W = this.overlayCanvas.width;
        const H = this.overlayCanvas.height;
        
        if (W === 0 || H === 0) return;
        
        ctx.clearRect(0, 0, W, H);

        const AA = this.isLargeText() ? 3 : 4.5;
        const AAA = this.isLargeText() ? 4.5 : 7;
        const hue = this.currentColor.h;

        const aaOK = (sat, val) => {
          const color = ColorUtils.hsvToHsl(hue, sat, val);
          const bg = this.active === 'background' ? color : this.colors.background;
          const fg = this.active === 'background' ? this.colors.text : color;
          return ColorUtils.getContrastRatio(bg, fg) >= AA;
        };

        const aaaOK = (sat, val) => {
          const color = ColorUtils.hsvToHsl(hue, sat, val);
          const bg = this.active === 'background' ? color : this.colors.background;
          const fg = this.active === 'background' ? this.colors.text : color;
          return ColorUtils.getContrastRatio(bg, fg) >= AAA;
        };

        const step = 2;
        const gridAA = [];
        const gridAAA = [];
        for (let y = 0; y < H; y += step) {
          const rowAA = [];
          const rowAAA = [];
          for (let x = 0; x < W; x += step) {
            const sat = (x / W) * 100;
            const val = 100 - (y / H) * 100;
            rowAA.push(aaOK(sat, val));
            rowAAA.push(aaaOK(sat, val));
          }
          gridAA.push(rowAA);
          gridAAA.push(rowAAA);
        }

        const boundariesAA = [];
        for (let y = 0; y < gridAA.length - 1; y++) {
          for (let x = 0; x < gridAA[y].length - 1; x++) {
            const tl = gridAA[y][x],
              tr = gridAA[y][x + 1];
            const bl = gridAA[y + 1][x],
              br = gridAA[y + 1][x + 1];

            const states = [tl, tr, bl, br];
            if (states.some(Boolean) && states.some(s => !s)) {
              const cellX = x * step,
                cellY = y * step;
              if (tl !== tr) boundariesAA.push({ x: cellX + step / 2, y: cellY, edge: 'top' });
              if (tr !== br) boundariesAA.push({ x: cellX + step, y: cellY + step / 2, edge: 'right' });
              if (br !== bl) boundariesAA.push({ x: cellX + step / 2, y: cellY + step, edge: 'bottom' });
              if (bl !== tl) boundariesAA.push({ x: cellX, y: cellY + step / 2, edge: 'left' });
            }
          }
        }

        const boundariesAAA = [];
        for (let y = 0; y < gridAAA.length - 1; y++) {
          for (let x = 0; x < gridAAA[y].length - 1; x++) {
            const tl = gridAAA[y][x],
              tr = gridAAA[y][x + 1];
            const bl = gridAAA[y + 1][x],
              br = gridAAA[y + 1][x + 1];

            const states = [tl, tr, bl, br];
            if (states.some(Boolean) && states.some(s => !s)) {
              const cellX = x * step,
                cellY = y * step;
              if (tl !== tr) boundariesAAA.push({ x: cellX + step / 2, y: cellY, edge: 'top' });
              if (tr !== br) boundariesAAA.push({ x: cellX + step, y: cellY + step / 2, edge: 'right' });
              if (br !== bl) boundariesAAA.push({ x: cellX + step / 2, y: cellY + step, edge: 'bottom' });
              if (bl !== tl) boundariesAAA.push({ x: cellX, y: cellY + step / 2, edge: 'left' });
            }
          }
        }

        const drawBoundary = (boundaries, color, width) => {
          if (boundaries.length < 2) return;
          
          ctx.beginPath();
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          
          boundaries.forEach((point, i) => {
            if (i === 0) {
              ctx.moveTo(point.x, point.y);
            } else {
              ctx.lineTo(point.x, point.y);
            }
          });
          
          ctx.stroke();
        };

        if (boundariesAA.length > 0) {
          drawBoundary(boundariesAA, 'rgba(255,255,255,0.6)', 2);
        }
        
        if (boundariesAAA.length > 0) {
          drawBoundary(boundariesAAA, 'rgba(255,255,255,0.8)', 2);
        }
      }
    }

    // Initialize the color picker when the page loads
    document.addEventListener('DOMContentLoaded', () => {
      new SimpleColorPicker();
    });