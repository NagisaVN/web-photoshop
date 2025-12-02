// Photo Editor App - JavaScript

class PhotoEditor {
    constructor() {
        this.preview = document.getElementById('preview');
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Filters state
        this.filters = {
            blur: 0,
            grayscale: 0,
            brightness: 100,
            contrast: 100,
            faceSlim: 0,
            legSlim: 0,
            flipH: false,
            flipV: false,
            rotation: 0
        };

        this.originalImage = null;
        this.currentImage = null;
        this.spotRemoverActive = false;
        this.removedSpots = [];

        this.initializeEventListeners();
        this.loadDefaultImage();
    }

    initializeEventListeners() {
        // File input
        document.getElementById('imageInput').addEventListener('change', (e) => this.handleImageUpload(e));

        // Sliders - trực tiếp áp dụng filter
        document.getElementById('blur').addEventListener('input', (e) => {
            this.filters.blur = parseInt(e.target.value);
            document.getElementById('blurValue').textContent = e.target.value;
            this.applyFilters();
        });

        document.getElementById('grayscale').addEventListener('input', (e) => {
            this.filters.grayscale = parseInt(e.target.value);
            document.getElementById('grayscaleValue').textContent = e.target.value + '%';
            this.applyFilters();
        });

        document.getElementById('brightness').addEventListener('input', (e) => {
            this.filters.brightness = parseInt(e.target.value);
            document.getElementById('brightnessValue').textContent = e.target.value + '%';
            this.applyFilters();
        });

        document.getElementById('contrast').addEventListener('input', (e) => {
            this.filters.contrast = parseInt(e.target.value);
            document.getElementById('contrastValue').textContent = e.target.value + '%';
            this.applyFilters();
        });

        // Face Slim
        document.getElementById('faceSlim').addEventListener('input', (e) => {
            this.filters.faceSlim = parseInt(e.target.value);
            document.getElementById('faceSlimValue').textContent = e.target.value + '%';
            this.applyFilters();
        });

        // Leg Slim
        document.getElementById('legSlim').addEventListener('input', (e) => {
            this.filters.legSlim = parseInt(e.target.value);
            document.getElementById('legSlimValue').textContent = e.target.value + '%';
            this.applyFilters();
        });

        // Buttons
        document.getElementById('flipHorizontal').addEventListener('click', () => this.flipHorizontal());
        document.getElementById('flipVertical').addEventListener('click', () => this.flipVertical());
        document.getElementById('rotateLeft').addEventListener('click', () => this.rotateLeft());
        document.getElementById('rotateRight').addEventListener('click', () => this.rotateRight());
        document.getElementById('downloadBtn').addEventListener('click', () => this.downloadImage());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetFilters());

