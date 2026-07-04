// --- DOM Cache ---
const board = document.getElementById('board');
const modal = document.getElementById('task-modal');
const openModalBtn = document.getElementById('open-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskLists = document.querySelectorAll('.task-list');

// --- State Management ---
let tasks = JSON.parse(localStorage.getItem('executiveKanban')) || [];
let editingTaskId = null; 

// --- Core Functions ---
function renderBoard() {
    taskLists.forEach(list => list.innerHTML = '');
    
    tasks.forEach(task => {
        const cardHTML = `
            <div class="task-card" draggable="true" data-id="${task.id}">
                <div class="task-content">${task.content}</div>
                <div class="task-actions">
                    <button class="action-btn edit-btn" data-action="edit">Edit</button>
                    <button class="action-btn delete-btn" data-action="delete">Drop</button>
                </div>
            </div>
        `;
        
        const column = document.querySelector(`section[data-status="${task.status}"] .task-list`);
        if (column) column.insertAdjacentHTML('beforeend', cardHTML);
    });

    updateCounters();
    attachDragEvents();
}

function updateCounters() {
    document.querySelectorAll('.column').forEach(column => {
        const count = column.querySelectorAll('.task-card').length;
        column.querySelector('.counter').innerText = count;
    });
}

function saveTasks() {
    localStorage.setItem('executiveKanban', JSON.stringify(tasks));
    updateCounters();
}

// --- Modal Management (Native HTML5 Dialog) ---
openModalBtn.addEventListener('click', () => {
    editingTaskId = null; 
    taskInput.value = ''; 
    document.querySelector('.modal-content h2').innerText = 'New Entry';
    modal.showModal(); 
    // Small timeout to allow transition
    setTimeout(() => taskInput.focus(), 100);
});

closeModalBtn.addEventListener('click', () => {
    modal.close();
});

taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const content = taskInput.value.trim();
    
    if (!content) return;

    if (editingTaskId) {
        const taskIndex = tasks.findIndex(t => t.id === editingTaskId);
        if (taskIndex > -1) tasks[taskIndex].content = content;
    } else {
        tasks.push({
            id: Date.now().toString(),
            content: content,
            status: 'todo' 
        });
    }

    saveTasks();
    renderBoard();
    modal.close();
});

// --- Event Delegation for Edit/Delete ---
board.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('.action-btn');
    if (!actionBtn) return;

    const card = actionBtn.closest('.task-card');
    const taskId = card.dataset.id;

    if (actionBtn.dataset.action === 'delete') {
        card.style.opacity = '0';
        card.style.transform = 'translateY(10px)';
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== taskId);
            saveTasks();
            renderBoard();
        }, 300); 
    } 
    
    if (actionBtn.dataset.action === 'edit') {
        const task = tasks.find(t => t.id === taskId);
        editingTaskId = taskId;
        taskInput.value = task.content;
        document.querySelector('.modal-content h2').innerText = 'Modify Entry';
        modal.showModal();
        setTimeout(() => taskInput.focus(), 100);
    }
});

// --- Drag and Drop Performance Logic ---
function attachDragEvents() {
    const cards = document.querySelectorAll('.task-card');
    
    cards.forEach(card => {
        card.addEventListener('dragstart', () => {
            setTimeout(() => card.classList.add('dragging'), 0); 
        });

        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
            updateTaskStatusAfterDrop(card);
            
            document.querySelectorAll('.task-list').forEach(list => {
                list.style.backgroundColor = 'transparent';
            });
        });
    });
}

taskLists.forEach(list => {
    list.addEventListener('dragover', e => {
        e.preventDefault();
        list.style.backgroundColor = 'rgba(255, 255, 255, 0.02)'; 
        const draggable = document.querySelector('.dragging');
        if (draggable) list.appendChild(draggable);
    });

    list.addEventListener('dragleave', () => {
        list.style.backgroundColor = 'transparent';
    });
});

function updateTaskStatusAfterDrop(card) {
    const taskId = card.dataset.id;
    const newStatus = card.closest('.column').dataset.status;
    
    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
        task.status = newStatus;
        saveTasks();
    }
}

// Boot up
renderBoard();