const API_URL = 'http://127.0.0.1:8000/api/tasks';

// Development logging helper
const isDevelopment = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
const devLog = (...args) => {
    if (isDevelopment) {
        console.log(...args);
    }
};
const devError = (...args) => {
    if (isDevelopment) {
        console.error(...args);
    }
};

let tasks = [];

let currentStrategy = 'smart';
let currentTaskId = null;

// --- API INTERACTION ---

async function loadTasks() {
    try {
        const response = await fetch(`${API_URL}`);
        if (!response.ok) {
            throw new Error(`Failed to load tasks: ${response.status}`);
        }
        tasks = await response.json();
        devLog("Loaded tasks from database:", tasks);
    } catch (err) {
        devError('Error loading tasks:', err);
        // Fallback to empty tasks array
        tasks = [];
    }
}

async function analyzeTasks() {
    const container = document.getElementById('taskListContainer');
    container.innerHTML = '<div class="text-center py-10 text-gray-400"><i class="fas fa-spinner fa-spin text-2xl mb-2"></i><br>Analyzing tasks...</div>';

    try {
        devLog("Sending tasks to backend:", tasks);
        const response = await fetch(`${API_URL}/analyze/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                tasks: tasks,
                strategy: currentStrategy
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Analysis failed: ${response.status} ${response.statusText} - ${errorText}`);
        }

        const analyzedTasks = await response.json();
        devLog("Received analyzed tasks:", analyzedTasks);

        tasks = analyzedTasks; // Update local tasks with results
        renderCurrentView();

    } catch (err) {
        devError(err);
        container.innerHTML = `<div class="text-center py-10 text-red-500"><i class="fas fa-exclamation-circle text-2xl mb-2"></i><br>Error: ${err.message}</div>`;
        alert("Failed to analyze tasks. Check console for details.");
    }
}

// --- UI RENDERING ---

