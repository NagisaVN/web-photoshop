// State variables
let imageFile = null;
let isFlipped = false;
let rotationAngle = 0;
let canvas = null;
let ctx = null;
let originalImageData = null;
let isDrawingMode = false;
let brushSize = 10;
let brushOpacity = 100;
let canvasHistory = [];
let zoomLevel = 100;
let canvasScale = 1;
let bgBlurAmount = 0;
let isBgBlurred = false;
let backgroundImageData = null;

// DOM Elements
const imageInput = document.getElementById('imageInput');
const preview = document.getElementById('preview');
const noImagePlaceholder = document.querySelector('.no-image-placeholder');
const previewContainer = document.getElementById('previewContainer');
const editCanvas = document.getElementById('editCanvas');
const blemishTools = document.getElementById('blemishTools');
const imageInfo = document.getElementById('imageInfo');

const blurSlider = document.getElementById('blurSlider');
const grayscaleSlider = document.getElementById('grayscaleSlider');
const brightnessSlider = document.getElementById('brightnessSlider');
const contrastSlider = document.getElementById('contrastSlider');

const blurValue = document.getElementById('blurValue');
const grayscaleValue = document.getElementById('grayscaleValue');
const brightnessValue = document.getElementById('brightnessValue');
const contrastValue = document.getElementById('contrastValue');

const flipBtn = document.getElementById('flipBtn');
const rotateBtn = document.getElementById('rotateBtn');
const resetBtn = document.getElementById('resetBtn');
const downloadBtn = document.getElementById('downloadBtn');

// Blemish tool elements
const brushSize_slider = document.getElementById('brushSize');
const brushOpacity_slider = document.getElementById('brushOpacity');
const brushSizeValue = document.getElementById('brushSizeValue');
const brushOpacityValue = document.getElementById('brushOpacityValue');
const blemishBtn = document.getElementById('blemishBtn');
const undoBlemishBtn = document.getElementById('undoBlemishBtn');
const resetBlemishBtn = document.getElementById('resetBlemishBtn');

// Zoom elements
const zoomControls = document.getElementById('zoomControls');
const zoomOutBtn = document.getElementById('zoomOutBtn');
const zoomInBtn = document.getElementById('zoomInBtn');
const zoomSlider = document.getElementById('zoomSlider');
const zoomPercentage = document.getElementById('zoomPercentage');
const fitScreenBtn = document.getElementById('fitScreenBtn');

// Background elements
const backgroundTools = document.getElementById('backgroundTools');
const bgBlurSlider = document.getElementById('bgBlurSlider');
const bgBlurValue = document.getElementById('bgBlurValue');
const removeBgBtn = document.getElementById('removeBgBtn');
const blurBgBtn = document.getElementById('blurBgBtn');
const resetBgBtn = document.getElementById('resetBgBtn');

// Initialize Event Listeners
function initializeEventListeners() {
    // File input
    imageInput.addEventListener('change', handleImageUpload);

    // Drag and drop
    const uploadBox = document.querySelector('.upload-box');
    uploadBox.addEventListener('dragover', handleDragOver);
    uploadBox.addEventListener('dragleave', handleDragLeave);
    uploadBox.addEventListener('drop', handleDrop);

    // Range sliders
    blurSlider.addEventListener('input', handleBlur);
    grayscaleSlider.addEventListener('input', handleGrayscale);
    brightnessSlider.addEventListener('input', handleBrightness);
    contrastSlider.addEventListener('input', handleContrast);

    // Buttons
    flipBtn.addEventListener('click', handleFlip);
    rotateBtn.addEventListener('click', handleRotate);
    resetBtn.addEventListener('click', handleReset);
    downloadBtn.addEventListener('click', handleDownload);

    // Blemish tool listeners
    brushSize_slider.addEventListener('input', handleBrushSizeChange);
    brushOpacity_slider.addEventListener('input', handleBrushOpacityChange);
    blemishBtn.addEventListener('click', toggleBlemishMode);
    undoBlemishBtn.addEventListener('click', undoBlemish);
    resetBlemishBtn.addEventListener('click', resetBlemish);

    // Canvas drawing listeners
    editCanvas.addEventListener('mousedown', startDrawing);
    editCanvas.addEventListener('mousemove', draw);
    editCanvas.addEventListener('mouseup', stopDrawing);
    editCanvas.addEventListener('mouseout', stopDrawing);

    // Zoom listeners
    zoomOutBtn.addEventListener('click', zoomOut);
    zoomInBtn.addEventListener('click', zoomIn);
    zoomSlider.addEventListener('input', handleZoomSlider);
    fitScreenBtn.addEventListener('click', fitToScreen);
    
    // Mouse wheel zoom
    previewContainer.addEventListener('wheel', handleMouseWheelZoom);

    // Background tool listeners
    bgBlurSlider.addEventListener('input', handleBgBlurChange);
    removeBgBtn.addEventListener('click', removeBackground);
    blurBgBtn.addEventListener('click', blurBackground);
    resetBgBtn.addEventListener('click', resetBackground);
}

