// ===================== КОНСТАНТЫ И ПЕРЕМЕННЫЕ =====================
const AUTH_SCREEN = document.getElementById('auth-screen');
const APP_CONTAINER = document.getElementById('app');
const TASK_MODAL = document.getElementById('task-modal');
const NOTIFICATION = document.getElementById('notification');
const NOTIFICATION_TEXT = document.getElementById('notification-text');

// Демо-пользователи (для тестирования)
const DEMO_USERS = {
    'admin': {
        username: 'admin',
        password: 'admin123',
        role: 'teamleader',
        email: 'admin@team.com'
    },
    'dev': {
        username: 'dev',
        password: 'dev123',
        role: 'developer',
        email: 'dev@team.com'
    }
};

// Инициализация данных
let currentUser = null;
let tasks = JSON.parse(localStorage.getItem('team_tasks')) || [];
let users = JSON.parse(localStorage.getItem('team_users')) || Object.values(DEMO_USERS);
let currentFilter = 'all';
let selectedPriorities = ['critical', 'high', 'medium', 'low'];
let currentTaskId = null;
let searchQuery = '';

// ===================== ФУНКЦИИ ДЛЯ РАБОТЫ С ХРАНИЛИЩЕМ =====================

function saveToLocalStorage() {
    localStorage.setItem('team_tasks', JSON.stringify(tasks));
    localStorage.setItem('team_users', JSON.stringify(users));
    if (currentUser) {
        localStorage.setItem('current_user', JSON.stringify(currentUser));
    }
}

function loadFromLocalStorage() {
    const savedUser = localStorage.getItem('current_user');
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            console.log('Загружен пользователь:', currentUser);
        } catch (e) {
            console.error('Ошибка загрузки пользователя:', e);
            currentUser = null;
        }
    }
    
    const savedTasks = localStorage.getItem('team_tasks');
    if (savedTasks) {
        try {
            tasks = JSON.parse(savedTasks);
        } catch (e) {
            console.error('Ошибка загрузки задач:', e);
            tasks = [];
        }
    }
    
    const savedUsers = localStorage.getItem('team_users');
    if (savedUsers) {
        try {
            users = JSON.parse(savedUsers);
        } catch (e) {
            console.error('Ошибка загрузки пользователей:', e);
            users = Object.values(DEMO_USERS);
        }
    } else {
        // Инициализируем демо-пользователей
        users = Object.values(DEMO_USERS);
        saveToLocalStorage();
    }
}

// ===================== ФУНКЦИИ УВЕДОМЛЕНИЙ =====================

function showNotification(message, type = 'success') {
    NOTIFICATION_TEXT.textContent = message;
    
    const icon = NOTIFICATION.querySelector('.notification-icon');
    const content = NOTIFICATION.querySelector('.notification-content');
    
    if (type === 'success') {
        icon.className = 'fas fa-check-circle notification-icon';
        content.style.borderLeftColor = '#4CAF50';
    } else if (type === 'error') {
        icon.className = 'fas fa-exclamation-circle notification-icon';
        content.style.borderLeftColor = '#F44336';
    } else {
        icon.className = 'fas fa-info-circle notification-icon';
        content.style.borderLeftColor = '#2196F3';
    }
    
    NOTIFICATION.classList.add('show');
    
    setTimeout(() => {
        NOTIFICATION.classList.remove('show');
    }, 3000);
}

// ===================== ФУНКЦИИ АВТОРИЗАЦИИ =====================

function showAuthScreen() {
    AUTH_SCREEN.style.display = 'flex';
    APP_CONTAINER.style.display = 'none';
    TASK_MODAL.style.display = 'none';
    
    // Сброс форм
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    document.getElementById('register-username').value = '';
    document.getElementById('register-password').value = '';
    document.getElementById('register-email').value = '';
}

function showApp() {
    AUTH_SCREEN.style.display = 'none';
    APP_CONTAINER.style.display = 'block';
    updateUIForUserRole();
    renderTasks();
    updateTeamStats();
    updateDate();
    populateAssigneeSelect();
    
    // Обновляем отображение имени пользователя и роли
    if (currentUser) {
        document.getElementById('current-username').textContent = currentUser.username;
        document.getElementById('current-role').textContent = 
            currentUser.role === 'teamleader' ? 'Team Leader' : 'Developer';
    }
}

