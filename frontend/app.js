const API_BASE = '/api';

const typeIcons = {
    water: '💧',
    fertilize: '🌱',
    pest: '🐛',
    observation: '📝'
};

const typeNames = {
    water: '浇水',
    fertilize: '施肥',
    pest: '除虫',
    observation: '观察记录'
};

let vegetables = [];
let plantings = [];
let currentTab = 'my-garden';
let compressedImageData = null;
let diagnosisImageData = null;

function compressImage(file, maxWidth = 1024, maxHeight = 1024, quality = 0.7) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            
            img.onload = () => {
                let { width, height } = img;
                
                if (width > maxWidth || height > maxHeight) {
                    const ratio = Math.min(maxWidth / width, maxHeight / height);
                    width = Math.floor(width * ratio);
                    height = Math.floor(height * ratio);
                }
                
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(compressedDataUrl);
            };
        };
    });
}

async function apiRequest(url, options = {}) {
    const response = await fetch(API_BASE + url, {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        },
        ...options
    });
    
    if (!response.ok) {
        throw new Error(`API请求失败: ${response.status}`);
    }
    
    return response.json();
}

function showNotification(message, type = 'info') {
    const banner = document.getElementById('notification-banner');
    const msg = document.getElementById('notification-message');
    
    msg.textContent = message;
    banner.classList.remove('hidden');
    
    setTimeout(() => {
        banner.classList.add('hidden');
    }, 3000);
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getDaysUntil(dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const date = new Date(dateString);
    date.setHours(0, 0, 0, 0);
    const diff = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
    
    if (diff < 0) return '已过期';
    if (diff === 0) return '今天';
    if (diff === 1) return '明天';
    return `${diff}天后`;
}

async function loadVegetables() {
    try {
        vegetables = await apiRequest('/vegetables');
        const select = document.getElementById('vegetableSelect');
        const diagnosisSelect = document.getElementById('diagnosisPlanting');
        
        if (select) {
            select.innerHTML = '<option value="">请选择蔬菜</option>';
            vegetables.forEach(veg => {
                select.innerHTML += `<option value="${veg.id}">${veg.emoji} ${veg.name}</option>`;
            });
        }
    } catch (error) {
        console.error('加载蔬菜列表失败:', error);
    }
}

async function loadPlantings() {
    try {
        plantings = await apiRequest('/plantings');
        
        const plantingsList = document.getElementById('plantingsList');
        const emptyState = document.getElementById('emptyState');
        const diagnosisSelect = document.getElementById('diagnosisPlanting');
        
        if (plantings.length === 0) {
            plantingsList.innerHTML = '';
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            plantingsList.innerHTML = plantings.map(planting => {
                const veg = vegetables.find(v => v.id === planting.vegetableId);
                const sowingDate = new Date(planting.sowingDate);
                const today = new Date();
                const daysSinceSowing = Math.floor((today - sowingDate) / (1000 * 60 * 60 * 24));
                const totalDays = veg ? veg.totalDays : 90;
                const progress = Math.min(100, Math.floor((daysSinceSowing / totalDays) * 100));
                
                return `
                    <div class="planting-card" data-id="${planting.id}">
                        ${planting.isPublic ? '<span class="public-badge">🌐 公开</span>' : ''}
                        <div class="card-header">
                            <div class="card-icon">${veg?.emoji || '🌱'}</div>
                            <div class="card-info">
                                <h3>${veg?.name || '未知'}</h3>
                                <p>播种于 ${formatDate(planting.sowingDate)}</p>
                                ${planting.location ? `<p>📍 ${planting.location}</p>` : ''}
                            </div>
                        </div>
                        <div class="progress-container">
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${progress}%"></div>
                            </div>
                            <div class="progress-text">
                                生长进度: ${progress}% (已播种${daysSinceSowing}天)
                            </div>
                        </div>
                        <div class="card-actions">
                            <button class="btn btn-primary btn-sm" onclick="viewPlantingDetail('${planting.id}')">
                                查看详情
                            </button>
                            <button class="btn btn-success btn-sm" onclick="openRecordModal('${planting.id}')">
                                记录操作
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="togglePublic('${planting.id}', ${!planting.isPublic})">
                                ${planting.isPublic ? '设为私有' : '公开到社区'}
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="deletePlanting('${planting.id}')">
                                删除
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        }
        
        if (diagnosisSelect) {
            const options = plantings.map(p => {
                const veg = vegetables.find(v => v.id === p.vegetableId);
                return `<option value="${p.id}">${veg?.emoji || '🌱'} ${veg?.name || '未知'} (${formatDate(p.sowingDate)})</option>`;
            }).join('');
            diagnosisSelect.innerHTML = '<option value="">不关联</option>' + options;
        }
    } catch (error) {
        console.error('加载种植记录失败:', error);
    }
}

async function togglePublic(plantingId, isPublic) {
    try {
        await apiRequest(`/community/garden/${plantingId}/public`, {
            method: 'PUT',
            body: JSON.stringify({ isPublic })
        });
        
        showNotification(isPublic ? '菜园已公开到社区' : '菜园已设为私有');
        loadPlantings();
        loadCommunityGardens();
    } catch (error) {
        showNotification('操作失败: ' + error.message, 'error');
    }
}

async function loadUpcomingReminders() {
    try {
        const reminders = await apiRequest('/reminders/upcoming');
        const list = document.getElementById('remindersList');
        
        if (reminders.length === 0) {
            list.innerHTML = '<p style="color: #718096; text-align: center;">暂无即将到来的提醒</p>';
        } else {
            list.innerHTML = reminders.map(r => `
                <div class="reminder-item ${r.type}">
                    <div>${r.icon} ${r.typeName}</div>
                    <div class="reminder-date">${getDaysUntil(r.reminderDate)} (${formatDate(r.reminderDate)})</div>
                    ${r.adjusted ? `<div style="font-size: 0.75rem; color: #4299e1;">🌧️ 因降雨推迟${r.adjustDays}天</div>` : ''}
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('加载提醒失败:', error);
    }
}

async function viewPlantingDetail(plantingId) {
    try {
        const planting = plantings.find(p => p.id === plantingId);
        const veg = vegetables.find(v => v.id === planting.vegetableId);
        
        if (!planting || !veg) return;
        
        const [records, reminders] = await Promise.all([
            apiRequest(`/records/${plantingId}`),
            apiRequest(`/reminders/${plantingId}`)
        ]);
        
        const sowingDate = new Date(planting.sowingDate);
        const today = new Date();
        const daysSinceSowing = Math.floor((today - sowingDate) / (1000 * 60 * 60 * 24));
        let currentStage = 0;
        let currentStageName = '';
        
        veg.stages.forEach((stage, index) => {
            if (daysSinceSowing >= stage.start) {
                currentStage = index;
                currentStageName = stage.name;
            }
        });
        
        document.getElementById('detailTitle').textContent = `${veg.emoji} ${veg.name} - 种植详情`;
        
        const content = `
            <div class="detail-content">
                <div class="detail-section">
                    <h4>基本信息</h4>
                    <p><strong>播种日期:</strong> ${formatDate(planting.sowingDate)}</p>
                    <p><strong>已播种:</strong> ${daysSinceSowing}天</p>
                    <p><strong>当前阶段:</strong> ${currentStageName}</p>
                    ${planting.location ? `<p><strong>位置:</strong> ${planting.location}</p>` : ''}
                    <p><strong>状态:</strong> ${planting.isPublic ? '🌐 公开' : '🔒 私有'}</p>
                    ${planting.notes ? `<p><strong>备注:</strong> ${planting.notes}</p>` : ''}
                </div>
                
                <div class="detail-section">
                    <h4>生长阶段时间轴</h4>
                    <div class="stages-timeline">
                        ${veg.stages.map((stage, index) => {
                            let status = '';
                            if (index < currentStage) status = 'completed';
                            else if (index === currentStage) status = 'active';
                            return `
                                <div class="stage-item ${status}">
                                    <div class="stage-name">${stage.emoji} ${stage.name}</div>
                                    <div class="stage-days">第${stage.start}-${stage.end}天</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
                
                <div class="detail-section">
                    <h4>养护提醒</h4>
                    ${reminders.length > 0 ? reminders.slice(0, 5).map(r => `
                        <div class="reminder-item ${r.type}" style="margin-bottom: 0.5rem;">
                            ${r.icon} ${r.typeName} - ${formatDate(r.reminderDate)}
                            ${r.completed ? '✅ 已完成' : ''}
                            ${r.adjusted ? '<span style="color: #4299e1;">🌧️ 已调整</span>' : ''}
                        </div>
                    `).join('') : '<p>暂无提醒</p>'}
                </div>
                
                <div class="detail-section">
                    <h4>操作记录 (${records.length}条)</h4>
                    ${records.length > 0 ? records.map(r => `
                        <div class="record-item">
                            <div class="record-header">
                                <span class="record-type">${typeIcons[r.type]} ${typeNames[r.type]}</span>
                                <span class="record-date">${formatDateTime(r.date)}</span>
                            </div>
                            ${r.notes ? `<div class="record-notes">${r.notes}</div>` : ''}
                            ${r.image ? `<img src="${r.image}" style="max-width: 200px;">` : ''}
                        </div>
                    `).join('') : '<p>暂无记录</p>'}
                </div>
            </div>
        `;
        
        document.getElementById('detailContent').innerHTML = content;
        document.getElementById('detailModal').classList.remove('hidden');
    } catch (error) {
        console.error('加载详情失败:', error);
    }
}

function openRecordModal(plantingId) {
    document.getElementById('recordPlantingId').value = plantingId;
    document.getElementById('recordDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('recordType').value = 'water';
    document.getElementById('recordNotes').value = '';
    document.getElementById('recordImage').value = '';
    document.getElementById('imagePreview').classList.add('hidden');
    compressedImageData = null;
    
    document.getElementById('recordModal').classList.remove('hidden');
}

async function deletePlanting(plantingId) {
    if (!confirm('确定要删除这个种植记录吗？')) return;
    
    try {
        await apiRequest(`/plantings/${plantingId}`, { method: 'DELETE' });
        showNotification('删除成功');
        loadPlantings();
        loadUpcomingReminders();
    } catch (error) {
        showNotification('删除失败: ' + error.message, 'error');
    }
}

async function loadCommunityGardens() {
    try {
        const gardens = await apiRequest('/community/public-gardens');
        const container = document.getElementById('communityGardens');
        const emptyState = document.getElementById('communityEmpty');
        
        if (gardens.length === 0) {
            container.innerHTML = '';
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            container.innerHTML = gardens.map(garden => {
                const veg = garden.vegetable;
                return `
                    <div class="community-card" onclick="viewCommunityGarden('${garden.id}')">
                        <div class="card-header">
                            <div class="card-icon">${veg?.emoji || '🌱'}</div>
                            <div class="card-info">
                                <h3>${veg?.name || '未知'}</h3>
                                <p>播种于 ${formatDate(garden.sowingDate)}</p>
                                <p>💬 ${garden.commentsCount || 0} 条留言</p>
                            </div>
                        </div>
                        <div class="progress-container">
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${garden.progress}%"></div>
                            </div>
                            <div class="progress-text">
                                生长进度: ${garden.progress}%
                            </div>
                        </div>
                        ${garden.recentRecords && garden.recentRecords.length > 0 ? `
                            <div style="font-size: 0.85rem; color: #718096; margin-top: 0.5rem;">
                                📝 最近记录: ${garden.recentRecords[0].notes || '无备注'}
                            </div>
                        ` : ''}
                    </div>
                `;
            }).join('');
        }
    } catch (error) {
        console.error('加载社区菜园失败:', error);
    }
}

async function viewCommunityGarden(plantingId) {
    try {
        const garden = await apiRequest(`/community/public-garden/${plantingId}`);
        const veg = garden.vegetable;
        const comments = garden.comments || [];
        
        document.getElementById('communityDetailTitle').textContent = `${veg?.emoji || '🌱'} ${veg?.name || '未知'} - 邻居的菜园`;
        
        const content = `
            <div class="detail-content">
                <div class="detail-section">
                    <h4>基本信息</h4>
                    <p><strong>播种日期:</strong> ${formatDate(garden.sowingDate)}</p>
                    <p><strong>已播种:</strong> ${garden.daysSinceSowing}天</p>
                    <p><strong>生长进度:</strong> ${garden.progress}%</p>
                    ${garden.location ? `<p><strong>位置:</strong> ${garden.location}</p>` : ''}
                </div>
                
                <div class="detail-section">
                    <h4>生长记录</h4>
                    ${garden.records && garden.records.length > 0 ? garden.records.map(r => `
                        <div class="record-item">
                            <div class="record-header">
                                <span class="record-type">${typeIcons[r.type]} ${typeNames[r.type]}</span>
                                <span class="record-date">${formatDateTime(r.date)}</span>
                            </div>
                            ${r.notes ? `<div class="record-notes">${r.notes}</div>` : ''}
                            ${r.image ? `<img src="${r.image}" style="max-width: 200px;">` : ''}
                        </div>
                    `).join('') : '<p>暂无记录</p>'}
                </div>
                
                <div class="detail-section">
                    <h4>💬 邻居留言 (${comments.length})</h4>
                    ${comments.length > 0 ? comments.map(c => `
                        <div class="comment-item">
                            <div class="comment-header">
                                <span class="comment-author">👤 ${c.author}</span>
                                <span class="comment-date">${formatDateTime(c.createdAt)}</span>
                            </div>
                            <div class="comment-content">${c.content}</div>
                        </div>
                    `).join('') : '<p>暂无留言，快来抢沙发吧！</p>'}
                    
                    <div class="comment-form">
                        <textarea id="commentContent" placeholder="留下您的经验分享或问候..."></textarea>
                        <div style="display: flex; gap: 0.5rem;">
                            <input type="text" id="commentAuthor" placeholder="您的昵称 (可选)" style="flex: 1; padding: 0.5rem; border: 2px solid #e2e8f0; border-radius: 8px;">
                            <button class="btn btn-primary" onclick="submitComment('${plantingId}')">发送</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('communityDetailContent').innerHTML = content;
        document.getElementById('communityDetailModal').classList.remove('hidden');
    } catch (error) {
        showNotification('加载失败: ' + error.message, 'error');
    }
}

async function submitComment(plantingId) {
    const content = document.getElementById('commentContent').value.trim();
    const author = document.getElementById('commentAuthor').value.trim() || '匿名邻居';
    
    if (!content) {
        showNotification('请输入留言内容');
        return;
    }
    
    try {
        await apiRequest(`/community/garden/${plantingId}/comments`, {
            method: 'POST',
            body: JSON.stringify({ author, content })
        });
        
        showNotification('留言成功！');
        viewCommunityGarden(plantingId);
        loadCommunityGardens();
    } catch (error) {
        showNotification('留言失败: ' + error.message, 'error');
    }
}

async function loadDiagnosisHistory() {
    try {
        const history = await apiRequest('/diagnosis/history');
        const container = document.getElementById('diagnosisHistory');
        
        if (history.length === 0) {
            container.innerHTML = '<p style="color: #718096; text-align: center;">暂无识别记录</p>';
        } else {
            container.innerHTML = history.map(h => `
                <div class="history-item" onclick="viewDiagnosis('${h.id}')">
                    <div class="history-header">
                        <span class="history-result">${h.analysis?.primary?.icon || '🔍'} ${h.analysis?.primary?.name || '未知'}</span>
                    </div>
                    <div class="history-date">${formatDateTime(h.createdAt)}</div>
                    <div style="font-size: 0.8rem; color: #718096;">
                        置信度: ${Math.round((h.analysis?.confidence || 0) * 100)}%
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('加载诊断历史失败:', error);
    }
}

async function viewDiagnosis(diagnosisId) {
    try {
        const history = await apiRequest('/diagnosis/history');
        const diagnosis = history.find(h => h.id === diagnosisId);
        
        if (!diagnosis) return;
        
        const analysis = diagnosis.analysis;
        const primary = analysis.primary;
        
        let resultsHtml = `
            <div class="result-card ${primary?.severity || 'medium'}">
                <div class="result-header">
                    <span class="result-icon">${primary?.icon || '🔍'}</span>
                    <span class="result-name">${primary?.name || '分析中...'}</span>
                    <span class="result-confidence">${Math.round((analysis.confidence || 0) * 100)}%</span>
                </div>
                <div class="result-description">${primary?.description || ''}</div>
            </div>
        `;
        
        if (diagnosis.recommendations && diagnosis.recommendations.length > 0) {
            resultsHtml += diagnosis.recommendations.map(rec => `
                <div class="recommendation-section">
                    <h5>✅ ${rec.title}</h5>
                    <ul>
                        ${rec.items.map(item => `<li>${item}</li>`).join('')}
                    </ul>
                </div>
            `).join('');
        }
        
        if (analysis.alternatives && analysis.alternatives.length > 0) {
            resultsHtml += `
                <div class="recommendation-section">
                    <h5>🔍 其他可能</h5>
                    ${analysis.alternatives.map(alt => `
                        <div style="margin-bottom: 0.5rem;">
                            ${alt.icon} ${alt.name} - ${alt.description}
                        </div>
                    `).join('')}
                </div>
            `;
        }
        
        document.getElementById('resultContent').innerHTML = resultsHtml;
        document.getElementById('diagnosisResults').classList.remove('hidden');
    } catch (error) {
        console.error('查看诊断失败:', error);
    }
}

async function analyzeImage() {
    if (!diagnosisImageData) {
        showNotification('请先上传图片');
        return;
    }
    
    const analyzeBtn = document.getElementById('analyzeBtn');
    const resultContent = document.getElementById('resultContent');
    
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = '分析中...';
    resultContent.innerHTML = `
        <div class="loading">
            <div class="loading-spinner"></div>
            <p>正在分析图片，请稍候...</p>
        </div>
    `;
    document.getElementById('diagnosisResults').classList.remove('hidden');
    
    try {
        const plantingId = document.getElementById('diagnosisPlanting').value;
        const notes = document.getElementById('diagnosisNotes').value;
        
        const result = await apiRequest('/diagnosis/analyze', {
            method: 'POST',
            body: JSON.stringify({
                image: diagnosisImageData,
                plantingId: plantingId || null,
                notes
            })
        });
        
        const diagnosis = result.diagnosis;
        const analysis = diagnosis.analysis;
        const primary = analysis.primary;
        
        let resultsHtml = `
            <div class="result-card ${primary?.severity || 'medium'}">
                <div class="result-header">
                    <span class="result-icon">${primary?.icon || '🔍'}</span>
                    <span class="result-name">${primary?.name || '分析中...'}</span>
                    <span class="result-confidence">${Math.round((analysis.confidence || 0) * 100)}%</span>
                </div>
                <div class="result-description">${primary?.description || ''}</div>
            </div>
        `;
        
        if (result.recommendations && result.recommendations.length > 0) {
            resultsHtml += result.recommendations.map(rec => `
                <div class="recommendation-section">
                    <h5>✅ ${rec.title}</h5>
                    <ul>
                        ${rec.items.map(item => `<li>${item}</li>`).join('')}
                    </ul>
                </div>
            `).join('');
        }
        
        if (analysis.alternatives && analysis.alternatives.length > 0) {
            resultsHtml += `
                <div class="recommendation-section">
                    <h5>🔍 其他可能</h5>
                    ${analysis.alternatives.map(alt => `
                        <div style="margin-bottom: 0.5rem;">
                            ${alt.icon} ${alt.name} - ${alt.description}
                        </div>
                    `).join('')}
                </div>
            `;
        }
        
        resultContent.innerHTML = resultsHtml;
        loadDiagnosisHistory();
        
        showNotification('分析完成！');
    } catch (error) {
        resultContent.innerHTML = `<p style="color: #c53030;">分析失败: ${error.message}</p>`;
        showNotification('分析失败: ' + error.message, 'error');
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = '开始识别';
    }
}

async function loadWeather() {
    const location = document.getElementById('weatherLocation').value || '北京市';
    
    try {
        const [current, forecast] = await Promise.all([
            apiRequest(`/weather/current?location=${encodeURIComponent(location)}`),
            apiRequest(`/weather/forecast?location=${encodeURIComponent(location)}&days=3`)
        ]);
        
        const currentHtml = `
            <div class="weather-main">
                <div class="weather-icon">${current.icon}</div>
                <div>
                    <div class="weather-temp">${current.temperature?.current || '--'}°C</div>
                    <div class="weather-condition">${current.conditionName}</div>
                    <div style="color: #718096; margin-top: 0.25rem;">
                        ${current.temperature?.low || '--'}°C ~ ${current.temperature?.high || '--'}°C
                    </div>
                </div>
            </div>
            <div class="weather-details">
                <div class="weather-detail">
                    <div class="weather-detail-label">湿度</div>
                    <div class="weather-detail-value">${current.humidity || '--'}%</div>
                </div>
                <div class="weather-detail">
                    <div class="weather-detail-label">风速</div>
                    <div class="weather-detail-value">${current.windSpeed || '--'}m/s</div>
                </div>
                <div class="weather-detail">
                    <div class="weather-detail-label">紫外线</div>
                    <div class="weather-detail-value">${current.uvIndex || '--'}</div>
                </div>
                <div class="weather-detail">
                    <div class="weather-detail-label">降雨量</div>
                    <div class="weather-detail-value">${current.rainfall || 0}mm</div>
                </div>
            </div>
            ${current.tips && current.tips.length > 0 ? `
                <div style="margin-top: 1rem;">
                    ${current.tips.map(tip => `<div style="padding: 0.5rem; background: #f7fafc; border-radius: 8px; margin-bottom: 0.5rem;">${tip}</div>`).join('')}
                </div>
            ` : ''}
        `;
        
        document.getElementById('currentWeather').innerHTML = currentHtml;
        
        const forecastHtml = `
            <div class="forecast-list">
                ${forecast.forecast.map((day, index) => {
                    const date = new Date(day.date);
                    const dayNames = ['今天', '明天', '后天'];
                    const dayName = index === 0 ? '今天' : (index < 3 ? dayNames[index] : date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }));
                    
                    return `
                        <div class="forecast-day">
                            <div class="forecast-icon">${day.icon}</div>
                            <div class="forecast-date">${dayName}</div>
                            <div class="forecast-temp">${day.temperature?.low || '--'}°C ~ ${day.temperature?.high || '--'}°C</div>
                            ${day.rainfall > 0 ? `<div class="forecast-rain">🌧️ ${day.rainfall}mm</div>` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        `;
        
        document.getElementById('forecastContainer').innerHTML = forecastHtml;
        
        const advice = await apiRequest(`/weather/watering-advice?location=${encodeURIComponent(location)}`);
        
        let adviceHtml = '';
        
        if (advice.wateringAdvice?.skip) {
            adviceHtml += `
                <div class="advice-item rain">
                    <strong>🌧️ ${advice.wateringAdvice.reason}</strong>
                    <p style="margin-top: 0.5rem;">未来3天降雨量: ${advice.rainfallForecast?.next3Days || 0}mm</p>
                    <p>降雨天数: ${advice.rainfallForecast?.rainDays || 0}天</p>
                </div>
            `;
        } else {
            adviceHtml += `
                <div class="advice-item success">
                    <strong>☀️ 建议正常浇水</strong>
                    <p style="margin-top: 0.5rem;">${advice.wateringAdvice?.reason || '降雨量不足，需要正常浇水'}</p>
                </div>
            `;
        }
        
        if (advice.vegetableSpecific) {
            adviceHtml += `
                <div class="advice-item" style="margin-top: 1rem;">
                    <strong>📋 ${advice.vegetableSpecific.name}</strong>
                    <p style="margin-top: 0.5rem;">正常频率: ${advice.vegetableSpecific.normalWaterFrequency}</p>
                    <p>${advice.vegetableSpecific.adjustedAdvice}</p>
                </div>
            `;
        }
        
        document.getElementById('wateringAdvice').innerHTML = adviceHtml;
        
    } catch (error) {
        console.error('加载天气失败:', error);
        showNotification('加载天气失败: ' + error.message, 'error');
    }
}

async function checkAndAdjustWatering() {
    const location = document.getElementById('weatherLocation').value || '北京市';
    const adjustmentResult = document.getElementById('adjustmentResult');
    
    try {
        const result = await apiRequest(`/weather/check-and-adjust?location=${encodeURIComponent(location)}`, {
            method: 'POST',
            body: JSON.stringify({})
        });
        
        if (result.adjustment?.skip) {
            adjustmentResult.innerHTML = `
                <h4>✅ 已根据降雨调整浇水提醒</h4>
                <p>${result.adjustment.reason}</p>
                <p>调整了 ${result.adjustmentCount} 条浇水提醒，推迟 ${result.adjustment.days} 天</p>
            `;
            adjustmentResult.classList.remove('hidden');
            loadUpcomingReminders();
            showNotification(`已调整 ${result.adjustmentCount} 条浇水提醒`);
        } else {
            adjustmentResult.innerHTML = `
                <h4>ℹ️ 无需调整</h4>
                <p>${result.adjustment.reason || '当前天气条件下，无需调整浇水计划'}</p>
            `;
            adjustmentResult.classList.remove('hidden');
        }
    } catch (error) {
        showNotification('调整失败: ' + error.message, 'error');
    }
}

function switchTab(tabName) {
    currentTab = tabName;
    
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.tab === tabName) {
            tab.classList.add('active');
        }
    });
    
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    
    document.getElementById(`${tabName}-tab`).classList.remove('hidden');
    
    if (tabName === 'community') {
        loadCommunityGardens();
    } else if (tabName === 'diagnosis') {
        loadDiagnosisHistory();
    } else if (tabName === 'weather') {
        loadWeather();
    }
}

async function requestNotificationPermission() {
    if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            console.log('通知权限已授权');
        }
    }
}

async function checkReminders() {
    try {
        const reminders = await apiRequest('/reminders/upcoming');
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        reminders.forEach(reminder => {
            const reminderDate = new Date(reminder.reminderDate);
            reminderDate.setHours(0, 0, 0, 0);
            
            if (reminderDate.getTime() === today.getTime() && 'Notification' in window && Notification.permission === 'granted') {
                new Notification(`${reminder.icon} ${reminder.typeName}提醒`, {
                    body: `您的蔬菜需要${reminder.typeName}了！\n${reminder.message}`,
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🌱</text></svg>'
                });
            }
        });
    } catch (error) {
        console.error('检查提醒失败:', error);
    }
}

async function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        try {
            const registration = await navigator.serviceWorker.register('/sw.js');
            console.log('Service Worker 注册成功:', registration.scope);
            
            if ('sync' in registration) {
                try {
                    await navigator.serviceWorker.ready;
                } catch (error) {
                    console.log('Service Worker 准备失败:', error);
                }
            }
            
            if ('periodicSync' in registration) {
                try {
                    const status = await navigator.permissions.query({
                        name: 'periodic-background-sync'
                    });
                    if (status.state === 'granted') {
                        await registration.periodicSync.register('daily-reminder-check', {
                            minInterval: 12 * 60 * 60 * 1000
                        });
                        console.log('周期性后台同步已注册');
                    }
                } catch (error) {
                    console.log('周期性同步注册失败:', error);
                }
            }
            
            return registration;
        } catch (error) {
            console.log('Service Worker 注册失败:', error);
        }
    }
    return null;
}

