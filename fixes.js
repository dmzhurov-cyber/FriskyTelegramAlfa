// Исправления для приложения контроля эякуляции

// 1. Улучшенная функция загрузки состояния с сохранением диагностики дня 0
function improvedLoadUserState() {
    try {
        const saved = localStorage.getItem('friskyControlState');
        if (saved) {
            const parsed = JSON.parse(saved);
            
            // Сохраняем важные данные перед слиянием
            const day0Completed = parsed.completedDays && parsed.completedDays.includes(0);
            const diagnosticData = parsed.diagnostic || {};
            const dailyReports = parsed.dailyReports || [];
            
            // Применяем сохраненное состояние
            if (window.userState) {
                Object.assign(window.userState, parsed);
                
                // Восстанавливаем важные поля
                window.userState.diagnostic = diagnosticData;
                window.userState.dailyReports = dailyReports;
                
                // Проверяем диагностику дня 0
                if (day0Completed && !window.userState.completedDays.includes(0)) {
                    window.userState.completedDays.push(0);
                }
                
                // Инициализация полей если их нет
                if (!window.userState.dailyReports) {
                    window.userState.dailyReports = [];
                }
            }
        }
    } catch (e) {
        console.error('Ошибка загрузки:', e);
    }
}

// 2. Улучшенная функция сохранения состояния
function improvedSaveUserState() {
    try {
        if (window.userState) {
            // Создаем полную копию для сохранения
            const stateToSave = {
                ...window.userState,
                completedDays: window.userState.completedDays || [],
                diagnostic: window.userState.diagnostic || {},
                dailyReports: window.userState.dailyReports || [],
                currentDay: window.userState.currentDay || 0
            };
            localStorage.setItem('friskyControlState', JSON.stringify(stateToSave));
            
            // Отправляем в Telegram если доступно
            if (window.tg && window.tg.sendData) {
                window.tg.sendData(JSON.stringify(stateToSave));
            }
        }
    } catch (e) {
        console.error('Ошибка сохранения:', e);
    }
}

// 3. Функция сохранения ежедневного отчета
function saveDailyReport(day) {
    if (!window.userState) return;
    
    const dailyReport = {
        day: day,
        date: new Date().toISOString(),
        initialTime: parseInt(document.getElementById('initial-time-input')?.value) || window.userState.records?.initialTime,
        currentRecord: parseInt(document.getElementById('current-record-input')?.value) || window.userState.records?.currentRecord,
        satisfaction: document.getElementById('satisfaction-select')?.value || '',
        confidence: document.getElementById('confidence-select')?.value || '',
        comments: document.getElementById('comments-textarea')?.value || ''
    };
    
    // Инициализируем массив если его нет
    if (!window.userState.dailyReports) {
        window.userState.dailyReports = [];
    }
    
    // Добавляем отчет
    window.userState.dailyReports.push(dailyReport);
    
    // Сохраняем состояние
    improvedSaveUserState();
}