function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const rememberMe = document.getElementById('remember-me').checked;
    
    if (!username || !password) {
        showNotification('Введите логин и пароль', 'error');
        return;
    }
    
    // Поиск пользователя
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    
    if (user) {
        currentUser = {
            username: user.username,
            role: user.role,
            email: user.email
        };
        
        console.log('Вход выполнен:', currentUser);
        
        if (rememberMe) {
            localStorage.setItem('current_user', JSON.stringify(currentUser));
        }
        
        showApp();
        showNotification(`Добро пожаловать, ${user.username}!`, 'success');
    } else {
        showNotification('Неверный логин или пароль', 'error');
    }
}

function handleRegister(event) {
    event.preventDefault();
    
    const username = document.getElementById('register-username').value.trim();
    const password = document.getElementById('register-password').value;
    const role = document.getElementById('register-role').value;
    const email = document.getElementById('register-email').value.trim();
    
    if (!username || !password) {
        showNotification('Заполните обязательные поля', 'error');
        return;
    }
    
    if (username.length < 3) {
        showNotification('Логин должен быть не менее 3 символов', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Пароль должен быть не менее 6 символов', 'error');
        return;
    }
    
    // Проверка на существующего пользователя
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
        showNotification('Пользователь с таким логином уже существует', 'error');
        return;
    }
    
    // Создание нового пользователя
    const newUser = {
        username: username,
        password: password,
        role: role,
        email: email || ''
    };
    
    users.push(newUser);
    saveToLocalStorage();
    
    // Автоматический вход после регистрации
    currentUser = {
        username: newUser.username,
        role: newUser.role,
        email: newUser.email
    };
    
    console.log('Зарегистрирован:', currentUser);
    
    showApp();
    showNotification('Регистрация успешна! Добро пожаловать!', 'success');
}

// ===================== ФУНКЦИИ ДЛЯ ЗАДАЧ =====================

function createTask() {
    const title = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-description').value.trim();
    const priority = document.getElementById('task-priority').value;
    const assignee = document.getElementById('task-assignee').value;
    const tags = document.getElementById('task-tags').value.split(',').map(tag => tag.trim()).filter(tag => tag);
    const deadline = document.getElementById('task-deadline').value;
    
    if (!title) {
        showNotification('Введите название задачи', 'error');
        return;
    }
    
    // Для разработчиков автоматически назначаем задачу на себя
    let finalAssignee = assignee;
    if (currentUser.role === 'developer' && !assignee) {
        finalAssignee = currentUser.username;
    }
    
    const newTask = {
        id: Date.now(),
        title,
        description,
        priority,
        status: 'active',
        creator: currentUser.username,
        assignee: finalAssignee || null,
        tags,
        deadline: deadline || null,
        progress: 0,
        comments: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    tasks.push(newTask);
    saveToLocalStorage();
    
    // Очистка формы
    document.getElementById('task-title').value = '';
    document.getElementById('task-description').value = '';
    document.getElementById('task-tags').value = '';
    document.getElementById('task-deadline').value = '';
    
    renderTasks();
    updateTeamStats();
    showNotification('Задача создана успешно!', 'success');
}

function updateTaskProgress(taskId, progress) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    task.progress = parseInt(progress);
    task.updatedAt = new Date().toISOString();
    
    if (task.progress === 100) {
        task.status = 'completed';
    } else if (task.status === 'completed' && task.progress < 100) {
        task.status = 'active';
    }
    
    saveToLocalStorage();
    renderTasks();
    updateTeamStats();
    
    if (currentTaskId === taskId) {
        updateTaskModal(taskId);
    }
    
    showNotification(`Прогресс задачи обновлен: ${progress}%`, 'success');
}

function deleteTask(taskId) {
    if (!confirm('Вы уверены, что хотите удалить эту задачу?')) return;
    
    tasks = tasks.filter(t => t.id !== taskId);
    saveToLocalStorage();
    renderTasks();
    updateTeamStats();
    closeTaskModal();
    showNotification('Задача удалена', 'error');
}

function updateTask(taskId, updates) {
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;
    
    tasks[taskIndex] = {
        ...tasks[taskIndex],
        ...updates,
        updatedAt: new Date().toISOString()
    };
    
    saveToLocalStorage();
    renderTasks();
    updateTeamStats();
    
    if (currentTaskId === taskId) {
        updateTaskModal(taskId);
    }
    
    showNotification('Задача обновлена', 'success');
}