function calculateDaysUntilDue(dateString) {
    const today = new Date();
    const due = new Date(dateString);
    const diffTime = due - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function renderCurrentView() {
    const container = document.getElementById('taskListContainer');
    container.innerHTML = '';
    renderListView(container);
}

function renderListView(container) {
    // Grouping logic (Top 3 vs Rest)
    const highPriority = tasks.slice(0, 3);
    const others = tasks.slice(3);

    const createSection = (title, list, colorClass) => {
        if (list.length === 0) return '';
        let html = `<div class="mb-6">
            <h2 class="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">${title} <span class="ml-1 bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-md text-[10px]">${list.length}</span></h2>
            <div class="space-y-3">`;

        list.forEach(task => {
            // Determine styling based on score
            const isHigh = task.score > 70;
            const scoreColor = isHigh ? 'text-pink-600 bg-pink-50 border-pink-100' : 'text-teal-600 bg-teal-50 border-teal-100';
            const scoreLabel = isHigh ? 'High Priority' : 'Normal';

            const daysLeft = calculateDaysUntilDue(task.due_date);
            const daysText = daysLeft <= 0 ? 'Overdue' : `${daysLeft} Days left`;

            html += `
            <div onclick="selectTask('${task.id}')" class="task-card bg-white rounded-xl p-4 border border-gray-100 shadow-sm cursor-pointer relative hover:border-blue-300 group">
                <div class="flex justify-between items-start">
                    <div class="flex items-start gap-3">
                        <div class="mt-1 w-5 h-5 rounded border border-gray-300 flex items-center justify-center text-white group-hover:border-blue-400">
                            <i class="fas fa-check text-xs opacity-0 group-hover:opacity-100 text-blue-400"></i>
                        </div>
                        <div>
                            <h3 class="font-semibold text-gray-800 text-sm">
                                ${task.title}
                                ${task.warning ? '<span class="ml-2 text-red-500 text-xs" title="Circular Dependency"><i class="fas fa-exclamation-triangle"></i></span>' : ''}
                            </h3>
                            <div class="flex items-center gap-3 mt-2 text-xs text-gray-500">
                                <span><i class="far fa-clock mr-1"></i> ${daysText}</span>
                                <span><i class="fas fa-link mr-1"></i> ${task.dependencies ? task.dependencies.length : 0}</span>
                            </div>
                        </div>
                    </div>
                    <span class="text-[10px] font-bold px-2 py-1 rounded-full border ${scoreColor}">
                        ${scoreLabel} (${task.score})
                    </span>
                </div>
            </div>`;
        });
        html += `</div></div>`;
        return html;
    };

    if (tasks.length === 0) {
        container.innerHTML = '<div class="text-center py-10 text-gray-500">No tasks found. Add one to get started!</div>';
    } else {
        container.innerHTML += createSection("Top Recommendations (AI Analyzed)", highPriority, "pink");
        container.innerHTML += createSection("Backlog", others, "gray");
    }
}

function selectTask(id) {
    // Handle both string and int IDs
    const task = tasks.find(t => String(t.id) === String(id));
    if (!task) return;

    currentTaskId = id;
    const panel = document.getElementById('panelContent');

    panel.innerHTML = `
        <div class="animate-fade-in">
            <h1 class="text-2xl font-bold text-gray-800 mb-6 leading-tight">${task.title}</h1>
            
            <!-- Details Row -->
            <div class="grid grid-cols-[100px_1fr] gap-y-6 items-center mb-8">
                <span class="text-sm text-gray-500">Assignee</span>
                <div class="flex items-center gap-2">
                    <img src="https://ui-avatars.com/api/?name=User&background=random" class="w-6 h-6 rounded-full">
                    <span class="text-sm font-medium text-gray-700">Me</span>
                </div>

                <span class="text-sm text-gray-500">Due Date</span>
                <div class="flex items-center gap-2">
                    <div class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500"><i class="far fa-calendar"></i></div>
                    <span class="text-sm font-medium text-gray-700">${task.due_date}</span>
                </div>
            </div>

            <!-- Analysis Card -->
            <div class="bg-gray-50 rounded-xl p-4 border border-gray-200 mb-6">
                <div class="flex justify-between items-center mb-3">
                    <span class="text-xs font-bold uppercase text-gray-400">Smart Analysis</span>
                    <span class="text-xl font-bold text-blue-600">${Math.round(task.score)}<span class="text-xs text-gray-400 font-normal">/100</span></span>
                </div>
                
                <div class="grid grid-cols-2 gap-2 mb-3">
                    <div class="bg-white p-2 rounded border border-gray-100">
                        <span class="block text-[10px] text-gray-400">Importance</span>
                        <span class="font-medium text-sm">${task.importance}/10</span>
                    </div>
                    <div class="bg-white p-2 rounded border border-gray-100">
                        <span class="block text-[10px] text-gray-400">Effort</span>
                        <span class="font-medium text-sm">${task.estimated_hours} hrs</span>
                    </div>
                </div>

                <div class="text-xs text-gray-600 bg-blue-50 p-2 rounded border border-blue-100">
                    <i class="fas fa-info-circle text-blue-500 mr-1"></i> 
                    <strong>Why this rank?</strong> ${task.reason || 'Calculated by AI.'}
                </div>
            </div>

            <span class="text-sm text-gray-500 block mb-2">Description</span>
            <div class="text-sm text-gray-700 leading-relaxed border border-gray-200 rounded-lg p-3">
                ${task.description || 'No description provided.'}
            </div>
        </div>
    `;

    // Update button text based on completion status
    const completeBtnText = document.getElementById('completeBtnText');
    if (completeBtnText) {
        completeBtnText.textContent = task.completed ? 'Mark Incomplete' : 'Mark Complete';
    }
}

async function toggleTaskComplete() {
    const task = tasks.find(t => String(t.id) === String(currentTaskId));
    if (!task) return;

    const newCompletedStatus = !task.completed;

    try {
        const response = await fetch(`${API_URL}/${task.id}/update/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                completed: newCompletedStatus
            })
        });

        if (!response.ok) {
            throw new Error(`Failed to update task: ${response.status}`);
        }

        const updatedTask = await response.json();

        // Update the task in our local array
        const taskIndex = tasks.findIndex(t => t.id === task.id);
        if (taskIndex !== -1) {
            tasks[taskIndex] = updatedTask;
        }

        // Update the UI
        selectTask(task.id);
        analyzeTasks(); // Refresh the task list

    } catch (err) {
        devError('Error updating task:', err);
        alert('Failed to update task status. Please try again.');
    }
}

function closeDetails() {
    document.getElementById('panelContent').innerHTML = `
    <div class="h-full flex flex-col items-center justify-center text-gray-400 text-center">
        <i class="fas fa-tasks text-4xl mb-4 opacity-30"></i>
        <p>Select a task from the list<br>to view smart analysis details.</p>
    </div>`;
}

function setStrategy(strat) {
    currentStrategy = strat;
    const names = {
        'smart': 'Smart Balance',
        'deadline': 'Deadline Driven',
        'impact': 'High Impact',
        'fast': 'Fastest Wins'
    };
    document.getElementById('currentStrategyDisplay').innerText = names[strat];
    analyzeTasks();
}

// Removed switchTab function - only using list view now

// --- FORM HANDLING ---

document.getElementById('inputImportance').addEventListener('input', (e) => {
    document.getElementById('importanceValue').innerText = e.target.value;
});

document.getElementById('addTaskForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;

    // Show loading state
    submitBtn.textContent = 'Creating...';
    submitBtn.disabled = true;

    const newTask = {
        title: document.getElementById('inputTitle').value,
        due_date: document.getElementById('inputDate').value,
        estimated_hours: parseInt(document.getElementById('inputHours').value),
        importance: parseInt(document.getElementById('inputImportance').value),
        description: document.getElementById('inputDescription').value || "",
        dependencies: [] // Todo: Add dependency input to UI
    };

    try {
        const response = await fetch(`${API_URL}/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(newTask)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Failed to create task: ${response.status}`);
        }

        const createdTask = await response.json();
        tasks.push(createdTask);
        document.getElementById('taskInputModal').classList.add('hidden');

        analyzeTasks();
        e.target.reset();

    } catch (err) {
        devError('Error creating task:', err);
        alert(`Failed to create task: ${err.message}`);
    } finally {
        // Reset loading state
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

// Keyboard shortcuts and event handlers
document.addEventListener('keydown', (e) => {
    // Close modal with Escape key
    if (e.key === 'Escape') {
        const modal = document.getElementById('taskInputModal');
        if (modal && !modal.classList.contains('hidden')) {
            modal.classList.add('hidden');
            e.preventDefault();
        }
    }
});

// Error boundary for critical operations
function safeExecute(operation, fallbackMessage = 'An error occurred') {
    try {
        return operation();
    } catch (error) {
        devError('Application error:', error);
        alert(`${fallbackMessage}: ${error.message}`);
        return null;
    }
}

// Initialize with error boundaries
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await loadTasks();
        analyzeTasks();
    } catch (error) {
        devError('Failed to initialize application:', error);
        const container = document.getElementById('taskListContainer');
        if (container) {
            container.innerHTML = `
                <div class="text-center py-10 text-red-500">
                    <i class="fas fa-exclamation-triangle text-2xl mb-2"></i><br>
                    Failed to load application. Please refresh the page.
                </div>
            `;
        }
        alert('Failed to initialize the application. Please refresh the page.');
    }
});