// File Upload Handlers
function handleImageUpload(e) {
    const file = e.target.files[0];
    if (file) {
        loadImage(file);
    }
}

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    this.style.borderColor = 'var(--secondary-color)';
    this.style.background = 'rgba(236, 72, 153, 0.1)';
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    this.style.borderColor = 'var(--primary-color)';
    this.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(236, 72, 153, 0.05) 100%)';
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    this.style.borderColor = 'var(--primary-color)';
    this.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(236, 72, 153, 0.05) 100%)';

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        const file = files[0];
        if (file.type.startsWith('image/')) {
            loadImage(file);
        } else {
            alert('Vui lòng chọn một file ảnh hợp lệ!');
        }
    }
}

function loadImage(file) {
    imageFile = file;
    const reader = new FileReader();

    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            // Update canvas size and draw image
            canvas = editCanvas;
            ctx = canvas.getContext('2d', { willReadFrequently: true });
            
            canvas.width = img.width;
            canvas.height = img.height;
            
            ctx.drawImage(img, 0, 0);
            originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            canvasHistory = [];
            
            // Show canvas and hide placeholder
            editCanvas.style.display = 'block';
            preview.classList.remove('active');
            noImagePlaceholder.classList.add('hidden');
            
            // Show blemish tools
            blemishTools.style.display = 'block';
            previewContainer.classList.remove('editing');
            
    // Show zoom controls
    zoomControls.style.display = 'block';
    zoomLevel = 100;
    canvasScale = 1;
    updateZoomDisplay();
    
    // Show background tools
    backgroundTools.style.display = 'block';
    bgBlurAmount = 0;
    isBgBlurred = false;
    backgroundImageData = originalImageData;
    bgBlurSlider.value = 0;
    bgBlurValue.textContent = '0';
    
    // Update image info
    imageInfo.textContent = `${img.width} x ${img.height}px`;

            // Reset all controls
            handleReset();
        };
        img.src = e.target.result;
    };

    reader.readAsDataURL(file);
}

// ============== ZOOM FUNCTIONS ==============

function updateZoomDisplay() {
    zoomPercentage.textContent = Math.round(zoomLevel) + '%';
    zoomSlider.value = zoomLevel;
    applyZoom();
}

function applyZoom() {
    canvasScale = zoomLevel / 100;
    editCanvas.style.transform = `scale(${canvasScale})`;
}

function zoomIn() {
    zoomLevel = Math.min(zoomLevel + 20, 400);
    updateZoomDisplay();
}

function zoomOut() {
    zoomLevel = Math.max(zoomLevel - 20, 50);
    updateZoomDisplay();
}

function handleZoomSlider() {
    zoomLevel = parseInt(zoomSlider.value);
    updateZoomDisplay();
}