function initEventListeners() {
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });
    
    document.getElementById('addPlantingBtn')?.addEventListener('click', () => {
        document.getElementById('sowingDate').value = new Date().toISOString().split('T')[0];
        document.getElementById('addPlantingModal').classList.remove('hidden');
    });
    
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').classList.add('hidden');
        });
    });
    
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.add('hidden');
            }
        });
    });
    
    document.getElementById('notification-close')?.addEventListener('click', () => {
        document.getElementById('notification-banner').classList.add('hidden');
    });
    
    document.getElementById('addPlantingForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        try {
            const vegetableId = document.getElementById('vegetableSelect').value;
            const sowingDate = document.getElementById('sowingDate').value;
            const location = document.getElementById('location').value;
            const notes = document.getElementById('notes').value;
            const isPublic = document.getElementById('isPublic').checked;
            
            await apiRequest('/plantings', {
                method: 'POST',
                body: JSON.stringify({ vegetableId, sowingDate, location, notes, isPublic })
            });
            
            closeModal('addPlantingModal');
            showNotification('种植记录添加成功！');
            loadPlantings();
            loadUpcomingReminders();
        } catch (error) {
            showNotification('添加失败: ' + error.message, 'error');
        }
    });
    
    document.getElementById('recordImage')?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        const preview = document.getElementById('imagePreview');
        
        if (file) {
            compressedImageData = await compressImage(file);
            preview.innerHTML = `<img src="${compressedImageData}" alt="预览">`;
            preview.classList.remove('hidden');
        }
    });
    
    document.getElementById('recordForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        try {
            const plantingId = document.getElementById('recordPlantingId').value;
            const type = document.getElementById('recordType').value;
            const date = document.getElementById('recordDate').value;
            const notes = document.getElementById('recordNotes').value;
            const imageFile = document.getElementById('recordImage').files[0];
            
            let imageUrl = null;
            if (imageFile && compressedImageData) {
                imageUrl = compressedImageData;
            }
            
            await apiRequest('/records', {
                method: 'POST',
                body: JSON.stringify({ plantingId, type, date, notes, image: imageUrl })
            });
            
            closeModal('recordModal');
            showNotification('记录保存成功！');
            
            compressedImageData = null;
        } catch (error) {
            showNotification('保存失败: ' + error.message, 'error');
        }
    });
    
    document.getElementById('diagnosisImage')?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        const preview = document.getElementById('diagnosisPreview');
        const analyzeBtn = document.getElementById('analyzeBtn');
        
        if (file) {
            diagnosisImageData = await compressImage(file);
            preview.innerHTML = `<img src="${diagnosisImageData}" alt="预览" style="max-width: 100%; border-radius: 8px;">`;
            preview.classList.remove('hidden');
            analyzeBtn.disabled = false;
        }
    });
    
    document.getElementById('analyzeBtn')?.addEventListener('click', analyzeImage);
    
    document.getElementById('refreshWeather')?.addEventListener('click', loadWeather);
    
    document.getElementById('checkAndAdjust')?.addEventListener('click', checkAndAdjustWatering);
    
    document.getElementById('weatherLocation')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            loadWeather();
        }
    });
}

async function init() {
    initEventListeners();
    
    await loadVegetables();
    await loadPlantings();
    await loadUpcomingReminders();
    
    await registerServiceWorker();
    await requestNotificationPermission();
    
    setInterval(checkReminders, 60000);
    checkReminders();
    
    console.log('家庭菜园智能提醒系统已初始化');
}

document.addEventListener('DOMContentLoaded', init);