function addComment(taskId, text) {
    const task = tasks.find(t => t.id === taskId);
    if (!task || !text.trim()) return;
    
    const newComment = {
        id: Date.now(),
        author: currentUser.username,
        text: text.trim(),
        createdAt: new Date().toISOString()
    };
    
    task.comments.push(newComment);
    task.updatedAt = new Date().toISOString();
    
    saveToLocalStorage();
    
    if (currentTaskId === taskId) {
        updateTaskModal(taskId);
    }
    
    showNotification('Комментарий добавлен', 'success');
}

// ===================== ФУНКЦИИ ОТРИСОВКИ =====================

function renderTasks() {
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    
    // Фильтрация задач
    let filteredTasks = [...tasks];
    
    // Фильтр по статусу
    if (currentFilter === 'my') {
        filteredTasks = tasks.filter(task => task.assignee === currentUser.username);
    } else if (currentFilter === 'active') {
        filteredTasks = tasks.filter(task => task.status === 'active');
    } else if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(task => task.status === 'completed');
    }
    
    // Фильтр по приоритету
    filteredTasks = filteredTasks.filter(task => selectedPriorities.includes(task.priority));
    
    // Поиск
    if (searchQuery) {
        filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            task.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            task.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
        );
    }
    
    // Сортировка: сначала критические, потом по дате создания
    filteredTasks.sort((a, b) => {
        const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
    });
    
    // Отрисовка
    if (filteredTasks.length === 0) {
        taskList.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    taskList.innerHTML = '';
    
    filteredTasks.forEach(task => {
        const taskElement = createTaskElement(task);
        taskList.appendChild(taskElement);
    });
}

function createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-card ${task.priority}`;
    div.dataset.id = task.id;
    
    // Форматирование даты
    const createdDate = new Date(task.createdAt).toLocaleDateString('ru-RU');
    const deadlineDate = task.deadline ? new Date(task.deadline).toLocaleDateString('ru-RU') : 'Нет';
    
    // Определение цвета статуса
    const statusClass = task.status === 'completed' ? 'completed' : 'active';
    const statusText = task.status === 'completed' ? 'Выполнено' : 'В работе';
    
    div.innerHTML = `
        <div class="task-header">
            <h3 class="task-title">${task.title}</h3>
            <span class="task-priority ${task.priority}">
                ${getPriorityText(task.priority)}
            </span>
        </div>
        
        <div class="task-meta">
            <div class="task-meta-item">
                <i class="fas fa-user"></i>
                <span>${task.assignee || 'Не назначена'}</span>
            </div>
            <div class="task-meta-item">
                <i class="fas fa-calendar"></i>
                <span>До: ${deadlineDate}</span>
            </div>
            <div class="task-meta-item">
                <i class="fas fa-flag"></i>
                <span class="task-status ${statusClass}">${statusText}</span>
            </div>
        </div>
        
        <p class="task-description">${task.description || 'Без описания'}</p>
        
        ${task.tags.length > 0 ? `
            <div class="task-tags">
                ${task.tags.map(tag => `<span class="task-tag">${tag}</span>`).join('')}
            </div>
        ` : ''}
        
        <div class="task-footer">
            <div class="task-progress">
                <div class="progress-bar-small">
                    <div class="progress-fill-small" style="width: ${task.progress}%"></div>
                </div>
                <span class="progress-text-small">${task.progress}%</span>
            </div>
            
            <div class="task-actions-small">
                <button class="btn-view-task" title="Просмотреть задачу">
                    <i class="fas fa-eye"></i>
                </button>
                ${(currentUser.role === 'teamleader' || task.creator === currentUser.username) ? `
                    <button class="btn-edit-task" title="Редактировать задачу">
                        <i class="fas fa-edit"></i>
                    </button>
                ` : ''}
            </div>
        </div>
    `;
    
    // Обработчики событий
    div.addEventListener('click', (e) => {
        if (!e.target.closest('button')) {
            openTaskModal(task.id);
        }
    });
    
    const viewBtn = div.querySelector('.btn-view-task');
    if (viewBtn) {
        viewBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openTaskModal(task.id);
        });
    }
    
    const editBtn = div.querySelector('.btn-edit-task');
    if (editBtn) {
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            editTask(task.id);
        });
    }
    
    return div;
}

function openTaskModal(taskId) {
    currentTaskId = taskId;
    updateTaskModal(taskId);
    TASK_MODAL.style.display = 'flex';
}

function closeTaskModal() {
    TASK_MODAL.style.display = 'none';
    currentTaskId = null;
}

function updateTaskModal(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    // Обновление заголовка и метаданных
    document.getElementById('modal-task-title').textContent = task.title;
    document.getElementById('modal-task-description').textContent = task.description || 'Без описания';
    
    // Обновление статуса
    const statusElement = document.getElementById('modal-task-status');
    statusElement.textContent = task.status === 'completed' ? 'Выполнено' : 'В работе';
    statusElement.className = `task-status ${task.status}`;
    
    // Обновление приоритета
    const priorityElement = document.getElementById('modal-task-priority');
    priorityElement.textContent = getPriorityText(task.priority);
    priorityElement.className = `priority-badge ${task.priority}`;
    
    // Обновление остальных метаданных
    document.getElementById('modal-task-creator').textContent = task.creator;
    document.getElementById('modal-task-assignee').textContent = task.assignee || 'Не назначена';
    
    const createdDate = new Date(task.createdAt).toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    document.getElementById('modal-task-created').textContent = createdDate;
    
    const deadlineDate = task.deadline ? new Date(task.deadline).toLocaleDateString('ru-RU') : 'Не установлен';
    document.getElementById('modal-task-deadline').textContent = deadlineDate;
    
    // Обновление тегов
    const tagsContainer = document.getElementById('task-tags-container');
    tagsContainer.innerHTML = task.tags.map(tag => 
        `<span class="task-tag">${tag}</span>`
    ).join('');
    
    // Обновление прогресса
    document.getElementById('progress-fill').style.width = `${task.progress}%`;
    document.getElementById('progress-text').textContent = `${task.progress}%`;
    document.getElementById('progress-slider').value = task.progress;
    
    // Обновление комментариев
    updateCommentsList(task.comments);
    
    // Обновление кнопок действий
    updateModalActions(task);
}

function updateCommentsList(comments) {
    const commentsList = document.getElementById('comments-list');
    const commentsCount = document.getElementById('comments-count');
    
    commentsCount.textContent = comments.length;
    
    if (comments.length === 0) {
        commentsList.innerHTML = '<p class="no-comments">Нет комментариев</p>';
        return;
    }
    
    // Сортировка комментариев по дате (новые сверху)
    const sortedComments = [...comments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    commentsList.innerHTML = sortedComments.map(comment => `
        <div class="comment-item">
            <div class="comment-header">
                <span class="comment-author">${comment.author}</span>
                <span class="comment-date">${new Date(comment.createdAt).toLocaleDateString('ru-RU', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                })}</span>
            </div>
            <p class="comment-text">${comment.text}</p>
        </div>
    `).join('');
}

function updateModalActions(task) {
    const actionsContainer = document.getElementById('modal-actions');
    
    if (currentUser.role === 'teamleader' || task.creator === currentUser.username) {
        actionsContainer.innerHTML = `
            <button class="btn-danger" id="delete-task-btn">
                <i class="fas fa-trash"></i> Удалить задачу
            </button>
            <button class="btn-secondary" id="edit-task-btn">
                <i class="fas fa-edit"></i> Редактировать
            </button>
            <button class="btn-success" id="complete-task-btn">
                <i class="fas fa-check"></i> ${task.status === 'completed' ? 'Вернуть в работу' : 'Завершить'}
            </button>
        `;
        
        document.getElementById('delete-task-btn').addEventListener('click', () => deleteTask(task.id));
        document.getElementById('edit-task-btn').addEventListener('click', () => editTask(task.id));
        document.getElementById('complete-task-btn').addEventListener('click', () => {
            const newStatus = task.status === 'completed' ? 'active' : 'completed';
            updateTask(task.id, { status: newStatus, progress: newStatus === 'completed' ? 100 : task.progress });
        });
        
        // Показываем контролы прогресса
        document.getElementById('progress-controls').style.display = 'flex';
    } else {
        // Для Developer показываем только контролы прогресса
        actionsContainer.innerHTML = `
            <button class="btn-success" id="update-progress-btn">
                <i class="fas fa-save"></i> Сохранить прогресс
            </button>
        `;
        
        document.getElementById('update-progress-btn').addEventListener('click', () => {
            const progress = document.getElementById('progress-slider').value;
            updateTaskProgress(task.id, progress);
        });
        
        // Показываем контролы прогресса
        document.getElementById('progress-controls').style.display = 'flex';
    }
}

function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    // Создаем модальное окно для редактирования
    const editModal = document.createElement('div');
    editModal.className = 'modal';
    editModal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <div class="modal-header">
                <h3>Редактировать задачу</h3>
                <button class="modal-close edit-modal-close">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label for="edit-title">Название задачи</label>
                    <input type="text" id="edit-title" value="${task.title}" class="form-control">
                </div>
                <div class="form-group">
                    <label for="edit-description">Описание</label>
                    <textarea id="edit-description" class="form-control" rows="3">${task.description || ''}</textarea>
                </div>
                <div class="form-group">
                    <label for="edit-priority">Приоритет</label>
                    <select id="edit-priority" class="form-control">
                        <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Низкий</option>
                        <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Средний</option>
                        <option value="high" ${task.priority === 'high' ? 'selected' : ''}>Высокий</option>
                        <option value="critical" ${task.priority === 'critical' ? 'selected' : ''}>Критический</option>
                    </select>
                </div>
                ${currentUser.role === 'teamleader' ? `
                    <div class="form-group">
                        <label for="edit-assignee">Назначить</label>
                        <select id="edit-assignee" class="form-control">
                            <option value="">Не назначено</option>
                            ${users.map(user => 
                                `<option value="${user.username}" ${task.assignee === user.username ? 'selected' : ''}>
                                    ${user.username} (${user.role === 'teamleader' ? 'Team Leader' : 'Developer'})
                                </option>`
                            ).join('')}
                        </select>
                    </div>
                ` : ''}
                <div class="form-group">
                    <label for="edit-tags">Метки (через запятую)</label>
                    <input type="text" id="edit-tags" value="${task.tags.join(', ')}" class="form-control">
                </div>
                <div class="form-group">
                    <label for="edit-deadline">Дедлайн</label>
                    <input type="date" id="edit-deadline" value="${task.deadline || ''}" class="form-control">
                </div>
                <div class="modal-actions">
                    <button class="btn-secondary" id="cancel-edit">Отмена</button>
                    <button class="btn-primary" id="save-edit">Сохранить</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(editModal);
    editModal.style.display = 'flex';
    
    // Обработчики событий для модального окна редактирования
    editModal.querySelector('.edit-modal-close').addEventListener('click', () => {
        document.body.removeChild(editModal);
    });
    
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            document.body.removeChild(editModal);
        }
    });
    
    editModal.querySelector('#cancel-edit').addEventListener('click', () => {
        document.body.removeChild(editModal);
    });
    
    editModal.querySelector('#save-edit').addEventListener('click', () => {
        const updates = {
            title: editModal.querySelector('#edit-title').value.trim(),
            description: editModal.querySelector('#edit-description').value.trim(),
            priority: editModal.querySelector('#edit-priority').value,
            tags: editModal.querySelector('#edit-tags').value.split(',').map(tag => tag.trim()).filter(tag => tag)
        };
        
        if (currentUser.role === 'teamleader') {
            updates.assignee = editModal.querySelector('#edit-assignee').value || null;
        }
        
        const deadline = editModal.querySelector('#edit-deadline').value;
        if (deadline) {
            updates.deadline = deadline;
        }
        
        if (!updates.title) {
            showNotification('Название задачи не может быть пустым', 'error');
            return;
        }
        
        updateTask(taskId, updates);
        document.body.removeChild(editModal);
    });
}

// ===================== ФУНКЦИЯ ЭКСПОРТА В WORD =====================

function exportToWord() {
    // Фильтруем задачи для экспорта
    let exportTasks = [...tasks];
    
    if (currentFilter === 'my') {
        exportTasks = tasks.filter(task => task.assignee === currentUser.username);
    } else if (currentFilter === 'active') {
        exportTasks = tasks.filter(task => task.status === 'active');
    } else if (currentFilter === 'completed') {
        exportTasks = tasks.filter(task => task.status === 'completed');
    }
    
    if (exportTasks.length === 0) {
        showNotification('Нет задач для экспорта', 'error');
        return;
    }
    
    // Формируем HTML для документа Word
    let htmlContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
            <meta charset='utf-8'>
            <title>Отчет по задачам</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 40px; }
                h1 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
                h2 { color: #34495e; margin-top: 30px; }
                table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                th { background-color: #3498db; color: white; padding: 12px; text-align: left; }
                td { padding: 10px; border: 1px solid #ddd; }
                tr:nth-child(even) { background-color: #f9f9f9; }
                .priority-critical { background-color: #ffebee; color: #c62828; }
                .priority-high { background-color: #fff3e0; color: #ef6c00; }
                .priority-medium { background-color: #f3e5f5; color: #7b1fa2; }
                .priority-low { background-color: #e8f5e9; color: #2e7d32; }
                .status-completed { color: #388e3c; font-weight: bold; }
                .status-active { color: #f57c00; font-weight: bold; }
                .tag { display: inline-block; background: #e0e0e0; padding: 4px 8px; margin: 2px; border-radius: 3px; font-size: 12px; }
            </style>
        </head>
        <body>
            <h1>Отчет по задачам команды</h1>
            <p><strong>Дата генерации:</strong> ${new Date().toLocaleDateString('ru-RU')}</p>
            <p><strong>Пользователь:</strong> ${currentUser.username} (${currentUser.role === 'teamleader' ? 'Team Leader' : 'Developer'})</p>
            <p><strong>Всего задач:</strong> ${exportTasks.length}</p>
            
            <h2>Статистика</h2>
            <table>
                <tr>
                    <th>Всего задач</th>
                    <th>Активные</th>
                    <th>Выполненные</th>
                    <th>Средний прогресс</th>
                </tr>
                <tr>
                    <td>${exportTasks.length}</td>
                    <td>${exportTasks.filter(t => t.status === 'active').length}</td>
                    <td>${exportTasks.filter(t => t.status === 'completed').length}</td>
                    <td>${Math.round(exportTasks.reduce((sum, t) => sum + t.progress, 0) / exportTasks.length)}%</td>
                </tr>
            </table>
            
            <h2>Список задач</h2>
            <table>
                <tr>
                    <th>ID</th>
                    <th>Название</th>
                    <th>Приоритет</th>
                    <th>Статус</th>
                    <th>Назначена</th>
                    <th>Прогресс</th>
                    <th>Дедлайн</th>
                    <th>Теги</th>
                    <th>Комментарии</th>
                </tr>
    `;
    
    exportTasks.forEach((task, index) => {
        const priorityText = getPriorityText(task.priority);
        const statusText = task.status === 'completed' ? 'Выполнено' : 'В работе';
        const tagsHtml = task.tags.map(tag => `<span class="tag">${tag}</span>`).join(' ');
        const commentsCount = task.comments.length;
        
        htmlContent += `
            <tr>
                <td>${index + 1}</td>
                <td><strong>${task.title}</strong><br><small>${task.description || 'Без описания'}</small></td>
                <td class="priority-${task.priority}">${priorityText}</td>
                <td class="status-${task.status}">${statusText}</td>
                <td>${task.assignee || 'Не назначена'}</td>
                <td>${task.progress}%</td>
                <td>${task.deadline ? new Date(task.deadline).toLocaleDateString('ru-RU') : 'Нет'}</td>
                <td>${tagsHtml}</td>
                <td>${commentsCount}</td>
            </tr>
        `;
    });
    
    htmlContent += `
            </table>
            
            <h2>Подробная информация</h2>
    `;
    
    exportTasks.forEach((task, index) => {
        htmlContent += `
            <div style="margin-bottom: 30px; border: 1px solid #ddd; padding: 15px; border-radius: 5px;">
                <h3>${index + 1}. ${task.title}</h3>
                <p><strong>Создатель:</strong> ${task.creator}</p>
                <p><strong>Дата создания:</strong> ${new Date(task.createdAt).toLocaleDateString('ru-RU')}</p>
                <p><strong>Приоритет:</strong> <span class="priority-${task.priority}">${getPriorityText(task.priority)}</span></p>
                <p><strong>Статус:</strong> <span class="status-${task.status}">${task.status === 'completed' ? 'Выполнено' : 'В работе'}</span></p>
                <p><strong>Прогресс:</strong> ${task.progress}%</p>
                <p><strong>Дедлайн:</strong> ${task.deadline ? new Date(task.deadline).toLocaleDateString('ru-RU') : 'Не установлен'}</p>
                <p><strong>Описание:</strong> ${task.description || 'Без описания'}</p>
                <p><strong>Теги:</strong> ${task.tags.join(', ') || 'Нет'}</p>
                
                <h4>Комментарии (${task.comments.length}):</h4>
                ${task.comments.length > 0 ? 
                    task.comments.map(comment => `
                        <div style="margin: 10px 0; padding: 10px; background: #f5f5f5; border-left: 3px solid #3498db;">
                            <p><strong>${comment.author}</strong> (${new Date(comment.createdAt).toLocaleDateString('ru-RU')}):</p>
                            <p>${comment.text}</p>
                        </div>
                    `).join('') : 
                    '<p>Нет комментариев</p>'
                }
            </div>
        `;
    });
    
    htmlContent += `
            <p style="margin-top: 50px; font-size: 12px; color: #777; text-align: center;">
                Сгенерировано системой TeamTask Manager &copy; ${new Date().getFullYear()}
            </p>
        </body>
        </html>
    `;
    
    // Создаем Blob с HTML содержимым
    const blob = new Blob(['\ufeff', htmlContent], {
        type: 'application/msword'
    });
    
    // Создаем ссылку для скачивания
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tasks_report_${new Date().toISOString().split('T')[0]}.doc`;
    
    // Добавляем ссылку на страницу и кликаем по ней
    document.body.appendChild(link);
    link.click();
    
    // Удаляем ссылку
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showNotification('Отчет успешно экспортирован в Word', 'success');
}

// ===================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====================

function getPriorityText(priority) {
    const texts = {
        critical: 'Критический',
        high: 'Высокий',
        medium: 'Средний',
        low: 'Низкий'
    };
    return texts[priority] || priority;
}

function updateTeamStats() {
    const total = tasks.length;
    const inProgress = tasks.filter(t => t.status === 'active').length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    
    // Просроченные задачи
    const now = new Date();
    const overdue = tasks.filter(t => {
        if (!t.deadline || t.status === 'completed') return false;
        return new Date(t.deadline) < now;
    }).length;
    
    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-inprogress').textContent = inProgress;
    document.getElementById('stat-completed').textContent = completed;
    document.getElementById('stat-overdue').textContent = overdue;
}

function updateDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').textContent = now.toLocaleDateString('ru-RU', options);
}

function populateAssigneeSelect() {
    const select = document.getElementById('task-assignee');
    select.innerHTML = '<option value="">Не назначено</option>';
    
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.username;
        option.textContent = `${user.username} (${user.role === 'teamleader' ? 'Team Leader' : 'Developer'})`;
        
        // Для разработчиков автоматически выбираем их самих
        if (currentUser.role === 'developer' && user.username === currentUser.username) {
            option.selected = true;
        }
        
        select.appendChild(option);
    });
    
    // Если пользователь Team Leader, показываем всех
    // Если Developer - только себя
    if (currentUser.role === 'developer') {
        select.disabled = true;
    } else {
        select.disabled = false;
    }
}

function updateUIForUserRole() {
    const createTaskBtn = document.getElementById('create-task-btn');
    const assigneeSelect = document.getElementById('task-assignee');
    
    if (currentUser.role === 'developer') {
        // Developer может только создавать задачи для себя
        createTaskBtn.innerHTML = '<i class="fas fa-user-plus"></i> Создать задачу для себя';
        assigneeSelect.disabled = true;
        
        // Назначаем задачу на текущего пользователя
        assigneeSelect.value = currentUser.username;
    } else {
        // Team Leader имеет полный доступ
        createTaskBtn.innerHTML = '<i class="fas fa-plus"></i> Создать задачу';
        assigneeSelect.disabled = false;
        assigneeSelect.value = '';
    }
}

function updateFilterTitle() {
    const titles = {
        all: 'Все задачи',
        my: 'Мои задачи',
        active: 'Активные задачи',
        completed: 'Выполненные задачи'
    };
    
    document.getElementById('current-filter-title').textContent = titles[currentFilter] || 'Задачи';
}

// ===================== ИНИЦИАЛИЗАЦИЯ СОБЫТИЙ =====================

function initEventListeners() {
    // Авторизация
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    
    // Переключение между вкладками авторизации
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabName = this.dataset.tab;
            
            // Обновляем активную вкладку
            document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            // Показываем нужную форму
            document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
            document.getElementById(`${tabName}-form`).classList.add('active');
        });
    });
    
    // Выход из системы
    document.getElementById('logout-btn').addEventListener('click', () => {
        currentUser = null;
        localStorage.removeItem('current_user');
        showAuthScreen();
        showNotification('Вы вышли из системы', 'info');
    });
    
    // Создание задачи
    document.getElementById('create-task-btn').addEventListener('click', createTask);
    
    // Фильтры задач
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.dataset.filter;
            renderTasks();
            updateFilterTitle();
        });
    });
    
    // Фильтры приоритета
    document.querySelectorAll('.priority-filter input').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            if (this.checked) {
                if (!selectedPriorities.includes(this.value)) {
                    selectedPriorities.push(this.value);
                }
            } else {
                selectedPriorities = selectedPriorities.filter(p => p !== this.value);
            }
            renderTasks();
        });
    });
    
    // Поиск задач
    document.getElementById('task-search').addEventListener('input', function() {
        searchQuery = this.value;
        renderTasks();
    });
    
    // Закрытие модального окна
    document.querySelector('.modal-close').addEventListener('click', closeTaskModal);
    TASK_MODAL.addEventListener('click', (e) => {
        if (e.target === TASK_MODAL) {
            closeTaskModal();
        }
    });
    
    // Добавление комментария
    document.getElementById('add-comment-btn').addEventListener('click', () => {
        const commentText = document.getElementById('new-comment').value.trim();
        if (commentText && currentTaskId) {
            addComment(currentTaskId, commentText);
            document.getElementById('new-comment').value = '';
        }
    });
    
    // Обработка Enter для комментария
    document.getElementById('new-comment').addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            document.getElementById('add-comment-btn').click();
        }
    });
    
    // Обновление прогресса через слайдер
    document.getElementById('progress-slider').addEventListener('input', function() {
        document.getElementById('progress-fill').style.width = `${this.value}%`;
        document.getElementById('progress-text').textContent = `${this.value}%`;
    });
    
    // Экспорт задач в Word
    document.getElementById('export-btn').addEventListener('click', exportToWord);
    
    // Добавление демо-задач при первом запуске
    if (tasks.length === 0) {
        const demoTasks = [
            {
                id: 1,
                title: 'Разработать главную страницу',
                description: 'Создать адаптивный дизайн главной страницы с использованием HTML5, CSS3 и JavaScript',
                priority: 'high',
                status: 'active',
                creator: 'admin',
                assignee: 'dev',
                tags: ['frontend', 'design', 'responsive'],
                deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                progress: 65,
                comments: [
                    {
                        id: 1,
                        author: 'dev',
                        text: 'Начал работу над адаптивным дизайном. Возникли вопросы по брейкпоинтам.',
                        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
                    },
                    {
                        id: 2,
                        author: 'admin',
                        text: 'Используй стандартные брейкпоинты: 768px и 1024px.',
                        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
                    }
                ],
                createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 2,
                title: 'Исправить критическую ошибку в API',
                description: 'При запросе к эндпоинту /api/users возвращается 500 ошибка',
                priority: 'critical',
                status: 'active',
                creator: 'admin',
                assignee: 'dev',
                tags: ['backend', 'bug', 'api'],
                deadline: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                progress: 30,
                comments: [],
                createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 3,
                title: 'Обновить документацию',
                description: 'Дописать раздел по установке и настройке проекта',
                priority: 'low',
                status: 'completed',
                creator: 'admin',
                assignee: null,
                tags: ['documentation', 'wiki'],
                deadline: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                progress: 100,
                comments: [
                    {
                        id: 3,
                        author: 'admin',
                        text: 'Документация обновлена и размещена на вики-странице.',
                        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
                    }
                ],
                createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
            }
        ];
        
        tasks.push(...demoTasks);
        saveToLocalStorage();
    }
}

// ===================== ЗАПУСК ПРИЛОЖЕНИЯ =====================

function initApp() {
    loadFromLocalStorage();
    initEventListeners();
    
    console.log('Загружен пользователь:', currentUser);
    console.log('Все пользователи:', users);
    
    // Проверяем, есть ли сохраненный пользователь
    if (currentUser && currentUser.username) {
        // Проверяем, существует ли пользователь в списке
        const userExists = users.some(u => u.username === currentUser.username);
        
        if (userExists) {
            showApp();
        } else {
            showNotification('Пользователь не найден. Войдите снова.', 'error');
            localStorage.removeItem('current_user');
            currentUser = null;
            showAuthScreen();
        }
    } else {
        showAuthScreen();
    }
}

// Запуск приложения после загрузки страницы
document.addEventListener('DOMContentLoaded', initApp);