function fitToScreen() {
    const container = previewContainer;
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    
    const containerWidth = container.offsetWidth - 20; // Account for padding
    const containerHeight = container.offsetHeight - 20;
    
    const scaleX = containerWidth / canvasWidth;
    const scaleY = containerHeight / canvasHeight;
    
    zoomLevel = Math.min(scaleX, scaleY) * 100;
    zoomLevel = Math.max(50, Math.min(zoomLevel, 400)); // Clamp between 50 and 400
    
    updateZoomDisplay();
}

function handleMouseWheelZoom(e) {
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        
        if (e.deltaY < 0) {
            // Scroll up - zoom in
            zoomLevel = Math.min(zoomLevel + 10, 400);
        } else {
            // Scroll down - zoom out
            zoomLevel = Math.max(zoomLevel - 10, 50);
        }
        
        updateZoomDisplay();
    }
}

// Filter Handlers
function applyFilters() {
    const blur = blurSlider.value;
    const grayscale = grayscaleSlider.value;
    const brightness = brightnessSlider.value;
    const contrast = contrastSlider.value;

    const filters = `
        blur(${blur}px)
        grayscale(${grayscale}%)
        brightness(${brightness}%)
        contrast(${contrast}%)
    `;

    let transform = '';

    if (isFlipped) {
        transform += 'scaleX(-1) ';
    }

    if (rotationAngle !== 0) {
        transform += `rotate(${rotationAngle}deg)`;
    }

    // Apply filters to both canvas and preview image
    if (editCanvas.style.display !== 'none' && canvas) {
        editCanvas.style.filter = filters;
        editCanvas.style.transform = transform || 'none';
    } else {
        preview.style.filter = filters;
        preview.style.transform = transform || 'none';
    }
}

function handleBlur() {
    blurValue.textContent = blurSlider.value;
    applyFilters();
}

function handleGrayscale() {
    grayscaleValue.textContent = grayscaleSlider.value + '%';
    applyFilters();
}

function handleBrightness() {
    brightnessValue.textContent = brightnessSlider.value + '%';
    applyFilters();
}

function handleContrast() {
    contrastValue.textContent = contrastSlider.value + '%';
    applyFilters();
}

function handleFlip() {
    if (!canvas && !preview.src) {
        alert('Vui lòng chọn ảnh trước!');
        return;
    }

    isFlipped = !isFlipped;
    flipBtn.style.opacity = isFlipped ? '0.7' : '1';
    flipBtn.style.backgroundColor = isFlipped ? 'rgba(102, 126, 234, 0.8)' : '';
    applyFilters();
}

function handleRotate() {
    if (!canvas && !preview.src) {
        alert('Vui lòng chọn ảnh trước!');
        return;
    }

    rotationAngle = (rotationAngle + 90) % 360;
    rotateBtn.textContent = `🔄 Xoay ảnh (rotate) - ${rotationAngle}°`;
    applyFilters();
}

function handleReset() {
    // Reset all slider values
    blurSlider.value = 0;
    grayscaleSlider.value = 0;
    brightnessSlider.value = 100;
    contrastSlider.value = 100;

    // Update value displays
    blurValue.textContent = '0';
    grayscaleValue.textContent = '0%';
    brightnessValue.textContent = '100%';
    contrastValue.textContent = '100%';

    // Reset flip and rotation
    isFlipped = false;
    rotationAngle = 0;
    flipBtn.style.opacity = '1';
    flipBtn.style.backgroundColor = '';
    rotateBtn.textContent = '🔄 Xoay ảnh (rotate)';

    // Apply reset filters
    applyFilters();
}

function handleDownload() {
    if (!canvas || !ctx) {
        alert('Vui lòng chọn ảnh trước!');
        return;
    }

    // Create a new canvas for the final image
    const downloadCanvas = document.createElement('canvas');
    downloadCanvas.width = canvas.width;
    downloadCanvas.height = canvas.height;
    const downloadCtx = downloadCanvas.getContext('2d');

    // Apply rotation and flip transformations
    downloadCtx.save();
    downloadCtx.translate(downloadCanvas.width / 2, downloadCanvas.height / 2);
    
    if (rotationAngle !== 0) {
        downloadCtx.rotate((rotationAngle * Math.PI) / 180);
    }
    
    if (isFlipped) {
        downloadCtx.scale(-1, 1);
    }
    
    downloadCtx.drawImage(canvas, -downloadCanvas.width / 2, -downloadCanvas.height / 2);
    downloadCtx.restore();

    // Download the image
    const link = document.createElement('a');
    link.href = downloadCanvas.toDataURL('image/png');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    link.download = `edited-image-${timestamp}.png`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    alert('✅ Ảnh đã được tải xuống thành công!');
}