// 4. Функция экспорта отчетов
function exportReports() {
    if (!window.userState || !window.userState.dailyReports || window.userState.dailyReports.length === 0) {
        alert('Нет сохраненных отчетов для экспорта');
        return;
    }
    
    let reportText = 'Отчеты по курсу контроля эякуляции\n';
    reportText += '=====================================\n\n';
    reportText += `Пользователь: ${window.userState.username}\n`;
    reportText += `Текущий день: ${window.userState.currentDay}\n`;
    reportText += `Уровень: ${window.userState.rpg?.level || 1}\n\n`;
    
    // Добавляем каждый отчет
    window.userState.dailyReports.forEach(report => {
        const date = new Date(report.date);
        reportText += `День ${report.day} (${date.toLocaleDateString()})\n`;
        reportText += '-----------------------------------\n`;
        reportText += `Исходное время: ${report.initialTime} сек\n`;
        reportText += `Достигнутое время: ${report.currentRecord} сек\n`;
        reportText += `Удовлетворенность: ${report.satisfaction}/10\n`;
        reportText += `Уверенность в контроле: ${report.confidence}/5\n`;
        if (report.comments) {
            reportText += `Комментарии: ${report.comments}\n`;
        }
        reportText += '\n';
    });
    
    // Добавляем статистику навыков
    if (window.userState.skills) {
        reportText += 'Навыки:\n';
        reportText += '-----------------------------------\n';
        Object.keys(window.userState.skills).forEach(skill => {
            const value = Math.round(window.userState.skills[skill]);
            reportText += `${skill}: ${value}%\n`;
        });
    }
    
    // Создаем файл для скачивания
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `progress_report_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// 5. Улучшение отображения дерева навыков для мобильных
function improveSkillTreeForMobile() {
    const container = document.querySelector('.skill-tree-container');
    const svg = document.getElementById('unified-tree-svg');
    
    if (!container || !svg) return;
    
    // Добавляем поддержку тач-событий для прокрутки
    let isDown = false;
    let startX;
    let startY;
    let scrollLeft;
    let scrollTop;
    
    container.addEventListener('touchstart', (e) => {
        isDown = true;
        startX = e.touches[0].pageX - container.offsetLeft;
        startY = e.touches[0].pageY - container.offsetTop;
        scrollLeft = container.scrollLeft;
        scrollTop = container.scrollTop;
    });
    
    container.addEventListener('touchend', () => {
        isDown = false;
    });
    
    container.addEventListener('touchmove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.touches[0].pageX - container.offsetLeft;
        const y = e.touches[0].pageY - container.offsetTop;
        const walkX = (x - startX) * 2;
        const walkY = (y - startY) * 2;
        container.scrollLeft = scrollLeft - walkX;
        container.scrollTop = scrollTop - walkY;
    });
    
    // Адаптивное масштабирование для мобильных
    if (window.innerWidth <= 768) {
        const nodes = document.querySelectorAll('.skill-node');
        nodes.forEach(node => {
            // Масштабируем позиции
            const left = parseFloat(node.style.left);
            const top = parseFloat(node.style.top);
            node.style.left = `${left * 0.8 + 10}%`;
            node.style.top = `${top * 0.8 + 5}%`;
        });
    }
}

// 6. Инициализация исправлений при загрузке
document.addEventListener('DOMContentLoaded', function() {
    // Заменяем оригинальные функции
    if (window.loadUserState) {
        window.originalLoadUserState = window.loadUserState;
        window.loadUserState = improvedLoadUserState;
    }
    
    if (window.saveUserState) {
        window.originalSaveUserState = window.saveUserState;
        window.saveUserState = improvedSaveUserState;
    }
    
    // Добавляем кнопку экспорта если её нет
    if (!document.getElementById('export-reports-btn')) {
        const diagnosticBtn = document.getElementById('force-diagnostic-btn');
        if (diagnosticBtn) {
            const exportBtn = document.createElement('button');
            exportBtn.className = 'btn';
            exportBtn.id = 'export-reports-btn';
            exportBtn.style.cssText = 'background: var(--success); margin-bottom: 10px;';
            exportBtn.innerHTML = '<i class="fas fa-download"></i> Экспортировать отчеты';
            exportBtn.addEventListener('click', exportReports);
            diagnosticBtn.parentNode.insertBefore(exportBtn, diagnosticBtn);
        }
    }
    
    // Улучшаем дерево навыков для мобильных
    improveSkillTreeForMobile();
    
    // Добавляем сохранение отчетов при завершении дня
    const completeBtn = document.getElementById('complete-btn');
    if (completeBtn && !completeBtn.hasAttribute('data-enhanced')) {
        completeBtn.setAttribute('data-enhanced', 'true');
        const originalClick = completeBtn.onclick;
        completeBtn.onclick = function(e) {
            // Сохраняем отчет если это не день 0 и не день 30
            if (window.userState && window.userState.currentDay !== 0 && window.userState.currentDay !== 30) {
                saveDailyReport(window.userState.currentDay);
            }
            // Вызываем оригинальный обработчик если есть
            if (originalClick) {
                originalClick.call(this, e);
            }
        };
    }
    
    // Инициализируем поле dailyReports если его нет
    if (window.userState && !window.userState.dailyReports) {
        window.userState.dailyReports = [];
        improvedSaveUserState();
    }
});

// 7. CSS стили для мобильных устройств
const mobileStyles = `
    @media (max-width: 768px) {
        .skill-tree-container {
            overflow-x: auto !important;
            overflow-y: auto !important;
            -webkit-overflow-scrolling: touch !important;
            min-height: 500px !important;
        }
        
        .skill-tree-modal {
            overflow: auto !important;
        }
        
        #unified-tree-svg {
            min-width: 100% !important;
            min-height: 500px !important;
        }
        
        .skill-node {
            width: 35px !important;
            height: 35px !important;
            font-size: 14px !important;
        }
        
        .skill-tooltip {
            font-size: 11px !important;
            max-width: 180px !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            bottom: 45px !important;
            top: auto !important;
        }
    }
    
    @media (max-width: 480px) {
        .skill-tree-container {
            padding: 5px !important;
            width: 100vw !important;
            height: 100vh !important;
        }
        
        .skill-node {
            width: 32px !important;
            height: 32px !important;
            font-size: 12px !important;
        }
        
        .tree-constellation {
            transform: scale(0.7) !important;
        }
        
        .close-modal-btn {
            position: fixed !important;
            top: 10px !important;
            right: 10px !important;
            z-index: 3000 !important;
            background: rgba(0, 0, 0, 0.8) !important;
            padding: 10px !important;
            border-radius: 50% !important;
        }
    }
`;

// Добавляем стили в head
const styleTag = document.createElement('style');
styleTag.textContent = mobileStyles;
document.head.appendChild(styleTag);

console.log('Исправления загружены успешно');