        // Spot Remover
        document.getElementById('spotRemoverBtn').addEventListener('click', () => this.activateSpotRemover());
        document.getElementById('spotRemoverReset').addEventListener('click', () => this.resetSpotRemover());
    }

    loadDefaultImage() {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            this.originalImage = img;
            this.applyFilters();
        };
        img.src = 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&h=600&fit=crop&t=' + Date.now();
    }

    handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.originalImage = img;
                this.resetFilters(); // Reset tất cả filter về mặc định
                this.applyFilters();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    updateFilter(filterName, value) {
        this.filters[filterName] = value;
        
        // Update display values
        const displayElements = {
            blur: 'blurValue',
            grayscale: 'grayscaleValue',
            brightness: 'brightnessValue',
            contrast: 'contrastValue'
        };

        if (displayElements[filterName]) {
            const displayEl = document.getElementById(displayElements[filterName]);
            if (filterName === 'blur') {
                displayEl.textContent = value;
            } else {
                displayEl.textContent = value + '%';
            }
        }

        this.applyFilters();
    }

    applyFilters() {
        if (!this.originalImage) return;

        // Set canvas size
        let width = this.originalImage.width;
        let height = this.originalImage.height;

        // Adjust for rotation
        if (this.filters.rotation === 90 || this.filters.rotation === 270) {
            [width, height] = [height, width];
        }

        this.canvas.width = width;
        this.canvas.height = height;

        // Apply transformations
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.save();
        this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        
        if (this.filters.flipH) this.ctx.scale(-1, 1);
        if (this.filters.flipV) this.ctx.scale(1, -1);
        
        this.ctx.rotate((this.filters.rotation * Math.PI) / 180);
        
        this.ctx.drawImage(
            this.originalImage,
            -this.originalImage.width / 2,
            -this.originalImage.height / 2
        );
        this.ctx.restore();

        // Get image data
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;

        // Apply pixel-level filters
        this.applyBlur(data, this.canvas.width, this.canvas.height);
        this.applyGrayscale(data);
        this.applyBrightnessContrast(data);
        this.applyFaceSlim(data, this.canvas.width, this.canvas.height);
        this.applyLegSlim(data, this.canvas.width, this.canvas.height);

        this.ctx.putImageData(imageData, 0, 0);

        // Apply spot removal
        if (this.removedSpots.length > 0) {
            this.applySpotRemoval();
        }

        // Convert canvas to image and display
        this.preview.src = this.canvas.toDataURL('image/png');
        this.updateFilterInfo();
    }

    applyBlur(data, width, height) {
        if (this.filters.blur === 0) return;

        const radius = this.filters.blur;
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = width;
        tempCanvas.height = height;
        const tempCtx = tempCanvas.getContext('2d');
        
        tempCtx.putImageData(new ImageData(data, width, height), 0, 0);

        // Simple blur using canvas filter
        this.canvas.style.filter = `blur(${this.filters.blur}px)`;
    }

    applyGrayscale(data) {
        if (this.filters.grayscale === 0) return;

        const intensity = this.filters.grayscale / 100;
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Calculate grayscale
            const gray = r * 0.299 + g * 0.587 + b * 0.114;

            data[i] = r + (gray - r) * intensity;
            data[i + 1] = g + (gray - g) * intensity;
            data[i + 2] = b + (gray - b) * intensity;
        }
    }

    applyBrightnessContrast(data) {
        const brightness = (this.filters.brightness - 100) * 2;
        const contrast = (this.filters.contrast - 100) / 100;

        for (let i = 0; i < data.length; i += 4) {
            for (let j = 0; j < 3; j++) {
                let pixel = data[i + j];
                
                // Apply brightness
                pixel += brightness;
                
                // Apply contrast
                pixel = (pixel - 128) * (1 + contrast) + 128;
                
                data[i + j] = Math.max(0, Math.min(255, pixel));
            }
        }
    }

    applyFaceSlim(data, width, height) {
        if (this.filters.faceSlim === 100) return;

        // Bóp mặt kiểu Photoshop - áp dụng làm mờ + tăng sáng vùng má
        const intensity = (100 - this.filters.faceSlim) / 100; // < 100% = bóp mạnh hơn
        if (intensity <= 0) return;

        const centerX = width / 2;
        const centerY = height / 2.5;
        const faceRadius = Math.min(width, height) * 0.35;
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                
                const dx = x - centerX;
                const dy = y - centerY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < faceRadius) {
                    const ratio = distance / faceRadius;
                    // Vùng mặt: làm mờ + tăng độ sáng để làm mảnh
                    const edgeFactor = 1 - ratio; // Mạnh nhất ở cạnh ngoài
                    const blurAmount = intensity * edgeFactor * 0.3;
                    
                    // Tăng sáng vùng má (làm mảnh)
                    const brighten = intensity * edgeFactor * 20;
                    data[idx] += brighten;
                    data[idx + 1] += brighten;
                    data[idx + 2] += brighten;
                    
                    // Giảm saturation (làm nhạt) để tạo hiệu ứng mảnh
                    const avg = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
                    const saturation = 1 - intensity * edgeFactor * 0.2;
                    data[idx] = data[idx] * saturation + avg * (1 - saturation);
                    data[idx + 1] = data[idx + 1] * saturation + avg * (1 - saturation);
                    data[idx + 2] = data[idx + 2] * saturation + avg * (1 - saturation);
                    
                    // Clamp values
                    data[idx] = Math.min(255, Math.max(0, data[idx]));
                    data[idx + 1] = Math.min(255, Math.max(0, data[idx + 1]));
                    data[idx + 2] = Math.min(255, Math.max(0, data[idx + 2]));
                }
            }
        }
    }

    applyLegSlim(data, width, height) {
        if (this.filters.legSlim === 100) return; // 100% = bình thường

        // Tạo hiệu ứng bóp/phồng chân
        // < 100% = bóp vô, > 100% = phồng ra
        const intensity = (this.filters.legSlim - 100) / 100;
        const bottomThreshold = height * 0.6;
        const legCenterX = width / 2;
        const legRadius = width * 0.25;
        
        const tempData = new Uint8ClampedArray(data);
        
        for (let y = bottomThreshold; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                
                const dx = x - legCenterX;
                const distance = Math.abs(dx);
                
                if (distance < legRadius) {
                    const ratio = distance / legRadius;
                    // Intensity âm = bóp vô, dương = phồng ra
                    const scale = 1 - intensity * ratio * 0.6;
                    
                    const newX = Math.round(legCenterX + dx * scale);
                    const newY = y;
                    
                    if (newX >= 0 && newX < width && newY >= 0 && newY < height) {
                        const sourceIdx = (newY * width + newX) * 4;
                        data[idx] = tempData[sourceIdx];
                        data[idx + 1] = tempData[sourceIdx + 1];
                        data[idx + 2] = tempData[sourceIdx + 2];
                        data[idx + 3] = tempData[sourceIdx + 3];
                    }
                }
            }
        }
    }

    flipHorizontal() {
        this.filters.flipH = !this.filters.flipH;
        this.applyFilters();
        this.showFeedback('⬅️ Đã lật ngang ảnh');
    }

    flipVertical() {
        this.filters.flipV = !this.filters.flipV;
        this.applyFilters();
        this.showFeedback('⬆️ Đã lật dọc ảnh');
    }

    rotateLeft() {
        this.filters.rotation = (this.filters.rotation - 90) % 360;
        this.applyFilters();
        this.showFeedback('⤴️ Xoay trái 90°');
    }

    rotateRight() {
        this.filters.rotation = (this.filters.rotation + 90) % 360;
        this.applyFilters();
        this.showFeedback('⤵️ Xoay phải 90°');
    }

    activateSpotRemover() {
        this.spotRemoverActive = !this.spotRemoverActive;

        const spotCanvas = document.getElementById('spotCanvas');
        const spotHint = document.getElementById('spotHint');

        if (this.spotRemoverActive) {
            spotCanvas.style.display = 'block';
            spotHint.style.display = 'block';

            // Copy current image to spot canvas
            spotCanvas.width = this.canvas.width;
            spotCanvas.height = this.canvas.height;
            const spotCtx = spotCanvas.getContext('2d');
            spotCtx.drawImage(this.canvas, 0, 0);

            // Setup click handler
            spotCanvas.addEventListener('click', (e) => this.removeSpot(e));
            
            this.showFeedback('🎯 Chế độ xóa mụn đã bật - Nhấp để xóa');
        } else {
            spotCanvas.style.display = 'none';
            spotHint.style.display = 'none';
            this.showFeedback('🎯 Chế độ xóa mụn đã tắt');
        }
    }

    removeSpot(event) {
        if (!this.spotRemoverActive) return;

        const canvas = event.target;
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        this.removedSpots.push({ x, y, radius: 15 });
        this.applySpotRemoval();
    }

    applySpotRemoval() {
        const spotCanvas = document.getElementById('spotCanvas');
        const spotCtx = spotCanvas.getContext('2d');
        
        spotCtx.drawImage(this.canvas, 0, 0);
        const editedImageData = spotCtx.getImageData(0, 0, spotCanvas.width, spotCanvas.height);
        const data = editedImageData.data;

        // Healing brush - xóa mụn kiểu Photoshop
        for (const spot of this.removedSpots) {
            const x = Math.round(spot.x);
            const y = Math.round(spot.y);
            const radius = spot.radius;
            
            // Lấy màu sample từ vùng da sạch xung quanh
            const sampleRadius = radius * 2.5;
            let samplePixels = [];
            
            // Sample từ 8 hướng xung quanh (không trong mụn)
            for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
                const sx = Math.round(Math.cos(angle) * sampleRadius);
                const sy = Math.round(Math.sin(angle) * sampleRadius);
                const px = x + sx;
                const py = y + sy;
                
                if (px >= 0 && px < spotCanvas.width && py >= 0 && py < spotCanvas.height) {
                    const idx = (py * spotCanvas.width + px) * 4;
                    samplePixels.push({
                        r: data[idx],
                        g: data[idx + 1],
                        b: data[idx + 2],
                        a: data[idx + 3]
                    });
                }
            }
            
            if (samplePixels.length === 0) continue;
            
            // Healing brush - blend pixels xung quanh vào mụn
            for (let sy = -radius; sy <= radius; sy++) {
                for (let sx = -radius; sx <= radius; sx++) {
                    const px = x + sx;
                    const py = y + sy;
                    
                    if (sx * sx + sy * sy <= radius * radius && px >= 0 && px < spotCanvas.width && py >= 0 && py < spotCanvas.height) {
                        const idx = (py * spotCanvas.width + px) * 4;
                        const distance = Math.sqrt(sx * sx + sy * sy);
                        const factor = Math.max(0, 1 - distance / radius);
                        
                        // Lấy mẫu ngẫu nhiên từ vùng xung quanh
                        const sample = samplePixels[Math.floor(Math.random() * samplePixels.length)];
                        
                        // Blend mượt mà
                        data[idx] = Math.round(data[idx] * (1 - factor * 0.85) + sample.r * factor * 0.85);
                        data[idx + 1] = Math.round(data[idx + 1] * (1 - factor * 0.85) + sample.g * factor * 0.85);
                        data[idx + 2] = Math.round(data[idx + 2] * (1 - factor * 0.85) + sample.b * factor * 0.85);
                    }
                }
            }
        }

        spotCtx.putImageData(editedImageData, 0, 0);
        this.ctx.putImageData(editedImageData, 0, 0);
        this.preview.src = this.canvas.toDataURL('image/png');
    }

    resetSpotRemover() {
        this.removedSpots = [];
        this.spotRemoverActive = false;
        
        const spotCanvas = document.getElementById('spotCanvas');
        const spotHint = document.getElementById('spotHint');
        
        spotCanvas.style.display = 'none';
        spotHint.style.display = 'none';

        this.applyFilters();
        this.showFeedback('✖️ Đã hủy xóa mụn');
    }

    resetFilters() {
        this.filters = {
            blur: 0,
            grayscale: 0,
            brightness: 100,
            contrast: 100,
            faceSlim: 100,
            legSlim: 100,
            flipH: false,
            flipV: false,
            rotation: 0
        };

        // Reset slider values
        document.getElementById('blur').value = 0;
        document.getElementById('grayscale').value = 0;
        document.getElementById('brightness').value = 100;
        document.getElementById('contrast').value = 100;
        document.getElementById('faceSlim').value = 100;
        document.getElementById('legSlim').value = 100;

        // Reset display values
        document.getElementById('blurValue').textContent = '0';
        document.getElementById('grayscaleValue').textContent = '0%';
        document.getElementById('brightnessValue').textContent = '100%';
        document.getElementById('contrastValue').textContent = '100%';
        document.getElementById('faceSlimValue').textContent = '100%';
        document.getElementById('legSlimValue').textContent = '100%';

        this.removedSpots = [];
        this.resetSpotRemover();
        
        this.applyFilters();
        this.showFeedback('🔄 Đã đặt lại mặc định');
    }

    downloadImage() {
        const link = document.createElement('a');
        const filename = 'edited-photo-' + new Date().toISOString().slice(0, 10) + '.png';
        link.href = this.canvas.toDataURL('image/png');
        link.download = filename;
        link.click();
        this.showFeedback('💾 Ảnh đã được tải về máy');
    }

    updateFilterInfo() {
        const filterInfo = document.getElementById('filters-info');
        const activeFilters = [];

        if (this.filters.blur > 0) activeFilters.push(`Blur: ${this.filters.blur}px`);
        if (this.filters.grayscale > 0) activeFilters.push(`B&W: ${this.filters.grayscale}%`);
        if (this.filters.brightness !== 100) activeFilters.push(`Sáng: ${this.filters.brightness}%`);
        if (this.filters.contrast !== 100) activeFilters.push(`Tương phản: ${this.filters.contrast}%`);
        if (this.filters.faceSlim !== 100) activeFilters.push(`Bóp mặt: ${this.filters.faceSlim}%`);
        if (this.filters.legSlim !== 100) activeFilters.push(`Bóp chân: ${this.filters.legSlim}%`);
        if (this.filters.flipH) activeFilters.push('Lật ngang');
        if (this.filters.flipV) activeFilters.push('Lật dọc');
        if (this.filters.rotation !== 0) activeFilters.push(`Xoay: ${this.filters.rotation}°`);
        if (this.removedSpots.length > 0) activeFilters.push(`Mụn: ${this.removedSpots.length}`);

        if (activeFilters.length === 0) {
            filterInfo.textContent = 'Bộ lọc mặc định';
        } else {
            filterInfo.textContent = 'Bộ lọc: ' + activeFilters.join(' | ');
        }
    }

    showFeedback(message) {
        const feedback = document.createElement('div');
        feedback.className = 'success-message';
        feedback.textContent = message;
        document.body.appendChild(feedback);

        setTimeout(() => {
            feedback.style.opacity = '0';
            feedback.style.transition = 'opacity 0.3s ease';
            setTimeout(() => feedback.remove(), 300);
        }, 2000);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PhotoEditor();
});