// ============== BLEMISH REMOVER FUNCTIONS ==============

function handleBrushSizeChange() {
    brushSize = brushSize_slider.value;
    brushSizeValue.textContent = brushSize;
}

function handleBrushOpacityChange() {
    brushOpacity = brushOpacity_slider.value;
    brushOpacityValue.textContent = brushOpacity + '%';
}

function toggleBlemishMode() {
    if (!canvas) {
        alert('Vui lòng chọn ảnh trước!');
        return;
    }

    isDrawingMode = !isDrawingMode;
    blemishBtn.classList.toggle('active', isDrawingMode);
    previewContainer.classList.toggle('editing', isDrawingMode);
    
    if (isDrawingMode) {
        blemishBtn.textContent = '✏️ Đang xóa khuyết điểm...';
    } else {
        blemishBtn.textContent = '✏️ Xóa khuyết điểm';
    }
}

function startDrawing(e) {
    if (!isDrawingMode) return;
    
    const rect = editCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / canvasScale;
    const y = (e.clientY - rect.top) / canvasScale;
    
    // Save current state to history
    canvasHistory.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    
    // Draw circle
    applyHealing(x, y);
}

function draw(e) {
    if (!isDrawingMode || e.buttons === 0) return;
    
    const rect = editCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / canvasScale;
    const y = (e.clientY - rect.top) / canvasScale;
    
    applyHealing(x, y);
}

function stopDrawing() {
    // Drawing stops automatically
}

function applyHealing(x, y) {
    const scaledX = x;
    const scaledY = y;
    
    const radius = brushSize / 2;
    const opacity = brushOpacity / 100;
    
    // Create circular gradient for healing brush
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Sample surrounding area for healing
    const sampleRadius = brushSize * 2;
    let r = 0, g = 0, b = 0, count = 0;
    
    // Get average color from surrounding area
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
        const sx = Math.cos(angle) * sampleRadius + scaledX;
        const sy = Math.sin(angle) * sampleRadius + scaledY;
        
        if (sx >= 0 && sx < canvas.width && sy >= 0 && sy < canvas.height) {
            const idx = (Math.floor(sy) * canvas.width + Math.floor(sx)) * 4;
            r += data[idx];
            g += data[idx + 1];
            b += data[idx + 2];
            count++;
        }
    }
    
    if (count > 0) {
        r = Math.floor(r / count);
        g = Math.floor(g / count);
        b = Math.floor(b / count);
    }
    
    // Apply healing to circular area
    for (let i = -radius; i < radius; i++) {
        for (let j = -radius; j < radius; j++) {
            const dist = Math.sqrt(i * i + j * j);
            if (dist < radius) {
                const px = Math.floor(scaledX + i);
                const py = Math.floor(scaledY + j);
                
                if (px >= 0 && px < canvas.width && py >= 0 && py < canvas.height) {
                    const idx = (py * canvas.width + px) * 4;
                    const falloff = (1 - dist / radius) * opacity;
                    
                    data[idx] = Math.round(data[idx] * (1 - falloff) + r * falloff);
                    data[idx + 1] = Math.round(data[idx + 1] * (1 - falloff) + g * falloff);
                    data[idx + 2] = Math.round(data[idx + 2] * (1 - falloff) + b * falloff);
                }
            }
        }
    }
    
    ctx.putImageData(imageData, 0, 0);
}

function undoBlemish() {
    if (canvasHistory.length > 0) {
        const previousState = canvasHistory.pop();
        ctx.putImageData(previousState, 0, 0);
    } else {
        alert('Không có gì để undo!');
    }
}

function resetBlemish() {
    if (originalImageData) {
        ctx.putImageData(originalImageData, 0, 0);
        canvasHistory = [];
        blemishBtn.classList.remove('active');
        isDrawingMode = false;
        blemishBtn.textContent = '✏️ Xóa khuyết điểm';
        previewContainer.classList.remove('editing');
    }
}

// ============== BACKGROUND PROCESSING FUNCTIONS ==============

function handleBgBlurChange() {
    bgBlurAmount = parseInt(bgBlurSlider.value);
    bgBlurValue.textContent = bgBlurAmount;
    
    if (isBgBlurred) {
        blurBackground();
    }
}

function detectBackground() {
    /**
     * Phát hiện background sử dụng edge detection
     * Trả về imageData với background được tách biệt
     */
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Áp dụng Sobel edge detection để phát hiện cạnh
    const edges = new Uint8ClampedArray(canvas.width * canvas.height);
    
    for (let y = 1; y < canvas.height - 1; y++) {
        for (let x = 1; x < canvas.width - 1; x++) {
            const idx = (y * canvas.width + x) * 4;
            
            // Tính gradient X
            let gx = 0;
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const neighborIdx = ((y + dy) * canvas.width + (x + dx)) * 4;
                    const gray = (data[neighborIdx] + data[neighborIdx + 1] + data[neighborIdx + 2]) / 3;
                    gx += gray * (dx > 0 ? 2 : dx < 0 ? -2 : 1);
                }
            }
            
            edges[y * canvas.width + x] = Math.min(255, Math.abs(gx) / 16);
        }
    }
    
    // Tạo mask từ edges
    const maskData = ctx.createImageData(canvas.width, canvas.height);
    const maskPixels = maskData.data;
    
    for (let i = 0; i < edges.length; i++) {
        const edgeStrength = edges[i];
        const threshold = 30;
        
        // Nếu là cạnh, đánh dấu là foreground
        if (edgeStrength > threshold) {
            maskPixels[i * 4] = 255;
            maskPixels[i * 4 + 1] = 255;
            maskPixels[i * 4 + 2] = 255;
            maskPixels[i * 4 + 3] = 255;
        } else {
            maskPixels[i * 4 + 3] = 0; // Background (transparent)
        }
    }
    
    return maskData;
}

function removeBackground() {
    if (!canvas || !ctx) {
        alert('Vui lòng chọn ảnh trước!');
        return;
    }
    
    try {
        // Lấy image data gốc
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Phương pháp: Chroma Key (Green/Blue Screen removal)
        // Phát hiện màu dominant ở border
        
        const borderPixels = [];
        
        // Lấy samples từ border (5% từ mỗi cạnh)
        const margin = Math.min(50, Math.floor(canvas.width * 0.1));
        
        // Top border
        for (let x = 0; x < canvas.width; x++) {
            for (let y = 0; y < margin; y++) {
                const idx = (y * canvas.width + x) * 4;
                borderPixels.push({r: data[idx], g: data[idx + 1], b: data[idx + 2]});
            }
        }
        
        // Bottom border
        for (let x = 0; x < canvas.width; x++) {
            for (let y = Math.max(0, canvas.height - margin); y < canvas.height; y++) {
                const idx = (y * canvas.width + x) * 4;
                borderPixels.push({r: data[idx], g: data[idx + 1], b: data[idx + 2]});
            }
        }
        
        // Left border
        for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < margin; x++) {
                const idx = (y * canvas.width + x) * 4;
                borderPixels.push({r: data[idx], g: data[idx + 1], b: data[idx + 2]});
            }
        }
        
        // Right border
        for (let y = 0; y < canvas.height; y++) {
            for (let x = Math.max(0, canvas.width - margin); x < canvas.width; x++) {
                const idx = (y * canvas.width + x) * 4;
                borderPixels.push({r: data[idx], g: data[idx + 1], b: data[idx + 2]});
            }
        }
        
        // Tìm màu dominant (background color)
        const colorBuckets = {};
        borderPixels.forEach(pixel => {
            // Nhóm pixel theo màu gần nhất (tolerance = 10)
            const key = `${Math.round(pixel.r/10)*10},${Math.round(pixel.g/10)*10},${Math.round(pixel.b/10)*10}`;
            colorBuckets[key] = (colorBuckets[key] || 0) + 1;
        });
        
        let bgColor = {r: 255, g: 255, b: 255};
        let maxCount = 0;
        
        for (const [colorStr, count] of Object.entries(colorBuckets)) {
            if (count > maxCount) {
                maxCount = count;
                const [r, g, b] = colorStr.split(',').map(Number);
                bgColor = {r, g, b};
            }
        }
        
        const bgR = bgColor.r;
        const bgG = bgColor.g;
        const bgB = bgColor.b;
        
        // Xác định kiểu background
        const isGreenScreen = bgG > bgR && bgG > bgB && bgG > 100;
        const isBlueScreen = bgB > bgR && bgB > bgG && bgB > 100;
        
        // Áp dụng Chroma Key removal
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            // Tính khoảng cách màu trong không gian RGB
            const distance = Math.sqrt(
                Math.pow(r - bgR, 2) +
                Math.pow(g - bgG, 2) +
                Math.pow(b - bgB, 2)
            );
            
            // Tính luminance
            const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            
            // Tính saturation
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const saturation = max === 0 ? 0 : (max - min) / max;
            
            let isBackground = false;
            
            if (isGreenScreen) {
                // Green screen: xóa màu xanh lá
                // Nếu green cao và red/blue thấp
                if (g > 100 && g > r * 1.5 && g > b * 1.5 && distance < 80) {
                    isBackground = true;
                }
            } else if (isBlueScreen) {
                // Blue screen: xóa màu xanh dương
                if (b > 100 && b > r * 1.5 && b > g * 1.5 && distance < 80) {
                    isBackground = true;
                }
            } else {
                // Background thường (trắng, xám, đen)
                if (distance < 70) {
                    // Nếu gần màu background
                    if (saturation < 0.3) {
                        // Saturation thấp = background
                        isBackground = true;
                    } else if (distance < 50) {
                        // Rất gần background color
                        isBackground = true;
                    }
                }
            }
            
            if (isBackground) {
                data[i + 3] = 0; // Alpha = 0 (transparent)
            } else {
                data[i + 3] = 255; // Alpha = 255 (opaque)
            }
        }
        
        // Áp dụng edge smoothing để làm mịn cạnh
        edgeSmoothing(data, canvas.width, canvas.height);
        
        ctx.putImageData(imageData, 0, 0);
        backgroundImageData = imageData;
        
        alert('✅ Đã cắt background! Thuật toán được tối ưu cho cả background xanh lá, xanh dương và các màu khác.');
    } catch (e) {
        alert('❌ Lỗi khi cắt background: ' + e.message);
    }
}

function edgeSmoothing(data, width, height) {
    /**
     * Làm mịn cạnh để kết quả không bị jagged
     */
    const kernel = 1;
    const tempData = new Uint8ClampedArray(data.length);
    tempData.set(data);
    
    for (let y = kernel; y < height - kernel; y++) {
        for (let x = kernel; x < width - kernel; x++) {
            const idx = (y * width + x) * 4;
            const centerAlpha = tempData[idx + 3];
            
            // Nếu ở cạnh transition (không hoàn toàn trong hoặc ngoài)
            if ((centerAlpha > 0 && centerAlpha < 255)) {
                // Lấy average alpha từ neighbors
                let sum = 0, count = 0;
                for (let dy = -kernel; dy <= kernel; dy++) {
                    for (let dx = -kernel; dx <= kernel; dx++) {
                        const nIdx = ((y + dy) * width + (x + dx)) * 4;
                        sum += tempData[nIdx + 3];
                        count++;
                    }
                }
                data[idx + 3] = Math.round(sum / count);
            }
        }
    }
}

function blurBackground() {
    if (!canvas || !ctx) {
        alert('Vui lòng chọn ảnh trước!');
        return;
    }
    
    isBgBlurred = true;
    blurBgBtn.classList.add('active');
    
    try {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        const blurRadius = bgBlurAmount;
        if (blurRadius === 0) {
            alert('Vui lòng điều chỉnh độ mờ > 0!');
            return;
        }
        
        // Tạo gaussian blur kernel
        const kernel = createGaussianKernel(blurRadius);
        
        // Áp dụng blur
        const blurred = ctx.createImageData(canvas.width, canvas.height);
        const blurredData = blurred.data;
        
        for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
                const idx = (y * canvas.width + x) * 4;
                
                // Tính weighted average của surrounding pixels
                let r = 0, g = 0, b = 0, a = 0, total = 0;
                
                for (let ky = 0; ky < kernel.length; ky++) {
                    for (let kx = 0; kx < kernel[0].length; kx++) {
                        const py = y + ky - Math.floor(kernel.length / 2);
                        const px = x + kx - Math.floor(kernel[0].length / 2);
                        
                        if (py >= 0 && py < canvas.height && px >= 0 && px < canvas.width) {
                            const pIdx = (py * canvas.width + px) * 4;
                            const weight = kernel[ky][kx];
                            
                            r += data[pIdx] * weight;
                            g += data[pIdx + 1] * weight;
                            b += data[pIdx + 2] * weight;
                            a += data[pIdx + 3] * weight;
                            total += weight;
                        }
                    }
                }
                
                blurredData[idx] = Math.round(r / total);
                blurredData[idx + 1] = Math.round(g / total);
                blurredData[idx + 2] = Math.round(b / total);
                blurredData[idx + 3] = Math.round(a / total);
            }
        }
        
        // Áp dụng blur chỉ trên background (alpha thấp)
        const result = ctx.createImageData(canvas.width, canvas.height);
        const resultData = result.data;
        
        for (let i = 0; i < data.length; i += 4) {
            const originalAlpha = data[i + 3];
            
            // Nếu là background (alpha < 200), sử dụng blurred version
            if (originalAlpha < 200) {
                resultData[i] = blurredData[i];
                resultData[i + 1] = blurredData[i + 1];
                resultData[i + 2] = blurredData[i + 2];
                resultData[i + 3] = data[i + 3];
            } else {
                // Giữ nguyên foreground
                resultData[i] = data[i];
                resultData[i + 1] = data[i + 1];
                resultData[i + 2] = data[i + 2];
                resultData[i + 3] = data[i + 3];
            }
        }
        
        ctx.putImageData(result, 0, 0);
        alert('✅ Đã làm mờ background!');
    } catch (e) {
        alert('❌ Lỗi khi làm mờ background: ' + e.message);
        isBgBlurred = false;
        blurBgBtn.classList.remove('active');
    }
}

function createGaussianKernel(radius) {
    /**
     * Tạo Gaussian blur kernel
     */
    const size = Math.ceil(radius * 2) + 1;
    const kernel = [];
    const sigma = radius / 2;
    let sum = 0;
    
    const center = Math.floor(size / 2);
    
    for (let y = 0; y < size; y++) {
        kernel[y] = [];
        for (let x = 0; x < size; x++) {
            const dx = x - center;
            const dy = y - center;
            const value = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
            kernel[y][x] = value;
            sum += value;
        }
    }
    
    // Normalize
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            kernel[y][x] /= sum;
        }
    }
    
    return kernel;
}

function resetBackground() {
    if (!originalImageData) {
        alert('Không có ảnh gốc để reset!');
        return;
    }
    
    ctx.putImageData(originalImageData, 0, 0);
    isBgBlurred = false;
    blurBgBtn.classList.remove('active');
    bgBlurSlider.value = 0;
    bgBlurAmount = 0;
    bgBlurValue.textContent = '0';
    
    alert('✅ Đã reset background về trạng thái gốc!');
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', initializeEventListeners);
